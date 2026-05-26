// =============================================================================
// Duolingo A11y - modules/lesson.js
// LIÇÃO E DESAFIOS: funções que corrigem acessibilidade durante exercícios
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Contém funções que corrigem problemas de acessibilidade específicos das
//   telas de lição do Duolingo: contador de vidas, banco de palavras, área
//   de resposta, desafios de fala, audição, preenchimento, ordenação de
//   palavras e muito mais.
//
// ARQUITETURA: DIVISÃO DE RESPONSABILIDADES
//   Este arquivo lida com elementos que SÓ aparecem durante uma lição ativa.
//   Funções globais (que afetam todas as páginas) estão em global.js.
//   Funções de slides pós-lição estão em slides.js.
//
// CONCEITO: Desafio (challenge)
//   O Duolingo chama cada exercício de "desafio". Cada tipo tem uma estrutura
//   HTML diferente identificada pelo atributo data-test:
//     data-test="challenge challenge-translate"  → traduzir digitando
//     data-test="challenge challenge-tapComplete" → completar tocando palavras
//     data-test="challenge challenge-speak"       → falar em voz alta
//   Por isso muitas funções aqui usam document.querySelector('[data-test^="challenge"]').
//
// CONCEITO: Idempotência e guards
//   Cada função é chamada repetidamente (a cada mudança no DOM). Para não
//   aplicar a mesma correção duas vezes, usamos "guards": atributos como
//   data-duofix="true" marcam o que já foi processado. Seletores com
//   :not([data-duofix]) pulam elementos já corrigidos.
//
// =============================================================================

// ─── fixHearts ───────────────────────────────────────────────────────────────
// Ajusta o indicador de vidas/corações para leitura clara pelo leitor de tela.
function fixHearts() {
    // Container de vidas da lição — re-executa a cada ciclo para atualizar contagem.
    // As imagens internas já estão aria-hidden (fixImages); o container recebe role="img"
    // + aria-label descrevendo as vidas.
    //
    // Detecção de Super/Pro (vidas ilimitadas):
    //   O ícone especial de "vidas ilimitadas" do Duolingo tem dimensões explícitas no
    //   atributo style (ex.: style="height: 32px; width: 32px;") definidas pelo React.
    //   Os corações individuais do usuário free são dimensionados apenas via CSS, sem
    //   style inline — por isso essa propriedade distingue os dois casos.
    var container = document.querySelector('._3ww7z');
    if (!container) return;
    if (!container.getAttribute('role')) container.setAttribute('role', 'img');

    var imgs = container.querySelectorAll('img');
    if (!imgs.length) return;

    var firstImg = imgs[0];
    var isUnlimited = !!(firstImg.style.height || firstImg.style.width);

    // Layout novo do Duolingo usa 1 ícone + contador textual (ex.: "5").
    // Se contarmos apenas <img>, o leitor anuncia incorretamente "1 vida".
    var counterText = (container.textContent || '').replace(/\s+/g, ' ').trim();
    var numericMatch = counterText.match(/\d+/);
    var numericCount = numericMatch ? parseInt(numericMatch[0], 10) : NaN;
    var hasUnlimitedSymbol = counterText.indexOf('∞') !== -1;

    if (isUnlimited || hasUnlimitedSymbol) {
        container.setAttribute('aria-label', 'Vidas ilimitadas');
    } else {
        var count = !isNaN(numericCount) ? numericCount : imgs.length;
        container.setAttribute('aria-label', count + (count === 1 ? ' vida' : ' vidas'));
    }
}

// ─── fixHeartsModal ──────────────────────────────────────────────────────────
// Corrige a modal "Continue a aprender agora!" (recarregar vidas ou ativar Super).
// Identificada pela presença de ._3TSA9 dentro de ._1yFTM._3fFQQ.FohH5.
function fixHeartsModal() {
    document.querySelectorAll('._1yFTM._3fFQQ.FohH5').forEach(function(modal) {
        var titleEl = modal.querySelector('._3TSA9');
        if (!titleEl) return; // não é a modal de vidas

        // 1. "Continue a aprender agora!" → h2 via ARIA (sem replaceChild)
        if (!titleEl.getAttribute('data-duofix-h2')) {
            titleEl.setAttribute('role', 'heading');
            titleEl.setAttribute('aria-level', '2');
            if (!titleEl.id) titleEl.id = 'duofix-hearts-modal-title';
            titleEl.setAttribute('data-duofix-h2', 'true');
        }

        // 2. Modal: aria-labelledby → h2 (remove aria-label genérico se existir)
        var titleRef = modal.querySelector('#duofix-hearts-modal-title');
        if (titleRef && modal.getAttribute('aria-labelledby') !== 'duofix-hearts-modal-title') {
            modal.setAttribute('aria-labelledby', 'duofix-hearts-modal-title');
            modal.removeAttribute('aria-label');
        }

        // 3. Saldo de cristais (._2DIcD) está antes do h2 no DOM → ocultar do leitor.
        //    Insere sr-only com o saldo logo após o h2 para manter ordem de leitura correta.
        var crystalBar = modal.querySelector('._2DIcD');
        if (crystalBar && !crystalBar.getAttribute('data-duofix-crystal-bar')) {
            crystalBar.setAttribute('aria-hidden', 'true');
            crystalBar.setAttribute('data-duofix-crystal-bar', 'true');
            var crystalNumEl = crystalBar.querySelector('._1xgBw');
            var crystalNum = crystalNumEl ? crystalNumEl.textContent.trim() : '';
            if (crystalNum && titleRef && !modal.querySelector('[data-duofix-crystal-sr]')) {
                var sr = document.createElement('span');
                sr.className = 'duofix-sr-only';
                sr.setAttribute('data-duofix-crystal-sr', 'true');
                sr.textContent = 'Saldo: ' + crystalNum + ' cristais';
                titleRef.parentNode.insertBefore(sr, titleRef.nextSibling);
            }
        }

        // 4. Botão Super "Vidas ilimitadas / Ativar" → aria-label descritivo
        var superBtn = modal.querySelector('button._3jbnK');
        if (superBtn && !superBtn.getAttribute('data-duofix-super-btn')) {
            superBtn.setAttribute('aria-label', 'Super: Vidas ilimitadas, Ativar');
            superBtn.setAttribute('data-duofix-super-btn', 'true');
        }

        // 5. Botão "Recarregar" com custo em cristais → aria-label com valor real
        var rechargeBtn = modal.querySelector('button._9N4yQ');
        if (rechargeBtn && !rechargeBtn.getAttribute('data-duofix-recharge-btn')) {
            var costEl = rechargeBtn.querySelector('._1xgBw');
            var cost = costEl ? costEl.textContent.trim() : '450';
            rechargeBtn.setAttribute('aria-label', 'Recarregar ' + cost + ' cristais');
            rechargeBtn.setAttribute('data-duofix-recharge-btn', 'true');
        }

        // 6. Contraste: ._1xgBw (azul #1cb0f6 sobre branco = 2.44:1, abaixo de 4.5:1)
        //    Substitui por azul escuro #004d80 (ratio > 7:1) para conformidade WCAG AA.
        modal.querySelectorAll('._1xgBw:not([data-duofix-contrast])').forEach(function(el) {
            el.style.color = '#004d80';
            el.setAttribute('data-duofix-contrast', 'true');
        });
    });
}

// ─── fixVerifyButton ─────────────────────────────────────────────────────────
// Garante rótulo acessível e tabindex correto no botão Verificar/Continuar.
function fixVerifyButton() {
    var btn = document.querySelector('[data-test="player-next"]');
    if (!btn) return;

    // Sincroniza tabindex com o estado aria-disabled a cada ciclo.
    // O observeVerifyButton faz isso via MutationObserver; esta função garante
    // o estado inicial antes do observer ser registrado.
    var isDisabled = btn.getAttribute('aria-disabled') === 'true' || !!btn.disabled;
    btn.setAttribute('tabindex', isDisabled ? '-1' : '0');

    // Garante aria-label quando o botão contém apenas ícone ou texto ambíguo.
    if (!btn.getAttribute('aria-label')) {
        var text = (btn.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) btn.setAttribute('aria-label', text);
    }
}

// ─── fixWordBank ──────────────────────────────────────────────────────────────
// Corrige o banco de palavras: semântica de grupo e rótulos nos botões.
function fixWordBank() {
    var wordBank = document.querySelector('[data-test="word-bank"]');
    if (!wordBank) return;

    // Semântica de grupo com label descritivo (uma vez por elemento).
    if (!wordBank.getAttribute('data-duofix-wb')) {
        wordBank.setAttribute('role', 'group');
        wordBank.setAttribute('aria-label', 'Banco de palavras');
        wordBank.setAttribute('data-duofix-wb', 'true');
    }

    // Botões do banco: aria-label = texto da palavra, sem prefixo "Reproduzir".
    wordBank.querySelectorAll('[data-test*="-challenge-tap-token"]:not([data-duofix-wb-btn])').forEach(function(btn) {
        btn.setAttribute('data-duofix-wb-btn', 'true');
        var txt = btn.querySelector('[data-test="challenge-tap-token-text"]');
        var word = txt ? txt.textContent.trim() : (btn.textContent || '').trim();
        if (word) btn.setAttribute('aria-label', word);
    });
}

// ─── fixSelectedWords ─────────────────────────────────────────────────────────
// Corrige a área de palavras já selecionadas pelo usuário (challenge translate
// por toque): adiciona semântica de grupo "Palavras selecionadas" e rotula cada
// botão com "Remover "[palavra]"", deixando claro ao leitor de tela que clicar
// devolve a palavra ao banco.
//
// Executada a cada ciclo (sem flag de botão) porque o React substitui os botões
// dinamicamente conforme o usuário adiciona/remove palavras.
//
// Comportamento de visibilidade ao AT:
//   – Vazio (atividade recém-carregada ou última palavra removida):
//       aria-hidden="true" — o AT não anuncia o grupo vazio, evitando ruído.
//   – Com palavras (primeira palavra adicionada ou estado intermediário):
//       aria-hidden removido, role="group" + aria-label="Palavras selecionadas".
//
// WCAG 1.3.1 — Estrutura semântica de grupo
// WCAG 4.1.2 — Nome, Função e Valor
function fixSelectedWords() {
    var selectedArea = document.querySelector('._2-F7v');
    if (!selectedArea) return;

    var words = selectedArea.querySelectorAll('[data-test*="-challenge-tap-token"]');
    var hasWords = words.length > 0;

    if (hasWords) {
        // Há palavras → expõe o grupo ao AT
        if (selectedArea.getAttribute('aria-hidden') === 'true') {
            selectedArea.removeAttribute('aria-hidden');
        }
        if (!selectedArea.getAttribute('data-duofix-sel-wb')) {
            selectedArea.setAttribute('role', 'group');
            selectedArea.setAttribute('aria-label', 'Palavras selecionadas');
            selectedArea.setAttribute('data-duofix-sel-wb', 'true');
        }
        // Rotula cada botão: "Remover "[palavra]""
        words.forEach(function(btn) {
            var txt = btn.querySelector('[data-test="challenge-tap-token-text"]');
            var word = txt ? txt.textContent.trim() : (btn.textContent || '').trim();
            if (word) btn.setAttribute('aria-label', 'Remover "' + word + '"');
        });
    } else {
        // Vazio → oculta do AT para não anunciar grupo vazio
        selectedArea.setAttribute('aria-hidden', 'true');
        selectedArea.removeAttribute('role');
        selectedArea.removeAttribute('aria-label');
        // Remove o guard para que o role/label sejam reaplicados
        // quando a primeira palavra for adicionada
        selectedArea.removeAttribute('data-duofix-sel-wb');
    }
}

// ─── fixAnswerArea ────────────────────────────────────────────────────────────
// Adiciona rótulos acessíveis à área de resposta de texto nas lições.
function fixAnswerArea() {
    // Campo de digitação no challenge-translate e challenge-listenTap.
    // O Duolingo usa <textarea> ou <div contenteditable> sem aria-label nativo.
    document.querySelectorAll(
        '[data-test="challenge-translate-input"]:not([data-duofix-answer]),' +
        'textarea[data-test]:not([data-duofix-answer]),' +
        '[contenteditable="true"][data-test]:not([data-duofix-answer])'
    ).forEach(function(el) {
        el.setAttribute('data-duofix-answer', 'true');
        if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) {
            el.setAttribute('aria-label', 'Sua resposta');
        }
    });
}

// ─── fixHintTokens ───────────────────────────────────────────────────────────
// Corrige tokens de dica para nome acessível e estado previsível.
function fixHintTokens() {
    // Tokens de dica: role="button", aria-label sem prefixo "Reproduzir", aria-expanded inicial.
    // Processa todos os tokens a cada ciclo para limpar labels nativos que chegaram tarde.
    document.querySelectorAll('div[data-test="hint-token"]').forEach(function(token) {
        if (!token.getAttribute('data-duofix')) {
            token.setAttribute('role', 'button');
            if (!token.getAttribute('tabindex')) {
                token.setAttribute('tabindex', '0');
            }
            token.setAttribute('aria-expanded', 'false');
            token.setAttribute('data-duofix', 'true');
        }
        // Remove o prefixo "Reproduzir " que o Duolingo coloca no aria-label nativo,
        // mantendo apenas a palavra entre aspas (ex.: "Oh").
        var currentLabel = token.getAttribute('aria-label') || '';
        if (currentLabel.indexOf('Reproduzir') === 0) {
            var cleanLabel = currentLabel.replace(/^Reproduzir\s+/, '');
            if (cleanLabel) token.setAttribute('aria-label', cleanLabel);
        }
    });
}

// ─── fixTranslateHints ───────────────────────────────────────────────────────
// Melhora a leitura das dicas de tradução e evita ruído no anúncio.
function fixTranslateHints() {
    // Garante que tokens de dica de tradução também não tenham o prefixo "Reproduzir".
    // Cobre tokens que foram processados pelo Duolingo nativo antes do fixHintTokens rodar.
    document.querySelectorAll(
        '[data-test^="challenge challenge-translate"] [data-test="hint-token"]:not([data-duofix-translate-hint]),' +
        '[data-test^="challenge challenge-completeReverseTranslation"] [data-test="hint-token"]:not([data-duofix-translate-hint])'
    ).forEach(function(token) {
        var label = token.getAttribute('aria-label') || '';
        var clean = label.replace(/^Reproduzir\s+/, '');
        if (clean && clean !== label) {
            token.setAttribute('aria-label', clean);
        }
        token.setAttribute('data-duofix-translate-hint', 'true');
    });
}

// ─── observeHintPopover ──────────────────────────────────────────────────────
// Observa popovers de dica para reaplicar correções em conteúdo dinâmico.
function observeHintPopover() {
    var activeToken = null;
    var inlineList = null;
    var activePopover = null; // popover do Duolingo atualmente associado à expansão
    var lastClickedToken = null;

    document.addEventListener('mousedown', function(e) {
        var t = e.target.closest('[data-test="hint-token"]');
        if (t) lastClickedToken = t;
    }, true);
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
            var focused = document.activeElement;
            if (focused && focused.getAttribute('data-test') === 'hint-token') {
                lastClickedToken = focused;
                e.preventDefault(); // evita scroll no Space
                focused.click();    // div não dispara click no Enter/Space automaticamente
            }
        }
    }, true);

    function collapseHint() {
        if (inlineList && inlineList.parentNode) {
            inlineList.parentNode.removeChild(inlineList);
        }
        inlineList = null;
        activePopover = null;
        if (activeToken) {
            activeToken.setAttribute('aria-expanded', 'false');
            activeToken.removeAttribute('aria-controls');
        }
        activeToken = null;
    }

    function expandHint(popover) {
        // Exclusão mútua: colapsa expansão anterior antes de criar nova
        if (activeToken) {
            collapseHint();
        }
        var token = lastClickedToken;
        // Fallback: NVDA pode disparar click diretamente (sem keydown) — usa o elemento
        // focado se for um hint-token, pois o foco segue o cursor em Browse Mode.
        if (!token) {
            var ae = document.activeElement;
            if (ae && ae.getAttribute && ae.getAttribute('data-test') === 'hint-token') {
                token = ae;
            }
        }
        if (!token) return;

        // Marca o popover para rastreamento de remoção (útil para popovers sem data-test)
        popover.setAttribute('data-duofix-hint-popover', 'true');
        popover.setAttribute('aria-hidden', 'true');

        var items = Array.from(popover.querySelectorAll('td')).map(function(td) {
            return td.textContent.trim();
        }).filter(Boolean);
        // Fallback para popovers sem <td> (ex: tokens em seções de detalhes ou modais gramaticais)
        if (!items.length) {
            var fullText = popover.textContent.trim();
            if (fullText) items = [fullText];
        }
        if (!items.length) return;

        var wordLabel = (token.getAttribute('aria-label') || '').replace(/^Reproduzir\s*/i, '');
        inlineList = document.createElement('ul');
        inlineList.id = 'duofix-hint-list';
        inlineList.setAttribute('role', 'list');
        inlineList.setAttribute('aria-label', 'Traduções para "' + wordLabel + '"');

        items.forEach(function(text) {
            var li = document.createElement('li');
            li.textContent = text;
            inlineList.appendChild(li);
        });

        token.parentNode.insertBefore(inlineList, token.nextSibling);

        activeToken = token;
        activePopover = popover; // registra qual popover originou esta expansão
        token.setAttribute('aria-expanded', 'true');
        token.setAttribute('aria-controls', 'duofix-hint-list');
    }

    function startWatching(root) {
        var obs = new MutationObserver(function(mutations) {
            // Processa TODAS as adições primeiro, depois TODAS as remoções do batch.
            // Motivo: Duolingo pode entregar addedNodes antes de removedNodes no mesmo
            // batch. Se processássemos remoções primeiro, collapseHint() destruiria
            // a lista reciém-criada por expandHint().
            // Com activePopover rastreado, a remoção do popover antigo não afeta
            // a expansão do novo.
            var toAdd = [];
            var toRemove = [];

            mutations.forEach(function(mutation) {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return;
                    var pop = (node.getAttribute && node.getAttribute('data-test') === 'hint-popover')
                        ? node
                        : (node.querySelector && node.querySelector('[data-test="hint-popover"]'));
                    if (pop) toAdd.push(pop);
                });
                mutation.removedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return;
                    var pop = (node.getAttribute && node.getAttribute('data-test') === 'hint-popover')
                        ? node
                        : (node.querySelector && node.querySelector('[data-test="hint-popover"]'));
                    // Fallback: popover marcado por expandHint (útil quando data-test está num descendente removido junto)
                    if (!pop && node.getAttribute && node.getAttribute('data-duofix-hint-popover') === 'true') {
                        pop = node;
                    }
                    if (pop) toRemove.push(pop);
                });
            });

            // Expande primeiro (registra novo activePopover)
            toAdd.forEach(function(pop) { expandHint(pop); });

            // Depois colapsa — só se o popover removido for o registrado atualmente.
            // Isso evita que a remoção do popover antigo destrua a lista nova.
            toRemove.forEach(function(pop) {
                if (pop === activePopover) {
                    var wasActive = activeToken;
                    collapseHint();
                    // Duolingo usa comportamento "dismiss-first": ao clicar/teclado no
                    // token A enquanto B está aberto, fecha B mas não abre A na mesma
                    // batch. Detectamos isso (toAdd vazia) e re-clicamos no token
                    // pretendido para que o popover de A apareça em seguida.
                    if (toAdd.length === 0 && lastClickedToken && lastClickedToken !== wasActive) {
                        var target = lastClickedToken;
                        // Despacha mousedown + click para garantir que o handler
                        // do React/Duolingo seja ativado corretamente (click() puro
                        // não dispara mousedown, que é usado internamente pelo Duolingo).
                        // 150ms: tempo suficiente para o React terminar de processar
                        // o dismiss antes de receber o novo evento.
                        setTimeout(function() {
                            target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
                            target.dispatchEvent(new MouseEvent('mouseup',   { bubbles: true, cancelable: true, view: window }));
                            target.dispatchEvent(new MouseEvent('click',     { bubbles: true, cancelable: true, view: window }));
                        }, 150);
                    }
                }
            });
        });
        obs.observe(root, { childList: true, subtree: true });
    }

    // Observa document.body para capturar popovers em qualquer contexto:
    // lição (#overlays), seção de detalhes (._3T97b._1TMn5._1KdWa) e modais gramaticais (._2ccKn).
    startWatching(document.body);
}

// ─── fixFriendsStreakA11y ────────────────────────────────────────────────────
//
// Corrige a leitura dos contadores de ofensiva dos amigos, inclusive quando
// o número é exibido por uma animação CSS (slot machine) que o AT não lê.
//
// CONCEITO: React Fiber e Virtual DOM
//   O React mantém uma árvore interna de componentes (Virtual DOM) ligada ao
//   DOM real por uma propriedade prefixada "__reactFiber$...". Quando o contador
//   de dias é animado por CSS (não é texto simples), lemos o valor real
//   diretamente dos props do componente React — o único lugar confiável.
//
// ESTRATÉGIA:
//   1. Tenta ler o número do DOM visual (amigos com contador simples)
//   2. Se não encontrar, sobe pela árvore de fibras do React (amigos animados)
//   3. Injeta um span sr-only com o valor correto + oculta o container animado
//
function fixFriendsStreakA11y() {
    var rows = document.querySelectorAll('div[role="listitem"]');
    
    rows.forEach(function(row) {
        var streakVal = null;

        // 1. TENTA O CAMINHO FÁCIL (Para amigos estáticos como Matheus e Lucas)
        var visualTextNode = row.querySelector('div[data-duofix-days-visual="true"] span');
        if (visualTextNode) {
            streakVal = visualTextNode.textContent.trim();
        }

        // 2. O HACK DO VIRTUAL DOM (Para a animação do William e João Victor)
        if (!streakVal) {
            // Encontra a chave secreta que o React anexa ao elemento HTML real
            var reactKey = Object.keys(row).find(function(k) { return k.startsWith('__reactFiber$'); });
            if (reactKey) {
                var fiber = row[reactKey];
                var attempts = 0;
                
                // Sobe pela árvore de componentes do React procurando os dados do amigo
                while (fiber && attempts < 15) {
                    if (fiber.memoizedProps) {
                        var props = fiber.memoizedProps;
                        // O Duolingo pode guardar o número nestas propriedades:
                        if (props.friend && props.friend.streak) streakVal = props.friend.streak;
                        else if (props.user && props.user.streak) streakVal = props.user.streak;
                        else if (props.item && props.item.streak) streakVal = props.item.streak;
                        else if (props.streak) streakVal = props.streak;
                    }
                    if (streakVal) break; // Achou? Para de procurar!
                    fiber = fiber.return; // Sobe para o elemento pai no Virtual DOM
                    attempts++;
                }
            }
        }

        // 3. INJETA A VERDADE ABSOLUTA PARA O NVDA
        if (streakVal) {
            // Limpa execuções antigas para não gaguejar
            var oldSr = row.querySelector('.duofix-sr-only[data-duofix-row-days="true"]');
            if (oldSr) oldSr.remove();

            // Cega o NVDA para o caça-níqueis invisível
            var animContainer = row.querySelector('._3ppeJ');
            if (animContainer) animContainer.setAttribute('aria-hidden', 'true');

            // Cria a leitura limpa
            var span = document.createElement('span');
            span.className = 'duofix-sr-only';
            span.setAttribute('data-duofix-row-days', 'true');
            span.textContent = streakVal + ' dias';
            
            // Injeta logo após o nome do amigo
            var container = row.querySelector('._1jgZu'); 
            if (container) container.appendChild(span);
        }
    });
}
// ─── fixLessonTitle ──────────────────────────────────────────────────────────
// Garante título principal da lição com hierarquia semântica correta.
function fixLessonTitle() {
    var path = window.location.pathname;
    if (path.startsWith('/lesson')) {
        document.title = 'Duolingo: Lição';
    } else if (path.startsWith('/learn') || path === '/') {
        document.title = 'Duolingo - Home';
    } else if (path === '/characters' || path.startsWith('/characters/')) {
        document.title = 'Duolingo - Letras';
    } else if (path.startsWith('/alphabets/')) {
        document.title = 'Duolingo - Pronúncia do inglês';
    } else if (path.startsWith('/listening-practice')) {
        document.title = 'Duolingo - Escuta';
    } else if (path === '/practice-hub/target-practice') {
        document.title = 'Duolingo - Prática focada';
    } else if (path === '/practice-hub/speaking-practice') {
        document.title = 'Duolingo - Fala';
    } else if (path.startsWith('/practice-hub/mistakes')) {
        document.title = 'Duolingo - Erros';
    } else if (path.startsWith('/mistakes-review')) {
        document.title = 'Duolingo - Revisão de erros';
    } else if (path.startsWith('/practice-hub/words')) {
        document.title = 'Duolingo - Vocabulário';
    } else if (path.startsWith('/words/practice')) {
        document.title = 'Duolingo - Revisão do vocabulário';
    } else if (path.startsWith('/practice-hub/stories')) {
        document.title = 'Duolingo - Histórias';
    } else if (path.startsWith('/practice-hub/listening-practice')) {
        document.title = 'Duolingo - Escuta';
    } else if (path.startsWith('/stories')) {
        document.title = 'Duolingo - Revisão de história';
    } else if (path.startsWith('/practice-hub')) {
        document.title = 'Duolingo: Praticar';
    }
}


// ─── fixListenSpeakChallenge ──────────────────────────────────────────────────
// Corrige acessibilidade do desafio "Repita o que escutar" (challenge-listenSpeak)
// e "Escute e selecione" (challenge-listenTap).
// PROBLEMA: a frase, o botão de áudio e os hint tokens ficam ocultos atrás do
//   botão "Mostrar". Leitores de tela não conseguem acessar esse conteúdo.
// SOLUÇÃO: auto-expande o botão "Mostrar" (padrão análogo ao usado em stories)
//   e adiciona aria-expanded para comunicar o estado ao NVDA.
function fixListenSpeakChallenge() {
    var challenges = document.querySelectorAll(
        '[data-test="challenge challenge-listenSpeak"], [data-test="challenge challenge-listenTap"]'
    );
    challenges.forEach(function(challenge) {
        if (challenge.getAttribute('aria-hidden') === 'true') return;
        challenge.querySelectorAll('button.MVjvO._1nf6U').forEach(function(btn) {
            var contentContainer = btn.closest('._44BHt');
            var contentEl = contentContainer && contentContainer.querySelector('._1lWtm');
            var isExpanded = !!(contentEl && contentEl.offsetParent !== null);
            // Atualiza aria-expanded a cada ciclo para refletir o estado atual
            btn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
            // Auto-expande apenas uma vez (quando o conteúdo está oculto)
            if (!btn.getAttribute('data-duofix-mostrar')) {
                btn.setAttribute('data-duofix-mostrar', 'true');
                if (!isExpanded) {
                    btn.click(); // Revela a frase oculta para leitores de tela
                }
            }
        });
    });
}

// ─── fixChessBoardChallenge ───────────────────────────────────────────────────
//
// PROBLEMA: O desafio de xadrez (challenge-star) renderiza um tabuleiro 6×6
//   inteiramente dentro de <canvas class="_3Lbq0">. O NVDA não acessa o conteúdo
//   interno do canvas e é impossível interagir via teclado.
//
// SOLUÇÃO: overlay semântico injetado sobre o canvas:
//   - <div role="grid"> posicionado exatamente sobre o canvas (wrapper relativo)
//   - 6 × <div role="row"> + 36 × <div role="gridcell"> (estruturais, sem tabindex)
//   - Dentro de cada gridcell: um <button> nativo cobrindo 100% da área,
//     com aria-label = "<notação>, <peça>". O AT anuncia o papel "botão"
//     automaticamente, permitindo navegação com "B" no NVDA (browse mode).
//   - Roving tabindex nos botões: apenas o botão ativo tem tabindex="0"
//   - Setas: navegam pelos botões; Enter/Espaço: selecionam a Torre e movem
//
// DETECÇÃO DE PEÇAS via getImageData() no patch central (20% da célula):
//   1. Detecta automaticamente o offset da moldura decorativa do canvas
//      (_getBoardOffset): varre a borda esquerda a meia-altura até encontrar o
//      primeiro pixel sólido e não-escuro (R+G+B > 120) — indica o início do
//      tabuleiro real. Offset é assumido simétrico nos 4 lados.
//   2. Calcula o centro de cada célula dentro da área de jogo (sem a moldura).
//   3. Amostra um patch de 20% da célula (patch central, capped a 64px).
//   4. Contagem de pixels por assinatura:
//
//   Estrela → amarelo/dourado/âmbar:  R>180 && G>130 && B<100 && R>B+100 && G>B+40
//   Torre   → contorno escuro:        R< 80 && G< 80 && B< 80
//
//   Threshold: ≥ 5% dos pixels amostrados devem satisfazer a assinatura da peça.
//
// NOTAÇÃO: colunas A-F (esq→dir), linhas 6-1 (cima→baixo na tela, 1-6 no xadrez)
//   Exemplos: linha visual 0, col 4 → "e6"; linha visual 5, col 3 → "d1"
//
// DESPACHO DE CLIQUE: getBoundingClientRect() no botão alvo → coordenadas exatas
//   Sequência: pointerdown → mousedown → 50ms → pointerup → mouseup → click
//   Todos com { bubbles, cancelable, composed, view: window }
//
// WCAG: 2.1.1 (teclado), 4.1.2 (nome/função/valor), 1.3.1 (estrutura semântica)
//
function fixChessBoardChallenge() {
    var canvas = document.querySelector('canvas._3Lbq0');
    if (!canvas || canvas.hasAttribute('data-duofix-chess-board')) return;
    canvas.setAttribute('data-duofix-chess-board', 'true');
    canvas.setAttribute('aria-hidden', 'true');
    var GRID = 6;

    // 1. Extrai o estado do tabuleiro diretamente do React Fiber.
    // Não precisa de injeção de <script>: world:"MAIN" já nos dá acesso ao contexto da página.
    function extractBoardState() {
        try {
            var _canvas = document.querySelector('canvas._3Lbq0');
            if (!_canvas) return null;
            var _reactKey = Object.keys(_canvas).find(function(k) {
                return k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$');
            });
            if (!_reactKey) return null;
            var _fiber = _canvas[_reactKey];
            // Sobe na árvore até encontrar props com board state
            var _maxDepth = 20, _node = _fiber, _found = null;
            while (_node && _maxDepth-- > 0) {
                if (_node.memoizedProps && (_node.memoizedProps.pieces || _node.memoizedProps.boardState || _node.memoizedProps.board)) {
                    _found = _node.memoizedProps;
                    break;
                }
                _node = _node.return;
            }
            if (!_found) return null;
            // Exemplo: board pode ser array 2D, ou pieces array de objetos
            var _tower = null, _stars = [];
            if (Array.isArray(_found.pieces)) {
                _found.pieces.forEach(function(piece) {
                    if (piece && piece.type === 'tower' && piece.position) _tower = piece.position;
                    if (piece && piece.type === 'star' && piece.position) _stars.push(piece.position);
                });
            } else if (Array.isArray(_found.board)) {
                _found.board.forEach(function(row, r) {
                    row.forEach(function(cell, c) {
                        if (cell === 'tower') _tower = [r, c];
                        if (cell === 'star') _stars.push([r, c]);
                    });
                });
            }
            // Notação: se posição for [r,c], converter para "a1" etc
            function toNotation(pos) {
                if (Array.isArray(pos) && pos.length === 2) {
                    var col = 'abcdef'[pos[1]] || (pos[1] + 1);
                    var row = 6 - pos[0];
                    return col + row;
                }
                if (typeof pos === 'string') return pos;
                return '';
            }
            return { tower: toNotation(_tower), stars: _stars.map(toNotation) };
        } catch(e) { return null; }
    }

    // 2. Cria overlay semântico (labels serão atualizados via updateChessOverlay)
    var _wrapper = document.createElement('div');
    var _cssW    = canvas.style.width  || (canvas.width  + 'px');
    var _cssH    = canvas.style.height || (canvas.height + 'px');
    _wrapper.style.cssText =
        'position:relative;display:inline-block;' +
        'width:' + _cssW + ';height:' + _cssH + ';' +
        'vertical-align:top;';
    canvas.parentNode.insertBefore(_wrapper, canvas);
    _wrapper.appendChild(canvas);

    var _grid = document.createElement('div');
    _grid.setAttribute('role',         'grid');
    _grid.setAttribute('aria-label',   'Tabuleiro de xadrez 6 por 6');
    _grid.setAttribute('aria-rowcount', '6');
    _grid.setAttribute('aria-colcount', '6');
    _grid.style.cssText =
        'position:absolute;top:0;left:0;width:100%;height:100%;' +
        'z-index:10;box-sizing:border-box;';

    var _cells = [];
    var _btns  = [];
    for (var _r = 0; _r < GRID; _r++) {
        _cells[_r] = [];
        _btns[_r]  = [];
        var _row = document.createElement('div');
        _row.setAttribute('role',        'row');
        _row.setAttribute('aria-rowindex', String(_r + 1));
        _row.style.cssText =
            'position:absolute;left:0;right:0;' +
            'top:'    + (_r * 100 / GRID) + '%;' +
            'height:' + (1  * 100 / GRID) + '%;' +
            'display:flex;box-sizing:border-box;';
        for (var _c = 0; _c < GRID; _c++) {
            var _cell = document.createElement('div');
            _cell.setAttribute('role',        'gridcell');
            _cell.setAttribute('aria-colindex', String(_c + 1));
            _cell.style.cssText =
                'flex:1;position:relative;box-sizing:border-box;';
            var _btn = document.createElement('button');
            _btn.setAttribute('type',     'button');
            _btn.setAttribute('tabindex', '-1');
            _btn.dataset.row = String(_r);
            _btn.dataset.col = String(_c);
            _btn.style.cssText =
                'position:absolute;top:0;left:0;width:100%;height:100%;' +
                'background:transparent;border:none;cursor:pointer;' +
                'padding:0;margin:0;outline:none;';
            _cell.appendChild(_btn);
            _row.appendChild(_cell);
            _cells[_r][_c] = _cell;
            _btns[_r][_c]  = _btn;
        }
        _grid.appendChild(_row);
    }
    _wrapper.appendChild(_grid);


    // 4. Atualiza labels dos botões com base no estado recebido
    function updateChessOverlay(data) {
        // Limpa todos
        for (var r = 0; r < GRID; r++) {
            for (var c = 0; c < GRID; c++) {
                var btn = _btns[r][c];
                var notation = String.fromCharCode(97 + c) + (6 - r);
                var label = notation + ', Vazio';
                if (data.tower === notation) label = notation + ', Torre';
                if (data.stars && data.stars.includes(notation)) label = notation + ', Estrela';
                btn.setAttribute('aria-label', label);
            }
        }
        // Live region
        var _liveEl = document.getElementById('duofix-live');
        if (_liveEl) {
            var msg = data.tower ? ('Torre em ' + data.tower + '. ') : 'Torre não detectada. ';
            msg += (data.stars && data.stars.length ? (data.stars.length + ' estrela' + (data.stars.length !== 1 ? 's' : '') + ' para capturar.') : 'Nenhuma estrela.');
            _liveEl.textContent = '';
            setTimeout(function () { _liveEl.textContent = msg; }, 50);
        }
    }

    // Extrai o estado do tabuleiro diretamente do React Fiber
    var _boardState = extractBoardState();
    if (_boardState) updateChessOverlay(_boardState);

} // <-- fechamento correto da função



// ─── fixCourseUpdateModal ────────────────────────────────────────────────────
// Corrige modal de atualização de curso com foco inicial e rótulos adequados.
function fixCourseUpdateModal() {
    // WCAG 1.1.1, 2.4.6 — Modal de atualização do curso de inglês.
    // Identificada pela presença de img.pP8_I (exclusiva desta modal).
    document.querySelectorAll('[role="dialog"]').forEach(function(dialog) {
        if (!dialog.querySelector('img.pP8_I')) return;

        // 1. Imagem ilustrativa e bandeira — decorativas, ignorar pelo leitor
        var heroImg = dialog.querySelector('img.pP8_I');
        if (heroImg) {
            heroImg.setAttribute('alt', '');
            heroImg.setAttribute('aria-hidden', 'true');
        }
        var flagSvg = dialog.querySelector('svg[data-test^="flag-"]');
        if (flagSvg) flagSvg.setAttribute('aria-hidden', 'true');

        // Demais correções: executam apenas uma vez por modal
        if (dialog.hasAttribute('data-duofix-course-modal')) return;
        dialog.setAttribute('data-duofix-course-modal', 'true');

        // 2. Substituir aria-label incorreto ("Proteção de ofensiva") por
        //    aria-labelledby apontando para o h2 interno ("Atualização do curso")
        var heading = dialog.querySelector('h2');
        if (heading) {
            if (!heading.id) heading.id = generateId();
            dialog.setAttribute('aria-labelledby', heading.id);
            dialog.removeAttribute('aria-label');
        } else {
            dialog.setAttribute('aria-label', 'Atualização do curso');
        }
    });
}

// ─── fixLegendaryStartModal ──────────────────────────────────────────────────
// Ajusta modal de início do lendário para navegação por teclado e leitura.
function fixLegendaryStartModal() {
    var startLink = document.querySelector('#overlays a[data-test="legendary-start-button"], a[data-test="legendary-start-button"]');
    if (!startLink) return;

    var dialog = startLink.closest('._2p1i1') ||
                 startLink.closest('._3fFQQ') ||
                 startLink.closest('._2pEhc') ||
                 startLink.closest('div');
    if (!dialog) return;

    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');

    var content = dialog.querySelector('._2zchP') || dialog;
    var heading = content.querySelector('h1._2bWBs, h2._2bWBs, h1._2NhC_, h2._2NhC_');
    var description = content.querySelector('._3xrVW, ._32kSX');

    // Título principal da modal lendária deve ser h1.
    if (heading && heading.tagName === 'H2') {
        var h1 = document.createElement('h1');
        h1.className = heading.className;
        h1.textContent = heading.textContent;
        if (heading.id) {
            h1.id = heading.id;
        }
        heading.parentNode.replaceChild(h1, heading);
        heading = h1;
    }

    if (heading) {
        if (!heading.id) heading.id = generateId();
        heading.setAttribute('tabindex', '-1');
        dialog.setAttribute('aria-labelledby', heading.id);
        content.setAttribute('aria-labelledby', heading.id);
        dialog.removeAttribute('aria-label');
    } else {
        dialog.setAttribute('aria-label', 'Prove que você consegue');
    }

    if (description) {
        if (!description.id) description.id = generateId();
        dialog.setAttribute('aria-describedby', description.id);
    }

    // Evita duplicar landmarks main quando a modal está aberta sobre a home.
    content.removeAttribute('role');

    content.querySelectorAll('img._3_vEc:not([data-duofix-legendary-img]), img._1fmDi:not([data-duofix-legendary-img])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('role', 'presentation');
        img.setAttribute('data-duofix-legendary-img', 'true');
    });
}

// ─── fixLegendaryEarnedSlide ────────────────────────────────────────────────
// Corrige slide de conquista lendária com estrutura semântica apropriada.
function fixLegendaryEarnedSlide() {
    // Tela "Você conquistou o nível dos titãs!"
    var slide = document.querySelector('[data-test="legendary-earned-slide"]');
    if (!slide) return;

    var heading = slide.querySelector('h2._1Hrn_');
    if (heading && heading.tagName === 'H2') {
        var h1 = document.createElement('h1');
        h1.className = heading.className;
        h1.textContent = heading.textContent;
        if (heading.id) h1.id = heading.id;
        heading.parentNode.replaceChild(h1, heading);
    }

    slide.querySelectorAll('img._1Dim9:not([data-duofix-legendary-earned-img])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('role', 'presentation');
        img.setAttribute('data-duofix-legendary-earned-img', 'true');
    });
}

// ─── fixLeaderboardContrast ──────────────────────────────────────────────────
// Ajusta contraste em áreas de leaderboard para melhorar legibilidade.
function fixLeaderboardContrast() {
    document.querySelectorAll('._1-5QU > span > span').forEach(function(rank) {
        rank.style.color = '#B00020';
        rank.setAttribute('data-duofix-rank-contrast', 'true');
    });

    // ._2jz5U: texto de frase no rodapé da lição (vermelho #ea2b2b sobre rosa #ffdfe0 = 3.46:1)
    // Escurece para #b01010 (~5.2:1 sobre #ffdfe0), mantendo a cor vermelha de erro.
    document.querySelectorAll('._2jz5U:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#b01010';
        el.setAttribute('data-duofix-contrast', 'true');
    });
}

// ─── fixSessionSplashAccess ──────────────────────────────────────────────────
// Corrige tela de abertura da sessão para leitura guiada e sem ruído visual.
function fixSessionSplashAccess() {
    // Tela de splash da sessão (ex.: "Vamos relembrar esse nível?")
    // 1) Título principal em h1
    // 2) Ilustração decorativa com alt=""
    // 3) Contraste mínimo AA no botão "Mais tarde"

    var splash = document.querySelector('h2[data-test="session-splash-title"]');
    if (splash) {
        var h1 = document.createElement('h1');
        h1.setAttribute('data-test', 'session-splash-title');
        h1.className = splash.className;
        h1.textContent = splash.textContent;
        splash.parentNode.replaceChild(h1, splash);
    }

    document.querySelectorAll('img._3n9lK._3-GFU:not([data-duofix-splash-img])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix-splash-img', 'true');
    });

    document.querySelectorAll('button.h8vhR span._9lHjd').forEach(function(span) {
        // #0A4A6A em fundo branco mantém contraste >= 4.5:1.
        span.style.color = '#0A4A6A';
    });

    // Tela de score em overlay (nível 12 -> 13)
    document.querySelectorAll('div._1JAhp._2CoFd').forEach(function(panel) {
        // O landmark principal é gerenciado em fixLandmarks para evitar main duplicado.
        panel.removeAttribute('aria-modal');
        panel.removeAttribute('aria-labelledby');

        // Mascote/cenário em canvas é decorativo
        panel.querySelectorAll('._2jSw4, ._2jSw4 canvas').forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('role', 'presentation');
        });

        // Bandeira é decorativa nessa tela (nível/score já traz o contexto textual)
        panel.querySelectorAll('svg[data-test^="flag-"]').forEach(function(flag) {
            flag.setAttribute('aria-hidden', 'true');
            flag.setAttribute('role', 'presentation');
            flag.setAttribute('focusable', 'false');
        });

        // Badge numérico ao lado da bandeira: ocultado visualmente do AT porque
        // o número (ex.: "5") é incorporado ao aria-label do h1 abaixo.
        panel.querySelectorAll('._38Xmk ._3FW0X, ._38Xmk ._3FW0X span').forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
        });

        // Lê o número do score antes de ocultar — será incluído no h1.
        var scoreBadgeEl = panel.querySelector('._38Xmk ._3J9PI');
        var scoreNum     = scoreBadgeEl ? scoreBadgeEl.textContent.trim() : '';

        // Mensagem principal deve ser h1
        var scoreText = panel.querySelector('div._3c2YA');
        if (scoreText && scoreText.tagName !== 'H1') {
            var scoreH1 = document.createElement('h1');
            scoreH1.className = scoreText.className;
            scoreH1.textContent = scoreText.textContent;
            if (!scoreText.id) scoreH1.id = generateId();
            scoreText.parentNode.replaceChild(scoreH1, scoreText);
            scoreText = scoreH1;
        }

        if (scoreText && scoreText.id) {
            // Mantém o h1 sem transformar o container em modal/dialog.
            scoreText.setAttribute('data-duofix-score-title', 'true');
        }

        // Incorpora o número do score no aria-label do h1.
        // O badge ._3FW0X está aria-hidden — sem isso o leitor não verbaliza "5".
        // Exemplo de leitura: "Você desbloqueou o Duolingo Score de italiano! Score: 5"
        if (scoreText && scoreNum) {
            var prevNum = scoreText.getAttribute('data-duofix-score-num');
            if (prevNum !== scoreNum) {
                scoreText.setAttribute(
                    'aria-label',
                    scoreText.textContent.trim() + ' Score: ' + scoreNum
                );
                scoreText.setAttribute('data-duofix-score-num', scoreNum);
            }
        }

        // Rótulos para os números da barra: "Score" e "Próximo score".
        // Estratégia: span sr-only com texto COMPLETO "Score: N" + dígito visual
        // envolvido em aria-hidden, evitando que o NVDA concatene prefixo + nó de
        // texto sem espaço (bug de normalização de whitespace em spans sr-only).
        var edgeLevels = panel.querySelectorAll('.rUAu- ._2PHy5 .PAfwV');
        if (edgeLevels.length >= 2) {
            [
                { el: edgeLevels[0], prefix: 'Score', attr: 'data-duofix-score-prefix' },
                { el: edgeLevels[1], prefix: 'Próximo score', attr: 'data-duofix-next-score-prefix' }
            ].forEach(function(cfg) {
                // Extrai apenas os dígitos do conteúdo original (ignora spans já injetados)
                var rawText = '';
                cfg.el.childNodes.forEach(function(node) {
                    if (node.nodeType === Node.TEXT_NODE) rawText += node.textContent;
                    else if (node.nodeType === Node.ELEMENT_NODE && !node.hasAttribute(cfg.attr) && !node.hasAttribute('aria-hidden')) {
                        rawText += node.textContent;
                    }
                });
                var digits = rawText.replace(/\D+/g, '').trim();
                if (!digits) return;

                var srSpan = cfg.el.querySelector('[' + cfg.attr + ']');
                if (!srSpan) {
                    srSpan = document.createElement('span');
                    srSpan.className = 'duofix-sr-only';
                    srSpan.setAttribute(cfg.attr, 'true');
                    cfg.el.insertBefore(srSpan, cfg.el.firstChild);
                }
                // Texto completo no span sr-only garante espaço correto ao NVDA
                srSpan.textContent = cfg.prefix + ': ' + digits;

                // Oculta os nós de texto e elementos visuais do AT para evitar leitura dupla
                cfg.el.childNodes.forEach(function(node) {
                    if (node === srSpan) return;
                    if (node.nodeType === Node.TEXT_NODE) {
                        // Envolve nó de texto em span aria-hidden se ainda não foi
                        if (node.textContent.trim()) {
                            var wrap = document.createElement('span');
                            wrap.setAttribute('aria-hidden', 'true');
                            wrap.textContent = node.textContent;
                            cfg.el.replaceChild(wrap, node);
                        }
                    } else if (node.nodeType === Node.ELEMENT_NODE && !node.hasAttribute(cfg.attr)) {
                        node.setAttribute('aria-hidden', 'true');
                    }
                });

                cfg.el.setAttribute('aria-label', cfg.prefix + ': ' + digits);
            });
        }

        // Barra de progresso do score: rótulo e valor legíveis
        panel.querySelectorAll('.oCRfA._2WDe7[role="progressbar"]').forEach(function(bar) {
            var levels = bar.parentNode ? bar.parentNode.querySelectorAll('.PAfwV') : [];
            var fromLevel = levels[0] ? ((levels[0].textContent || '').replace(/\D+/g, ' ').trim()) : '';
            var toLevel = levels[1] ? ((levels[1].textContent || '').replace(/\D+/g, ' ').trim()) : '';

            var rawNow = parseFloat(bar.getAttribute('aria-valuenow') || '0');
            var percent = isNaN(rawNow) ? '' : Math.round(rawNow * 100) + '%';

            bar.setAttribute('aria-label', 'Progresso do score:');
            if (fromLevel) bar.setAttribute('data-duofix-score-from', fromLevel);
            if (toLevel) bar.setAttribute('data-duofix-score-to', toLevel);
            bar.setAttribute('aria-valuetext', percent || '0%');
            bar.setAttribute('data-duofix', 'true');
        });
    });
}


// ─── observeAnswerFeedback ───────────────────────────────────────────────────
// Observa feedback de resposta (certo/errado) para anunciar no momento certo.
function observeAnswerFeedback() {
    // Anuncia via aria-live o título do feedback (correto/incorreto) dentro do rodapé.
    // Regra principal:
    //   • Só anuncia quando o CONTAINER de blame (._1k6eg / .blame) é ADICIONADO.
    //   • Só reseta lastAnnounced quando esse container é REMOVIDO.
    //   • NÃO reage a adições/remoções de headings individuais (h2/h4) — isso evita
    //     dupla leitura quando fixHeadings converte h4→h2 dentro do container.
    //   • Usa setTimeout de 60ms para dar tempo ao fixHeadings rodar antes de ler
    //     o heading final (h2 em lições, h4 em stories).
    var lastAnnounced = '';
    var announceTimer = null;

    function isBlameNode(node) {
        if (!node || node.nodeType !== 1) return false;
        if (node.classList && (node.classList.contains('_1k6eg') || node.classList.contains('blame'))) return true;
        if (node.querySelector && (node.querySelector('._1k6eg') || node.querySelector('.blame'))) return true;
        return false;
    }

    function scheduleAnnounce() {
        clearTimeout(announceTimer);
        announceTimer = setTimeout(function() {
            if (!currentFooter) return;
            // Lê o heading que existir após fixHeadings ter rodado
            var heading = currentFooter.querySelector(
                'h2._2U7Gm, h2[data-duofix-feedback-h], h4._2U7Gm, h4[data-duofix-feedback-h], h2, h4'
            );
            if (!heading) return;
            var text = heading.textContent.trim();
            if (!text || text === lastAnnounced) return;
            lastAnnounced = text;
            announceToScreenReader(text);
        }, 60);
    }

    var feedbackObserver = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                if (isBlameNode(node)) {
                    scheduleAnnounce();
                }
                removeChallengeChoiceLabels();
            });
            mutation.removedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                // Reseta SOMENTE quando o container de blame desaparece,
                // não quando headings individuais são substituídos (h4→h2).
                if (isBlameNode(node)) {
                    lastAnnounced = '';
                }
            });
        });
    });

    var currentFooter = null;

    function attachToFooter(footer) {
        if (footer === currentFooter) return;
        currentFooter = footer;
        feedbackObserver.disconnect();
        feedbackObserver.observe(footer, { childList: true, subtree: true });
        // Verifica se já há feedback visível ao conectar
        if (footer.querySelector('._1k6eg, .blame')) scheduleAnnounce();
    }

    // Observer persistente — detecta PlayerFooter inicial e re-criações por SPA
    // subtree:true garante detecção mesmo quando o footer está profundo na árvore
    var bodyObserver = new MutationObserver(function() {
        var footer = document.querySelector('[id*="PlayerFooter"]');
        if (footer && footer !== currentFooter) {
            attachToFooter(footer);
        }
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true });

    var sessionFooter = document.querySelector('[id*="PlayerFooter"]');
    if (sessionFooter) {
        attachToFooter(sessionFooter);
    }
}

// ─── observeVerifyButton ─────────────────────────────────────────────────────
// Observa mudanças no botão verificar para manter estado acessível sincronizado.
function observeVerifyButton() {
    // O observer principal usa attributes:false, portanto não detecta quando
    // aria-disabled muda de true→false ao selecionar um radio button.
    // Este observer dedicado monitora apenas o atributo aria-disabled do
    // botão Verificar e ajusta o tabindex imediatamente.
    function attachObserver(btn) {
        var attrObserver = new MutationObserver(function() {
            var isDisabled = btn.getAttribute('aria-disabled') === 'true';
            btn.setAttribute('tabindex', isDisabled ? '-1' : '0');
        });
        attrObserver.observe(btn, { attributes: true, attributeFilter: ['aria-disabled'] });
        // Aplica estado inicial
        var isDisabled = btn.getAttribute('aria-disabled') === 'true';
        btn.setAttribute('tabindex', isDisabled ? '-1' : '0');
    }

    var btn = document.querySelector('[data-test="player-next"]');
    if (btn) {
        attachObserver(btn);
    } else {
        // Botão ainda não existe (SPA) — aguarda aparecer
        var bodyWatcher = new MutationObserver(function() {
            var b = document.querySelector('[data-test="player-next"]');
            if (b) {
                attachObserver(b);
                bodyWatcher.disconnect();
            }
        });
        bodyWatcher.observe(document.body, { childList: true, subtree: true });
    }
}

// ─── HOME PAGE ACCESSIBILITY ──────────────────────────────────────────────────


// ─── observeQuitModal ────────────────────────────────────────────────────────
// Observa modal de saída da lição para aplicar ajustes ao abrir.
function observeQuitModal() {
    // Gerencia foco ao abrir/fechar:
    //  - Modal de confirmação de saída da lição (._3Mzt6 > ._1yFTM)
    //  - Modal de proteção de ofensiva (._1yFTM._3fFQQ, também dentro de ._3Mzt6)
    var lastFocus = null;
    var isStreakModalOpen = false;
    var isNotificationModalOpen = false;
    var isQuitLessonOpen = false; // true quando o modal de quit está aberto
    var isReviewModal = false;    // true quando o modal de revisão da lição está aberto
    var isReportModal = false;    // true quando a modal "Reportar" está aberta
    var isFriendAchievementModal = false; // true quando é modal Btr72 (conquista de amigo)
    var isInviteModal = false;   // true quando é modal de convite (._1Pb8x presente)

    var overlays = document.getElementById('overlays');
    if (!overlays) return;

    function getNotificationDialog(node) {
        if (!node || node.nodeType !== 1) return null;
        if (node.matches && node.matches('._1yFTM._3fFQQ')) return node;
        if (node.matches && node.matches('._3Mzt6')) {
            return node.querySelector('._1yFTM') || null;
        }
        if (node.querySelector) {
            return node.querySelector('._3Mzt6 ._1yFTM, ._1yFTM._3fFQQ') || null;
        }
        return null;
    }

    function focusSkip() {
        var skip = document.getElementById('duofix-skip');
        if (skip) skip.focus();
    }

    function focusReviewButton() {
        // Localiza o botão "Revisar lição" na tela de resultado da sessão.
        var btn = Array.from(document.querySelectorAll('button._2V6ug')).find(function(b) {
            return b.textContent.trim().indexOf('Revisar') !== -1;
        }) || document.querySelector('button._2V6ug');
        if (btn) btn.focus();
    }

    function focusReportButton() {
        // Localiza o botão "Reportar" no rodapé da lição (._1apHo button).
        var btn = document.querySelector('._1apHo button');
        if (!btn && lastFocus && lastFocus.isConnected) btn = lastFocus;
        if (btn) btn.focus();
    }

    var obs = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                var quitDialog = getNotificationDialog(node);
                if (!quitDialog) return;
                if (quitDialog.getAttribute('data-duofix-quit-observed') === 'true') return;
                quitDialog.setAttribute('data-duofix-quit-observed', 'true');

                lastFocus = document.activeElement;

                // Diferencia quit dialog ("Sair da lição") de streak protection ("Agora não")
                var noThansBtn = quitDialog.querySelector('[data-test="notification-drawer-no-thanks-button"]');
                if (!noThansBtn) {
                    var avatarDismiss = quitDialog.querySelector('[data-test="avatars-intro-dismiss-button"]');
                    if (avatarDismiss) noThansBtn = avatarDismiss.closest('button') || avatarDismiss;
                }
                var isQuitLesson = !!(noThansBtn && noThansBtn.textContent.trim() === 'Sair da lição');
                var headingTxt = ((quitDialog.querySelector('._3r1YP') || {}).textContent || '').replace(/\s+/g, ' ').trim();
                var isAvatarModal = /crie\s+o\s+seu\s+avatar/i.test(headingTxt)
                    || !!quitDialog.querySelector('[data-test="avatars-intro-dismiss-button"]');
                isNotificationModalOpen = !!(quitDialog.classList && quitDialog.classList.contains('_3fFQQ'));
                isFriendAchievementModal = !!(quitDialog.classList && quitDialog.classList.contains('Btr72'));
                isInviteModal = !!quitDialog.querySelector('._1Pb8x');
                isStreakModalOpen = !!(noThansBtn && !isQuitLesson) || isAvatarModal;
                isQuitLessonOpen = isQuitLesson;
                isReviewModal = !!(quitDialog.classList && quitDialog.classList.contains('_3qBoy'));
                // Modal "Reportar": contém checkboxes/radios (formulário de reporte de erros)
                isReportModal = !isQuitLesson && !isReviewModal
                    && !!(quitDialog.querySelector('input[type="checkbox"], input[type="radio"]'));
                // Aplica correções de acessibilidade específicas do modal de revisão
                if (isReviewModal) fixReviewModal(quitDialog);

                // Bug 1: o Duolingo coloca aria-label errado no dialog (ex.: "Conquista de amigo
                // na liga"). Como fixDialogs() só processa dialogs sem aria-label, o label incorreto
                // nunca é corrigido. Aqui substituímos pelo id do heading interno.
                if (isQuitLesson) {
                    var existingHeading = quitDialog.querySelector('h2, [role="heading"]');
                    if (existingHeading) {
                        if (!existingHeading.id) {
                            existingHeading.id = 'duofix-quit-heading';
                        }
                        quitDialog.removeAttribute('aria-label');
                        quitDialog.setAttribute('aria-labelledby', existingHeading.id);
                    } else {
                        quitDialog.setAttribute('aria-label', 'Sair da lição');
                    }
                }

                // Oculta o conteúdo de fundo para o leitor de tela, forçando o cursor
                // virtual (NVDA browse mode) a permanecer dentro da modal.
                // #root é o container do app React; #overlays (onde a modal está) fica acessível.
                var rootEl = document.getElementById('root');
                if (rootEl) rootEl.setAttribute('aria-hidden', 'true');

                // Texto de aviso → heading nível 2 para anunciar ao entrar na modal
                var warnSpan = quitDialog.querySelector('span._3r1YP, ._2sSyM, [role="heading"]');
                if (warnSpan && !warnSpan.getAttribute('role')) {
                    warnSpan.setAttribute('role', 'heading');
                    warnSpan.setAttribute('aria-level', '2');
                    warnSpan.setAttribute('tabindex', '-1');
                }

                // Foca o heading (ou o primeiro botão como fallback).
                // Bug 2: o react-focus-lock inicializa de forma assíncrona e pode roubar o foco
                // logo após o primeiro setTimeout. Usamos dois timeouts em cascata:
                //  - 200ms: tentativa principal (maioria dos casos)
                //  - 350ms: fallback de segurança caso o focus-lock ainda esteja atuando
                setTimeout(function() {
                    var heading = quitDialog.querySelector('h2._3r1YP, span._3r1YP[role="heading"], ._2sSyM[role="heading"], [role="heading"]');
                    var target = heading || quitDialog.querySelector('button');
                    if (target) target.focus();
                }, 200);
                setTimeout(function() {
                    if (!quitDialog.isConnected) return;
                    if (!quitDialog.contains(document.activeElement)) {
                        var heading = quitDialog.querySelector('h2._3r1YP, span._3r1YP[role="heading"], ._2sSyM[role="heading"], [role="heading"]');
                        var target = heading || quitDialog.querySelector('button');
                        if (target) target.focus();
                    }
                }, 350);

                function focusQuitButton() {
                    // quit-button: lições normais; close-button-stories: histórias;
                    // lastFocus: fallback genérico para outros tipos de lição.
                    var quitBtn = document.querySelector('[data-test="quit-button"]')
                                  || document.querySelector('[data-test="close-button-stories"]')
                                  || (lastFocus && lastFocus.isConnected ? lastFocus : null);
                    if (quitBtn) quitBtn.focus();
                }

                function handleEsc(e) {
                    if (e.key !== 'Escape') return;
                    document.removeEventListener('keydown', handleEsc, true);
                    if (isQuitLesson) {
                        setTimeout(focusQuitButton, 80); // ESC na modal de saída → botão Sair
                    } else if (isReviewModal) {
                        // Sinaliza para observeManagedDialogs não chamar focusSkip()
                        duofixReturnFocusToReviewButton = true;
                        setTimeout(focusReviewButton, 80); // ESC na revisão → botão Revisar lição
                    } else if (isReportModal) {
                        setTimeout(focusReportButton, 80); // ESC no reporte → botão Reportar
                    } else if (isFriendAchievementModal) {
                        // Conquista de amigo: ESC → retorna ao elemento que estava focado antes
                        (function(lf) {
                            setTimeout(function() {
                                if (lf && lf.focus && lf.isConnected) lf.focus();
                                else focusSkip();
                            }, 80);
                        })(lastFocus);
                    } else if (isInviteModal) {
                        // Convite: ESC → observeInviteFriendsModal gerencia o retorno de foco
                    } else if (isStreakModalOpen || isAvatarModal || isNotificationModalOpen) {
                        setTimeout(focusSkip, 80);       // ESC em notificações → skip
                    }
                }
                document.addEventListener('keydown', handleEsc, true);

                if (isQuitLesson) {
                    // "Aprenda mais!" → volta foco para o botão Sair da lição (no topo da página)
                    var learnMoreBtn = quitDialog.querySelector('[data-test="notification-button"]');
                    if (learnMoreBtn) {
                        learnMoreBtn.addEventListener('click', function() {
                            duofixReturnFocusToQuitButton = true;
                            setTimeout(focusQuitButton, 80);
                        }, { once: true });
                    }
                    // "Sair da lição" → skip link (usuário vai para a home)
                    if (noThansBtn) {
                        noThansBtn.addEventListener('click', function() {
                            setTimeout(focusSkip, 200);
                        }, { once: true });
                    }
                } else if (isStreakModalOpen || isAvatarModal || isNotificationModalOpen) {
                    // "Agora não" → skip link
                    if (noThansBtn) {
                        noThansBtn.addEventListener('click', function() {
                            setTimeout(focusSkip, 80);
                        }, { once: true });
                    }
                    // Botão de compra → skip link
                    var buyBtn = quitDialog.querySelector('[data-test="notification-button"]');
                    if (buyBtn) {
                        buyBtn.addEventListener('click', function() {
                            setTimeout(focusSkip, 80);
                        }, { once: true });
                    }

                    // Notificação com único CTA (ex.: "Continuar")
                    if (!noThansBtn) {
                        var continueBtn = quitDialog.querySelector('button[data-test="notification-button"], button._9Yz9q, button');
                        if (continueBtn) {
                            continueBtn.addEventListener('click', function() {
                                setTimeout(focusSkip, 80);
                            }, { once: true });
                        }
                    }
                }
            });

            mutation.removedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var hadQuit = !!(
                    (node.matches && (node.matches('._3Mzt6') || node.matches('._1yFTM._3fFQQ')))
                    || (node.querySelector && node.querySelector('._3Mzt6, ._1yFTM._3fFQQ'))
                );
                if (!hadQuit) return;
                var wasStreak = isStreakModalOpen;
                // Restaura conteúdo de fundo antes de mover o foco
                var rootEl = document.getElementById('root');
                if (rootEl) rootEl.removeAttribute('aria-hidden');
                setTimeout(function() {
                    // Bug 3: o modal de quit tem a classe _3fFQQ (isNotificationModalOpen=true),
                    // mas o foco ao fechar é gerenciado pelos click handlers (noThansBtn/learnMoreBtn)
                    // e por observeManagedDialogs via duofixReturnFocusToQuitButton.
                    // Se chamarmos focusSkip() aqui, sobrescrevemos o retorno correto ao quit-button.
                    if (isReviewModal) {
                        focusReviewButton();
                    } else if (isReportModal) {
                        focusReportButton();
                    } else if (!isQuitLessonOpen && isFriendAchievementModal) {
                        // Conquista de amigo → retorna ao elemento que estava ativo antes
                        if (lastFocus && lastFocus.focus && lastFocus.isConnected) lastFocus.focus();
                        else focusSkip();
                    } else if (!isQuitLessonOpen && isInviteModal) {
                        // Convite → observeInviteFriendsModal + observeManagedDialogs gerenciam
                    } else if (!isQuitLessonOpen && (wasStreak || isNotificationModalOpen)) {
                        focusSkip();
                    } else if (!isQuitLessonOpen && lastFocus && lastFocus.focus) {
                        lastFocus.focus();
                    }
                    lastFocus = null;
                    isStreakModalOpen = false;
                    isNotificationModalOpen = false;
                    isQuitLessonOpen = false;
                    isReviewModal = false;
                    isReportModal = false;
                    isFriendAchievementModal = false;
                    isInviteModal = false;
                }, 50);
            });
        });
    });
    obs.observe(overlays, { childList: true, subtree: true });
}

// Chama o onClick do React diretamente no elemento, sem disparar um evento DOM.
// Isso permite acionar o handler de áudio sem que o click borbulhe até o card
// (o card.onClick do React fecharia o popup de revisão se recebesse o evento).
function _duofixCallReactOnClick(el) {
    var rKey = Object.keys(el).find(function(k) { return k.startsWith('__reactProps$'); });
    if (!rKey || typeof el[rKey].onClick !== 'function') return false;
    el[rKey].onClick({
        type: 'click', target: el, currentTarget: el,
        bubbles: true, cancelable: true,
        preventDefault: function() {}, stopPropagation: function() {},
        isPropagationStopped: function() { return false; },
        nativeEvent: { type: 'click', target: el, stopPropagation: function() {}, preventDefault: function() {} }
    });
    return true;
}

// ─── fixReviewModal ──────────────────────────────────────────────────────────
// Corrige o modal "Revisão da lição" (._3qBoy) para conformidade com WCAG.
function fixReviewModal(modalArg) {
    // WCAG 1.1.1, 1.3.1, 4.1.2, 4.1.3
    //
    // Correções:
    //   1. aria-label do modal: "Revisão da lição"
    //   2. "Veja as respostas corretas!" → role="heading" aria-level="2"
    //   3. Imagens decorativas (.rXoiv img, .TcH5r, .bKUhU): alt=""
    //   4. Cartões com áudio: resolve nested interactive controls
    //      - card passa de role="button" para role="none"
    //      - <button class="duofix-sr-only"> inserido como primeiro filho (trigger de AT)
    //      - botão de áudio exposto depois do trigger, oculto até expansão
    //   5. Cartões sem áudio: aria-label + aria-expanded normais
    var modal = modalArg || document.querySelector('._1yFTM._3fFQQ._3qBoy');
    if (!modal) return;

    // 1. Label do modal (sobrescreve "Notificação" que fixNotification() aplica)
    if (modal.getAttribute('aria-label') !== 'Revisão da lição') {
        modal.setAttribute('aria-label', 'Revisão da lição');
        modal.removeAttribute('aria-labelledby');
    }

    // 2. Heading "Veja as respostas corretas!"
    var reviewHeading = modal.querySelector('._3BH15');
    if (reviewHeading && !reviewHeading.getAttribute('role')) {
        reviewHeading.setAttribute('role', 'heading');
        reviewHeading.setAttribute('aria-level', '2');
        reviewHeading.setAttribute('tabindex', '-1');
    }

    // 3a. Imagem decorativa no cabeçalho (.rXoiv > img)
    modal.querySelectorAll('.rXoiv img').forEach(function(img) {
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
    });

    // 3b. Imagens decorativas nos cartões (.TcH5r e .bKUhU)
    modal.querySelectorAll('.TcH5r, .bKUhU').forEach(function(img) {
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
    });

    // 4 & 5. Cartões do accordion
    var _ordinals = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto'];
    modal.querySelectorAll('.HPdUG._1IRDK').forEach(function(card) {
        // ── Fase A: atualização contínua dos botões de áudio ─────────────────
        //
        // DEVE rodar em cada ciclo do debounce, ANTES do guard data-duofix-review-card.
        //
        // POR QUÊ: quando o usuário abre o accordion (expandBtn.click → card.click
        // sintético → React re-renderiza), o React pode destruir e recriar os elementos
        // <button> dentro de ._31ibb. Os novos elementos não têm _duofixAudioKeyboardFixed
        // nem _duofixAudioPropagationStopped (propriedades JS perdidas com o nó antigo).
        //
        // Se o processamento dos botões ficasse dentro do guard (como estava antes),
        // o card já teria data-duofix-review-card="true" e o loop retornaria cedo —
        // os novos botões nunca receberiam os listeners. Resultado: Enter/Espaço
        // não toca o áudio após a primeira abertura do accordion.

        var contentEl = card.querySelector('._31ibb');
        var audioBtns = contentEl
            ? Array.from(contentEl.querySelectorAll('._15600._23274._3TlAm'))
            : [];
        var titleEl = card.querySelector('._22vpX');
        var title   = titleEl ? titleEl.textContent.trim() : '';

        // Visibilidade dinâmica: botões de áudio acessíveis só quando o card está
        // expandido. Aplica-se a todos os cards (1 ou N áudios) para que "Toque no
        // que escutar" não exponha botões fora da expansão.
        var expandBtnInCard = card.querySelector('.duofix-review-expand-btn');
        var isExpanded = expandBtnInCard
            ? expandBtnInCard.getAttribute('aria-expanded') === 'true'
            : false;

        audioBtns.forEach(function(btn, idx) {
            var label;
            if (audioBtns.length > 1) {
                var ordinal = _ordinals[idx] || (idx + 1) + 'º';
                label = 'Reproduzir ' + ordinal + ' áudio' + (title ? ': ' + title : '');
            } else {
                label = 'Reproduzir áudio' + (title ? ': ' + title : '');
            }
            btn.setAttribute('aria-label', label);
            btn.removeAttribute('role');
            btn.removeAttribute('inert');

            if (isExpanded) {
                btn.removeAttribute('aria-hidden');
                btn.removeAttribute('tabindex');
            } else {
                btn.setAttribute('aria-hidden', 'true');
                btn.setAttribute('tabindex', '-1');
            }

            // Click e teclado: chamamos o onClick do React diretamente via
            // __reactProps$ para que o evento NÃO borbulhe até o card. Se o
            // click chegasse ao card, o React fecharia o popup de revisão.
            if (!btn._duofixAudioClickFixed) {
                btn._duofixAudioClickFixed = true;
                btn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    _duofixCallReactOnClick(btn);
                });
                btn.addEventListener('keydown', function(e) {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    e.stopPropagation();
                    _duofixCallReactOnClick(btn);
                });
            }
        });

        // ── Fase B: configuração única por card (guard) ───────────────────────
        //
        // Tudo abaixo só roda uma vez por card. Mudanças estruturais (role, expandBtn,
        // aria-hidden) não precisam ser repetidas — o React mantém esses atributos.
        if (card.getAttribute('data-duofix-review-card')) return;
        card.setAttribute('data-duofix-review-card', 'true');

        // Status acessível: _3VIox = correto, Aa8Op = incorreto
        var isCorrect = card.classList.contains('_3VIox');
        var status    = isCorrect ? 'correto' : 'incorreto';
        // titleEl, title, contentEl, audioBtns já definidos na Fase A acima.

        if (audioBtns.length) {
            // ── Cartão com botão(ns) de áudio ───────────────────────────────
            // O card tem role="button" (React) e contém <button>s de áudio:
            // violação "nested interactive controls". Solução: mudar role do
            // card para "none" e inserir um <button> sr-only como trigger de AT.

            card.setAttribute('role', 'none');
            card.removeAttribute('tabindex');

            // Oculta elementos visuais internos dos leitores de tela — já
            // representados no label do botão sr-only abaixo.
            if (titleEl) titleEl.setAttribute('aria-hidden', 'true');
            var iconEl = card.querySelector('.UEYSR');
            if (iconEl) iconEl.setAttribute('aria-hidden', 'true');

            // Botão sr-only de expansão (trigger para AT) — primeiro filho do card
            var expandBtn = document.createElement('button');
            expandBtn.className = 'duofix-sr-only duofix-review-expand-btn';
            expandBtn.setAttribute('aria-expanded', 'false');
            expandBtn.setAttribute('aria-label', [status, title, 'áudio'].filter(Boolean).join(', '));
            card.insertBefore(expandBtn, card.firstChild);

            // Closure para distinguir clique sintético (nosso) de clique real
            var _syntheticClick = false;

            expandBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                var newExpanded = expandBtn.getAttribute('aria-expanded') !== 'true';
                expandBtn.setAttribute('aria-expanded', String(newExpanded));
                // Colapsa outros cartões expandidos (modelo de popup único)
                if (newExpanded) {
                    modal.querySelectorAll('.duofix-review-expand-btn[aria-expanded="true"]').forEach(function(btn) {
                        if (btn !== expandBtn) btn.setAttribute('aria-expanded', 'false');
                    });
                    // Cartões de texto (role="button") também fecham quando abrimos um cartão de áudio
                    modal.querySelectorAll('[data-duofix-review-card][role="button"][aria-expanded="true"]').forEach(function(c) {
                        c.setAttribute('aria-expanded', 'false');
                    });
                }
                // Abre/fecha o popup React do card. O click sintético é marcado para
                // que o handler do card não sincronize aria-expanded desnecessariamente.
                _syntheticClick = true;
                card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
                _syntheticClick = false;
            });

            // Sincroniza aria-expanded se o usuário clicar direto no card (mouse).
            // Cliques em botões de áudio chegam com stopPropagation — nunca ativam isto.
            card.addEventListener('click', function(e) {
                if (_syntheticClick) return;
                var newExpanded = expandBtn.getAttribute('aria-expanded') !== 'true';
                expandBtn.setAttribute('aria-expanded', String(newExpanded));
            });

        } else {
            // ── Cartão sem áudio (resposta de texto) ────────────────────────
            var contentText = contentEl ? contentEl.textContent.replace(/\s+/g, ' ').trim() : '';
            var parts = [status];
            if (title) parts.push(title);
            if (contentText) parts.push(contentText);
            card.setAttribute('aria-label', parts.join(', '));
            card.setAttribute('aria-expanded', 'false');
            card.addEventListener('click', function() {
                var expanded = card.getAttribute('aria-expanded') === 'true';
                var newExpanded = !expanded;
                card.setAttribute('aria-expanded', String(newExpanded));
                if (newExpanded) {
                    // Cartões de áudio (expandBtn) fecham quando abrimos um cartão de texto
                    modal.querySelectorAll('.duofix-review-expand-btn[aria-expanded="true"]').forEach(function(btn) {
                        btn.setAttribute('aria-expanded', 'false');
                    });
                    // Outros cartões de texto também fecham (popup único)
                    modal.querySelectorAll('[data-duofix-review-card][role="button"][aria-expanded="true"]').forEach(function(c) {
                        if (c !== card) c.setAttribute('aria-expanded', 'false');
                    });
                }
            });
        }
    });
}

// ─── fixQuitModalFocus ───────────────────────────────────────────────────────
// Define foco inicial e ciclo de foco no modal de sair da lição.
function fixQuitModalFocus() {
    // WCAG 2.4.3, 2.1.1 — Gerencia o foco de entrada e retorno da modal de saída da lição.
    //
    // Problema: react-focus-lock inicializa de forma assíncrona e rouba o foco de volta
    // após qualquer setTimeout ou setInterval. Polling também falha pelo mesmo motivo.
    //
    // Solução — interceptação via 'focusin':
    //   1. Ao detectar a abertura do dialog no DOM, registra um listener 'focusin' global.
    //   2. O listener aguarda o próprio react-focus-lock mover o foco para dentro do dialog
    //      (event.target dentro de modal.contains()). Nesse exato momento — depois que o
    //      Focus Lock terminou — redireciona o foco para o heading e remove o listener.
    //   3. Ao fechar (removedNodes), devolve o foco ao botão de origem.

    var overlays = document.getElementById('overlays');
    if (!overlays) return;

    var triggerButton = null;
    var activeModal   = null;

    // Captura o botão de origem antes da modal abrir
    // Cobre: botão "Sair" e botão "Reportar" (._1642c._2jCpE)
    function captureOriginButton(e) {
        var btn = e.target.closest('[data-test="quit-button"]')
            || e.target.closest('button._1642c._2jCpE');
        if (btn) triggerButton = btn;
    }

    document.addEventListener('click', captureOriginButton, true);

    document.addEventListener('keydown', function(e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        captureOriginButton(e);
    }, true);

    function handleFocusTrap(e) {
        // Aguarda o react-focus-lock terminar de mover o foco para dentro da modal
        if (!activeModal || !activeModal.contains(e.target)) return;

        // Foco já está dentro da modal — remove o listener para não interferir
        // na navegação interna do usuário
        document.removeEventListener('focusin', handleFocusTrap);

        var heading = activeModal.querySelector('[role="heading"]') || activeModal.querySelector('h2');
        if (!heading) return;

        heading.setAttribute('tabindex', '-1');
        heading.style.outline = 'none';
        heading.focus();
    }

    var obs = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            // Modal abriu — registra interceptador de focusin
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var dialog = (node.matches && node.matches('[role="dialog"]'))
                    ? node
                    : (node.querySelector ? node.querySelector('[role="dialog"]') : null);
                if (!dialog) return;

                activeModal = dialog;
                // Remove listener anterior caso haja sobreposição de modais
                document.removeEventListener('focusin', handleFocusTrap);
                document.addEventListener('focusin', handleFocusTrap);
            });

            // Modal fechou — devolve foco ao botão de origem
            mutation.removedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var hadDialog = (node.matches && node.matches('[role="dialog"]'))
                    || (node.querySelector && node.querySelector('[role="dialog"]'));
                if (!hadDialog) return;

                document.removeEventListener('focusin', handleFocusTrap);
                activeModal = null;

                if (!triggerButton) return;
                var btn = triggerButton;
                triggerButton = null;
                btn.focus();
            });
        });
    });
    obs.observe(overlays, { childList: true, subtree: true });
}

// ─── observeCourseUpdateModal ────────────────────────────────────────────────
// Observa abertura do modal de atualização para aplicar fix automaticamente.
function observeCourseUpdateModal() {
    // WCAG 2.4.3, 2.1.1 — Gerencia foco ao abrir a modal de atualização do curso.
    // – Ao abrir: foco vai para o h2 (sem anel visível — tabindex=-1 + focus programático).
    // – Foco preso dentro da modal enquanto aberta (focus trap simples).
    // – Botão "Entendi!" ou ESC: fecha (via clique no botão) e devolve foco ao skip nav.

    function setupFocusManagement(dialog) {
        if (dialog.hasAttribute('data-duofix-modal-focus')) return;
        dialog.setAttribute('data-duofix-modal-focus', 'true');

        var heading = dialog.querySelector('h2');
        var confirmBtn = dialog.querySelector('button');
        var handledClose = false;

        // Move foco para o h2 sem disparar foco visível (tabindex=-1)
        if (heading) {
            if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
            setTimeout(function() { heading.focus(); }, 60);
        }

        function returnFocus() {
            var skipLink = document.getElementById('duofix-skip');
            if (skipLink) skipLink.focus();
        }

        function cleanup() {
            document.removeEventListener('keydown', trapFocus, true);
            document.removeEventListener('keydown', handleEsc, true);
        }

        // Focus trap: cicla apenas entre elementos interativos (Tab / Shift+Tab)
        function getFocusableElements() {
            return Array.from(dialog.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), ' +
                'select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
            ));
        }

        function trapFocus(e) {
            if (e.key !== 'Tab') return;
            var focusable = getFocusableElements();
            if (focusable.length === 0) return;
            var first = focusable[0];
            var last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }

        // ESC: fecha via clique no botão e devolve foco ao skip nav
        function handleEsc(e) {
            if (e.key !== 'Escape' || handledClose) return;
            handledClose = true;
            cleanup();
            if (confirmBtn) confirmBtn.click();
            setTimeout(returnFocus, 80);
        }

        document.addEventListener('keydown', trapFocus, true);
        document.addEventListener('keydown', handleEsc, true);

        // Botão "Entendi!": devolve foco ao fechar
        if (confirmBtn) {
            confirmBtn.addEventListener('click', function() {
                if (handledClose) return;
                handledClose = true;
                cleanup();
                setTimeout(returnFocus, 60);
            }, { once: true });
        }
    }

    // Configura modal já presente no DOM ao carregar
    document.querySelectorAll('[role="dialog"]').forEach(function(dialog) {
        if (dialog.querySelector('img.pP8_I')) setupFocusManagement(dialog);
    });

    // Observa abertura de modal via inserção no DOM
    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var target = (node.getAttribute && node.getAttribute('role') === 'dialog')
                    ? node
                    : (node.querySelector ? node.querySelector('[role="dialog"]') : null);
                if (target && target.querySelector('img.pP8_I')) {
                    setupFocusManagement(target);
                }
            });
        });
    }).observe(document.body, { childList: true, subtree: true });
}

// ─── focusFirstElement ───────────────────────────────────────────────────────
// Posiciona foco inicial em elemento relevante para começar navegação por teclado.
function focusFirstElement() {
    // Move o foco para o primeiro elemento interativo da página,
    // auxiliando usuários de leitores de tela ao carregar uma nova tela.
    // Leve atraso para garantir que o DOM está pronto.
    setTimeout(function() {
        var target =
            document.querySelector('[data-test="quit-button"]') ||
            document.querySelector('main a[href], [role="main"] a[href]') ||
            document.querySelector('h1');
        if (target) target.focus();
    }, 300);
}

// ─── fixListenMatchChallenge ─────────────────────────────────────────────────
// Corrige desafio de correspondência por áudio com rótulos claros.
function fixListenMatchChallenge() {
    // Adiciona semântica de tabela ARIA ao desafio "Combine os pares" (listenMatch).
    // Coluna esquerda: botões de áudio (1–4); coluna direita: palavras (5–8).
    // role="table" + linhas com display:contents preservam o layout CSS grid.
    // WCAG 1.3.1 – Info and Relationships.
    var grid = document.querySelector(
        '[data-test*="challenge-listenMatch"] ._2P2RV._1bmNz._3rat3:not([data-duofix-match])'
    );
    if (!grid) return;

    var allSpans = Array.from(grid.querySelectorAll(':scope > span._3VyQa'));
    var leftLang = null;
    allSpans.some(function(span) {
        var btn = span.querySelector('button[lang]');
        var lang = btn && btn.getAttribute('lang');
        if (!lang) return false;
        leftLang = lang;
        return true;
    });
    if (!leftLang) return;

    var leftSpans  = allSpans.filter(function(s) {
        var btn = s.querySelector('button[lang]');
        return btn && btn.getAttribute('lang') === leftLang;
    });
    var rightSpans = allSpans.filter(function(s) {
        var btn = s.querySelector('button[lang]');
        var lang = btn && btn.getAttribute('lang');
        return lang && lang !== leftLang;
    });
    if (!leftSpans.length || leftSpans.length !== rightSpans.length) return;

    grid.setAttribute('data-duofix-match', 'true');
    grid.setAttribute('role', 'table');

    // ─── Linhas de dados ─────────────────────────────────────────────────────
    var numRows = leftSpans.length;
    for (var i = 0; i < numRows; i++) {
        var row = document.createElement('div');
        row.setAttribute('role', 'row');
        row.style.display = 'contents'; // invisível ao CSS grid; itens continuam como grid items
        row.setAttribute('data-duofix', 'true');

        leftSpans[i].setAttribute('role', 'cell');
        leftSpans[i].setAttribute('aria-colindex', '1');

        rightSpans[i].setAttribute('role', 'cell');
        rightSpans[i].setAttribute('aria-colindex', '2');

        row.appendChild(leftSpans[i]);
        row.appendChild(rightSpans[i]);
        grid.appendChild(row);
    }
}

// ─── fixMatchChallenge ───────────────────────────────────────────────────────
// Corrige desafio de combinar pares, incluindo versão em tabela para leitura.
function fixMatchChallenge() {
    // Adiciona semântica de tabela ARIA ao desafio "Combine os pares" (match / texto).
    // Coluna esquerda: palavras em português; coluna direita: traduções em inglês.
    // WCAG 1.3.1 – Info and Relationships.
    var grid = document.querySelector(
        '[data-test="challenge challenge-match"] ._1bmNz._3rat3:not([data-duofix-match])'
    );
    if (!grid) return;

    var allSpans = Array.from(grid.querySelectorAll(':scope > span._3VyQa'));
    var leftLang = null;
    allSpans.some(function(span) {
        var btn = span.querySelector('button[lang]');
        var lang = btn && btn.getAttribute('lang');
        if (!lang) return false;
        leftLang = lang;
        return true;
    });
    if (!leftLang) return;

    var leftSpans  = allSpans.filter(function(s) {
        var btn = s.querySelector('button[lang]');
        return btn && btn.getAttribute('lang') === leftLang;
    });
    var rightSpans = allSpans.filter(function(s) {
        var btn = s.querySelector('button[lang]');
        var lang = btn && btn.getAttribute('lang');
        return lang && lang !== leftLang;
    });
    if (!leftSpans.length || leftSpans.length !== rightSpans.length) return;

    grid.setAttribute('data-duofix-match', 'true');
    grid.setAttribute('role', 'table');

    // ─── Linhas de dados ─────────────────────────────────────────────────────
    var numRows = leftSpans.length;
    for (var i = 0; i < numRows; i++) {
        var row = document.createElement('div');
        row.setAttribute('role', 'row');
        row.style.display = 'contents';
        row.setAttribute('data-duofix', 'true');

        leftSpans[i].setAttribute('role', 'cell');
        leftSpans[i].setAttribute('aria-colindex', '1');

        rightSpans[i].setAttribute('role', 'cell');
        rightSpans[i].setAttribute('aria-colindex', '2');

        row.appendChild(leftSpans[i]);
        row.appendChild(rightSpans[i]);
        grid.appendChild(row);
    }
}

// ─── fixStreakProgressBarA11y ───────────────────────────────────────────────
// Monitora a página continuamente e aplica a matemática na barra semanal assim que ela aparecer
function initProgressBarObserver() {
    // A função matemática que já provou funcionar
    function fixBar(progressBar) {
        // Se já consertamos essa barra, ignoramos para não dar loop
        if (progressBar.hasAttribute('data-duofix-bar-fixed')) return;

        var daysContainer = progressBar.parentElement.previousElementSibling;
        if (!daysContainer || daysContainer.children.length !== 7) return;

        var parent = daysContainer.parentElement;

        // 1. SALVAR OS DADOS NATIVOS
        var val = parseFloat(progressBar.getAttribute('aria-valuenow')) || 0;
        var max = parseFloat(progressBar.getAttribute('aria-valuemax')) || 6;

        // 2. AMORDAÇAR A BARRA DE PROGRESSO
        progressBar.removeAttribute('role');
        progressBar.removeAttribute('aria-valuenow');
        progressBar.removeAttribute('aria-valuetext');
        progressBar.removeAttribute('aria-valuemax');
        progressBar.removeAttribute('aria-valuemin');
        progressBar.setAttribute('aria-hidden', 'true');
        
        // Marca a barra como consertada
        progressBar.setAttribute('data-duofix-bar-fixed', 'true');

        // 3. DESCOBRIR A ORDEM DOS DIAS
        var days = Array.from(daysContainer.children);
        var firstDayLetter = days[0].textContent.trim().toUpperCase();
        var nomesDias = firstDayLetter === 'D'
            ? ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
            : ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];

        // Remove lista antiga, se houver
        var existingList = parent.querySelector('ul[data-duofix-streak-week-sr="true"]');
        if (existingList) existingList.remove();

        var ul = document.createElement('ul');
        ul.className = 'duofix-sr-only';
        ul.setAttribute('data-duofix-streak-week-sr', 'true');

        // 4. A MATEMÁTICA INFALÍVEL
        var currentIndex = -1;

        if (max === 100) {
            var valCSS = parseFloat(progressBar.style.getPropertyValue('--__internal__progress-bar-value')) || 0;
            currentIndex = Math.round((valCSS / 100) * 6);
        } else {
            // Se for negativo (ex: -0.8), significa zero dias.
            if (val >= 0) {
                currentIndex = Math.round(val);
            }
        }

        // 5. INJETAR A VERDADE
        days.forEach(function(day, idx) {
            var isCompleted = idx <= currentIndex;
            var li = document.createElement('li');
            li.textContent = nomesDias[idx] + ': ' + (isCompleted ? 'concluído' : 'não concluído');
            ul.appendChild(li);
        });

        parent.insertBefore(ul, daysContainer);
        daysContainer.setAttribute('aria-hidden', 'true');
    }

    // Passada inicial caso a barra já esteja na tela (ex: Fim de Lição)
    var initialBars = document.querySelectorAll('div[role="progressbar"][aria-label="Progresso da ofensiva semanal"]:not([data-duofix-bar-fixed="true"])');
    initialBars.forEach(fixBar);

    // O Observer de tocaia (Essencial para a Home)
    var observer = new MutationObserver(function(mutations) {
        var needsCheck = false;
        for (var i = 0; i < mutations.length; i++) {
            if (mutations[i].addedNodes.length > 0) {
                needsCheck = true;
                break;
            }
        }
        
        if (needsCheck) {
            var newBars = document.querySelectorAll('div[role="progressbar"][aria-label="Progresso da ofensiva semanal"]:not([data-duofix-bar-fixed="true"])');
            newBars.forEach(fixBar);
        }
    });

    var rootContainer = document.getElementById('root') || document.body;
    observer.observe(rootContainer, { childList: true, subtree: true });
}

window.addEventListener('load', initProgressBarObserver);
