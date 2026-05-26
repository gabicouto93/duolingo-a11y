// =============================================================================
// Duolingo A11y - modules/leagues.js
// PÁGINA DE LIGAS (/leaderboard): ranking semanal de XP
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Corrige acessibilidade da página de ligas do Duolingo, onde o usuário
//   compete por XP com outros aprendizes durante a semana. Problemas típicos:
//     1. Título da aba genérico
//     2. Ordem de leitura invertida (sidebar antes do conteúdo principal)
//     3. Nome da divisão ("Safira", "Ouro") sem semântica de heading
//     4. Tabela de participantes sem cabeçalhos de coluna
//     5. Violações de contraste de cor
//
// CONCEITO: Ordem de leitura vs. layout visual
//   O Duolingo usa flex-direction:row-reverse para colocar visualmente a
//   coluna de ranking à esquerda, mas no DOM a sidebar vem primeiro.
//   Leitores de tela seguem o DOM, não o CSS — por isso reordenamos
//   o DOM e ajustamos o CSS para preservar o layout visual.
//
// =============================================================================

// ─── fixLeaguesTitle ──────────────────────────────────────────────────────────
// Corrige o título da aba do navegador para "Duolingo - ligas".
function fixLeaguesTitle() {
    if (document.title !== 'Duolingo - ligas') {
        document.title = 'Duolingo - ligas';
    }
}

// ─── fixLeaguesReadingOrder ───────────────────────────────────────────────────
// Reordena o DOM dentro de .wl71D para que o NVDA leia:
//   1. Menu de navegação (fora de .wl71D, já está primeiro)
//   2. Conteúdo principal — ._2HEhk (divisão, participantes)
//   3. Barra lateral — ._2SBm1 (estatísticas, "Escolha o seu status", rodapé)
//
// Layout visual original: .wl71D usa flex-direction:row-reverse, então o
// primeiro filho DOM (._2SBm1, sidebar) aparece visualmente à DIREITA e o
// segundo filho (._2HEhk, conteúdo) aparece à ESQUERDA.
// Após mover ._2HEhk para antes de ._2SBm1, aplicamos flex-direction:row
// via CSS (atributo data-duofix-leagues) — o primeiro filho fica à esquerda
// e o segundo à direita, preservando o layout visual exato.
function fixLeaguesReadingOrder() {
    var wl71d = document.querySelector('.wl71D[role="main"]');
    if (!wl71d || wl71d.hasAttribute('data-duofix-leagues')) return;
    wl71d.setAttribute('data-duofix-leagues', 'true');

    var sidebar  = wl71d.querySelector(':scope > ._2SBm1');
    var mainCol  = wl71d.querySelector(':scope > ._2HEhk');
    if (sidebar && mainCol &&
        (sidebar.compareDocumentPosition(mainCol) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        // mainCol está depois de sidebar no DOM → move-o para antes
        wl71d.insertBefore(mainCol, sidebar);
    }
}

// ─── fixLeagueDivisionHeading ─────────────────────────────────────────────────
// WCAG 1.3.1 — O nome da divisão ("Divisão Safira", "Divisão Ouro" etc.) está
// em um <div class="_2V2Er"> que não tem semântica de título.
// Substitui por <h2> real: role="heading" em <div> não é anunciado pelo NVDA.
function fixLeagueDivisionHeading() {
    document.querySelectorAll('._2V2Er:not([data-duofix-leagues-h2])').forEach(function(el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        h2.textContent = el.textContent;
        h2.setAttribute('data-duofix-leagues-h2', 'true');
        el.parentNode.replaceChild(h2, el);
    });
}

// ─── fixLeagueImages ──────────────────────────────────────────────────────────
// WCAG 1.1.1 — Imagens decorativas sem texto alternativo na página de ligas.
// Todas recebem alt="" + aria-hidden="true".
function fixLeagueImages() {
    // Imagens <img> decorativas
    var imgSelectors = [
        'img.MJoIS',    // ícones do banner de divisões anteriores
        'img._3Vwn6',   // coruja grande no banner
        'img._33f2x',   // medalha de 1.º/2.º/3.º lugar (coberta pelo aria-label do link)
        'img._m6h6',    // ícone de status do participante (miniatura)
        'img._23gzy',   // ícone de status do participante (variante)
        'img.W8zCX',    // setas decorativas nos separadores de zona
        'img._1ZPDZ',   // imagem de status atual na área "Escolha o seu status"
        'img._2XrTN',   // imagem de status exibida no topo da sidebar
        'img._3t5VG',   // ícone de chama ao lado do texto de ofensiva
        'img._1cxQk',   // bandeirinha pequena inline (inline flag icon)
    ];
    imgSelectors.forEach(function(sel) {
        document.querySelectorAll(sel + ':not([data-duofix])').forEach(function(el) {
            el.setAttribute('alt', '');
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('data-duofix', 'true');
        });
    });

    // Elementos não-<img> decorativos
    // ._2NNBf = ponto indicador de status online (span vazio, CSS ::after cria o ponto)
    document.querySelectorAll('span._2NNBf:not([data-duofix])').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });
}

// ─── Mapeamento de hash de src → rótulo do ícone de status ───────────────────
// Chave: hash hexadecimal do nome do arquivo SVG (32 caracteres).
// Valor: rótulo em português (com emoji) exibido ao leitor de tela.
// Os ícones são identificados visualmente pelo usuário; hashes que não
// constam aqui recebem o rótulo genérico "Ícone de status N".
var LEAGUE_STATUS_LABELS = {
    '2439bac00452e99ba7bf6a7ed0b04196': '😎 Confiante',
    '2ceb401cae52712705b66a77df83ce40': '🎉 Celebrando',
    '6b8a8db5ac7f847e7e87efe97c8b451a': '💪 Focado',
    'a8e5c18e80054228b2c61168846ff643': '👀 Vigilante',
    '573de2bc90b2499eeb2b3738cff90133': '🍿 Espectador',
    'bbe17e16aa4a106032d8e3521eaed13e': '🇺🇸 Dedicado',   // /vendor/ — hash estável
    'f12703218fc80de76a63e650726f742e': '🔥 Imparável',
    '5642e1e72813a88e8973b551a2004c7f': '💯 Perfeccionista',
    'beb0df263d0f696bc7095d56b448ca78': '💩 Péssimo',
    '22df4cb957e6cf2d7198b6e5449a342e': '🏆 Competitivo',
    '9fadb349c2ece257386a0e576359c867': '🪴 Evoluindo',
    '535fc27de224cc7d311dbb5de4f33be6': '😾 Irritado',
};

// ─── _getActiveStatusLabel ────────────────────────────────────────────────────
// Retorna o label (ex.: "😎 Confiante") do status ativo, ou "" se nenhum.
//
// Estratégia: percorre todas as <img> dentro de statusSection, excluindo as que
// estão dentro de ._2LYFC (botões de seleção — mesmos hashes de src). Para cada
// imagem candidata, extrai o hash do src e consulta LEAGUE_STATUS_LABELS.
//
// Por que não usar classe CSS da img (QRO37, _2XrTN, etc.) ou do div-pai
// (Y3mVB, _2Ubs8, etc.)?  Porque o Duolingo rotaciona esses hashes CSS a cada
// deploy. Identificar pelo CONTEÚDO do src é imune a renomeações de classe.
function _getActiveStatusLabel(statusSection) {
    var imgs = statusSection.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
        if (imgs[i].closest('._2LYFC')) continue;   // pula ícones dos botões
        var m = (imgs[i].getAttribute('src') || '').match(/\/([a-f0-9]{32})\.svg/);
        if (m && LEAGUE_STATUS_LABELS[m[1]]) return LEAGUE_STATUS_LABELS[m[1]];
    }
    return '';
}

// ─── _leagueStatusCleared ─────────────────────────────────────────────────────
// Flag imperativo: true após "Limpar" ser clicado, false após qualquer botão
// de status ser clicado. Quando true, _updateStatusPressed ignora o avatar
// (que o Duolingo mantém no DOM mesmo após limpar) e força aria-pressed="false"
// em todos os botões, evitando que o debounce desfaça a limpeza.
var _leagueStatusCleared = false;

// ─── _updateStatusPressed ─────────────────────────────────────────────────────
// Sincroniza aria-pressed em todos os botões de status com o estado real.
// Retorna true se algum botão estiver pressionado, false caso contrário.
// Quando _leagueStatusCleared=true, força todos para false sem ler o avatar.
function _updateStatusPressed(statusSection) {
    if (_leagueStatusCleared) {
        // Limpar foi clicado: avatar pode persistir no DOM mas o estado é "nenhum"
        statusSection.querySelectorAll('._2LYFC button[data-duofix-status-btn]').forEach(function(b) {
            b.setAttribute('aria-pressed', 'false');
        });
        return false;
    }
    var activeLabel = _getActiveStatusLabel(statusSection);
    var anyPressed = false;
    statusSection.querySelectorAll('._2LYFC button[data-duofix-status-btn]').forEach(function(b) {
        var isPressed = !!activeLabel && (b.getAttribute('aria-label') === activeLabel);
        b.setAttribute('aria-pressed', isPressed ? 'true' : 'false');
        if (isPressed) anyPressed = true;
    });
    return anyPressed;
}

// ─── fixLeagueStatusButtons ───────────────────────────────────────────────────
// WCAG 4.1.2 — Os 12 botões de seleção de status ("Escolha o seu status")
// contêm apenas uma imagem SVG sem alt, portanto o leitor de tela não
// consegue nomear o botão.
//
// Solução:
//   1. Cada imagem recebe alt="" + aria-hidden (o rótulo fica no botão).
//   2. Cada botão recebe aria-label com o nome do ícone:
//      a) Se o hash do src bater em LEAGUE_STATUS_LABELS → usa o nome mapeado
//         (inclui Dedicado, cujo hash foi adicionado ao mapa).
//      b) Hash desconhecido → "Ícone de status N" (posição 1-12 na grade).

function fixLeagueStatusButtons() {
    var statusSection = document.querySelector('._1Queb._2cnFr._1T_BQ');
    if (!statusSection) return;

    // ── Botão "Limpar": teclado + feedback direto ─────────────────────────────
    //
    // Abordagem anterior: o feedback "Status limpo" era emitido pelo
    // MutationObserver que observava mudanças de class nos botões. Isso falha
    // quando o React re-renderiza e SUBSTITUI o nó statusSection: o observer
    // fica apontando para um elemento órfão e nunca mais dispara.
    //
    // Solução: click listener direto no botão Limpar. O listener captura o evento
    // ANTES do React (botão → root), anuncia após 300 ms (tempo suficiente para
    // o React processar a ação). Não chamamos .click() programático nem
    // stopPropagation — React continua recebendo o evento normalmente.
    //
    var clearBtn = statusSection.querySelector('span._1nf6U:not([data-duofix-clear])');
    if (clearBtn) {
        clearBtn.setAttribute('role', 'button');
        clearBtn.setAttribute('tabindex', '0');
        clearBtn.setAttribute('data-duofix-clear', 'true');

        // Enter/Space → clique nativo
        clearBtn.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                clearBtn.click();
            }
        });

        // Limpar: activa flag, limpa aria-pressed imediatamente, anuncia após React processar
        clearBtn.addEventListener('click', function() {
            _leagueStatusCleared = true;
            // Limpa aria-pressed de forma imperativa e imediata — não depende do avatar
            var sec = document.querySelector('._1Queb._2cnFr._1T_BQ');
            if (sec) {
                sec.querySelectorAll('._2LYFC button[data-duofix-status-btn]').forEach(function(b) {
                    b.setAttribute('aria-pressed', 'false');
                });
            }
            setTimeout(function() {
                var live = document.getElementById('duofix-live');
                if (!live) return;
                live.textContent = '';
                setTimeout(function() { live.textContent = 'Status limpo'; }, 50);
                setTimeout(function() { live.textContent = ''; }, 3050);
            }, 300);
        });
    }

    // ── Botões de status: aria-label + aria-pressed + feedback de seleção ─────
    //
    // Click listeners são adicionados apenas na primeira vez (guard data-duofix-status-btn).
    // Mesmo que o React substitua os nós de botão, o próximo ciclo de debounce
    // detecta botões sem o guard e adiciona novos listeners.
    //
    var btnIndex = 0;
    statusSection.querySelectorAll('._2LYFC button').forEach(function(btn) {
        btnIndex++;

        if (!btn.hasAttribute('data-duofix-status-btn')) {
            // Determina e aplica o rótulo acessível
            var img = btn.querySelector('img');
            var label = '';
            if (img) {
                // Hash lookup uniforme — inclui /vendor/ (Dedicado) que está em LEAGUE_STATUS_LABELS
                var hashMatch = (img.getAttribute('src') || '').match(/\/([a-f0-9]{32})\.svg/);
                var hash = hashMatch ? hashMatch[1] : '';
                label = LEAGUE_STATUS_LABELS[hash] || ('Ícone de status ' + btnIndex);
                img.setAttribute('alt', '');
                img.setAttribute('aria-hidden', 'true');
            } else {
                label = 'Ícone de status ' + btnIndex;
            }
            btn.setAttribute('aria-label', label);
            btn.setAttribute('data-duofix-status-btn', 'true');

            // Seleção de status: desativa flag, atualiza aria-pressed de forma imperativa, anuncia
            btn.addEventListener('click', function() {
                var clickedBtn = this;
                _leagueStatusCleared = false;
                // Atualiza aria-pressed imediatamente: clicado=true, demais=false
                var sec = document.querySelector('._1Queb._2cnFr._1T_BQ');
                if (sec) {
                    sec.querySelectorAll('._2LYFC button[data-duofix-status-btn]').forEach(function(b) {
                        b.setAttribute('aria-pressed', b === clickedBtn ? 'true' : 'false');
                    });
                }
                setTimeout(function() {
                    var live = document.getElementById('duofix-live');
                    if (!live) return;
                    live.textContent = '';
                    setTimeout(function() { live.textContent = 'Status selecionado: ' + label; }, 50);
                    setTimeout(function() { live.textContent = ''; }, 3050);
                }, 300);
            });
        }
    });

    // Sincroniza aria-pressed uma única vez para toda a seção, usando
    // o ícone do avatar como fonte de verdade (não _3cwVc).
    _updateStatusPressed(statusSection);

    // ── Configuração única da seção ────────────────────────────────────────────
    if (statusSection.hasAttribute('data-duofix-status')) return;
    statusSection.setAttribute('data-duofix-status', 'true');

    // Ocultar letra decorativa do avatar
    statusSection.querySelectorAll('._1N32S:not([data-duofix])').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });

    // MutationObserver removido: aria-pressed é gerenciado imperativame pelos
    // click listeners + _leagueStatusCleared. Chamar _updateStatusPressed aqui
    // causava race conditions após Limpar (avatar persiste no DOM e sobrescrevia
    // o estado limpo a cada mutação disparada pelo React).
}

// ─── fixLeagueParticipants ────────────────────────────────────────────────────
// WCAG 1.3.1, 4.1.2 — Cada entrada do ranking é um link <a class="_3kvGS">
// cujo conteúdo acessível é fragmentado: posição (imagem de medalha ou span
// com número), avatar (imagem ou letra), nome, XP, às vezes info de ofensiva.
//
// Solução:
//   1. Construir aria-label consolidado: "{pos}.º lugar: {nome}, {XP}[, ofensiva: {streak}]"
//   2. Ocultar os subelementos decorativos que ficaram cobertos pelo aria-label.
//
// Estratégia de posição:
//   - Posições 1-3: não têm span._1kz8P; o índice DOM (idx+1) fornece o número.
//   - Posições 4+: span._1kz8P contém o número textual.
function fixLeagueParticipants() {
    var leaderboard = document.querySelector('[data-test="leaderboard"]');
    if (!leaderboard) return;

    Array.from(leaderboard.querySelectorAll('a._3kvGS')).forEach(function(link, idx) {
        if (link.hasAttribute('data-duofix-lb-entry')) return;
        link.setAttribute('data-duofix-lb-entry', 'true');

        // Determina número de posição
        var posEl  = link.querySelector('._1kz8P');
        var posNum = posEl ? posEl.textContent.trim() : String(idx + 1);

        // Nome do participante
        var nameEl = link.querySelector('.HnNEH');
        var name   = nameEl ? nameEl.textContent.trim() : '';

        // XP ganho na semana
        var xpEl = link.querySelector('._1OKd4');
        var xp   = xpEl ? xpEl.textContent.trim() : '';

        // Informação de ofensiva, se exibida (ex.: "Mais de 1 ano")
        var extraEl = link.querySelector('._1kc_q');
        var extra   = extraEl ? extraEl.textContent.trim() : '';

        // Monta o rótulo acessível
        var label = posNum + '.º lugar: ' + name;
        if (xp)    label += ', ' + xp;
        if (extra) label += ', ofensiva: ' + extra;
        link.setAttribute('aria-label', label);

        // Oculta subelementos — o aria-label do link já cobre tudo
        link.querySelectorAll(
            'img._33f2x, '   +  // medalha 1-3
            '._1kz8P, '      +  // número de posição (já no aria-label)
            'img._1yM9n, '   +  // foto de perfil
            '._1N32S, '      +  // avatar letra (variante padrão)
            '._1gexH, '      +  // avatar letra (variante masculina)
            '._1a-Dv, '      +  // avatar letra (variante feminina)
            '._1AhQA, '      +  // avatar letra (variante J)
            '._1wd57, '      +  // avatar letra (variante G)
            '._3jnKe, '      +  // avatar letra (variante M)
            '.XS0Dh, '       +  // avatar letra (variante C/D)
            'span._2NNBf, '  +  // indicador de status online
            '._2R_e4, '      +  // container do ícone de status
            'img._m6h6, '    +  // ícone de status (tipo 1)
            'img._23gzy, '   +  // ícone de status (tipo 2)
            'img._3t5VG, '   +  // ícone de chama junto ao streak
            'img._1cxQk'        // bandeirinha inline
        ).forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
        });
    });
}

// ─── fixLeagueSeparators ──────────────────────────────────────────────────────
// WCAG 1.3.1 — Elementos separadores que podem gerar ruído no leitor de tela.
//
// hr._1c5Wu = linha decorativa entre o cabeçalho e a lista → aria-hidden.
// img.W8zCX = setas dos cartões "Zona de Promoção/Rebaixamento" → já tratadas
//   em fixLeagueImages(), incluídas aqui como segundo ponto de segurança.
function fixLeagueSeparators() {
    document.querySelectorAll('hr._1c5Wu:not([data-duofix])').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });
}

// ─── fixLeaguesPage ───────────────────────────────────────────────────────────
// Ponto de entrada: agrega todas as correções da página de ligas.
// Guard de URL evita execução em outras páginas.
function fixLeaguesPage() {
    if (!window.location.pathname.startsWith('/leaderboard')) return;
    fixLeaguesTitle();
    fixLeaguesReadingOrder();
    fixLeagueDivisionHeading();
    fixLeagueImages();
    fixLeagueStatusButtons();
    fixLeagueParticipants();
    fixLeagueSeparators();
}
