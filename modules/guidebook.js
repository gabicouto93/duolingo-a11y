// =============================================================================
// Duolingo A11y - modules/guidebook.js
// PÁGINA DE GUIA DA UNIDADE (/guidebook/*): título, ordem de leitura,
// labels de áudio, contraste e semântica de cabeçalhos.
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   A página /guidebook/en/N exibe o guia da unidade com frases importantes
//   e explicações gramaticais. Problemas identificados:
//     1. Título da aba genérico ("Duolingo") em vez de descritivo
//     2. Ordem de leitura (NVDA): sidebar (meus cursos, missões...) é lida
//        ANTES do conteúdo principal (voltar, título, frases)
//     3. "FRASES IMPORTANTES" renderizado como span sem semântica de heading
//     4. Botões de áudio sem descrição da frase ("Reproduzir áudio" genérico)
//     5. Múltiplas violações de contraste de cor (WCAG 1.4.3)
//
// ESTRUTURA DE CADA FRASE (após correção):
//   <button aria-label="Reproduzir áudio [frase EN]">   ← label descritivo
//   [frase EN — spans aria-hidden + hint-tokens]
//   [tradução PT em .ihYGQ — lida pelo AT naturalmente]
//
// NOTA: os acordeons originais do Duolingo foram removidos da abordagem
//   de acessibilidade. Cada item é apresentado como botão de áudio simples
//   com a tradução em português visível logo abaixo.
//
// ORDEM DE LEITURA DESEJADA (NVDA, modo de navegação):
//   menu esquerdo (Aprender → Mais) → Voltar → Guia da Unidade N
//   → frases (áudio + tradução PT) → meus cursos → ofensiva
//   → cristais → divisão safira → missões do dia → rodapé
//
// WCAG 2.4.2 — "Página com Título"
// WCAG 1.3.1 — "Informação e Relacionamentos": estrutura visual → semântica
// WCAG 1.3.2 — "Sequência com Significado": ordem de leitura deve ser lógica
// WCAG 1.4.3 — "Contraste (Mínimo)"
//
// =============================================================================

// ─── fixGuidebookPage ────────────────────────────────────────────────────────
// Ponto de entrada: aplica todas as correções da página de guia da unidade.
// Chamado em cada ciclo de debounce; todas as subfunções são idempotentes.
function fixGuidebookPage() {
    if (!location.pathname.startsWith('/guidebook')) return;

    _fixGuidebookPageTitle();
    _fixGuidebookReadingOrder();
    _fixGuidebookATHides();
    _fixGuidebookFrasesHeading();
    _fixGuidebookAccordions();
}

// ─── _fixGuidebookPageTitle ───────────────────────────────────────────────────
// WCAG 2.4.2 — Define o título da aba como "Duolingo - Guia da unidade".
function _fixGuidebookPageTitle() {
    if (document.title !== 'Duolingo - Guia da unidade') {
        document.title = 'Duolingo - Guia da unidade';
    }
}

// ─── _fixGuidebookReadingOrder ────────────────────────────────────────────────
// WCAG 1.3.2 — Move ._2HEhk (conteúdo do guia: Voltar + título + frases)
// para antes de ._2SBm1 (sidebar: meus cursos, missões, rodapé) no DOM.
//
// O Duolingo usa flex-direction:row-reverse em .wl71D. Após mover ._2HEhk para
// o início do DOM, o CSS (content.css) força flex-direction:row de modo que:
//   ._2HEhk (1.º no DOM) → aparece à ESQUERDA  (guia, área principal)   ✓
//   ._2SBm1 (2.º no DOM) → aparece à DIREITA   (sidebar)                ✓
function _fixGuidebookReadingOrder() {
    var mainEl = document.querySelector('.wl71D');
    if (!mainEl || mainEl.getAttribute('data-duofix-guidebook')) return;

    var sidebar = mainEl.querySelector(':scope > ._2SBm1');
    var content = mainEl.querySelector(':scope > ._2HEhk');
    if (!sidebar || !content) return;

    mainEl.insertBefore(content, sidebar);
    mainEl.setAttribute('data-duofix-guidebook', 'true');
}

// ─── _fixGuidebookATHides ─────────────────────────────────────────────────────
// Oculta dos leitores de tela elementos visuais redundantes:
//   • ._2FdCc ("Guia da Unidade 8") — duplicata visual do <h2> já no guia
//   • a._268pk (seta de voltar no topo) — duplicata visual do link "Voltar"
//     que já está acessível dentro de ._2HEhk (LAMqw > a > span._3viPK)
function _fixGuidebookATHides() {
    // Título visual na barra superior (duplicado do h2 no guia)
    var visualTitle = document.querySelector('.K8ZfB._3kBOm ._2FdCc');
    if (visualTitle && !visualTitle.getAttribute('data-duofix-gb-hidden')) {
        visualTitle.setAttribute('aria-hidden', 'true');
        visualTitle.setAttribute('data-duofix-gb-hidden', 'true');
    }

    // Seta de voltar visual no topo (sem texto acessível, duplicada pelo Voltar do guia)
    var topBack = document.querySelector('a._268pk');
    if (topBack && !topBack.getAttribute('data-duofix-gb-hidden')) {
        topBack.setAttribute('aria-hidden', 'true');
        topBack.setAttribute('tabindex', '-1');
        topBack.setAttribute('data-duofix-gb-hidden', 'true');
    }
}

// ─── _fixGuidebookFrasesHeading ───────────────────────────────────────────────
// WCAG 1.3.1 — "FRASES IMPORTANTES" deve ser anunciado como heading h3.
// WCAG 1.4.3 — Cor #1cb0f6 em #fff = 2.44:1 (falha 4.5:1). Novo: #0077b6 = 4.9:1.
//
// Estratégia:
//   1. Insere <h3 class="duofix-sr-only">Frases importantes</h3> antes do div
//   2. Oculta o div visual dos AT (aria-hidden) — o h3 sr-only cobre a semântica
//   3. Corrige a cor inline do span via setProperty('important') para superar
//      o inline style do Duolingo
function _fixGuidebookFrasesHeading() {
    document.querySelectorAll('._3d9jV:not([data-duofix-gb-h3])').forEach(function(div) {
        var inner = div.querySelector('span > span');
        if (!inner) return;
        if (inner.textContent.trim() !== 'FRASES IMPORTANTES') return;
        div.setAttribute('data-duofix-gb-h3', 'true');

        // Corrige contraste: #1cb0f6 → #0077b6 (4.9:1 em branco)
        inner.style.setProperty('color', '#0077b6', 'important');

        // h3 sr-only substitui a semântica de título
        var h3 = document.createElement('h3');
        h3.className = 'duofix-sr-only';
        h3.textContent = 'Frases importantes';
        div.parentNode.insertBefore(h3, div);

        // Oculta div visual — h3 sr-only cobre a informação
        div.setAttribute('aria-hidden', 'true');
    });
}

// ─── _gbGetPhraseText ─────────────────────────────────────────────────────────
// Extrai o texto em inglês da frase a partir do container da lacuna (._3X015).
// Os caracteres individuais estão em <span aria-hidden> mas o textContent
// concatena corretamente: "I'm new here, and I need help."
function _gbGetPhraseText(container) {
    var phraseDiv = container.querySelector('._3X015');
    if (!phraseDiv) return '';
    return phraseDiv.textContent.replace(/\s+/g, ' ').trim();
}

// ─── _gbGetTranslationText ────────────────────────────────────────────────────
// Extrai a tradução em português a partir de .ihYGQ no header do acordeon.
// Exemplo: "Sou novo aqui e preciso de ajuda."
function _gbGetTranslationText(header) {
    var transDiv = header.querySelector('.ihYGQ');
    if (!transDiv) return '';
    return transDiv.textContent.replace(/\s+/g, ' ').trim();
}

// ─── _fixGuidebookAccordions ──────────────────────────────────────────────────
// WCAG 1.3.1 — Label descritivo no botão de áudio: "Reproduzir áudio [frase EN]".
//
// Estrutura simplificada (sem acordeon):
//   Cada item ._1kJSC contém um botão de áudio + frase EN + tradução PT.
//   O AT lê naturalmente: botão de áudio → hint-tokens → tradução PT.
//   Remove todos os controles de toggle de versões anteriores (v1-v4).
function _fixGuidebookAccordions() {
    // Remove botões de toggle de versões anteriores (v1: .duofix-gb-expand-btn,
    // v4: .duofix-gb-toggle-btn)
    document.querySelectorAll('.duofix-gb-expand-btn, .duofix-gb-toggle-btn').forEach(function(btn) {
        if (btn.parentNode) btn.parentNode.removeChild(btn);
    });

    document.querySelectorAll('._1kJSC:not([data-duofix-gb-accordion="v5"])').forEach(function(item) {
        item.setAttribute('data-duofix-gb-accordion', 'v5');

        var header = item.querySelector('._36bu_._1KdWa');
        if (!header) return;

        // Remove atributos ARIA de acordeon adicionados por versões anteriores.
        header.removeAttribute('role');
        header.removeAttribute('tabindex');
        header.removeAttribute('aria-label');
        header.removeAttribute('aria-expanded');

        var phraseText = _gbGetPhraseText(header);
        if (!phraseText) return;

        // ── Botão de áudio: "Reproduzir áudio [frase EN]" ────────────────────
        // Usa prefixo ^= para corresponder ao label original ou ao já atualizado
        // por versão anterior ("Reproduzir áudio: ..." ou "Reproduzir áudio ...").
        var audioBtn = header.querySelector('button[aria-label^="Reproduzir áudio"]');
        if (audioBtn) {
            audioBtn.setAttribute('aria-label', 'Reproduzir áudio ' + phraseText);
            audioBtn.setAttribute('data-duofix', 'true');
        }
        // ── Oculta ._3X015 e hint-tokens dos AT ──────────────────────────────
        // Os hint-tokens são botões palavra-a-palavra ("I'm", "new", "here"...)
        // que poluem a leitura do NVDA. Ocultamos ._3X015 inteiro (aria-hidden)
        // e removemos os hint-tokens do tab order (tabindex="-1").
        // A tradução PT em .ihYGQ é irmã de ._3X015 e continua lida pelo AT.
        var phraseContainer = header.querySelector('._3X015');
        if (phraseContainer && !phraseContainer.getAttribute('data-duofix-gb-phrase')) {
            phraseContainer.setAttribute('data-duofix-gb-phrase', 'true');
            phraseContainer.setAttribute('aria-hidden', 'true');
            phraseContainer.querySelectorAll('[data-test="hint-token"]').forEach(function(tok) {
                tok.setAttribute('tabindex', '-1');
            });
        }
    });
}
