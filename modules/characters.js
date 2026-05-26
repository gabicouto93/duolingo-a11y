// =============================================================================
// Duolingo A11y - modules/characters.js
// PÁGINA DE PERSONAGENS (/characters): corrige hierarquia de títulos
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   A página /characters do Duolingo mostra sons do idioma (vogais, consoantes).
//   O problema: os títulos da página não usam as tags HTML semânticas corretas
//   (h1, h2, h3...), então o leitor de tela não consegue navegar por eles.
//   Esta função corrige a hierarquia de headings.
//
// CONCEITO: Hierarquia de títulos (headings)
//   Títulos em HTML vão de <h1> (mais importante) a <h6> (menos importante).
//   Leitores de tela usam essa hierarquia como índice para navegar rapidamente
//   entre seções, como um sumário de livro.
//
//   Estrutura correta para esta página:
//     h1 → Logo "Duolingo" (injetado por fixLogoHeading em global.js)
//     h2 → Título principal "Vamos aprender os sons em inglês!"
//     h3 → Grupos "Vogais" e "Consoantes"
//
// CONCEITO: WCAG 1.3.1 — "Informação e Relacionamentos"
//   Essa diretriz de acessibilidade diz que estrutura visual deve ser
//   transmitida também de forma semântica no código HTML.
//   Um texto grande e negrito visualmente pode ser um "título", mas o
//   leitor de tela só entende isso se for um <h1>, <h2>, etc.
//
// =============================================================================
function fixCharactersPage() {
    // Guard: só executa na página /characters — nas outras páginas não existe
    // nenhum elemento ._2N3tb, então a função terminaria imediatamente de qualquer
    // forma, mas o guard de pathname é mais eficiente e explícito.
    if (!window.location.pathname.startsWith('/characters')) return;

    // ── 0. Ordem de leitura ────────────────────────────────────────────────
    //
    // Na tela /characters a sidebar direita (._2SBm1._1UT5d._2YNyh) aparece
    // ANTES do conteúdo principal (._2HEhk) no DOM, dentro do role="main".
    // Leitores de tela seguem a ordem do DOM, não a posição visual do CSS.
    // Movemos ._2HEhk para antes da sidebar para alinhar com a leitura visual.
    //
    var main = document.getElementById('duofix-main') || document.querySelector('[role="main"]');
    if (main && !main.hasAttribute('data-duofix-characters')) {
        main.setAttribute('data-duofix-characters', 'true');
        var sidebar = main.querySelector(':scope > ._2SBm1._1UT5d._2YNyh, :scope > ._2SBm1');
        var charsContent = main.querySelector(':scope > ._2HEhk');
        if (sidebar && charsContent &&
            (sidebar.compareDocumentPosition(charsContent) & Node.DOCUMENT_POSITION_FOLLOWING)) {
            main.insertBefore(charsContent, sidebar);
        }
    }

    // ── 1. Título principal → <h1> ─────────────────────────────────────────
    //
    // "Vamos aprender os sons em inglês!" é o título principal do conteúdo.
    // O h1 da página é o logo Duolingo (injetado por fixLogoHeading),
    // portanto este título fica em h2.
    //
    document.querySelectorAll('._2N3tb:not([data-duofix-chars])').forEach(function(el) {
        el.setAttribute('data-duofix-chars', 'true');
        if (!el.querySelector('h2[data-duofix]')) {
            var h2 = document.createElement('h2');
            h2.setAttribute('data-duofix', 'true');
            h2.textContent = el.textContent;
            el.textContent = '';
            el.appendChild(h2);
        }
    });

    // ── 2. Grupos "Vogais" e "Consoantes" → <h3> ─────────────────────────
    //
    // Subordinados ao h2 da página, portanto h3.
    //
    document.querySelectorAll('._2A6o6:not([data-duofix-chars])').forEach(function(el) {
        el.setAttribute('data-duofix-chars', 'true');
        if (!el.querySelector('h3[data-duofix]')) {
            var h3 = document.createElement('h3');
            h3.setAttribute('data-duofix', 'true');
            h3.textContent = el.textContent;
            el.textContent = '';
            el.appendChild(h3);
        }
    });

    // ── 3. Rótulos dos cartões de som ──────────────────────────────────────
    //
    // Cada botão exibe: símbolo fonético + palavra de exemplo + barra de progresso.
    // Sem aria-label, o NVDA concatena os spans sem separador (ex.: "bbook").
    // Adicionamos: "Reproduzir [símbolo] - [palavra]" e estado de conclusão.
    //
    document.querySelectorAll('button._3Dsa-:not([data-duofix-char-btn])').forEach(function(btn) {
        btn.setAttribute('data-duofix-char-btn', 'true');
        var symbolEl = btn.querySelector('.IxPSK');
        var wordEl   = btn.querySelector('._3UqmZ');
        if (!symbolEl || !wordEl) return;
        var symbol = symbolEl.textContent.trim();
        var word   = wordEl.textContent.trim();
        if (!symbol && !word) return;

        var progressBar = btn.querySelector('[role="progressbar"]');
        var isComplete  = progressBar && progressBar.getAttribute('aria-valuenow') === '1';

        var label = 'Reproduzir ' + symbol + ' - ' + word;
        if (isComplete) label += ', concluído';
        btn.setAttribute('aria-label', label);

        // Oculta o progressbar interno: o estado já está no label do botão
        if (progressBar) progressBar.setAttribute('aria-hidden', 'true');
    });

    // ── 4. Região rolável acessível por teclado ────────────────────────────
    //
    // WCAG 2.1.1 — containers com overflow:auto/scroll precisam de tabindex="0"
    // para que usuários de teclado possam rolar o conteúdo quando há mais
    // itens do que cabem na tela.
    //
    document.querySelectorAll('._22vCj:not([data-duofix-scroll])').forEach(function(el) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('data-duofix-scroll', 'true');
    });
}