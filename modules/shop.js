// =============================================================================
// Duolingo A11y - modules/shop.js
// PÁGINA DE LOJA (/shop): corrige título, semântica, rótulos e alt de imagens
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   A página /shop do Duolingo exibe os superpoderes disponíveis, como o
//   Bloqueio de ofensiva. Problemas identificados:
//     1. Título da aba genérico ("Duolingo") em vez de descritivo
//     2. "Você está no Super Duolingo!" renderizado como div sem heading
//     3. Botão "Disponível" sem o nome do produto no rótulo acessível
//     4. Imagens sem texto alternativo (mascote Duo e logotipo Super)
//
// ORDEM DE LEITURA (NVDA, modo de navegação):
//   A estrutura atual do DOM já segue a ordem correta:
//     navegação esquerda → conteúdo da loja → sidebar (stats, liga, missões)
//     → rodapé.
//   Nenhuma reordenação adicional é necessária além do que fixHomeReadingOrder
//   já garante para o contêiner wl71D[data-test="home"].
//
// WCAG 2.4.2 — "Página com Título": cada página deve ter título descritivo.
// WCAG 1.3.1 — "Informação e Relacionamentos": estrutura visual → semântica.
// WCAG 1.1.1 — "Conteúdo Não Textual": imagens precisam de texto alternativo.
//
// =============================================================================

// ─── fixShopTitle ─────────────────────────────────────────────────────────────
// WCAG 2.4.2 — Define o título da página como "Duolingo - loja".
function fixShopTitle() {
    if (document.title !== 'Duolingo - loja') {
        document.title = 'Duolingo - loja';
    }
}

// ─── fixShopSuperHeading ──────────────────────────────────────────────────────
// WCAG 1.3.1 — "Você está no Super Duolingo!" deve ser heading h2.
// O div ._353sT renderiza o texto visualmente como título mas sem semântica.
// Substitui por <h2> real: role="heading" em <div> não é anunciado pelo NVDA.
function fixShopSuperHeading() {
    document.querySelectorAll('._353sT:not([data-duofix-shop-h2])').forEach(function(el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        h2.textContent = el.textContent;
        h2.setAttribute('data-duofix-shop-h2', 'true');
        el.parentNode.replaceChild(h2, el);
    });
}

// ─── fixShopPurchaseButton ────────────────────────────────────────────────────
// WCAG 1.3.1 — Combina "Disponível" + nome do produto no rótulo do botão.
//
// Problema: o botão [data-test="purchase-button"] anuncia apenas "Disponível"
// (desativado). O nome do produto "Bloqueio de ofensiva" fica em ._32enP,
// fora do rótulo, exigindo navegação adicional para entender o contexto.
//
// Solução:
//   - aria-label = "Disponível: Bloqueio de ofensiva"
//   - ._32enP recebe aria-hidden para evitar leitura duplicada
function fixShopPurchaseButton() {
    document.querySelectorAll('[data-test="purchase-button"]:not([data-duofix-purchase])').forEach(function(btn) {
        var li = btn.closest('li');
        if (!li) return;
        var nameEl = li.querySelector('._32enP');
        if (!nameEl) return;
        btn.setAttribute('aria-label', btn.textContent.trim() + ': ' + nameEl.textContent.trim());
        btn.setAttribute('data-duofix-purchase', 'true');
        // Oculta o div original do nome para evitar leitura duplicada pelo NVDA
        if (!nameEl.getAttribute('data-duofix-purchase-name')) {
            nameEl.setAttribute('aria-hidden', 'true');
            nameEl.setAttribute('data-duofix-purchase-name', 'true');
        }
    });
}

// ─── fixShopImages ────────────────────────────────────────────────────────────
// WCAG 1.1.1 — Adiciona texto alternativo às imagens sem alt na página da loja.
//
// ._22aYT._219j-  → mascote Duo (decorativo, contexto já fornecido pelo heading)
// [data-test="plus-offer-logo"] → logotipo "Super Duolingo" (decorativo: o
//   heading ._353sT já anuncia "Você está no Super Duolingo!", tornando a
//   imagem redundante → ocultar do leitor de tela)
function fixShopImages() {
    var duoImg = document.querySelector('._22aYT._219j-:not([data-duofix])');
    if (duoImg) {
        duoImg.setAttribute('alt', '');
        duoImg.setAttribute('role', 'presentation');
        duoImg.setAttribute('data-duofix', 'true');
    }
    var superLogo = document.querySelector('[data-test="plus-offer-logo"]:not([data-duofix])');
    if (superLogo) {
        superLogo.setAttribute('alt', '');
        superLogo.setAttribute('aria-hidden', 'true');
        superLogo.setAttribute('data-duofix', 'true');
    }
}

// ─── fixShopPage ──────────────────────────────────────────────────────────────
// Ponto de entrada: aplica todas as correções da página de Loja (/shop).
// Guarda de caminho garante que as funções só executem nessa página.
function fixShopPage() {
    if (!window.location.pathname.startsWith('/shop')) return;
    fixShopTitle();
    fixShopSuperHeading();
    fixShopPurchaseButton();
    fixShopImages();
}
