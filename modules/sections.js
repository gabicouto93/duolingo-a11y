// =============================================================================
// Duolingo A11y - modules/sections.js
// MÓDULO: /sections — Página de listagem de todas as seções do curso
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Corrige acessibilidade da página /sections do Duolingo:
//   título, ordem de leitura, hierarquia de títulos, barra de progresso,
//   rótulo do botão Revisar e contraste de cor.
//
// ORDEM DE CHAMADAS EM fixSectionsPage():
//   1. _fixSectionsTitle()           — WCAG 2.4.2: título da página
//   2. _fixSectionsReadingOrder()    — WCAG 1.3.2: DOM antes da sidebar
//   3. _fixSectionsHeadings()        — WCAG 1.3.1: h2 "Seções" + h2/h3 nos cards
//   4. _fixSectionsProgressBar()     — WCAG 4.1.2: label "Progresso da seção"
//   5. _fixSectionsReviewButton()    — WCAG 2.4.6: "Revisar Seção N"
//   6. _fixSectionsContrast()        — WCAG 1.4.3: overrides de cor inline
//
// =============================================================================

// ─── Ponto de entrada ────────────────────────────────────────────────────────
function fixSectionsPage() {
    if (location.pathname !== '/sections') return;

    _fixSectionsTitle();

    var wl71D = document.querySelector('.wl71D');
    if (!wl71D) return;

    _fixSectionsReadingOrder(wl71D);

    var contentEl = wl71D.querySelector(':scope > ._2HEhk');
    if (!contentEl) return;

    _fixSectionsHeadings(contentEl);
    _fixSectionsProgressBar(contentEl);
    _fixSectionsReviewButton(contentEl);
    _fixSectionsContrast(contentEl);
}

// ─── 1. Título da página (WCAG 2.4.2) ────────────────────────────────────────
function _fixSectionsTitle() {
    var expected = 'Duolingo - Seções';
    if (document.title !== expected) document.title = expected;
}

// ─── 2. Ordem de leitura (WCAG 1.3.2) ────────────────────────────────────────
//
// Mesmo padrão do guidebook e da página sections/details: move ._2HEhk
// (conteúdo) para antes de ._2SBm1 (sidebar) no DOM.
// data-duofix-sections aciona regras CSS que compensam o flex-direction.
//
function _fixSectionsReadingOrder(wl71D) {
    var trail   = wl71D.querySelector(':scope > ._2HEhk');
    var sidebar = wl71D.querySelector(':scope > ._2SBm1');
    if (!trail || !sidebar) return;

    if (sidebar.compareDocumentPosition(trail) & Node.DOCUMENT_POSITION_FOLLOWING) {
        wl71D.insertBefore(trail, sidebar);
    }
    if (!wl71D.hasAttribute('data-duofix-sections')) {
        wl71D.setAttribute('data-duofix-sections', 'true');
    }
}

// ─── 3. Hierarquia de títulos (WCAG 1.3.1) ───────────────────────────────────
//
// Estrutura desejada (logo já é h1 via fixLogoHeading):
//   h2 "Seções"           — sr-only, introduz a lista de seções
//     h3 "Seção 1"        — h1._39RQh convertido para h3
//     h3 "Seção 2" …      — idem
//     h3 "Reforço diário" — h1._39RQh convertido para h3 (subordinado a "Seções")
//
function _fixSectionsHeadings(contentEl) {
    // Adiciona h2 sr-only "Seções" antes do primeiro card (._3AIkT)
    var jtqlf = contentEl.querySelector('.JTQLF');
    if (jtqlf && !jtqlf.querySelector('[data-duofix-sections-h2]')) {
        var firstCard = jtqlf.querySelector('._3AIkT');
        if (firstCard) {
            var h2 = document.createElement('h2');
            h2.className = 'duofix-sr-only';
            h2.textContent = 'Seções';
            h2.setAttribute('data-duofix-sections-h2', 'true');
            jtqlf.insertBefore(h2, firstCard);
        }
    }

    // Converte h1._39RQh: todos (incluindo "Reforço diário") → h3
    // h2 "Seções" já existe como sr-only acima; "Reforço diário" é subordinado, portanto h3.
    contentEl.querySelectorAll('h1._39RQh:not([data-duofix-sections-h])').forEach(function(h1) {
        h1.setAttribute('data-duofix-sections-h', 'true');
        h1.setAttribute('role', 'heading');
        h1.setAttribute('aria-level', '3');
    });
    // Retroativo: corrige elementos já marcados com aria-level="2" por versão anterior
    contentEl.querySelectorAll('h1._39RQh[data-duofix-sections-h][aria-level="2"]').forEach(function(h1) {
        h1.setAttribute('aria-level', '3');
    });
}

// ─── 4. Barra de progresso da seção (WCAG 4.1.2) ─────────────────────────────
//
// A barra de progresso usa aria-label="Progresso da lição" (componente genérico).
// Como se trata de progresso da seção, substituímos por "Progresso da seção".
//
// Problema: React pode sobrescrever aria-label após nosso primeiro fix, restaurando
// o valor original. O MutationObserver mantém o label correto mesmo após re-renders.
//
function _fixSectionsProgressBar(contentEl) {
    contentEl.querySelectorAll('._2MB9M[role="progressbar"]').forEach(function(pb) {
        // Força o label correto sempre (cobre re-renders do React)
        pb.setAttribute('aria-label', 'Progresso da seção');
        pb.setAttribute('data-duofix-sections-pb', 'true');
        // Observer: re-aplica se React resetar o atributo
        if (!pb._duofixPbObs) {
            pb._duofixPbObs = true;
            var pbObs = new MutationObserver(function() {
                if (pb.getAttribute('aria-label') !== 'Progresso da seção') {
                    pb.setAttribute('aria-label', 'Progresso da seção');
                }
            });
            pbObs.observe(pb, { attributes: true, attributeFilter: ['aria-label'] });
        }
    });
}

// ─── 5. Botão "Revisar" com número da seção (WCAG 2.4.6) ─────────────────────
//
// O botão "Revisar" fica na Seção 1 concluída. Sem aria-label, o leitor de
// tela anuncia apenas "Revisar", sem contexto. Complementamos com o nome
// da seção: "Revisar Seção 1".
//
function _fixSectionsReviewButton(contentEl) {
    contentEl.querySelectorAll('._1vvWf button:not([data-duofix-sections-review])').forEach(function(btn) {
        btn.setAttribute('data-duofix-sections-review', 'true');
        var card = btn.closest('._3AIkT');
        if (!card) return;
        var h1 = card.querySelector('h1._39RQh');
        if (!h1) return;
        // Normaliza espaços não-separáveis: "Seção 1" → "Seção 1"
        var sectionText = h1.textContent.replace(/ /g, ' ').trim();
        var btnText     = btn.textContent.replace(/ /g, ' ').trim();
        btn.setAttribute('aria-label', btnText + ' ' + sectionText); // "Revisar Seção 1"
    });
}

// ─── 6. Contraste de cor (WCAG 1.4.3) ────────────────────────────────────────
//
// Overrides via inline style para sobrescrever CSS variables:
//   .wLajc "Voltar": color-hare #afafaf/2.19:1 → #767676/4.54:1
//   ._2MB9M ._27NV6 ._2spfn "24%": #fff/1.55:1 sobre #ffc800 → #1a1a1a/10.8:1
//   ._36wSS ._1tBwZ "30 unidades", "6 NÍVEIS", etc.:
//     #888888/3.3:1 sobre #f7f7f7 → #595959/~7.0:1
//
// Problema: o React re-renderiza os cards (._36wSS) após nosso fix inicial,
// criando novos nós DOM sem inline style. O debounce global de 320 ms abre uma
// janela onde o axe pode capturar os elementos sem contraste corrigido.
// Solução: MutationObserver dedicado (sem debounce) que re-aplica a cor no mesmo
// ciclo de micro-tarefa em que o React insere os novos nós.
//
function _fixSectionsContrast(contentEl) {
    function _applyContrast() {
        // "Voltar" link
        contentEl.querySelectorAll('.wLajc:not([data-duofix-sc])').forEach(function(el) {
            el.setAttribute('data-duofix-sc', 'true');
            el.style.setProperty('color', '#767676', 'important');
        });
        // Texto de porcentagem dentro da barra amarela (#ffc800)
        contentEl.querySelectorAll('._2MB9M ._27NV6 ._2spfn:not([data-duofix-sc])').forEach(function(el) {
            el.setAttribute('data-duofix-sc', 'true');
            el.style.setProperty('color', '#1a1a1a', 'important');
        });
        // Subtítulos de cards bloqueados e de "NÍVEIS": #888888/3.3:1 → #595959/~7.0:1
        // Sem guard :not([data-duofix-sc]) aqui: React pode substituir os spans filhos
        // após marcarmos o <p>, então re-aplicamos a cor a cada ciclo do observer.
        // "color !important" no pai NÃO sobrescreve "color" nos spans filhos (herança não
        // prevalece sobre propriedade própria do elemento filho). Aplicamos nos filhos também.
        contentEl.querySelectorAll('._36wSS ._1tBwZ').forEach(function(el) {
            el.setAttribute('data-duofix-sc', 'true');
            el.style.setProperty('color', '#595959', 'important');
            el.querySelectorAll('span').forEach(function(s) {
                s.style.setProperty('color', '#595959', 'important');
            });
        });
    }

    _applyContrast();

    // Observer dedicado: re-aplica imediatamente quando React inserir novos cards
    // (childList only → style changes não disparam este observer, sem loop infinito)
    if (!contentEl._duofixContrastObs) {
        contentEl._duofixContrastObs = true;
        var contrastObs = new MutationObserver(function() {
            _applyContrast();
        });
        contrastObs.observe(contentEl, { childList: true, subtree: true });
    }
}
