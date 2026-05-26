// =============================================================================
// Duolingo A11y - modules/quests.js
// PÁGINA DE MISSÕES (/quests): corrige título, ordem de leitura, semântica,
// rótulos e contraste
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   A página /quests exibe a missão mensal ("Missão de maio"), as missões do
//   dia e as medalhas conquistadas. Problemas identificados:
//     1. Título da aba genérico ("Duolingo") em vez de "Duolingo - missões"
//     2. Sidebar lida antes do conteúdo principal (ordem de DOM incorreta)
//     3. "Missão de maio" usa <h1> semântico (deveria ser h2, já que h1 é o logo)
//     4. Barra de progresso anuncia "95%" em vez de "19 de 20"
//     5. Ícone de relógio SVG sem aria-hidden (lido como elemento vazio)
//     6. Minutos ("30 minutos") lidos sem pausa antes do nome da primeira missão
//     7. Separadores <hr> entre missões anunciados desnecessariamente
//     8. "Medalhas" e nomes de medalhas sem semântica de heading
//     9. Imagens de medalhas e ilustrações sem alt
//    10. Múltiplos problemas de contraste de cor
//
// WCAG 2.4.2 — "Página com Título": título deve ser descritivo.
// WCAG 1.3.2 — "Sequência com Significado": ordem de leitura deve fazer sentido.
// WCAG 1.3.1 — "Informação e Relacionamentos": estrutura semântica correta.
// WCAG 1.1.1 — "Conteúdo Não Textual": imagens precisam de texto alternativo.
// WCAG 1.4.3 — "Contraste (Mínimo)": texto precisa de contraste suficiente.
//
// =============================================================================

// ─── fixQuestsTitle ───────────────────────────────────────────────────────────
// WCAG 2.4.2 — Define o título da página como "Duolingo - missões".
function fixQuestsTitle() {
    if (document.title !== 'Duolingo - missões') {
        document.title = 'Duolingo - missões';
    }
}

// ─── fixQuestsReadingOrder ────────────────────────────────────────────────────
// WCAG 1.3.2 — Reordena o DOM para que o NVDA leia primeiro o conteúdo
// principal (missão mensal + missões do dia) e depois a sidebar (stats,
// medalhas, rodapé).
//
// No DOM original: ._3hqQW (sidebar) vem ANTES de ._2HEhk (conteúdo).
// Após mover ._2HEhk para antes de ._3hqQW, o CSS data-duofix-quests
// preserva o layout visual (conteúdo à esquerda, sidebar à direita).
function fixQuestsReadingOrder() {
    var wl71d = document.querySelector('.wl71D[role="main"]');
    if (!wl71d || wl71d.hasAttribute('data-duofix-quests')) return;
    wl71d.setAttribute('data-duofix-quests', 'true');
    var sidebar = wl71d.querySelector(':scope > ._3hqQW');
    var mainCol = wl71d.querySelector(':scope > ._2HEhk');
    if (sidebar && mainCol &&
        (sidebar.compareDocumentPosition(mainCol) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        wl71d.insertBefore(mainCol, sidebar);
    }
}

// ─── fixQuestsMissionHeading ──────────────────────────────────────────────────
// WCAG 1.3.1 — O título da missão mensal (h1._2p6Su) deve ser hierarquicamente
// h2, pois o h1 da página já é o logo do Duolingo (injetado por fixLogoHeading).
// Usa role + aria-level para não criar um novo elemento <h2> e manter os estilos
// visuais do Duolingo intactos. O elemento é encontrado pela classe, não pelo
// texto (o texto muda a cada mês).
function fixQuestsMissionHeading() {
    document.querySelectorAll('h1._2p6Su:not([data-duofix-quests-h2])').forEach(function(el) {
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', '2');
        el.setAttribute('data-duofix-quests-h2', 'true');
    });
}

// ─── fixQuestsBannerProgress ──────────────────────────────────────────────────
// WCAG 1.3.1, 4.1.2 — Corrige a barra de progresso da missão mensal:
//   - aria-label: "Progresso mensal" (fixo e descritivo para /quests)
//   - aria-valuetext: "20 de 20" (valor real, igual ao exibido visualmente)
// Aplica duas vezes (imediato + 400 ms) para cobrir o caso em que o React
// define aria-valuenow/max DEPOIS de document_idle.
function fixQuestsBannerProgress() {
    var _apply = function () {
        document.querySelectorAll('._1UnMG[role="progressbar"]').forEach(function (bar) {
            bar.setAttribute('aria-label', 'Progresso mensal');
            var now = bar.getAttribute('aria-valuenow');
            var max = bar.getAttribute('aria-valuemax');
            if (now !== null && max !== null) {
                bar.setAttribute('aria-valuetext', now + ' de ' + max);
            }
            bar.setAttribute('data-duofix-quests-bar', 'true');
        });
    };
    _apply();
    setTimeout(_apply, 400);
}

// ─── fixQuestsMissionBars ─────────────────────────────────────────────────────
// WCAG 1.3.1, 4.1.2 — Corrige as barras de progresso das missões diárias:
//   - aria-valuetext: "10 de 10" (valor real + total, igual ao exibido visualmente)
// Por padrão, leitores de tela anunciam apenas a porcentagem ("100%").
function fixQuestsMissionBars() {
    document.querySelectorAll('._2nasW[role="progressbar"]:not([data-duofix-quests-mbar])').forEach(function (bar) {
        var now = bar.getAttribute('aria-valuenow');
        var max = bar.getAttribute('aria-valuemax');
        if (now !== null && max !== null) {
            bar.setAttribute('aria-valuetext', now + ' de ' + max);
        }
        bar.setAttribute('data-duofix-quests-mbar', 'true');
    });
}

// ─── fixQuestsTimeSeparator ───────────────────────────────────────────────────
// Oculta dois elementos decorativos do leitor:
//   1. Ícone SVG de relógio (._1kZ3q.m3Zoc): ícone visual que precede o texto
//      de minutos — lido pelo NVDA como elemento sem texto, causando pausa
//      estranha antes de "30 minutos".
//   2. <hr class="_2I0Ni">: separador visual entre missões — o NVDA anuncia
//      "separador" para cada <hr>, interrompendo a leitura da lista.
// Também corrige a leitura concatenada "9 HORASGanhe 20 XP" no NVDA:
//   ._9ozg3 (span inline) recebe role="img" + aria-label dinâmico com o tempo
//   restante, criando uma fronteira de leitura antes do nome da 1.ª missão.
function fixQuestsTimeSeparator() {
    // Ícone de relógio decorativo
    document.querySelectorAll('._1kZ3q.m3Zoc:not([data-duofix])').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });
    // Separadores horizontais entre missões
    document.querySelectorAll('hr._2I0Ni:not([data-duofix])').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });
    // Cabeçalho "Missões do dia" + tempo
    document.querySelectorAll('._1owP7._1TPVU:not([data-duofix-quests-header])').forEach(function (el) {
        el.setAttribute('data-duofix-quests-header', 'true');
    });
    // Contêiner de tempo (._9ozg3): role="img" + aria-label dinâmico.
    // O NVDA lê o texto "9 HORAS" como texto puro adjacente à 1.ª missão
    // porque o span é inline sem separação semântica. Com role="img" e
    // aria-label, o NVDA anuncia o tempo como unidade isolada e para antes
    // de ler "Ganhe 20 XP".
    document.querySelectorAll('._9ozg3').forEach(function(el) {
        var timeEl = el.querySelector('._4QtZv');
        if (!timeEl) return;
        if (!el.hasAttribute('data-duofix-time')) {
            el.setAttribute('role', 'img');
            el.setAttribute('data-duofix-time', 'true');
        }
        // Atualiza sempre (sem guarda) para refletir mudanças dinâmicas do timer.
        el.setAttribute('aria-label', 'Tempo restante: ' + timeEl.textContent.trim());
    });
}

// ─── fixQuestsMedalsSection ───────────────────────────────────────────────────
// WCAG 1.3.1 — Corrige a semântica da seção de Medalhas na PÁGINA /quests:
//   - "Medalhas" (div.Z3uP1._1d_-b): substituído por <h2> real
//   - Nomes de medalha (div._2zTBh): substituídos por <h3> real
//   - Datas (div._7jKSO): permanecem como texto simples (correto)
// Usa substituição DOM em vez de role="heading" + aria-level porque o NVDA
// ignora role="heading" em elementos <div> (lê como texto puro).
function fixQuestsMedalsSection() {
    // "Medalhas" → <h2>
    document.querySelectorAll('.Z3uP1._1d_-b:not([data-duofix-quests-h2])').forEach(function(el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        h2.textContent = el.textContent;
        h2.setAttribute('data-duofix-quests-h2', 'true');
        el.parentNode.replaceChild(h2, el);
    });
    // Nomes de medalha → <h3>
    document.querySelectorAll('._2zTBh:not([data-duofix-quests-h3])').forEach(function(el) {
        var h3 = document.createElement('h3');
        h3.className = el.className;
        h3.textContent = el.textContent;
        h3.setAttribute('data-duofix-quests-h3', 'true');
        el.parentNode.replaceChild(h3, el);
    });

    // Botão "Ver todas" na secção Medalhas → "Ver todas as medalhas"
    // fixFriendSuggestions() (global.js) usa seletor amplo button._1nf6U.c1Mv- e
    // aplica "Ver todas as sugestões de amigos" + guard data-duofix-fs a QUALQUER
    // botão com essas classes, incluindo este. Sobrescrevemos com guard próprio.
    document.querySelectorAll('._2r4xI._1TPVU button._1nf6U.c1Mv-:not([data-duofix-medals-btn])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Ver todas as medalhas');
        btn.setAttribute('data-duofix-medals-btn', 'true');
    });
}

// ─── fixQuestsMedalsModal ─────────────────────────────────────────────────────
// WCAG 1.3.1, 4.1.2 — Corrige a modal de Medalhas (._2I33I) aberta a partir
// da página de Missões:
//
//   1. aria-label do dialog: Duolingo define "Notificação" genericamente;
//      fixDialogs() nunca sobrescreve porque o elemento já tem aria-label
//      (seletor :not([aria-label])). Aqui substituímos por aria-labelledby
//      apontando para o h2 real do conteúdo ("Medalhas").
//
//   2. Título "Medalhas" (div.rx0wd): não é heading — recebe role="heading"
//      aria-level="2" e id para o aria-labelledby acima.
//      Nota: a página /quests usa .Z3uP1._1d_-b (tratada por fixQuestsMedalsSection);
//      a modal usa .rx0wd — classes distintas, tratadas separadamente.
//
//   3. Separadores decorativos:
//      <hr class="_3RyKB"> — linha entre título e lista de anos
//      <hr class="_1zQYl"> — linha entre medalhas de um mesmo ano
//      Ambos são visuais; o leitor não deve anunciá-los.
function fixQuestsMedalsModal() {
    document.querySelectorAll('._1yFTM._3fFQQ._2I33I[role="dialog"]').forEach(function(modal) {
        // ── 1. Título "Medalhas" → heading h2 + id para labelledby ────────────
        var titleEl = modal.querySelector('div.rx0wd:not([data-duofix-medals-h2])');
        if (titleEl) {
            if (!titleEl.id) titleEl.id = 'duofix-medals-modal-title';
            titleEl.setAttribute('role', 'heading');
            titleEl.setAttribute('aria-level', '2');
            titleEl.setAttribute('data-duofix-medals-h2', 'true');
        }

        // ── 2. Dialog label: substitui "Notificação" pelo título real ─────────
        var labelId = modal.querySelector('#duofix-medals-modal-title');
        if (labelId) {
            modal.setAttribute('aria-labelledby', 'duofix-medals-modal-title');
            modal.removeAttribute('aria-label');
        }

        // ── 3. Botão "Ver todas" → "Ver todas as medalhas" ───────────────────
        // fixFriendSuggestions() (global.js) usa o seletor amplo button._1nf6U.c1Mv-
        // e aplica aria-label="Ver todas as sugestões de amigos" + guard data-duofix-fs
        // antes desta função rodar. Sobrescrevemos com guard próprio (data-duofix-medals-btn)
        // para desambiguar o botão quando ele está dentro da modal de Medalhas.
        modal.querySelectorAll('button._1nf6U.c1Mv-:not([data-duofix-medals-btn])').forEach(function(btn) {
            btn.setAttribute('aria-label', 'Ver todas as medalhas');
            btn.setAttribute('data-duofix-medals-btn', 'true');
        });

        // ── 4. Separadores decorativos → aria-hidden ──────────────────────────
        modal.querySelectorAll('hr._3RyKB:not([data-duofix-hr]), hr._1zQYl:not([data-duofix-hr])').forEach(function(hr) {
            hr.setAttribute('aria-hidden', 'true');
            hr.setAttribute('data-duofix-hr', 'true');
        });
    });
}

// ─── fixQuestsBadgeImages ─────────────────────────────────────────────────────
// WCAG 1.1.1 — Adiciona alt text às 8 imagens sem alt na página de missões.
//
//   img._1CieF  — ícone de medalha conquistada (decorativo: nome já em ._2zTBh)
//   img._1J_kn  — ícone de calendário/objetivo no banner (decorativo)
//   img._3CfxJ  — ilustração decorativa no banner
//   img._1LNTt  — ícone da medalha atual em progresso (decorativo)
function fixQuestsBadgeImages() {
    ['._1CieF', '._1J_kn', '._3CfxJ', '._1LNTt'].forEach(function(selector) {
        document.querySelectorAll(selector + ':not([data-duofix])').forEach(function(img) {
            img.setAttribute('alt', '');
            img.setAttribute('role', 'presentation');
            img.setAttribute('data-duofix', 'true');
        });
    });
}

// ─── fixQuestsBannerContrast ──────────────────────────────────────────────────
// WCAG 1.4.3 — Corrige contrastes insuficientes definidos por estilos inline
// (que não podem ser sobrescritos por CSS com !important):
//
//   ._1h70T background #f65ab5: branco sobreposto tem contraste 2.97:1 (falha
//     3:1 para texto grande). Novo valor #d04a96 → contraste ≈4.12:1 ✓
//
//   .P9l8w color #f65ab5 em fundo branco: contraste 2.97:1 (falha 4.5:1).
//     Novo valor #b40066 → contraste ≈6.69:1 ✓
function fixQuestsBannerContrast() {
    // Banner: fundo rosa do cabeçalho da missão mensal
    document.querySelectorAll('._1h70T:not([data-duofix-contrast])').forEach(function(el) {
        if (el.style.backgroundColor === 'rgb(246, 90, 181)') {
            el.style.backgroundColor = '#d04a96';
        }
        el.setAttribute('data-duofix-contrast', 'true');
    });
    // Pílula do mês ("Maio"): texto rosa em fundo branco
    document.querySelectorAll('.P9l8w:not([data-duofix-contrast])').forEach(function(el) {
        if (el.style.color === 'rgb(246, 90, 181)') {
            el.style.color = '#b40066';
            el.setAttribute('data-duofix-contrast', 'true');
        }
    });
    // "15 dias" / "N dias" (.flqf7): #631e4f em #d04a96 → 2.78:1 (falha 4.5:1)
    // O React do Duolingo re-renderiza o componente e chama setAttribute('style', ...)
    // sobrescrevendo nosso inline !important. Duas camadas de proteção:
    //   1. <style> injetado em runtime no <head>: vem depois do CSS do Duolingo na cascata
    //      → ganha empates de especificidade mesmo sem !important inline.
    //   2. JS sem guard :not → re-aplica a cada ciclo do debounce, cobrindo re-renders.
    if (!document.getElementById('duofix-quests-flqf7-style')) {
        var qs = document.createElement('style');
        qs.id = 'duofix-quests-flqf7-style';
        qs.textContent = '._1h70T ._2MOom.flqf7,._1h70T .flqf7{color:#1a0020!important}';
        document.head.appendChild(qs);
    }
    document.querySelectorAll('._1h70T .flqf7').forEach(function (el) {
        el.style.setProperty('color', '#1a0020', 'important');
        el.setAttribute('data-duofix-color', 'true');
    });
    // "20 / 20" (._10Iah, texto sobreposto à barra preenchida): #5c3d00 em #f76b98 → 3.53:1 (falha)
    document.querySelectorAll('._10Iah:not([data-duofix-color])').forEach(function (el) {
        el.style.setProperty('color', '#1a0020', 'important');
        el.setAttribute('data-duofix-color', 'true');
    });
}

// ─── fixQuestsPage ────────────────────────────────────────────────────────────
// Ponto de entrada: aplica todas as correções da página de Missões (/quests).
// Guarda de caminho evita execução em outras páginas do Duolingo.
function fixQuestsPage() {
    if (!window.location.pathname.startsWith('/quests')) return;
    fixQuestsTitle();
    fixQuestsReadingOrder();
    fixQuestsMissionHeading();
    fixQuestsBannerProgress();
    fixQuestsMissionBars();
    fixQuestsTimeSeparator();
    fixQuestsMedalsSection();
    fixQuestsMedalsModal();
    fixQuestsBadgeImages();
    fixQuestsBannerContrast();
}
