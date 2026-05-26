// =============================================================================
// Duolingo A11y - modules/stories.js
// HISTÓRIAS INTERATIVAS: acessibilidade das cenas de story
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   As "histórias" do Duolingo são diálogos interativos com personagens.
//   O usuário ouve áudio, lê frases e responde perguntas. Este arquivo
//   corrige a acessibilidade das cenas, tornando-as navegáveis pelo leitor
//   de tela mesmo com as animações e mudanças dinâmicas do React.
//
// CONCEITO: Cena ativa vs. cenas anteriores
//   Uma história pode ter múltiplos blocos de cena no DOM ao mesmo tempo
//   (o React mantém os anteriores enquanto renderiza o novo). A extensão
//   identifica qual cena está atualmente ativa usando heurísticas:
//     - qual tem mais botões de áudio (audioCount)
//     - qual está visível na tela (offsetParent)
//   Isso evita processar cenas já exibidas como se fossem novas.
//
// CONCEITO: Heartbeat + MutationObserver
//   Histórias mudam muito rapidamente — cada resposta do usuário substitui
//   elementos do DOM. Para manter as correções sincronizadas, a extensão
//   usa dois mecanismos combinados:
//     - MutationObserver: detecta adições ao DOM em tempo real
//     - Heartbeat (setInterval): verifica periodicamente o estado da cena
//   Ambos são encerrados quando a página de stories é abandonada.
//
// =============================================================================

// ─── fixStoriesSceneAccess ───────────────────────────────────────────────────
//
// Função principal de acessibilidade das histórias.
// Ela identifica a cena ativa, corrige estrutura semântica e mantém os ajustes
// sincronizados conforme o React atualiza o DOM em tempo real.
//
// CONCEITO: Página dinâmica (SPA)
//   O conteúdo muda sem recarregar a página. Por isso usamos observers e
//   heartbeat para reaplicar correções quando novos blocos aparecem.
//
function fixStoriesSceneAccess() {
    function pickActiveStoriesMain() {
        var mains = Array.from(document.querySelectorAll('._2KqOG._2CoFd'));
        if (!mains.length) return null;

        var best = null;
        var bestScore = -1;

        mains.forEach(function(mainEl) {
            var audioCount = mainEl.querySelectorAll('[data-test="stories-element"] [data-test="audio-button"]').length;
            var isVisible = !!(mainEl.offsetParent || mainEl.getClientRects().length);
            var score = audioCount * 10 + (isVisible ? 1 : 0);

            if (score > bestScore) {
                best = mainEl;
                bestScore = score;
            }
        });

        return best || mains[0];
    }

    function stopStoriesRuntimeWatchers() {
        if (duofixStoriesObserver) {
            duofixStoriesObserver.disconnect();
            duofixStoriesObserver = null;
        }
        duofixStoriesObservedRoot = null;
        if (duofixStoriesHeartbeat) {
            clearInterval(duofixStoriesHeartbeat);
            duofixStoriesHeartbeat = null;
        }
        duofixStoriesMaxAudioCount = 0;
        duofixStoriesMaxPhraseCount = 0;
    }

    function ensureStoriesObserver(storiesMain) {
        if (!storiesMain) return;
        if (duofixStoriesObserver && duofixStoriesObservedRoot === storiesMain) return;

        if (duofixStoriesObserver) {
            duofixStoriesObserver.disconnect();
        }

        duofixStoriesObserver = new MutationObserver(function() {
            clearTimeout(duofixStoriesObserverTimer);
            duofixStoriesObserverTimer = setTimeout(function() {
                fixStoriesSceneAccess();
            }, 120);
        });

        duofixStoriesObserver.observe(storiesMain, { childList: true, subtree: true });
        duofixStoriesObservedRoot = storiesMain;
    }

    function ensureStoriesHeartbeat() {
        if (duofixStoriesHeartbeat) return;
        duofixStoriesHeartbeat = setInterval(function() {
            if (!document.querySelector('._2KqOG._2CoFd')) {
                clearInterval(duofixStoriesHeartbeat);
                duofixStoriesHeartbeat = null;
                return;
            }
            fixStoriesSceneAccess();
        }, 400);
    }

    function getDirectChildUnderAncestor(node, ancestor) {
        var current = node;
        while (current && current.parentElement && current.parentElement !== ancestor) {
            current = current.parentElement;
        }
        return current && current.parentElement === ancestor ? current : null;
    }

    function findCommonAncestor(a, b) {
        var current = a;
        while (current) {
            if (current.contains(b)) return current;
            current = current.parentElement;
        }
        return null;
    }

    function replaceNodeTag(node, newTagName) {
        if (!node || !node.parentNode) return node;
        var newNode = document.createElement(newTagName);
        for (var i = 0; i < node.attributes.length; i++) {
            var attr = node.attributes[i];
            newNode.setAttribute(attr.name, attr.value);
        }
        while (node.firstChild) {
            newNode.appendChild(node.firstChild);
        }
        node.parentNode.replaceChild(newNode, node);
        return newNode;
    }

    function fixStoriesMatchPairsTable() {
        // Stories "Combine os pares": duas listas (<ul>) lado a lado.
        // Estratégia: criar uma <table> oculta com proxy buttons que encaminham
        // cliques para os botões reais. As listas originais ficam com aria-hidden.
        // Abordagem idêntica à solução de fixMatchChallenge para lições.
        var storiesBlocks = Array.from(storiesMain.querySelectorAll('[data-test="stories-element"]'));

        storiesBlocks.forEach(function(block) {
            var lists = Array.from(block.querySelectorAll('ul._2j-c3'));
            if (lists.length < 2) return;

            function getButtonsByLang(list, lang) {
                return Array.from(list.querySelectorAll('button[data-test$="-challenge-tap-token"][lang="' + lang + '"]'));
            }

            var ptList = null;
            var enList = null;
            lists.forEach(function(list) {
                if (!ptList && getButtonsByLang(list, 'pt').length) { ptList = list; return; }
                if (!enList && getButtonsByLang(list, 'en').length)  { enList = list; }
            });
            if (!ptList || !enList || ptList === enList) return;

            var ptBtns = getButtonsByLang(ptList, 'pt');
            var enBtns = getButtonsByLang(enList, 'en');
            if (!ptBtns.length || ptBtns.length !== enBtns.length) return;

            // Oculta as listas visuais do leitor de tela
            ptList.setAttribute('aria-hidden', 'true');
            enList.setAttribute('aria-hidden', 'true');

            // Se a tabela oculta já existe, sincroniza o estado dos proxies e sai
            var existingTable = block.querySelector('table[data-duofix-stories-match-table]');
            if (existingTable) {
                var proxyBtns = Array.from(existingTable.querySelectorAll('button[data-duofix-match-proxy]'));
                ptBtns.concat(enBtns).forEach(function(real, i) {
                    if (!proxyBtns[i]) return;
                    if (real.getAttribute('aria-disabled') === 'true') {
                        proxyBtns[i].setAttribute('aria-disabled', 'true');
                        proxyBtns[i].setAttribute('tabindex', '-1');
                    } else {
                        proxyBtns[i].removeAttribute('aria-disabled');
                        proxyBtns[i].removeAttribute('tabindex');
                    }
                });
                return;
            }

            // Cria tabela oculta real
            var table = document.createElement('table');
            table.className = 'sr-only-custom';
            table.setAttribute('data-duofix-stories-match-table', 'true');

            ptBtns.forEach(function(ptBtn, index) {
                var enBtn = enBtns[index];
                if (!enBtn) return;

                var ptText = ((ptBtn.querySelector('[data-test="challenge-tap-token-text"]') || ptBtn).textContent || '').trim();
                var enText = ((enBtn.querySelector('[data-test="challenge-tap-token-text"]') || enBtn).textContent || '').trim();

                var tr = document.createElement('tr');

                [[ptBtn, ptText], [enBtn, enText]].forEach(function(pair) {
                    var realBtn = pair[0];
                    var text    = pair[1];
                    var td      = document.createElement('td');
                    var proxy   = document.createElement('button');
                    proxy.type = 'button';
                    proxy.textContent = text;
                    proxy.setAttribute('data-duofix-match-proxy', 'true');
                    (function(target) {
                        proxy.addEventListener('click', function() { target.click(); });
                    })(realBtn);
                    td.appendChild(proxy);
                    tr.appendChild(td);
                });

                table.appendChild(tr);
            });

            // Insere tabela antes das listas visuais
            var listsParent = ptList.parentNode;
            if (listsParent) {
                listsParent.insertBefore(table, ptList);
            }
        });
    }

    function processarPalavras(container) {
        // Spans com classe livSL são lacunas do exercício listen-build — nunca devem ser botões.
        var spans = container.querySelectorAll('._15RU4.tcFQd span._3mgvn:not(.livSL)');

        function getWordButtonsInContainer() {
            return Array.from(container.querySelectorAll('span._3mgvn[data-duofix-stories-word="true"][role="button"]:not(.livSL)'));
        }

        // Limpa estado legado de versões anteriores (proxy + ocultação de palavras visuais).
        container.querySelectorAll('[data-duofix-stories-word-proxy]').forEach(function(proxy) {
            if (proxy.parentNode) proxy.parentNode.removeChild(proxy);
        });
        container.querySelectorAll('[data-duofix-hide-visual-words="true"]').forEach(function(group) {
            group.removeAttribute('aria-hidden');
            group.removeAttribute('data-duofix-hide-visual-words');
        });
        container.querySelectorAll('span._3mgvn[data-duofix-hide-visual-word="true"]').forEach(function(span) {
            span.removeAttribute('aria-hidden');
            span.removeAttribute('data-duofix-hide-visual-word');
        });

        function ensureScreenReaderWordProxy() {
            // Proxy SR-only removido: mantém somente um conjunto de acordions (os visuais).
            return;
        }

        spans.forEach(function(span) {
            if (span.getAttribute('data-duofix-stories-word') === 'true') return;

            var text = (span.textContent || '').trim();
            if (!text || /^[.,!?;:]+$/.test(text)) return;

            var phraseGroup = span.closest('._15RU4.tcFQd') || span.closest('._15RU4');
            span.setAttribute('role', 'button');
            span.setAttribute('tabindex', '0');
            span.setAttribute('aria-expanded', 'false');
            span.setAttribute('aria-label', text);
            span.setAttribute('title', text);
            span.classList.add('duofix-word-btn');
            span.setAttribute('data-duofix-stories-word', 'true');

            span.addEventListener('click', function() {
                if (phraseGroup) {
                    if (typeof phraseGroup.click === 'function') {
                        phraseGroup.click();
                    }
                    phraseGroup.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, view: window }));
                    phraseGroup.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
                    phraseGroup.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, cancelable: true, view: window }));
                    phraseGroup.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
                    phraseGroup.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                }

                setTimeout(function() {
                    var current = span.getAttribute('aria-expanded') === 'true';
                    span.setAttribute('aria-expanded', current ? 'false' : 'true');
                }, 0);
            });

            span.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    span.click();
                    return;
                }

                if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
                    var words = getWordButtonsInContainer();
                    if (!words.length) return;

                    var currentIndex = words.indexOf(span);
                    if (currentIndex < 0) return;

                    var nextIndex = currentIndex;
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                        nextIndex = Math.min(words.length - 1, currentIndex + 1);
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                        nextIndex = Math.max(0, currentIndex - 1);
                    } else if (e.key === 'Home') {
                        nextIndex = 0;
                    } else if (e.key === 'End') {
                        nextIndex = words.length - 1;
                    }

                    if (nextIndex !== currentIndex && words[nextIndex]) {
                        e.preventDefault();
                        words[nextIndex].focus();
                    }
                }
            });
        });

        ensureScreenReaderWordProxy();
    }

    function ensureStoriesWordControlsHaveName() {
        document.querySelectorAll('[data-test="stories-element"] button._3mgvn[aria-expanded], [data-test="stories-element"] span._3mgvn[data-duofix-stories-word="true"]').forEach(function(el) {
            var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!text || /^[.,!?;:]+$/.test(text)) {
                var phrase = el.closest('._15RU4.phrase, .phrase');
                var phraseText = phrase ? (phrase.textContent || '').replace(/\s+/g, ' ').trim() : '';
                text = phraseText || 'Mostrar tradução da palavra';
            }
            if (!el.getAttribute('aria-label')) {
                el.setAttribute('aria-label', text);
            }
            el.removeAttribute('title');
        });
    }

    function ensureStoriesSingleMainLandmark(root) {
        if (!root) return;

        root.setAttribute('role', 'main');
        if (!root.getAttribute('aria-label')) {
            root.setAttribute('aria-label', 'História');
        }

        document.querySelectorAll('[data-test="stories-element"]').forEach(function(bloco) {
            bloco.removeAttribute('role');
            bloco.removeAttribute('aria-label');
        });
    }

    var storiesMain = pickActiveStoriesMain();
    var header = document.querySelector('._15ch1');
    var mainWrapper = document.querySelector('.kbjat');
    if (!storiesMain || !header || !mainWrapper) {
        if (!storiesMain) {
            stopStoriesRuntimeWatchers();
        }
        return;
    }

    ensureStoriesObserver(storiesMain);
    ensureStoriesHeartbeat();

    if (!storiesMain.hasAttribute('data-duofix-stories-burst')) {
        storiesMain.setAttribute('data-duofix-stories-burst', 'true');
        setTimeout(fixStoriesSceneAccess, 120);
        setTimeout(fixStoriesSceneAccess, 450);
        setTimeout(fixStoriesSceneAccess, 1000);
    }

    // Ordem de leitura: header antes do conteudo da historia.
    var commonAncestor = findCommonAncestor(mainWrapper, header);
    if (commonAncestor) {
        var contentBranch = getDirectChildUnderAncestor(mainWrapper, commonAncestor);
        var headerBranch = getDirectChildUnderAncestor(header, commonAncestor);
        if (contentBranch && headerBranch && contentBranch !== headerBranch) {
            var headerAfterContent = !!(contentBranch.compareDocumentPosition(headerBranch) & Node.DOCUMENT_POSITION_FOLLOWING);
            if (headerAfterContent) {
                commonAncestor.insertBefore(headerBranch, contentBranch);
            }
        }
    }

    if (commonAncestor && commonAncestor !== mainWrapper) {
        commonAncestor.removeAttribute('role');
        commonAncestor.removeAttribute('aria-label');
    }

    ensureStoriesSingleMainLandmark(mainWrapper || storiesMain);
    storiesMain.removeAttribute('role');
    storiesMain.removeAttribute('aria-label');
    storiesMain.setAttribute('data-duofix-stories-roots', String(document.querySelectorAll('._2KqOG._2CoFd').length));
    if (!storiesMain.id) storiesMain.id = 'duofix-stories-main';

    if (header.tagName !== 'HEADER') {
        header = replaceNodeTag(header, 'header');
    }
    header.removeAttribute('aria-label');

    var headerInner = header.querySelector('.mAxZF');
    if (headerInner) {
        headerInner.removeAttribute('role');
        headerInner.removeAttribute('aria-label');
    }

    var footer = document.querySelector('._2i9lj');
    if (footer) {
        if (footer.tagName !== 'FOOTER') {
            footer = replaceNodeTag(footer, 'footer');
        }
        footer.removeAttribute('aria-label');

        var continueBtn = document.querySelector('[data-test="stories-player-continue"]');
        if (continueBtn && !footer.contains(continueBtn)) {
            footer.appendChild(continueBtn.closest('._3TJzR') || continueBtn);
        }
        if (continueBtn && !continueBtn.hasAttribute('data-duofix-stories-continue')) {
            continueBtn.setAttribute('data-duofix-stories-continue', 'true');
            continueBtn.addEventListener('click', function() {
                // Reprocessa apos o React montar o proximo trecho.
                setTimeout(function() {
                    fixStoriesSceneAccess();
                }, 350);
            });
        }
    }

    document.querySelectorAll('div[data-test="audio-button"]:not([data-duofix-audio-key])').forEach(function(btn) {
        btn.setAttribute('role', 'button');
        if (!btn.getAttribute('tabindex')) btn.setAttribute('tabindex', '0');
        btn.setAttribute('data-duofix-audio-key', 'true');
        btn.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                btn.click();
            }
        });
    });

    document.querySelectorAll('[data-test="close-button-stories"]:not([data-duofix-close-key])').forEach(function(closeBtn) {
        closeBtn.setAttribute('role', 'button');
        closeBtn.setAttribute('tabindex', '0');
        closeBtn.setAttribute('aria-label', 'Sair da história');
        closeBtn.setAttribute('data-duofix-close-key', 'true');
        closeBtn.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                closeBtn.click();
            }
        });
    });

    document.querySelectorAll('img._3w1kx, img.D5OH1, img._2_kaV._1SWVd').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
    });

    // Imagens decorativas no bloco colapsado (botão Mostrar): waveform e avatar.
    document.querySelectorAll('[data-test="stories-element"] ._3JqPO ._213-r').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
    });

    // Auto-expande blocos colapsados com botão "Mostrar" (._396PT._1EOaH._1AgKJ).
    // Clica programaticamente para que o React revele a frase antes do processamento a11y.
    // A extensão nunca deve exigir que o usuário clique "Mostrar" manualmente.
    var mostrarBtns = document.querySelectorAll('[data-test="stories-element"] button._396PT._1EOaH._1AgKJ');
    if (mostrarBtns.length) {
        mostrarBtns.forEach(function(btn) {
            btn.click();
        });
        // Aguarda o React re-renderizar (observer + heartbeat reprocessam depois).
        return;
    }

    try {
    var ordinais = [
        'Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta', 'Sexta', 'Sétima',
        'Oitava', 'Nona', 'Décima', 'Décima primeira', 'Décima segunda',
        'Décima terceira', 'Décima quarta', 'Décima quinta'
    ];

    var blocos = Array.from(storiesMain.querySelectorAll('[data-test="stories-element"]'));
    var blocosComAudio = [];
    storiesMain.setAttribute('data-duofix-stories-version', 'v13');

    blocos.forEach(function(bloco) {
        var container = bloco.querySelector('._3PKsI');
        var phraseElement = bloco.querySelector('.phrase, ._15RU4.phrase');
        var btnAudioOriginal = bloco.querySelector('[data-test="audio-button"]');

        // Titulo inicial.
        if (bloco.classList.contains('_2P_ck')) {
            var titleText = '';
            bloco.querySelectorAll('._3mgvn').forEach(function(token) {
                titleText += token.textContent;
            });
            titleText = titleText.replace(/\s+/g, ' ').trim();

            if (titleText && container && !bloco.querySelector('h1.sr-only-custom')) {
                var h1 = document.createElement('h1');
                h1.className = 'sr-only-custom';
                h1.textContent = titleText;
                container.insertBefore(h1, container.firstChild);
            }

            bloco.querySelectorAll('._15RU4').forEach(function(group) {
                group.setAttribute('aria-hidden', 'true');
            });
            return;
        }

        // Separadores visuais.
        if (bloco.classList.contains('_9lM5k')) return;

        // Bloco de pergunta/instrução sem áudio → h3 semântico.
        if (!btnAudioOriginal && phraseElement && phraseElement.parentNode && !bloco.querySelector('h3.duofix-stories-h3')) {
            var h3 = document.createElement('h3');
            h3.className = phraseElement.className + ' duofix-stories-h3';
            h3.textContent = phraseElement.textContent.replace(/\s+/g, ' ').trim();
            phraseElement.parentNode.replaceChild(h3, phraseElement);
        }
    });

    // Reforça globalmente para blocos sem áudio que ficam fora do root ativo.
    document.querySelectorAll('[data-test="stories-element"]').forEach(function(blocoGlobal) {
        if (blocoGlobal.classList.contains('_9lM5k') || blocoGlobal.classList.contains('_2P_ck')) return;
        if (blocoGlobal.querySelector('[data-test="audio-button"]')) return;
        if (blocoGlobal.querySelector('h3.duofix-stories-h3')) return;
        var phraseGlobal = blocoGlobal.querySelector('.phrase, ._15RU4.phrase');
        if (!phraseGlobal || !phraseGlobal.parentNode) return;
        var h3Global = document.createElement('h3');
        h3Global.className = phraseGlobal.className + ' duofix-stories-h3';
        h3Global.textContent = phraseGlobal.textContent.replace(/\s+/g, ' ').trim();
        phraseGlobal.parentNode.replaceChild(h3Global, phraseGlobal);
    });

    // Coleta principal por root ativo + fallback global quando o root vier parcial.
    var scopedAudioButtons = Array.from(storiesMain.querySelectorAll('[data-test="stories-element"] [data-test="audio-button"]'));
    var globalAudioButtons = Array.from(document.querySelectorAll('[data-test="stories-element"] [data-test="audio-button"]'));
    var audioButtons = scopedAudioButtons;

    if (globalAudioButtons.length > scopedAudioButtons.length) {
        audioButtons = globalAudioButtons;
    }

    var blocosVistos = new Set();

    audioButtons.forEach(function(audioBtn) {
        var bloco = audioBtn.closest('[data-test="stories-element"]');
        if (!bloco || blocosVistos.has(bloco)) return;
        if (bloco.classList.contains('_9lM5k')) return;

        var isTitleBlock = bloco.classList.contains('_2P_ck') || !!bloco.querySelector('h1.sr-only-custom, h1');
        if (isTitleBlock) return;

        var container = audioBtn.closest('._3PKsI') || bloco.querySelector('._3PKsI');
        if (!container) return;

        processarPalavras(container);

        var firstPhrase = container.querySelector('._15RU4.phrase, ._15RU4, .phrase');
        if (!firstPhrase) return;

        blocosVistos.add(bloco);
        blocosComAudio.push({
            bloco: bloco,
            container: container,
            phraseElement: firstPhrase,
            audio: audioBtn
        });

        bloco.setAttribute('data-a11y-aplicado', 'true');
    });

    // Numeracao e botoes SR aplicados de forma deterministica a cada ciclo.
    blocosComAudio.forEach(function(item, idx) {
        var literal = ordinais[idx] || ((idx + 1) + 'ª');
        var rotuloFrase = literal + ' frase';

        item.audio.setAttribute('aria-hidden', 'true');
        item.audio.setAttribute('tabindex', '-1');

        var h2 = item.bloco.querySelector('h2.sr-only-custom-h2');
        if (!h2) {
            h2 = document.createElement('h2');
            h2.className = 'sr-only-custom sr-only-custom-h2';
            item.container.insertBefore(h2, item.phraseElement);
        }
        h2.textContent = rotuloFrase;

        var btnSROnly = item.bloco.querySelector('button.sr-only-custom-audio');
        if (!btnSROnly) {
            btnSROnly = document.createElement('button');
            btnSROnly.type = 'button';
            btnSROnly.className = 'sr-only-custom sr-only-custom-audio';
            item.container.insertBefore(btnSROnly, item.phraseElement);
            (function(audioRef, btnRef) {
                btnRef.addEventListener('click', function() {
                    audioRef.click();
                });
            })(item.audio, btnSROnly);
        }
        btnSROnly.setAttribute('aria-label', 'Reproduzir ' + rotuloFrase.toLowerCase());

        var wordProxy = item.container.querySelector('[data-duofix-stories-word-proxy]');
        if (wordProxy) {
            item.container.insertBefore(wordProxy, item.phraseElement);
        }
    });

    // Fluxo "Forme a frase que você ouvir":
    // A detecção usa o bloco _9lM5k com word-bank como âncora.
    // O bloco de áudio IMEDIATAMENTE ANTERIOR a esse word-bank é a frase listen-build.
    // Nele: h3 de instrução + texto legível da frase (via spans livSL) são injetados;
    // os spans livSL são ocultos do leitor de tela e suas marcações de botão removidas.

    var activeListenAudioBlock = null;

    function buildReadableSentenceFromLivSL(phraseEl) {
        var result = '';
        phraseEl.querySelectorAll('span._3mgvn').forEach(function(token) {
            var txt = (token.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt) return;
            var isPunctuation = /^[.,!?;:]+$/.test(txt);
            if (!result) {
                result = txt;
            } else if (isPunctuation) {
                result += txt;
            } else {
                result += ' ' + txt;
            }
        });
        return result.replace(/\s+/g, ' ').trim();
    }

    function findPrevAudioStoriesBlock(fromBlock) {
        var prev = fromBlock ? fromBlock.previousElementSibling : null;
        while (prev) {
            if (prev.getAttribute && prev.getAttribute('data-test') === 'stories-element'
                && prev.querySelector('[data-test="audio-button"]')
                && !prev.classList.contains('_9lM5k')) {
                return prev;
            }
            prev = prev.previousElementSibling;
        }
        return null;
    }

    // Limpa spans livSL que ficaram marcados como botões de iterações anteriores.
    document.querySelectorAll('[data-test="stories-element"] span._3mgvn.livSL').forEach(function(livSpan) {
        livSpan.removeAttribute('role');
        livSpan.removeAttribute('tabindex');
        livSpan.removeAttribute('aria-expanded');
        livSpan.removeAttribute('aria-label');
        livSpan.removeAttribute('title');
        livSpan.removeAttribute('data-duofix-stories-word');
        livSpan.classList.remove('duofix-word-btn');
    });

    // Encontra blocos word-bank ativos (_9lM5k com [data-test="word-bank"] dentro).
    document.querySelectorAll('[data-test="stories-element"]._9lM5k').forEach(function(wbBlock) {
        if (!wbBlock.querySelector('[data-test="word-bank"]')) return;

        var audioBlock = findPrevAudioStoriesBlock(wbBlock);
        if (!audioBlock) return;

        activeListenAudioBlock = audioBlock;

        var audioContainer = audioBlock.querySelector('._3PKsI') || audioBlock;

        // A frase listen-build é o div com spans livSL (pode não ter tcFQd).
        var phraseInAudio = audioContainer.querySelector('._15RU4.phrase, ._15RU4, .phrase');
        if (!phraseInAudio) return;

        // Remove proxy de palavras para livSL (não deve existir).
        var proxyWords = audioBlock.querySelector('[data-duofix-stories-word-proxy]');
        if (proxyWords && proxyWords.parentNode) {
            proxyWords.parentNode.removeChild(proxyWords);
        }

        // Oculta a frase de lacunas do leitor de tela.
        phraseInAudio.setAttribute('aria-hidden', 'true');
        phraseInAudio.setAttribute('data-duofix-stories-listen-phrase-hidden', 'true');

        // Injeta h3 de instrução se ainda não existir no bloco correto.
        var h3Prompt = audioBlock.querySelector('h3[data-duofix-stories-listen-h3]');
        if (!h3Prompt) {
            h3Prompt = document.createElement('h3');
            h3Prompt.className = 'duofix-stories-h3 sr-only-custom';
            h3Prompt.setAttribute('data-duofix-stories-listen-h3', 'true');
            h3Prompt.textContent = 'Forme a frase que você ouvir:';
        } else {
            // Garante que esteja no bloco correto (não em outro bloco).
            if (h3Prompt.closest('[data-test="stories-element"]') !== audioBlock) {
                h3Prompt.parentNode && h3Prompt.parentNode.removeChild(h3Prompt);
                h3Prompt = document.createElement('h3');
                h3Prompt.className = 'duofix-stories-h3 sr-only-custom';
                h3Prompt.setAttribute('data-duofix-stories-listen-h3', 'true');
                h3Prompt.textContent = 'Forme a frase que você ouvir:';
            }
        }

        var srAudioBtn = audioBlock.querySelector('button.sr-only-custom-audio');
        if (srAudioBtn && srAudioBtn.parentNode && h3Prompt.parentNode !== audioContainer) {
            srAudioBtn.parentNode.insertBefore(h3Prompt, srAudioBtn.nextSibling);
        } else if (!h3Prompt.parentNode) {
            audioContainer.insertBefore(h3Prompt, phraseInAudio);
        }

        // Injeta span com texto legível da frase.
        var srSentence = audioBlock.querySelector('span[data-duofix-stories-listen-sentence]');
        var readableSentence = buildReadableSentenceFromLivSL(phraseInAudio);
        if (!srSentence) {
            srSentence = document.createElement('span');
            srSentence.className = 'sr-only-custom';
            srSentence.setAttribute('data-duofix-stories-listen-sentence', 'true');
            h3Prompt.parentNode.insertBefore(srSentence, h3Prompt.nextSibling);
        }
        if (readableSentence) {
            srSentence.textContent = readableSentence;
        }
    });

    // Remove apenas o h3 do listen-build (marcado com data-duofix-stories-listen-h3) de blocos
    // que não sejam o listen-build ativo. Os h3 de perguntas (sem esse atributo) nunca são removidos.
    document.querySelectorAll('[data-test="stories-element"] h3[data-duofix-stories-listen-h3]').forEach(function(h3) {
        var ownerBlock = h3.closest('[data-test="stories-element"]');
        if (ownerBlock && ownerBlock !== activeListenAudioBlock) {
            h3.parentNode && h3.parentNode.removeChild(h3);
        }
    });
    document.querySelectorAll('[data-test="stories-element"] span[data-duofix-stories-listen-sentence]').forEach(function(sr) {
        var ownerBlock = sr.closest('[data-test="stories-element"]');
        if (ownerBlock && ownerBlock !== activeListenAudioBlock) {
            sr.parentNode && sr.parentNode.removeChild(sr);
        }
    });
    document.querySelectorAll('[data-duofix-stories-listen-phrase-hidden]').forEach(function(phrase) {
        var ownerBlock = phrase.closest('[data-test="stories-element"]');
        if (activeListenAudioBlock && ownerBlock === activeListenAudioBlock) return;
        phrase.removeAttribute('aria-hidden');
        phrase.removeAttribute('data-duofix-stories-listen-phrase-hidden');
    });

    // Restaura separadores ocultos anteriores e re-oculta o que precede o listen-build ativo.
    // Evita duplicação: o h3 do separador _1GiUj seria idêntico ao h3 injetado no listen-build.
    document.querySelectorAll('[data-test="stories-element"] h3[data-duofix-sep-h3-hidden]').forEach(function(h3) {
        h3.removeAttribute('aria-hidden');
        h3.removeAttribute('data-duofix-sep-h3-hidden');
    });
    if (activeListenAudioBlock) {
        var prevEl = activeListenAudioBlock.previousElementSibling;
        while (prevEl) {
            if (prevEl.getAttribute('data-test') === 'stories-element') {
                if (prevEl.classList.contains('_1GiUj')) {
                    var sepH3 = prevEl.querySelector('h3.duofix-stories-h3:not([data-duofix-stories-listen-h3])');
                    if (sepH3) {
                        sepH3.setAttribute('aria-hidden', 'true');
                        sepH3.setAttribute('data-duofix-sep-h3-hidden', 'true');
                    }
                } else if (prevEl.querySelector('[data-test="audio-button"]')) {
                    break;
                }
            }
            prevEl = prevEl.previousElementSibling;
        }
    }

    // Corrige ordem de leitura para separadores "Escolha as palavras que faltam:"
    // (_1GiUj sem _2kvKi): no DOM aparecem ANTES da frase testada, mas visualmente
    // ficam DEPOIS. Oculta o h3 no separador e re-injeta após as palavras da frase.
    document.querySelectorAll('[data-test="stories-element"] h3[data-duofix-escolha-h3-injected]').forEach(function(h3) {
        h3.parentNode && h3.parentNode.removeChild(h3);
    });
    document.querySelectorAll('[data-test="stories-element"] h3[data-duofix-escolha-h3-hidden]').forEach(function(h3) {
        h3.removeAttribute('aria-hidden');
        h3.removeAttribute('data-duofix-escolha-h3-hidden');
    });
    document.querySelectorAll('[data-test="stories-element"]._1GiUj:not(._2kvKi)').forEach(function(sepBlock) {
        var sepH3 = sepBlock.querySelector('h3.duofix-stories-h3');
        if (!sepH3) return;
        // Encontra o próximo irmão stories-element com áudio (a frase associada).
        var nextEl = sepBlock.nextElementSibling;
        while (nextEl) {
            if (nextEl.getAttribute && nextEl.getAttribute('data-test') === 'stories-element') {
                if (nextEl.querySelector('[data-test="audio-button"]')) break;
            }
            nextEl = nextEl.nextElementSibling;
        }
        if (!nextEl) return;
        // Bloco de listen-build: o h3 já foi injetado antes da frase pela lógica
        // de listen-build. Não injeta cópia no final para evitar duplicata.
        if (nextEl.querySelector('h3[data-duofix-stories-listen-h3]')) return;
        // Oculta o h3 no separador (evita leitura antecipada pelo leitor de tela).
        sepH3.setAttribute('aria-hidden', 'true');
        sepH3.setAttribute('data-duofix-escolha-h3-hidden', 'true');
        // Injeta cópia SR-only no final do container da frase.
        var phraseContainer = nextEl.querySelector('._3PKsI') || nextEl;
        var h3Clone = document.createElement('h3');
        h3Clone.className = 'duofix-stories-h3 sr-only-custom';
        h3Clone.setAttribute('data-duofix-escolha-h3-injected', 'true');
        h3Clone.textContent = sepH3.textContent.replace(/\s+/g, ' ').trim();
        phraseContainer.appendChild(h3Clone);
    });

    var audioCountNow = audioButtons.length;
    var phraseCountNow = storiesMain.querySelectorAll('h2.sr-only-custom-h2').length;

    duofixStoriesMaxAudioCount = Math.max(duofixStoriesMaxAudioCount, audioCountNow);
    duofixStoriesMaxPhraseCount = Math.max(duofixStoriesMaxPhraseCount, phraseCountNow);

    storiesMain.setAttribute('data-duofix-audio-count', String(duofixStoriesMaxAudioCount));
    storiesMain.setAttribute('data-duofix-phrase-count', String(duofixStoriesMaxPhraseCount));
    storiesMain.setAttribute('data-duofix-audio-count-scoped', String(scopedAudioButtons.length));
    storiesMain.setAttribute('data-duofix-audio-count-global', String(globalAudioButtons.length));
    storiesMain.setAttribute('data-duofix-audio-count-used', String(audioButtons.length));
    storiesMain.setAttribute('data-duofix-stories-tick', String(Date.now()));
    storiesMain.removeAttribute('data-duofix-stories-error');

    // Feedback de Stories: heading do rodapé deve ser h4 e ser anunciado ao aparecer.
    var storiesFeedbackHeading = document.querySelector('._31NvA h4, ._31NvA h2');
    if (storiesFeedbackHeading && storiesFeedbackHeading.tagName === 'H2' && storiesFeedbackHeading.parentNode) {
        var storiesH4 = document.createElement('h4');
        storiesH4.className = storiesFeedbackHeading.className;
        storiesH4.textContent = storiesFeedbackHeading.textContent;
        Array.from(storiesFeedbackHeading.attributes).forEach(function(attr) {
            if (attr.name === 'class') return;
            storiesH4.setAttribute(attr.name, attr.value);
        });
        storiesFeedbackHeading.parentNode.replaceChild(storiesH4, storiesFeedbackHeading);
        storiesFeedbackHeading = storiesH4;
    }

    if (storiesFeedbackHeading) {
        var feedbackText = (storiesFeedbackHeading.textContent || '').replace(/\s+/g, ' ').trim();
        if (feedbackText && feedbackText !== duofixLastStoriesFeedback) {
            duofixLastStoriesFeedback = feedbackText;
            announceToScreenReader(feedbackText);
        }
    } else {
        duofixLastStoriesFeedback = '';
    }

    // Choices em Stories: o radio visual precisa de label atrelado ao texto.
    document.querySelectorAll('button[data-test="stories-choice"]').forEach(function(choiceBtn) {
        var li = choiceBtn.closest('li');
        if (!li) return;
        var textNode = li.querySelector('._3altc .phrase');
        if (!textNode) {
            textNode = li.querySelector('._3altc');
        }
        if (!textNode) return;
        var choiceText = textNode.textContent.replace(/\s+/g, ' ').trim();
        if (!choiceText) return;
        choiceBtn.setAttribute('aria-label', choiceText);
        choiceBtn.removeAttribute('title');

        // Evita leitura duplicada (texto da opção + aria-label do botão).
        var textContainer = li.querySelector('._3altc');
        if (textContainer) {
            textContainer.setAttribute('aria-hidden', 'true');
        }
    });

    fixStoriesMatchPairsTable();

    ensureStoriesWordControlsHaveName();
    } catch (err) {
        storiesMain.setAttribute('data-duofix-stories-error', String((err && err.message) || err));
    }
}

// ─── registerStoriesExtractor ────────────────────────────────────────────────
//
// Cria um utilitário de extração textual das histórias para debug/manual.
// Pode ser chamado no console como window.extrairHistoria().
//
// Isso ajuda iniciantes a entender como o conteúdo está estruturado no DOM.
//
function registerStoriesExtractor() {
    // Utilitario de debug/manual: extrai a estrutura textual atual da historia.
    // Pode ser executado no console via window.extrairHistoria().
    if (typeof window.extrairHistoria === 'function') return;

    window.extrairHistoria = function() {
        var extracaoHtml = '';
        var blocos = document.querySelectorAll('[data-test="stories-element"]');

        blocos.forEach(function(bloco) {
            if (bloco.classList.contains('_2P_ck') || bloco.querySelector('h1')) {
                var titulo = bloco.innerText.trim();
                if (titulo) {
                    extracaoHtml += '<h1>' + titulo + '</h1>\n\n';
                }
                return;
            }

            var temAudio = bloco.querySelector('[data-test="audio-button"], .sr-only-custom-audio');
            var blocoClone = bloco.cloneNode(true);

            blocoClone.querySelectorAll('h2.sr-only-custom-h2').forEach(function(h2) {
                h2.remove();
            });

            if (temAudio) {
                blocoClone.querySelectorAll('button').forEach(function(btn) {
                    btn.remove();
                });
                var textoHistoria = blocoClone.innerText.trim();
                if (textoHistoria) {
                    extracaoHtml += '<p>' + textoHistoria + '</p>\n\n';
                }
            } else {
                var textoPergunta = blocoClone.innerText.trim().replace(/\n/g, ' - ');
                if (textoPergunta) {
                    extracaoHtml += '<h3>' + textoPergunta + '</h3>\n\n';
                }
            }
        });

        return extracaoHtml;
    };
}
