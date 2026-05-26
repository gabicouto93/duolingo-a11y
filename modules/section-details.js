// =============================================================================
// Duolingo A11y - modules/section-details.js
// MÓDULO: /sections/details/:id — Página de detalhes de seção
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Corrige acessibilidade da página /sections/details/N do Duolingo:
//   título, ordem de leitura, headings, breadcrumb, acordeons CEFR,
//   itens de nível CEFR, modais de conceitos gramaticais e contraste.
//
// ORDEM DE CHAMADAS EM fixSectionDetailsPage():
//   1. _fixSectionDetailsTitle()          — WCAG 2.4.2: título da página
//   2. _fixSectionDetailsReadingOrder()   — WCAG 1.3.2: ordem do DOM
//   3. _fixSectionDetailsBreadcrumb()     — WCAG 2.4.8: localização
//   4. _fixSectionDetailsHeadings()       — WCAG 1.3.1: hierarquia de títulos
//   5. _fixSectionDetailsCEFRPhrase()     — aria-expanded + oculta áudios
//   6. _fixSectionDetailsCEFRLevels()     — aria-expanded + ordem do conteúdo
//   7. _fixSectionDetailsCEFRItems()      — leitura unificada + contraste
//   8. _fixSectionDetailsGrammar()        — modais semânticos + foco
//   9. _fixSectionDetailsContrast()       — WCAG 1.4.3: contraste de cor
//
// =============================================================================

// Rastreia qual cabeçalho gramatical abriu o modal mais recente
var _sectionGrammarLastTrigger = null;

// ─── Estado global de hint-tokens na página de detalhes de seção ──────────────
// Compartilhado por _observeSectionDetailsHintPopovers (cobre todos os tokens:
// seção CEFR, itens de nível CEFR e modais gramaticais).
var _sectionHintActiveToken = null;
var _sectionHintInlineList  = null;
var _sectionHintActivePopup = null;

// ─── Ponto de entrada ────────────────────────────────────────────────────────
function fixSectionDetailsPage() {
    if (!/\/sections\/details\/\d+/.test(location.pathname)) return;

    _fixSectionDetailsTitle();

    var wl71D = document.querySelector('.wl71D');
    if (!wl71D) return;

    _fixSectionDetailsReadingOrder(wl71D);

    var contentEl = wl71D.querySelector(':scope > ._2HEhk');
    if (!contentEl) return;

    _fixSectionDetailsBreadcrumb(contentEl);
    _fixSectionDetailsHeadings(contentEl);
    _fixSectionDetailsCEFRPhrase(contentEl);
    _observeSectionDetailsHintPopovers();  // cobre todos os hint-tokens da página
    _fixSectionDetailsCEFRLevels(contentEl);
    _fixSectionDetailsCEFRItems(contentEl);
    _fixSectionDetailsGrammar(contentEl);
    _fixSectionDetailsContrast(contentEl);
}

// ─── 1. Título da página (WCAG 2.4.2) ────────────────────────────────────────
//
// Define document.title como "Duolingo - Seção N", onde N é o número
// extraído do pathname /sections/details/N.
//
function _fixSectionDetailsTitle() {
    var m = location.pathname.match(/\/sections\/details\/(\d+)/);
    if (!m) return;
    var expected = 'Duolingo - Seção ' + m[1];
    if (document.title !== expected) document.title = expected;
}

// ─── 2. Ordem de leitura (WCAG 1.3.2) ────────────────────────────────────────
//
// O Duolingo coloca ._2SBm1 (sidebar) antes de ._2HEhk (conteúdo) no DOM,
// mas visualmente o conteúdo aparece à esquerda e a sidebar à direita.
// Mover ._2HEhk para antes de ._2SBm1 corrige a ordem para leitores de tela.
// O atributo data-duofix-section aciona regras CSS que compensam a inversão
// visual (flex-direction: row em vez de row-reverse).
//
function _fixSectionDetailsReadingOrder(wl71D) {
    var trail = wl71D.querySelector(':scope > ._2HEhk');
    var sidebar = wl71D.querySelector(':scope > ._2SBm1');
    if (!trail || !sidebar) return;

    if (sidebar.compareDocumentPosition(trail) & Node.DOCUMENT_POSITION_FOLLOWING) {
        wl71D.insertBefore(trail, sidebar);
    }
    if (!wl71D.hasAttribute('data-duofix-section')) {
        wl71D.setAttribute('data-duofix-section', 'true');
    }
}

// ─── 3. Breadcrumb (WCAG 2.4.8) ──────────────────────────────────────────────
//
// Envolve ._14Seh em <nav aria-label="Localização"> para expor a trilha de
// navegação como landmark. O botão "A1 • VER DETALHES" recebe aria-current="page"
// para indicar que representa a página atual.
//
function _fixSectionDetailsBreadcrumb(contentEl) {
    var crumbEl = contentEl.querySelector('._14Seh:not([data-duofix-section-crumb])');
    if (!crumbEl) return;
    crumbEl.setAttribute('data-duofix-section-crumb', 'true');

    if (!crumbEl.closest('nav[data-duofix-section-nav]')) {
        var nav = document.createElement('nav');
        nav.setAttribute('aria-label', 'Localização');
        nav.setAttribute('data-duofix-section-nav', 'true');
        crumbEl.parentNode.insertBefore(nav, crumbEl);
        nav.appendChild(crumbEl);
    }

    var detailsBtn = crumbEl.querySelector('button._2rQ98._1GQxS');
    if (detailsBtn && !detailsBtn.getAttribute('aria-current')) {
        detailsBtn.setAttribute('aria-current', 'page');
    }
}

// ─── 4. Hierarquia de títulos (WCAG 1.3.1) ───────────────────────────────────
//
// O logo do Duolingo já é h1 (via fixLogoHeading). Por isso:
//   h1._1z1DE "Seção N" → h2 sr-only + aria-hidden no original
//   h1._1NozB "Nível A1 do CEFR" e "Conceitos gramaticais" → h3
//     (via role="heading" aria-level="3" no h1 existente)
//
function _fixSectionDetailsHeadings(contentEl) {
    // "Seção N" → h2 semântico
    contentEl.querySelectorAll('h1._1z1DE:not([data-duofix-section-h])').forEach(function(h1) {
        h1.setAttribute('data-duofix-section-h', 'true');
        h1.setAttribute('aria-hidden', 'true');
        var h2 = document.createElement('h2');
        h2.className = 'duofix-sr-only';
        h2.textContent = h1.textContent.trim();
        h1.parentNode.insertBefore(h2, h1);
    });

    // "Nível A1 do CEFR" e "Conceitos gramaticais" → h3
    contentEl.querySelectorAll('h1._1NozB:not([data-duofix-section-h3])').forEach(function(h1) {
        h1.setAttribute('data-duofix-section-h3', 'true');
        h1.setAttribute('role', 'heading');
        h1.setAttribute('aria-level', '3');
    });
}

// ─── 5. Tokens de frase do CEFR (._2EIwv > ._1kJSC) ─────────────────────────
//
// Limpa artefatos de versões anteriores em ._1kJSC e mantém o bloco sem
// aria-expanded inválido. A lógica de popover (aria-expanded nos tokens +
// lista inline) é tratada globalmente por _observeSectionDetailsHintPopovers(),
// que cobre todos os hint-tokens da página (seção CEFR, modais gramaticais…).
//
function _fixSectionDetailsCEFRPhrase(contentEl) {
    var phraseCont = contentEl.querySelector('._2EIwv');
    if (!phraseCont) return;

    var cefrBlock = phraseCont.querySelector('._1kJSC:not([data-duofix-cefr-phrase])');
    if (!cefrBlock) return;
    cefrBlock.setAttribute('data-duofix-cefr-phrase', 'true');
    cefrBlock.removeAttribute('aria-expanded');

    // Remove botão sr-only de toggle injetado por versão anterior
    var oldToggle = cefrBlock.querySelector('[data-duofix-cefr-toggle]');
    if (oldToggle && oldToggle.parentNode) oldToggle.parentNode.removeChild(oldToggle);

    // Restaura botões de áudio ocultados por versão anterior
    phraseCont.querySelectorAll('button[data-duofix-cefr-audio]').forEach(function(ab) {
        ab.removeAttribute('aria-hidden');
        ab.removeAttribute('tabindex');
    });

    // ── Separa frases em linhas distintas para o leitor de tela ─────────────
    // Tokens de frases como "I am from Mexico City." e "I speak Spanish." ficam
    // dentro de ._3X015 inline. Para que o NVDA os leia em linhas separadas:
    //   1. Cada token recebe aria-label com o texto + pontuação que o segue.
    //   2. Spans que contêm apenas pontuação entre tokens ficam aria-hidden.
    phraseCont.querySelectorAll('._3X015 [data-test="hint-token"]:not([data-duofix-phrase-label])').forEach(function(tok) {
        tok.setAttribute('data-duofix-phrase-label', 'true');
        // Captura pontuação imediatamente após o token (nó de texto ou span)
        var suffix = '';
        var next = tok.nextSibling;
        while (next) {
            var t = (next.textContent || '').trim();
            if (t && /^[.!?,;:]/.test(t)) { suffix = t.charAt(0); break; }
            if (t) break;
            next = next.nextSibling;
        }
        tok.setAttribute('aria-label', tok.textContent.trim() + suffix);
    });
    // Oculta spans de pontuação pura entre tokens (evita concatenação pelo NVDA)
    phraseCont.querySelectorAll('._3X015 span').forEach(function(sp) {
        if (!sp.querySelector('[data-test="hint-token"]') && /^[\s.!?,;:]+$/.test(sp.textContent)) {
            sp.setAttribute('aria-hidden', 'true');
        }
    });

    // Injeta <br> (SEM aria-hidden) antes de cada token não-inicial para forçar
    // quebra de linha no buffer virtual do NVDA. O <br> deve ser visível ao AT;
    // com aria-hidden="true" o NVDA o ignora e os tokens ficam na mesma linha.
    // Também remove aria-hidden de <br> injetados por versão anterior do código.
    phraseCont.querySelectorAll('br[aria-hidden]').forEach(function(br) {
        br.removeAttribute('aria-hidden');
        br.setAttribute('data-duofix-phrase-br', 'true');
    });
    phraseCont.querySelectorAll('._3X015 > span').forEach(function(outerSpan) {
        var tokens = Array.from(outerSpan.querySelectorAll('[data-test="hint-token"]'));
        tokens.slice(1).forEach(function(tok) {
            var prev = tok.previousElementSibling;
            if (!prev || prev.tagName !== 'BR') {
                var br = document.createElement('br');
                br.setAttribute('data-duofix-phrase-br', 'true');
                tok.parentNode.insertBefore(br, tok);
            }
        });
    });

    // ── Observer geral: impede que React reponha aria-expanded no cefrBlock ──
    if (!phraseCont._duofixCefrPhraseObs) {
        phraseCont._duofixCefrPhraseObs = true;
        var obs = new MutationObserver(function() {
            if (!document.contains(cefrBlock)) return;
            cefrBlock.removeAttribute('aria-expanded');
            phraseCont.querySelectorAll('button[data-duofix-cefr-audio]').forEach(function(ab) {
                ab.removeAttribute('aria-hidden');
                ab.removeAttribute('tabindex');
            });
        });
        obs.observe(phraseCont, { childList: true, subtree: true });
    }
}

// ─── Observador global de hint-token popovers na página de seção ─────────────
//
// Todos os hint-tokens da página (seção CEFR, listas de nível, modais
// gramaticais) usam o MESMO padrão: ao serem ativados, o Duolingo renderiza
// o popover em #overlays como ._3zpnU._3OfAS com ._36bu_ contendo a tradução.
//
// Esta função instala UMA única vez:
//   • Listeners globais de mousedown/focus para rastrear o token ativo.
//   • MutationObserver em #overlays que, ao detectar o popover:
//       – Oculta o nó original do AT (aria-hidden="true").
//       – Injeta <ul role="list"> imediatamente após o token.
//       – Seta aria-expanded="true" no token.
//     E ao detectar remoção, reverte tudo.
//
// Guard pathname: o observer não age fora de /sections/details/ (evita
// conflito com lições em navegação SPA).
//
function _observeSectionDetailsHintPopovers() {
    var overlays = document.getElementById('overlays') || document.body;
    if (overlays._duofixSectionHintObs) return;
    overlays._duofixSectionHintObs = true;

    // Rastreia o último token ativado por qualquer meio (mouse, teclado, NVDA)
    document.addEventListener('mousedown', function(e) {
        var tok = e.target.closest('[data-test="hint-token"]');
        if (tok) _sectionHintActiveToken = tok;
    }, true);
    document.addEventListener('focus', function(e) {
        if (e.target && e.target.getAttribute &&
                e.target.getAttribute('data-test') === 'hint-token') {
            _sectionHintActiveToken = e.target;
        }
    }, true);

    new MutationObserver(function(mutations) {
        // Guard: só age em páginas de seção (previne conflito com lições em SPA)
        if (!/\/sections\/details\/\d+/.test(location.pathname)) return;

        mutations.forEach(function(m) {
            // ── Popover apareceu ──────────────────────────────────────────────
            m.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                // Identifica popover de hint-token: ._3zpnU._3OfAS com ._36bu_ dentro
                if (!node.classList || !node.classList.contains('_3zpnU') ||
                        !node.classList.contains('_3OfAS')) return;
                var content = node.querySelector('._36bu_');
                if (!content) return;

                var tok = _sectionHintActiveToken;
                if (!tok) {
                    // Fallback NVDA: Browse Mode mantém foco no token ativado
                    var ae = document.activeElement;
                    if (ae && ae.getAttribute && ae.getAttribute('data-test') === 'hint-token') {
                        tok = ae;
                    }
                }
                if (!tok) return;

                var popText = content.textContent.trim();
                if (!popText) return;

                // Oculta o popover original do AT (posição DOM: final da página)
                node.setAttribute('aria-hidden', 'true');
                _sectionHintActivePopup = node;

                // Remove lista inline anterior (outro token estava expandido)
                if (_sectionHintInlineList && _sectionHintInlineList.parentNode) {
                    _sectionHintInlineList.parentNode.removeChild(_sectionHintInlineList);
                }

                // Injeta lista inline imediatamente após o token ativo
                _sectionHintInlineList = document.createElement('ul');
                _sectionHintInlineList.setAttribute('role', 'list');
                var tokLabel = (tok.getAttribute('aria-label') || tok.textContent || '').trim();
                // Usa rótulo "Tradução de X" apenas para tokens dentro de frases (._3X015);
                // tokens dentro de explicações/conceitos (ex: "verbo") não recebem rótulo.
                if (tok.closest('._3X015')) {
                    _sectionHintInlineList.setAttribute('aria-label', 'Tradução de "' + tokLabel + '"');
                }
                var li = document.createElement('li');
                li.textContent = popText;
                _sectionHintInlineList.appendChild(li);
                tok.parentNode.insertBefore(_sectionHintInlineList, tok.nextSibling);

                tok.setAttribute('aria-expanded', 'true');
                _sectionHintActiveToken = tok;

                // Anuncia o conteúdo via live region para que o NVDA verbalize
                // independentemente do modo (Browse ou Forms) e da primeira ativação.
                var liveEl = document.getElementById('duofix-live');
                if (liveEl) {
                    liveEl.textContent = '';
                    setTimeout(function() { liveEl.textContent = popText; }, 50);
                }
            });

            // ── Popover fechou ────────────────────────────────────────────────
            m.removedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                if (node !== _sectionHintActivePopup) return;

                _sectionHintActivePopup = null;
                if (_sectionHintInlineList && _sectionHintInlineList.parentNode) {
                    _sectionHintInlineList.parentNode.removeChild(_sectionHintInlineList);
                    _sectionHintInlineList = null;
                }
                if (_sectionHintActiveToken) {
                    _sectionHintActiveToken.setAttribute('aria-expanded', 'false');
                }
            });
        });
    }).observe(overlays, { childList: true });
}

// ─── 6. Acordeon "Todos os níveis do CEFR" (.AdHI2._1OHQd em ._179rq) ────────
//
// Problemas corrigidos:
//   a) div sem role usava aria-expanded → inválido (axe "ARIA attribute not allowed")
//      Solução: role="button" torna o div um controle semântico válido para
//      aria-expanded (sem botões nativos aninhados, então role=button é seguro)
//   b) Sem suporte a teclado → keydown Enter/Space dispara click
//
// Nota: NÃO movemos ._34RH9 — o React já o renderiza imediatamente após o botão.
// Mover o nó via DOM direto fazia o React perder o controle do elemento, impedindo
// o fechamento do acordeon (o nó "solto" permanecia no DOM mesmo após o toggle).
//
function _fixSectionDetailsCEFRLevels(contentEl) {
    var cefrSection = contentEl.querySelector('._179rq');
    if (!cefrSection) return;

    var btn = cefrSection.querySelector('.AdHI2._1OHQd:not([data-duofix-cefr-levels])');
    if (!btn) return;
    btn.setAttribute('data-duofix-cefr-levels', 'true');

    // role="button" valida o uso de aria-expanded; sem botões aninhados aqui
    if (btn.getAttribute('role') !== 'button') btn.setAttribute('role', 'button');
    if (!btn.hasAttribute('tabindex'))          btn.setAttribute('tabindex', '0');

    function _isCefrLevelsExpanded() {
        return !!(cefrSection.querySelector('._34RH9'));
    }

    btn.setAttribute('aria-expanded', _isCefrLevelsExpanded() ? 'true' : 'false');

    // ── Suporte a teclado ────────────────────────────────────────────────────
    // stopPropagation impede que o onKeyDown delegado do React também processe
    // Enter/Space (o que causaria duplo toggle: abrir+fechar imediato).
    // Atualização otimista de aria-expanded garante que o NVDA verbalize o
    // estado correto imediatamente (antes do MutationObserver confirmar).
    if (!btn._duofixCefrLevelsKeydown) {
        btn._duofixCefrLevelsKeydown = true;
        btn.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                var willOpen = !_isCefrLevelsExpanded();
                btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
                btn.click();
            }
        });
    }

    if (!cefrSection._duofixCefrLevelsObs) {
        cefrSection._duofixCefrLevelsObs = true;
        var obs = new MutationObserver(function() {
            var exp = _isCefrLevelsExpanded();
            btn.setAttribute('aria-expanded', exp ? 'true' : 'false');
            // Quando o acordeon abre, React cria novos nós ._1ukhN sem marcação.
            // Re-aplica role, aria-label e separador nos itens frescos.
            if (exp) _fixSectionDetailsCEFRItems(contentEl);
        });
        obs.observe(cefrSection, { childList: true, subtree: true });
    }
}

// ─── 7. Itens de nível CEFR (._1ukhN) ────────────────────────────────────────
//
// Cada ._1ukhN tem dois spans: nível (ex: "A2") e descrição.
// Para que o NVDA leia cada item numa linha separada usamos a semântica de lista:
//   - ._34RH9 (container) → role="list"
//   - ._1ukhN (item)      → role="listitem"
//   - levelSpan           → visível, não aria-hidden, cor #595959
//   - sep (": ")          → span visível sem aria-hidden — NVDA lê "A1: frase..."
//   - textSpan            → visível, não aria-hidden, cor #595959
//   - Botões de áudio     → acessíveis (não ocultados)
//
// Separador visível ": " injectado entre nível e descrição: NVDA lê-o em browse
// mode como parte do fluxo de texto, criando a leitura natural "A1: I am from..."
// sem juntar tudo num bloco. aria-label em listitem é ignorado pelo NVDA em browse
// mode — a solução é puramente ao nível do texto do DOM.
//
function _fixSectionDetailsCEFRItems(contentEl) {
    // Container do conteúdo expandido → role="list" para criar quebras de linha no NVDA
    contentEl.querySelectorAll('._34RH9:not([data-duofix-cefr-list])').forEach(function(list) {
        list.setAttribute('data-duofix-cefr-list', 'true');
        list.setAttribute('role', 'list');
    });

    // Guard "v4": re-processa itens v1/v2/v3 para usar apenas o span visível ": "
    // sem aria-hidden nem span sr-only com ponto (que o NVDA anunciava como "ponto").
    contentEl.querySelectorAll('._1ukhN:not([data-duofix-cefr-item="v4"])').forEach(function(item) {
        item.setAttribute('data-duofix-cefr-item', 'v4');

        // ── Remove artefatos de versões anteriores ────────────────────────────
        item.querySelectorAll('[data-duofix-cefr-prefix], [data-duofix-cefr-sep], [data-duofix-cefr-sr-sep]').forEach(function(el) {
            if (el.parentNode) el.parentNode.removeChild(el);
        });
        item.removeAttribute('aria-label');

        // Usa :scope > span para selecionar filhos diretos APÓS remover prefixo sr-only
        var levelSpan = item.querySelector(':scope > span:nth-child(1)');
        var textSpan  = item.querySelector(':scope > span:nth-child(2)');
        var levelText = levelSpan ? levelSpan.textContent.trim() : '';
        var descText  = textSpan  ? textSpan.textContent.trim()  : '';

        if (levelText || descText) {
            item.setAttribute('role', 'listitem');
        }

        // Remove aria-hidden indevidamente colocado pela versão anterior
        if (levelSpan) levelSpan.removeAttribute('aria-hidden');
        if (textSpan)  textSpan.removeAttribute('aria-hidden');

        // ── Separador ": " entre nível e descrição ───────────────────────────
        // Span visível injectado entre levelSpan e textSpan; sem aria-hidden para
        // que o NVDA o leia como parte do fluxo de texto: "A1: I am from..."
        if (levelSpan && levelText) {
            var sep = document.createElement('span');
            sep.setAttribute('data-duofix-cefr-sep', 'true');
            sep.textContent = ': ⁠'; // espaco + Word Joiner (U+2060): impede NVDA de cortar o espaco final do span
            sep.style.setProperty('color', '#595959', 'important');
            if (levelSpan.nextSibling) {
                levelSpan.parentNode.insertBefore(sep, levelSpan.nextSibling);
            } else {
                levelSpan.parentNode.appendChild(sep);
            }
        }

        // Contraste: levelSpan e textSpan com cor acessível sobre fundo claro.
        // !important no span pai NÃO sobrescreve color inline em spans filhos (ex: --color-hare).
        // Aplicamos também diretamente nos spans internos.
        if (levelSpan) {
            levelSpan.style.setProperty('color', '#595959', 'important'); // 7.0:1
            levelSpan.querySelectorAll('span').forEach(function(s) {
                s.style.setProperty('color', '#595959', 'important');
            });
        }
        if (textSpan) {
            textSpan.style.setProperty('color', '#595959', 'important');  // 7.0:1 (era #666666/5.74:1)
            textSpan.querySelectorAll('span').forEach(function(s) {
                s.style.setProperty('color', '#595959', 'important');
            });
        }
        item.setAttribute('data-duofix-cefr-contrast', 'true');

        // Nota: aria-label em role="listitem" é ignorado pelo NVDA em modo de navegação.
        // A leitura "A1: frase" é garantida pelo span ": " visível no fluxo do DOM.

        // Botões de áudio: restaura se foram ocultados por versão anterior
        item.querySelectorAll('button[data-duofix-cefr-audio]').forEach(function(ab) {
            ab.removeAttribute('aria-hidden');
            ab.removeAttribute('tabindex');
        });
    });

}

// ─── 8. Conceitos gramaticais — modais semânticos (._27Zqu) ──────────────────
//
// Os cabeçalhos .AdHI2._1OHQd em ._27Zqu abrem ._2ccKn com conteúdo gramatical.
// Problemas:
//   a) Faltam role="button" e suporte a teclado nos cabeçalhos
//   b) ._2ccKn não tem semântica de diálogo
//   c) Sem botão "Fechar", trap de foco ou retorno de foco ao trigger
//   d) Conteúdo expandido pode aparecer longe do trigger no DOM
//
// Solução:
//   - Cada .AdHI2._1OHQd → role="button" + tabindex="0"
//     SEM aria-expanded: estes botões abrem diálogos, não acordeões;
//     aria-expanded seria semântica errada (ARIA 1.2 §6.5.3 — só válido em
//     controles que mostram/ocultam conteúdo associado via aria-controls)
//   - MutationObserver detecta ._2ccKn adicionado → _setupSectionGrammarModal()
//   - Modal recebe role="dialog" + aria-modal + botão Fechar + focus trap
//
function _fixSectionDetailsGrammar(contentEl) {
    var grammarSection = contentEl.querySelector('._27Zqu');
    if (!grammarSection) return;

    // Inicializa cada cabeçalho de conceito gramatical
    grammarSection.querySelectorAll('.AdHI2._1OHQd:not([data-duofix-grammar-trigger])').forEach(function(header) {
        header.setAttribute('data-duofix-grammar-trigger', 'true');
        if (header.getAttribute('role') !== 'button') header.setAttribute('role', 'button');
        if (!header.getAttribute('tabindex')) header.setAttribute('tabindex', '0');
        // Sem aria-expanded: este botão abre um diálogo, não alterna visibilidade de conteúdo

        // Suporte a teclado: Enter e Espaço acionam o clique
        if (!header._duofixGrammarKeydown) {
            header._duofixGrammarKeydown = true;
            header.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    header.click();
                }
            });
        }

        // Rastreia qual trigger abriu o modal
        header.addEventListener('click', function() {
            _sectionGrammarLastTrigger = header;
        });
    });

    // Remove aria-expanded de triggers já processados por versão anterior
    grammarSection.querySelectorAll('.AdHI2._1OHQd[data-duofix-grammar-trigger]').forEach(function(h) {
        h.removeAttribute('aria-expanded');
    });

    // Observer para detectar abertura de ._2ccKn
    if (!grammarSection._duofixGrammarObs) {
        grammarSection._duofixGrammarObs = true;
        var obs = new MutationObserver(function(mutations) {
            mutations.forEach(function(m) {
                // ._2ccKn adicionado → configura modal
                m.addedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return;
                    var modal = (node.classList && node.classList.contains('_2ccKn'))
                        ? node
                        : (node.querySelector ? node.querySelector('._2ccKn') : null);
                    if (modal && !modal.hasAttribute('data-duofix-grammar-modal')) {
                        _setupSectionGrammarModal(modal, _sectionGrammarLastTrigger);
                    }
                });
            });
        });
        obs.observe(grammarSection, { childList: true, subtree: true });
    }
}

// Configura semântica de diálogo em ._2ccKn
function _setupSectionGrammarModal(modal, trigger) {
    modal.setAttribute('data-duofix-grammar-modal', 'true');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    // Oculta botões de áudio avulsos do modal do AT — o próprio token/acordeon
    // já reproduz o áudio; esses botões são redundantes para leitores de tela.
    // Usa MutationObserver além de execução imediata para cobrir conteúdo
    // renderizado de forma lazy pelo React após o modal aparecer no DOM.
    function _hideGrammarAudioBtns() {
        modal.querySelectorAll('button[aria-label="Reproduzir áudio"]:not([aria-hidden])').forEach(function(ab) {
            ab.setAttribute('aria-hidden', 'true');
            ab.setAttribute('tabindex', '-1');
        });
    }
    _hideGrammarAudioBtns();
    if (!modal._duofixAudioObs) {
        modal._duofixAudioObs = true;
        var audioObs = new MutationObserver(function() { _hideGrammarAudioBtns(); });
        audioObs.observe(modal, { childList: true, subtree: true });
    }

    // Rótulo do diálogo: texto do trigger
    if (trigger) {
        var triggerText = trigger.textContent.trim();
        if (triggerText) modal.setAttribute('aria-label', triggerText);
    }

    // Move o modal para logo após o trigger no DOM (ordem de leitura)
    if (trigger && trigger.parentNode && document.contains(modal)) {
        var triggerNext = trigger.nextElementSibling;
        if (triggerNext !== modal) {
            trigger.parentNode.insertBefore(modal, triggerNext || null);
        }
    }

    // Botão "Fechar" (adicionado ao final do modal)
    if (!modal.querySelector('[data-duofix-grammar-close]')) {
        var closeBtn = document.createElement('button');
        closeBtn.textContent = 'Fechar';
        closeBtn.setAttribute('type', 'button');
        closeBtn.setAttribute('data-duofix-grammar-close', 'true');
        closeBtn.className = 'duofix-grammar-close-btn';
        modal.appendChild(closeBtn);
        closeBtn.addEventListener('click', function() {
            _closeSectionGrammarModal(trigger);
        });
    }

    // Handler de Esc (anexado ao document; removido quando modal sai do DOM)
    function escHandler(e) {
        if (e.key === 'Escape') {
            e.preventDefault();
            _closeSectionGrammarModal(trigger);
        }
    }
    document.addEventListener('keydown', escHandler);

    // Focus trap dentro do modal
    _addSectionGrammarFocusTrap(modal);

    // Foca o primeiro elemento focável do modal
    setTimeout(function() {
        if (!document.contains(modal)) return;
        var firstFocusable = modal.querySelector(
            'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (firstFocusable) {
            firstFocusable.focus();
        } else {
            modal.setAttribute('tabindex', '-1');
            modal.focus();
        }
    }, 80);

    // Observer de remoção: remove escHandler quando o modal some do DOM
    var removalObs = new MutationObserver(function() {
        if (!document.contains(modal)) {
            document.removeEventListener('keydown', escHandler);
            removalObs.disconnect();
        }
    });
    removalObs.observe(document.body, { childList: true, subtree: true });
}

// Fecha o modal clicando no trigger (toggle) e devolve o foco
function _closeSectionGrammarModal(trigger) {
    if (trigger && document.contains(trigger)) {
        trigger.click();
        setTimeout(function() {
            if (document.contains(trigger)) trigger.focus();
        }, 80);
    }
}

// Focus trap: Tab e Shift+Tab circulam dentro do modal
function _addSectionGrammarFocusTrap(modal) {
    modal.addEventListener('keydown', function(e) {
        if (e.key !== 'Tab') return;
        var focusables = Array.from(modal.querySelectorAll(
            'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )).filter(function(el) {
            return !el.closest('[aria-hidden="true"]') && el.offsetParent !== null;
        });
        if (focusables.length === 0) return;
        var first = focusables[0];
        var last  = focusables[focusables.length - 1];
        if (e.shiftKey) {
            if (document.activeElement === first) { e.preventDefault(); last.focus(); }
        } else {
            if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
        }
    });
}

// ─── 9. Contraste de cor (WCAG 1.4.3) ────────────────────────────────────────
//
// Contextos de cor nesta página:
//   a) Fundo claro (fora do cabeçalho verde):
//      .wLajc "Seções":   #afafaf/2.19:1 → #767676/4.54:1
//      ._1DZ-9 descrição: #777777/4.18:1 → #666666/5.49:1
//
//   b) Cabeçalho verde (.uSx7G, background #00af85):
//      ._1z1DE "Seção N":            branco #fff/2.81:1 < 3:1 → #1a1a1a/6.9:1
//      ._1DZ-9 descrição no verde:   #666666/2.04:1 → #1a1a1a/6.9:1
//      ._9lHjd "A1 · ver detalhes":  vermelho #c01414/2.22:1 → #1a1a1a/6.9:1
//
// Nota: global.js define color:#cc0000 em button._2rQ98 ._9lHjd (sem !important).
// Este bloco roda APÓS global e usa !important → sobrescreve apenas no cabeçalho.
//
// Os itens ._1ukhN já têm contraste corrigido em _fixSectionDetailsCEFRItems().
//
function _fixSectionDetailsContrast(contentEl) {
    // ── Fundo claro ──────────────────────────────────────────────────────────
    contentEl.querySelectorAll('.wLajc:not([data-duofix-sc])').forEach(function(el) {
        el.setAttribute('data-duofix-sc', 'true');
        el.style.setProperty('color', '#767676', 'important');
    });

    // ._1DZ-9 fora do cabeçalho verde (fundo claro): guard = data-duofix-sc
    contentEl.querySelectorAll('._1DZ-9:not([data-duofix-sc])').forEach(function(el) {
        if (!el.closest('.uSx7G')) {
            el.setAttribute('data-duofix-sc', 'true');
            el.style.setProperty('color', '#666666', 'important');
        }
    });

    // ── Cabeçalho verde (.uSx7G) — guard separado para migração correta ──────
    // Usa data-duofix-green-contrast para sobrescrever qualquer fix anterior
    // que tenha aplicado #666666 incorretamente neste contexto de fundo verde.
    var greenHeader = contentEl.querySelector('.uSx7G');
    if (!greenHeader) return;

    // ._1DZ-9 descrição: #666666 sobre #00af85 = 2.04:1 → #1a1a1a/6.9:1
    greenHeader.querySelectorAll('._1DZ-9:not([data-duofix-green-contrast])').forEach(function(el) {
        el.setAttribute('data-duofix-green-contrast', 'true');
        el.style.setProperty('color', '#1a1a1a', 'important');
    });

    // h1 "Seção N": branco sobre #00af85 = 2.81:1 (< 3:1 para texto grande)
    greenHeader.querySelectorAll('h1._1z1DE:not([data-duofix-green-contrast])').forEach(function(el) {
        el.setAttribute('data-duofix-green-contrast', 'true');
        el.style.setProperty('color', '#1a1a1a', 'important');
    });

    // Botão "A1 · ver detalhes": ._9lHjd vermelho sobre verde = 2.22:1
    greenHeader.querySelectorAll('._9lHjd:not([data-duofix-green-contrast])').forEach(function(el) {
        el.setAttribute('data-duofix-green-contrast', 'true');
        el.style.setProperty('color', '#1a1a1a', 'important');
    });
}
