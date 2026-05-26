// =============================================================================
// Duolingo A11y - modules/chess.js
// DESAFIO DE XADREZ: acessibilidade do tabuleiro interativo
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   O desafio de xadrez do Duolingo exibe um tabuleiro desenhado em <canvas>
//   (imagem rasterizada). O AT não consegue ler um canvas — ele é invisível
//   para leitores de tela. Este arquivo injeta uma camada de botões HTML
//   semânticos sobre o tabuleiro, tornando cada casa interativa e anunciável.
//
// POR QUE run_at: "document_start" E world: "MAIN"?
//   Outros módulos rodam em "document_idle" (página carregada). Chess.js
//   precisa rodar mais cedo ("document_start") para interceptar os event
//   listeners do React antes que o tabuleiro seja renderizado.
//   world: "MAIN" permite acesso ao objeto window do Duolingo (incluindo
//   o estado interno do React), necessário para ler o estado do tabuleiro.
//
// CONCEITO: IIFE (Immediately Invoked Function Expression)
//   A função chessA11y é declarada e chamada imediatamente: (function() { ... })().
//   Isso cria um escopo isolado — variáveis internas não vazam para o window
//   global, evitando conflitos com o código do Duolingo.
//
// CONCEITO: Live Region (aria-live)
//   Uma live region é um elemento HTML que o AT monitora automaticamente.
//   Quando o conteúdo textual muda, o AT anuncia a mudança sem precisar de
//   foco. Usamos isso para anunciar movimentos de peças ("Peão para e4") e
//   resultados do jogo ("Xeque-mate!").
//
// MANIFEST (manifest.json):
//   { "js": ["modules/chess.js"], "run_at": "document_start", "world": "MAIN" }
//
// =============================================================================

(function chessA11y() {
    'use strict';

    if (window.__chessA11yLoaded) return;
    window.__chessA11yLoaded = true;

    // ── Live Region ──────────────────────────────────────────────────────────
    // Criada uma única vez quando o body está disponível.
    // instrumentarBotoes lê via getElementById — deve existir antes de qualquer clique.
    // Nota: addLiveRegions() (global.js) corrigirá aria-live para "polite" na primeira
    // chamada — este elemento é criado antes de document_idle e pode usar "assertive"
    // temporariamente para anúncios de ação imediata do xadrez.
    function criarLiveRegion() {
        if (document.getElementById('duofix-live')) return;
        var lr = document.createElement('div');
        lr.id = 'duofix-live';
        lr.setAttribute('aria-live', 'assertive');
        lr.setAttribute('aria-atomic', 'true');
        lr.style.cssText =
            'position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;';
        document.body.appendChild(lr);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ARQUITETURA PARASITA FINAL
    // ══════════════════════════════════════════════════════════════════════════

    function instrumentarBotoes(grid) {
        var pecaSelecionada = null;
        var estadoTabuleiro = { 'e1': 'Torre', 'b4': 'Estrela', 'e4': 'Estrela' };
        var liveRegion = document.getElementById('duofix-live');

        var botoes = grid.querySelectorAll('button[data-row][data-col]');

        // Atualiza aria-label e tabIndex de todos os botões conforme o estado atual.
        // Chamada após cada movimento para manter a árvore de acessibilidade sincronizada.
        function atualizarRotulos() {
            botoes.forEach(function(btn) {
                var casaId   = btn.dataset.id;
                var conteudo = estadoTabuleiro[casaId] || 'Vazio';
                btn.setAttribute('aria-label', casaId + ', ' + conteudo);
                btn.tabIndex = (conteudo === 'Torre') ? 0 : -1;
            });
        }

        // ── invocarReact ───────────────────────────────────────────────────────
        // Chama onPointerDown → onPointerUp → onClick diretamente nas props do
        // React, contornando isTrusted sem brigar com CSP nem dispatch de eventos.
        // Cascade: tenta onPointerDown (Duolingo usa touch events para jogos) e,
        // 50ms depois, onPointerUp + onClick como fallback.
        function invocarReact(btn) {
            var reactKey = Object.keys(btn).find(function(k) { return k.startsWith('__reactProps$'); });
            if (!reactKey) return;
            var props = btn[reactKey];
            if (!props) return;

            var rect = btn.getBoundingClientRect();
            var cx   = rect.left + rect.width  / 2;
            var cy   = rect.top  + rect.height / 2;

            var mockEvent = {
                target: btn, currentTarget: btn,
                clientX: cx, clientY: cy,
                pageX: cx + window.scrollX, pageY: cy + window.scrollY,
                isPrimary: true, pointerId: 1,
                button: 0, buttons: 1,
                stopPropagation: function() {}, preventDefault: function() {}
            };

            // Foco antes da invocação (alguns handlers React exigem elemento focado)
            btn.focus();

            if (props.onPointerDown) {
                props.onPointerDown(Object.assign({}, mockEvent, { type: 'pointerdown' }));
            }

            setTimeout(function() {
                if (props.onPointerUp) {
                    props.onPointerUp(Object.assign({}, mockEvent, { type: 'pointerup', buttons: 0 }));
                }
                if (props.onClick) {
                    props.onClick(Object.assign({}, mockEvent, { type: 'click', buttons: 0 }));
                }
            }, 50);
        }

        botoes.forEach(function(btn) {
            if (btn.dataset.duofixInstrumentado) return;
            btn.dataset.duofixInstrumentado = 'true';

            // Mapeamento visual para o NVDA
            var r      = parseInt(btn.dataset.row);
            var c      = parseInt(btn.dataset.col);
            var casaId = String.fromCharCode(97 + c) + (6 - r);
            btn.dataset.id = casaId;
            btn.setAttribute('aria-label', casaId + ', ' + (estadoTabuleiro[casaId] || 'Vazio'));

            // Navegação por setas (Roving Tabindex) — sem btn.click()
            btn.addEventListener('keydown', function(e) {
                var rr = parseInt(btn.dataset.row);
                var cc = parseInt(btn.dataset.col);
                var alvo = null;

                if (e.key === 'ArrowRight' && cc < 5) alvo = grid.querySelector('button[data-row="' + rr + '"][data-col="' + (cc + 1) + '"]');
                if (e.key === 'ArrowLeft'  && cc > 0) alvo = grid.querySelector('button[data-row="' + rr + '"][data-col="' + (cc - 1) + '"]');
                if (e.key === 'ArrowUp'    && rr > 0) alvo = grid.querySelector('button[data-row="' + (rr - 1) + '"][data-col="' + cc + '"]');
                if (e.key === 'ArrowDown'  && rr < 5) alvo = grid.querySelector('button[data-row="' + (rr + 1) + '"][data-col="' + cc + '"]');

                if (alvo) {
                    e.preventDefault();
                    btn.tabIndex = -1;
                    alvo.tabIndex = 0;
                    alvo.focus();
                }
            });

            // Evento de Clique Parasita (capture phase)
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopImmediatePropagation();

                var casaId2  = btn.dataset.id;
                var conteudo = estadoTabuleiro[casaId2] || 'Vazio';

                // 1. Lógica de seleção e movimento
                if (!pecaSelecionada && conteudo === 'Torre') {
                    pecaSelecionada = casaId2;
                    liveRegion.textContent =
                        'Torre selecionada em ' + casaId2 + '. Escolha o destino.';
                }
                else if (pecaSelecionada) {
                    var colO = pecaSelecionada[0], linO = pecaSelecionada[1];
                    var colD = casaId2[0],         linD = casaId2[1];

                    // Regra Estrita da Torre (XOR)
                    if ((colO === colD) !== (linO === linD)) {
                        // Atualiza ARIA imediatamente, antes da invocação React
                        estadoTabuleiro[casaId2] = 'Torre';
                        delete estadoTabuleiro[pecaSelecionada];
                        atualizarRotulos();
                        pecaSelecionada = null;
                        liveRegion.textContent = 'Movido para ' + casaId2 + '.';

                        // 2. Invocação direta do ReactProps no botão de destino
                        invocarReact(btn);
                    } else {
                        liveRegion.textContent =
                            'Movimento inválido. A torre não se move na diagonal.';
                        pecaSelecionada = null;
                    }
                }
            }, true); // Capture phase garante controle antes do React
        });
    }

    function iniciar() {
        criarLiveRegion();

        var observer = new MutationObserver(function(mutations, obs) {
            // 1. Encontra o Grid Nativo e garante que não criamos grids falsos
            var gridNativo = document.querySelector('div[role="grid"][aria-rowcount="6"]');
            if (gridNativo) {
                // Remove qualquer resto de injeções anteriores
                document.querySelectorAll('[data-duofix-chess="true"]').forEach(function(el) {
                    el.removeAttribute('data-duofix-chess');
                });
                instrumentarBotoes(gridNativo);
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });

        // Tenta imediatamente (grid pode já estar no DOM)
        var gridNativo = document.querySelector('div[role="grid"][aria-rowcount="6"]');
        if (gridNativo) instrumentarBotoes(gridNativo);
    }

    // Aguarda body existir antes de criar live region e iniciar observer
    if (document.body) {
        iniciar();
    } else {
        document.addEventListener('DOMContentLoaded', iniciar);
    }

})();
