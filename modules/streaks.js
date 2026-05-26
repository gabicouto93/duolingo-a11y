// =============================================================================
// Duolingo A11y - modules/streaks.js
// OFENSIVAS E AMIGOS: painel, modal, slide e convite de ofensiva
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Contém funções que corrigem acessibilidade em todas as telas relacionadas
//   à "ofensiva" (streak) do Duolingo: o contador de dias seguidos, o painel
//   lateral, a modal de ofensiva perdida, o slide de conclusão de lição e o
//   modal de convite para ofensiva dos amigos.
//
// CONCEITO: Ofensiva (streak)
//   A ofensiva é o contador de dias consecutivos que o usuário praticou.
//   Ela aparece em múltiplos contextos no Duolingo:
//     – Ícone/número na barra de navegação (menu topo)
//     – Painel lateral ao clicar no ícone (streak-panel)
//     – Modal ao perder a ofensiva ou recarregar (streak-modal)
//     – Slide de conclusão da sessão (fixStreakSlide)
//     – Modal de convite para amigos (fixStreakFriendInviteModal)
//   Cada contexto tem seletores CSS e problemas de acessibilidade diferentes.
//
// CONCEITO: Contador animado por CSS
//   Alguns números do Duolingo não são texto simples — são animações CSS que
//   rolam dígitos como uma slot machine. A função readDigitCounter() foi criada
//   especificamente para ler esse tipo de contador e convertê-lo em número real,
//   para que o leitor de tela possa anunciar o valor correto.
//
// =============================================================================


// ─── readDigitCounter ────────────────────────────────────────────────────────
//
// Lê um contador visual animado (feito com CSS) e converte para número real.
//
// CONCEITO: nem todo número está em texto visível no DOM
//   Alguns contadores desenham dígitos por deslocamento CSS. Esta função
//   interpreta esse deslocamento para descobrir o valor numérico.
//
function readDigitCounter(container) {
    // Lê o valor numérico exibido por um contador animado de dígitos (._3lEig / ._1xrp_).
    // Usa a variável CSS --counter-digit-offset definida inline para calcular o índice do dígito visível.
    var digits = Array.from(container.querySelectorAll('._3lEig'));
    var value = '';
    for (var i = 0; i < digits.length; i++) {
        var pct = digits[i].querySelector('._1dPdK');
        if (pct) {
            value += pct.textContent;
            continue;
        }
        var firstDigit = digits[i].querySelector('._1xrp_');
        if (!firstDigit) continue;
        var offset = parseFloat(firstDigit.style.getPropertyValue('--counter-digit-offset')) || 4;
        var base   = parseFloat(firstDigit.style.getPropertyValue('--counter-digit-base-offset')) || 4;
        var height = parseFloat(firstDigit.style.getPropertyValue('--counter-digit-height')) || 20;
        var idx = Math.round((offset - base) / height);
        value += idx.toString();
    }
    return value;
}

// ─── fixFriendStreaks ────────────────────────────────────────────────────────
//
// Corrige acessibilidade do painel "ofensivas dos amigos": estrutura de lista,
// ícones decorativos, descrição de dias e rótulos de botões.
//
function fixFriendStreaks() {
    // WCAG 1.1.1, 1.3.1 — Slide "Suas ofensivas dos amigos!"
    // Sem guard de painel: re-aplica a cada ciclo para resistir a re-renders do React.
    var panel = document.querySelector('._1oVn_');
    if (!panel) return;

    // 1. h2._2dVRQ → h1 semântico (guard por elemento para não duplicar)
    var heading = panel.querySelector('h2._2dVRQ');
    if (heading) {
        var h1 = document.createElement('h1');
        h1.setAttribute('data-duofix', 'true');
        h1.className = heading.className;
        h1.textContent = heading.textContent;
        heading.parentNode.replaceChild(h1, heading);
    }

    // 2. Ícone decorativo do painel (.BBXBm)
    panel.querySelectorAll('.BBXBm').forEach(function(img) {
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
    });

    // 3. Ambas as listas de amigos: com ofensiva (._1pa14._2c_k_) e para dar oi (._1pa14)
    panel.querySelectorAll('._1pa14').forEach(function(listEl) {
        if (!listEl.hasAttribute('role')) listEl.setAttribute('role', 'list');
        Array.from(listEl.children).forEach(function(child) {
            if (child.classList && child.classList.contains('_2OBb8')) {
                child.setAttribute('role', 'listitem');
            }
        });
    });

    // 4. Cada linha de amigo (._2OBb8) ─────────────────────────────────────
    // Meta de leitura:
    //   Amigos com ofensiva:  "[Nome], ofensiva do dia concluída, [N] dias"
    //   Amigos para dar oi:   "[Nome], [N] dias" + botão "Dar oi para [Nome]"
    panel.querySelectorAll('._2OBb8').forEach(function(row) {
        // Resolver nome: texto de ._2fSQw ou alt de img._1yM9n (foto de perfil)
        var nameEl = row.querySelector('._2fSQw');
        var name = nameEl ? nameEl.textContent.trim() : '';
        if (!name) {
            var avatarImg = row.querySelector('img._1yM9n[alt]');
            if (avatarImg) name = avatarImg.getAttribute('alt').trim();
        }

        // a) Avatar inicial (._1N32S): letra decorativa — oculta do leitor
        row.querySelectorAll('._1N32S').forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
        });

        // b) Foto de perfil (img._1yM9n): oculta — nome já está em ._2fSQw
        row.querySelectorAll('img._1yM9n').forEach(function(img) {
            img.setAttribute('aria-hidden', 'true');
        });

        // c) Ícone de chama estático (._2dakT): decorativo
        row.querySelectorAll('._2dakT').forEach(function(el) {
            el.setAttribute('alt', '');
            el.setAttribute('aria-hidden', 'true');
        });

        // d) Container de chama animada (._3nuGM): lottie SVG sem texto
        //    → role="img" aria-label="ofensiva do dia concluída"
        var nuGM = row.querySelector('._3nuGM');
        if (nuGM && !nuGM.getAttribute('data-duofix-streak')) {
            nuGM.setAttribute('role', 'img');
            nuGM.setAttribute('aria-label', 'ofensiva do dia concluída');
            nuGM.setAttribute('data-duofix-streak', 'true');
            Array.prototype.forEach.call(nuGM.children, function(c) {
                c.setAttribute('aria-hidden', 'true');
            });
        }

        function updateRowDaysText(daysValue) {
            if (!daysValue) return;
            var existing = row.querySelector('[data-duofix-row-days]');
            if (!existing) {
                existing = document.createElement('span');
                existing.className = 'duofix-sr-only';
                existing.setAttribute('data-duofix-row-days', 'true');
                var statusRef = row.querySelector('._3nuGM') || row.querySelector('._1jgZu') || row;
                statusRef.parentNode.insertBefore(existing, statusRef.nextSibling);
            }
            existing.textContent = daysValue + ' dias';
        }

        function collectStreakCandidates(obj, depth, out, seen) {
            if (!obj || depth > 8) return;
            if (typeof obj !== 'object') return;
            if (seen.indexOf(obj) !== -1) return;
            seen.push(obj);

            Object.keys(obj).forEach(function(key) {
                var value = obj[key];
                if (typeof value === 'number' && isFinite(value) && value >= 0 && value <= 5000) {
                    if (/(streak|day)/i.test(key)) out.push(value);
                    return;
                }
                if (value && typeof value === 'object') {
                    collectStreakCandidates(value, depth + 1, out, seen);
                }
            });
        }

        // e) Contador de dias via dígitos de imagem (._3ppeJ)
        //    Número extraído pelo React fiber com magnitude mínima derivada
        //    da contagem de colunas de dígitos (LtunY / _1LY7K).
        var digitEl = row.querySelector('._3ppeJ');
        if (digitEl) {
            var streakNum = null;
            // Cada coluna (LtunY ou _1LY7K) representa exatamente 1 dígito.
            // 2 colunas → número de 2 dígitos (10-99); 3 colunas → 100-999, etc.
            // O limite MÁXIMO evita que valores de componentes-pai (ex: William=120)
            // sejam usados para o amigo errado (ex: João Victor=96 com 2 colunas).
            var numDigitCols = digitEl.querySelectorAll('.LtunY, ._1LY7K').length;
            var minStreakValue = numDigitCols >= 2 ? Math.pow(10, numDigitCols - 1) : 1;
            var maxStreakValue = numDigitCols >= 1 ? Math.pow(10, numDigitCols) - 1 : 5000;
            // Chaves genéricas ('days','length') removidas — causavam falso positivo
            // quando o componente pai tinha { days: 3 } (3 amigos na lista).
            var DIRECT_KEYS = ['numDays', 'streakDays', 'streak', 'streakLength',
                               'currentStreak', 'numDaysStreak'];
            try {
                var fiberAnchors = [digitEl, digitEl.parentElement, row].filter(Boolean);
                outerDigit: for (var fai = 0; fai < fiberAnchors.length; fai++) {
                    var fAnchor = fiberAnchors[fai];
                    var fKey = Object.keys(fAnchor).find(function(k) {
                        return k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance');
                    });
                    if (!fKey) continue;
                    var fiber = fAnchor[fKey];
                    var fdepth = 0;
                    // Limita a profundidade para não escalar até componentes-pai que
                    // contêm dados de múltiplos amigos e causariam leituras cruzadas.
                    while (fiber && fdepth < 20) {
                        var fp = fiber.memoizedProps;
                        if (fp) {
                            // Chaves diretas com filtro de magnitude (min e max)
                            for (var dki = 0; dki < DIRECT_KEYS.length; dki++) {
                                var dkv = fp[DIRECT_KEYS[dki]];
                                if (typeof dkv === 'number' && isFinite(dkv)
                                        && dkv >= minStreakValue && dkv <= maxStreakValue) {
                                    streakNum = String(dkv);
                                    break outerDigit;
                                }
                            }
                            var fpCandidates = [];
                            collectStreakCandidates(fp, 0, fpCandidates, []);
                            var fpFiltered = fpCandidates.filter(function(v) {
                                return v >= minStreakValue && v <= maxStreakValue;
                            });
                            if (fpFiltered.length) {
                                streakNum = String(Math.max.apply(null, fpFiltered));
                                break outerDigit;
                            }
                        }
                        var fs = fiber.memoizedState;
                        if (fs) {
                            var fsCandidates = [];
                            collectStreakCandidates(fs, 0, fsCandidates, []);
                            var fsFiltered = fsCandidates.filter(function(v) {
                                return v >= minStreakValue && v <= maxStreakValue;
                            });
                            if (fsFiltered.length) {
                                streakNum = String(Math.max.apply(null, fsFiltered));
                                break outerDigit;
                            }
                        }
                        fiber = fiber.return;
                        fdepth++;
                    }
                }
            } catch (e) {}

            digitEl.setAttribute('aria-hidden', 'true');
            digitEl.setAttribute('data-duofix-days', 'true');
            if (streakNum !== null) {
                updateRowDaysText(streakNum);
                if (nuGM) duofixLastKnownStreakNumber = streakNum; // atualiza o global
            } else if (duofixLastKnownStreakNumber && nuGM) {
                // Fallback: usa o streak do próprio usuário registrado no slide anterior
                updateRowDaysText(duofixLastKnownStreakNumber);
            }
        }

        // f) Contador de dias por texto (.wZJt-._3-njd)
        // aria-label em div sem role válido viola ARIA e causa leitura dupla
        // (o valor também está no sr-only injetado por updateRowDaysText).
        // Solução: aria-hidden="true" no div + manter apenas o sr-only.
        var daysEl = row.querySelector('.wZJt-._3-njd');
        if (daysEl) {
            // textContent funciona mesmo após wrap em span aria-hidden
            var n = daysEl.textContent.trim();
            if (n) {
                daysEl.removeAttribute('aria-label');   // remove a origem do erro axe
                daysEl.setAttribute('aria-hidden', 'true');
                daysEl.setAttribute('data-duofix-days', 'true');
                updateRowDaysText(n);

                if (!daysEl.getAttribute('data-duofix-days-visual')) {
                    daysEl.setAttribute('data-duofix-days-visual', 'true');
                    var visual = document.createElement('span');
                    visual.setAttribute('aria-hidden', 'true');
                    visual.textContent = n;
                    daysEl.textContent = '';
                    daysEl.appendChild(visual);
                }
            }
        }

        // g) Botão "Dar oi": label com nome do amigo (guard por elemento)
        var btn = row.querySelector('button._2paU5');
        if (btn && name) {
            btn.setAttribute('aria-label', 'Dar oi para ' + name);
            btn.setAttribute('data-duofix-btn', 'true');
        }
        // Botão VER LISTA: label descritivo com complemento
        var verListaBtn = row.querySelector('button[data-test="ver-lista"], button._1rcV8, button._9lHjd');
        if (verListaBtn && !verListaBtn.hasAttribute('data-duofix-ver-lista')) {
            var listaContext = row.querySelector('h2, ._3Ymcg');
            var listaLabel = 'Ver lista';
            if (listaContext && listaContext.textContent) {
                listaLabel += ' de ' + listaContext.textContent.trim();
            } else {
                listaLabel += ' de ofensivas dos amigos';
            }
            verListaBtn.setAttribute('aria-label', listaLabel);
            verListaBtn.setAttribute('data-duofix-ver-lista', 'true');
        }
        // Botão ver mais: label descritivo com complemento
        var verMaisBtn = row.querySelector('button[aria-label="Ver mais"], button._1i82L, button._9lHjd');
        if (verMaisBtn && !verMaisBtn.hasAttribute('data-duofix-ver-mais')) {
            var maisContext = row.querySelector('h2, ._3mY3Q');
            var maisLabel = 'Ver mais';
            if (maisContext && maisContext.textContent) {
                maisLabel += ' de ' + maisContext.textContent.trim();
            } else {
                maisLabel += ' de ofensivas';
            }
            verMaisBtn.setAttribute('aria-label', maisLabel);
            verMaisBtn.setAttribute('data-duofix-ver-mais', 'true');
        }
    });
}


// ─── getRealBgColor ──────────────────────────────────────────────────────────
//
// Sobe a árvore do DOM até 4 níveis para encontrar a cor de fundo real,
// ignorando qualquer nível que retorne rgba(0, 0, 0, 0) (transparente).
//
// Necessário porque o Duolingo aplica a cor de status num wrapper pai:
// a célula filha retorna transparente, causando falso-negativo se lida
// diretamente via getComputedStyle(cell).backgroundColor.
//
function getRealBgColor(element) {
    var TRANSPARENT = 'rgba(0, 0, 0, 0)';
    var node = element;
    for (var depth = 0; depth <= 4; depth++) {
        if (!node) break;
        var bg = window.getComputedStyle(node).backgroundColor;
        if (bg && bg !== TRANSPARENT) return bg;
        node = node.parentElement;
    }
    return TRANSPARENT;
}

// ─── _duofixDetectCellStatus ─────────────────────────────────────────────────
//
// Classifica o status visual de uma célula de calendário, aplica os atributos
// de acessibilidade diretamente na célula e retorna a string de status legível.
//
// Retorna: 'Lição concluída' | 'Bloqueio de gelo' | 'Data futura' |
//          'Sem atividade'   | 'Bloqueio de ofensiva utilizado'
//
function _duofixDetectCellStatus(cell) {
    // 1. Extrai o número do dia
    var textNode = cell.querySelector('div.Xrji1, div._1ty-W') || cell.querySelector('div');
    var isCompleted = false;
    var isFrozen = false;
    var isFuture = false;
    var isInactive = false;

    if (textNode) {
        var textStyle = window.getComputedStyle(textNode);
        var textColor = textStyle.color;

        // 2. Função blindada: sobe a árvore procurando COR ou IMAGEM
        function getRealBackgroundInfo(element) {
            var currentElement = element;
            for (var i = 0; i < 4; i++) {
                if (!currentElement) break;
                var style = window.getComputedStyle(currentElement);
                var bg = style.backgroundColor;
                var bgImage = style.backgroundImage;

                // Prioriza: se tem uma imagem de fundo (floco de neve)
                if (bgImage && bgImage !== 'none' && bgImage.includes('url')) {
                    return { type: 'image', value: bgImage };
                }
                // Secundário: se tem uma cor de fundo sólida
                if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
                    return { type: 'color', value: bg };
                }
                currentElement = currentElement.parentElement;
            }
            return { type: 'none', value: 'rgba(0, 0, 0, 0)' };
        }

        var bgInfo = getRealBackgroundInfo(cell);

        // 3. REGRAS DE VALIDAÇÃO VISUAL

        // LIÇÃO CONCLUÍDA: Texto laranja OU fundo laranja
        if (textColor === 'rgb(255, 150, 0)' || textColor === 'rgb(255, 115, 0)' ||
            bgInfo.value === 'rgb(255, 150, 0)' || bgInfo.value === 'rgb(255, 115, 0)') {
            isCompleted = true;
        }
        // BLOQUEIO DE GELO: Achou imagem de fundo OU cor azul
        else if (bgInfo.type === 'image' || bgInfo.value === 'rgb(28, 176, 246)' || bgInfo.value === 'rgb(30, 144, 255)') {
            isFrozen = true;
        }
        // DATA FUTURA: Texto cinza bem claro
        else if (textColor === 'rgb(229, 229, 229)') {
            isFuture = true;
        }
        // SEM ATIVIDADE: Texto cinza médio/escuro (meses anteriores sem jogo)
        else if (textColor === 'rgb(119, 119, 119)' || textColor === 'rgb(175, 175, 175)' || textColor === 'rgb(153, 153, 153)') {
            isInactive = true;
        }
    }

    // 4. ATRIBUIÇÃO DE SEMÂNTICA
    var statusText = 'Bloqueio de ofensiva utilizado'; // Fallback padrão

    if (isCompleted) {
        statusText = 'Lição concluída';
    } else if (isFrozen) {
        statusText = 'Bloqueio de gelo';
    } else if (isFuture) {
        statusText = 'Data futura';
    } else if (isInactive) {
        statusText = 'Sem atividade';
    }

    // 5. INJEÇÃO DE ACESSIBILIDADE
    var dayNumber = textNode ? textNode.innerText.trim() : '';

    cell.setAttribute('aria-label', dayNumber + ': ' + statusText);
    cell.setAttribute('aria-hidden', 'false');
    cell.setAttribute('tabindex', '0');

    // Atualiza o span oculto, se existir
    var spanSrOnly = cell.querySelector('.duofix-sr-only');
    if (spanSrOnly) {
        spanSrOnly.innerText = statusText;
    }

    return statusText;
}

// ─── _duofixExtractDayNumber ─────────────────────────────────────────────────
//
// Extrai o número do dia (1–31) de uma célula de calendário.
// Retorna string com o número ou '' se não encontrado.
//
function _duofixExtractDayNumber(cell) {
    // 1. Seletores específicos onde o Duolingo renderiza o número do dia
    var dayEl = cell.querySelector('div.Xrji1, div._1ty-W');
    if (dayEl) {
        var t = (dayEl.textContent || '').trim();
        if (/^\d{1,2}$/.test(t)) return t;
    }

    // 2. TreeWalker: primeiro nó de texto com apenas 1–2 dígitos
    var walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
        var tw = node.textContent.trim();
        if (/^\d{1,2}$/.test(tw)) return tw;
    }

    // 3. Fallback: regex no textContent completo da célula
    var m = (cell.textContent || '').match(/\b(\d{1,2})\b/);
    return m ? m[1] : '';
}

// ─── fixStreakPanel ──────────────────────────────────────────────────────────
//
// Ajusta o painel geral de ofensiva (calendário semanal e blocos auxiliares)
// para que o estado visual seja anunciado em texto claro.
//
function fixStreakPanel() {
    // Torna o painel de ofensiva acessível ao leitor de telas:
    // – Calendário semanal: substitui letras visuais (D S T Q Q S S) por descrição textual
    // – Imagens e SVGs decorativos: aria-hidden
    // – Seções do painel: role="group" com label

    var DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

    document.querySelectorAll('[data-test="streak-panel"]:not([data-duofix-streak-panel])').forEach(function(panel) {
        panel.setAttribute('data-duofix-streak-panel', 'true');

        // "Sociedade da Chama Acesa" → heading nível 2
        var societyHeading = panel.querySelector('._16gQd._2XEkP, ._16gQd._3aEcC');
        if (societyHeading && societyHeading.tagName !== 'H2') {
            var h2 = document.createElement('h2');
            h2.className = societyHeading.className;
            h2.textContent = societyHeading.textContent;
            societyHeading.parentNode.replaceChild(h2, societyHeading);
        }

        // Corrige botão 141 dias de ofensiva: semântica, aria-label e aria-expanded
        var headerSpan = panel.querySelector('[data-test="streak-panel-header"]');
        if (headerSpan && !headerSpan.getAttribute('data-duofix-sr')) {
            var todaySpan = headerSpan.nextElementSibling;
            if (todaySpan && todaySpan.classList.contains('a2LqX')) {
                headerSpan.setAttribute('data-duofix-sr', 'true');
                headerSpan.setAttribute('aria-hidden', 'true');
                todaySpan.setAttribute('aria-hidden', 'true');

                // Busca o container do menu 141 (span ou div com data-test="streak-menu")
                var menu141 = panel.querySelector('span[data-duofix-streak-menu="true"]');
                var streakPanel = panel.querySelector('[data-test="streak-panel"]');
                if (menu141 && streakPanel && !menu141.hasAttribute('data-duofix-141-btn')) {
                    // Remove role=group e tabindex=-1 se existirem
                    if (menu141.getAttribute('role') === 'group') menu141.removeAttribute('role');
                    if (menu141.getAttribute('tabindex') === '-1') menu141.removeAttribute('tabindex');
                    // Torna o span um botão real
                    menu141.setAttribute('role', 'button');
                    menu141.setAttribute('tabindex', '0');
                    menu141.setAttribute('aria-haspopup', 'true');
                    // Detecta se o painel está visível (expandido)
                    var isOpen = false;
                    if (streakPanel.offsetParent !== null) isOpen = true;
                    else if (menu141.getAttribute('aria-expanded') === 'true') isOpen = true;
                    menu141.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                    // Usa apenas o número do streak, sem duplicar "dias de ofensiva"
                    var diasNum = panel.querySelector('[data-test="streak-stat"]');
                    var label = diasNum ? ('Ofensiva: ' + diasNum.textContent.trim()) : 'Ofensiva';
                    menu141.setAttribute('aria-label', label);
                    menu141.setAttribute('data-duofix-141-btn', 'true');
                }
                // Painel: sempre no DOM, aria-hidden controlado pelo estado
                if (streakPanel) {
                    if (menu141 && menu141.getAttribute('aria-expanded') === 'true') {
                        streakPanel.setAttribute('aria-hidden', 'false');
                        streakPanel.setAttribute('tabindex', '-1');
                    } else {
                        streakPanel.setAttribute('aria-hidden', 'true');
                        streakPanel.removeAttribute('tabindex');
                    }
                }

                var p1 = document.createElement('p');
                p1.className = 'duofix-sr-only';
                p1.textContent = headerSpan.textContent.trim();

                var p2 = document.createElement('p');
                p2.className = 'duofix-sr-only';
                p2.textContent = todaySpan.textContent.trim();

                headerSpan.parentNode.insertBefore(p1, headerSpan);
                headerSpan.parentNode.insertBefore(p2, todaySpan);
            }
        }

        // Imagens decorativas não tratadas por fixImages()
        panel.querySelectorAll('img:not([data-duofix])').forEach(function(img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('data-duofix', 'true');
        });
        // SVGs animados (chama, calendário)
        panel.querySelectorAll('svg').forEach(function(svg) {
            svg.setAttribute('aria-hidden', 'true');
        });

        // Calendário semanal ────────────────────────────────────────────────
        var calSection = panel.querySelector('._8ECdA');
        if (calSection && !calSection.getAttribute('data-duofix-cal')) {
            calSection.setAttribute('data-duofix-cal', 'true');

            var cells = Array.from(panel.querySelectorAll('._2wWMC > div'));

            // Encontra índice de hoje (_374yM) para inferir passado/futuro
            var panelTodayIdx = -1;
            cells.forEach(function(cell, i) {
                if (cell.classList.contains('_374yM')) panelTodayIdx = i;
            });

            // Oculta a linha de nomes visuais (D S T Q Q S S) — substituída pela lista sr-only
            cells.forEach(function(cell) {
                cell.setAttribute('aria-hidden', 'true');
                cell.removeAttribute('tabindex');
            });

            calSection.removeAttribute('role');
            calSection.removeAttribute('aria-label');
            var circlesRow = calSection.querySelector('.TlXYj');
            if (circlesRow) circlesRow.setAttribute('aria-hidden', 'true');

            // Lista sr-only: anuncia nome e status de cada dia da semana.
            // Status detectado pelo ícone em .TlXYj > ._1asXw > div:
            //   ._2pdFv  = concluído (laranja)
            //   ._1NBEd  = bloqueio de ofensiva utilizado (ícone diferente)
            //   outro    = inferido pela posição relativa a hoje
            var panelDayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
            var circleDivs = circlesRow ? Array.from(circlesRow.querySelectorAll('._1asXw > div')) : [];

            var srList = calSection.querySelector('[data-duofix-streak-week-sr]');
            if (!srList) {
                srList = document.createElement('ul');
                srList.className = 'duofix-sr-only';
                srList.setAttribute('data-duofix-streak-week-sr', 'true');
                var kk12 = calSection.querySelector('._2Kk12');
                (kk12 || calSection).insertBefore(srList, (kk12 || calSection).firstChild);
            }
            srList.textContent = '';
            panelDayNames.forEach(function(dayName, i) {
                var circleDiv = circleDivs[i];
                var label;
                if (circleDiv && circleDiv.classList.contains('_1NBEd')) {
                    label = dayName + ': Bloqueio de ofensiva utilizado';
                } else if (circleDiv && circleDiv.classList.contains('_2pdFv')) {
                    label = dayName + ': Lição concluída';
                } else if (panelTodayIdx >= 0 && i < panelTodayIdx) {
                    label = dayName + ': Dia perdido';
                } else if (panelTodayIdx >= 0 && i > panelTodayIdx) {
                    label = dayName + ': Data futura';
                } else {
                    label = dayName + ': Sem atividade';
                }
                var li = document.createElement('li');
                li.textContent = label;
                srList.appendChild(li);
            });
        }

        // Seção "Ofensivas dos amigos" ────────────────────────────────────
        var friendsSection = panel.querySelector('.yFj8x');
        if (friendsSection && !friendsSection.getAttribute('role')) {
            friendsSection.setAttribute('role', 'group');
            var friendTitle = friendsSection.querySelector('._1Rhg2');
            if (friendTitle) {
                if (!friendTitle.id) friendTitle.id = 'duofix-streak-friends-h';
                friendsSection.setAttribute('aria-labelledby', 'duofix-streak-friends-h');
                // Heading h2 para Ofensivas dos amigos
                if (friendTitle.tagName.toLowerCase() !== 'h2') {
                    var h2 = document.createElement('h2');
                    h2.className = friendTitle.className;
                    h2.textContent = friendTitle.textContent;
                    friendTitle.parentNode.replaceChild(h2, friendTitle);
                }
            }
        }

        // Seção "Bloqueios extra" ─────────────────────────────────────────
        var shieldSection = panel.querySelector('.K9wl2');
        if (shieldSection && !shieldSection.getAttribute('role')) {
            shieldSection.setAttribute('role', 'group');
            var shieldTitle = shieldSection.querySelector('._2uJiA');
            if (shieldTitle) {
                if (!shieldTitle.id) shieldTitle.id = 'duofix-streak-shield-h';
                shieldSection.setAttribute('aria-labelledby', 'duofix-streak-shield-h');
                // Heading h2 para 3 bloqueios extra
                if (shieldTitle.tagName.toLowerCase() !== 'h2') {
                    var h2b = document.createElement('h2');
                    h2b.className = shieldTitle.className;
                    h2b.textContent = shieldTitle.textContent;
                    shieldTitle.parentNode.replaceChild(h2b, shieldTitle);
                }
            }
        }
    });

    // ── Oculta iniciais visuais (D S T Q Q S S) em todos os painéis ─────────
    // Executa a cada ciclo para resistir a re-renders do React e para corrigir
    // painéis que já passaram pelo guard data-duofix-streak-panel.
    // Guard por data-attribute evita setAttribute redundante em ciclos seguintes.
    document.querySelectorAll('[data-test="streak-panel"] ._2wWMC:not([data-duofix-hidden])').forEach(function(container) {
        container.setAttribute('aria-hidden', 'true');
        container.setAttribute('data-duofix-hidden', 'true');
        Array.from(container.querySelectorAll('div')).forEach(function(cell) {
            cell.setAttribute('aria-hidden', 'true');
            cell.removeAttribute('tabindex');
        });
    });
}

// ─── fixStreakModal ──────────────────────────────────────────────────────────
// Corrige a modal completa de ofensiva (overlay ._2ezIc) para conformidade WCAG.
// Chamada a cada ciclo pelo updateAccessibility() e também pelo observeStreakModal().
function fixStreakModal() {
    var modal = document.querySelector('._1yFTM._3fFQQ._2ezIc');
    if (!modal) return;

    // ── 1. Botão Fechar: role, tabindex, label e ativação por teclado ─────────
    var closeArea = modal.querySelector('[data-test="close-button"]');
    if (closeArea && !closeArea.getAttribute('data-duofix-close')) {
        closeArea.setAttribute('data-duofix-close', 'true');
        closeArea.setAttribute('role', 'button');
        closeArea.setAttribute('tabindex', '0');
        closeArea.setAttribute('aria-label', 'Fechar');
        closeArea.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeArea.click(); }
        });
    }

    // ── 2. "Ofensiva" → h2 e modal title via aria-labelledby ─────────────────
    var titleEl = modal.querySelector('._15CJW:not([data-duofix-modal-h2])');
    if (titleEl) {
        if (!titleEl.id) titleEl.id = 'duofix-streak-modal-title';
        titleEl.setAttribute('role', 'heading');
        titleEl.setAttribute('aria-level', '2');
        titleEl.setAttribute('data-duofix-modal-h2', 'true');
    }
    var existingTitle = modal.querySelector('#duofix-streak-modal-title');
    if (existingTitle) {
        modal.setAttribute('aria-labelledby', 'duofix-streak-modal-title');
        modal.removeAttribute('aria-label');
    }

    // ── 3. Tabs: Pessoal / Amigos ─────────────────────────────────────────────
    var tabContainer = modal.querySelector('._2INu7');
    if (tabContainer) {
        // Guard no container: evita re-adicionar keyboard listener (container persiste).
        if (!tabContainer.getAttribute('data-duofix-tablist')) {
            tabContainer.setAttribute('role', 'tablist');
            tabContainer.setAttribute('aria-label', 'Abas de ofensiva');
            tabContainer.setAttribute('data-duofix-tablist', 'true');

            tabContainer.addEventListener('keydown', function(e) {
                var tabs = Array.from(tabContainer.querySelectorAll('[role="tab"]'));
                var idx = tabs.indexOf(document.activeElement);
                if (idx === -1) return;
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault(); tabs[(idx + 1) % tabs.length].focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault(); tabs[(idx - 1 + tabs.length) % tabs.length].focus();
                } else if (e.key === 'Enter') {
                    document.activeElement.click();
                }
            });
        }

        // Guard por botão: React pode substituir os <button> mantendo o container.
        // Sem guard por elemento, novos botões ficariam sem role="tab" e sem id.
        Array.from(tabContainer.querySelectorAll('button._1gEmM._7jW2t._1Z5cf')).forEach(function(tab, i) {
            if (!tab.getAttribute('data-duofix-tab-role')) {
                tab.setAttribute('role', 'tab');
                tab.setAttribute('data-duofix-tab-role', 'true');
                if (!tab.id) tab.id = 'duofix-streak-tab-' + i;
            }
        });
    }
    _syncStreakModalTabs(modal);

    // Painel de abas
    var tabPanel = modal.querySelector('._26ZT4');
    if (tabPanel && !tabPanel.getAttribute('role')) {
        tabPanel.setAttribute('role', 'tabpanel');
    }
    if (tabPanel && tabContainer) {
        var activeTab = tabContainer.querySelector('[aria-selected="true"]');
        if (activeTab && activeTab.id) tabPanel.setAttribute('aria-labelledby', activeTab.id);
    }

    // ── 4. "SOCIEDADE DA CHAMA ACESA" → h3 nativo ─────────────────────────────
    // Cleanup: remove h3.duofix-sr-only com aria-hidden="true" gerados pelo bug
    // de loop infinito de ciclos anteriores (o h3 criado não tinha o guard e era
    // reprocessado a cada chamada, gerando centenas de duplicatas).
    Array.from(modal.querySelectorAll('h3.duofix-sr-only[aria-hidden="true"]')).forEach(function(h3) {
        if (/^sociedade da chama acesa$/i.test((h3.textContent || '').trim())) {
            h3.parentNode && h3.parentNode.removeChild(h3);
        }
    });
    // Injeta h3 semântico ocultando o elemento visual original.
    // Guard duplo: data-duofix-scca-h3 no original E no h3 criado evita reprocessamento.
    // Se o elemento encontrado já é um h3 (de um ciclo anterior correto), apenas marca.
    Array.from(modal.querySelectorAll('*:not([data-duofix-scca-h3])')).forEach(function(el) {
        if (el.children.length > 0) return;
        if (!/^sociedade da chama acesa$/i.test((el.textContent || '').trim())) return;
        el.setAttribute('data-duofix-scca-h3', 'true');
        if (el.tagName === 'H3') {
            // Já é um h3 acessível injetado por nós — apenas certifica que está visível.
            el.removeAttribute('aria-hidden');
            return;
        }
        el.setAttribute('aria-hidden', 'true');
        var h3 = document.createElement('h3');
        h3.className = 'duofix-sr-only';
        h3.setAttribute('data-duofix-scca-h3', 'true'); // guard imediato no h3 criado
        h3.textContent = el.textContent.trim();
        el.parentNode.insertBefore(h3, el);
    });

    // ── 5. Botões de navegação de mês ─────────────────────────────────────────
    modal.querySelectorAll('._1jCTJ:not([aria-label])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Mês anterior');
    });
    modal.querySelectorAll('._3NcMX:not([aria-label])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Próximo mês');
    });

    // ── 5b. Texto "Calendário" antes dos botões de nav → aria-hidden ──────────
    // ._3N2X7 com texto "Calendário" dentro de ._2H0wk é decorativo;
    // o leitor não deve anunciá-lo antes dos botões Mês anterior / Próximo mês.
    modal.querySelectorAll('._2H0wk ._3N2X7, ._2E7Ia + * ._3N2X7').forEach(function(el) {
        if ((el.textContent || '').trim() === 'Calendário' && !el.getAttribute('data-duofix-cal-title')) {
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('data-duofix-cal-title', 'true');
        }
    });
    // Abordagem mais abrangente: qualquer ._3N2X7 cujo único conteúdo é "Calendário"
    modal.querySelectorAll('._3N2X7:not([data-duofix-cal-title])').forEach(function(el) {
        if ((el.textContent || '').trim() === 'Calendário') {
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('data-duofix-cal-title', 'true');
        }
    });

    // ── 6. Calendário mensal como tabela ARIA ─────────────────────────────────
    _fixStreakModalCalendar(modal);

    // ── 7. "Meta de ofensiva" → h3 ────────────────────────────────────────────
    _makeStreakModalHeading(modal, 'Meta de ofensiva', 'h3', 'data-duofix-meta-h3');

    // ── 8. Barra de progresso da meta de ofensiva ──────────────────────────────
    // Atualiza sempre (sem guard no seletor) porque o Duolingo pode resetar
    // o aria-label para "Progresso da lição" ao re-renderizar o componente.
    modal.querySelectorAll('[role="progressbar"]').forEach(function(bar) {
        bar.setAttribute('aria-label', 'Progresso da meta de ofensiva');
        bar.setAttribute('data-duofix-streak-meta-pb', 'true');
    });

    // ── 9. Itens como h4 ──────────────────────────────────────────────────────
    ['Baú da meta de ofensiva', '3 bloqueios extra', 'Perfil VIP'].forEach(function(text) {
        _makeStreakModalHeading(modal, text, 'h4', 'data-duofix-h4');
    });

    // ── 10. Separar itens lidos na mesma linha pelo leitor ────────────────────
    _fixStreakModalSameLineItems(modal);

    // ── 11. "Ofensivas dos amigos" → h3 (somente na aba Amigos) ──────────────
    // Na aba Pessoal este título não deve aparecer.
    // Na aba Amigos deve aparecer exatamente uma vez.
    // Duolingo pode manter ambos os painéis no DOM via CSS (display:none), por
    // isso não basta injetar — é preciso suprimir quando a aba Pessoal está ativa.
    (function() {
        // Sempre oculta os elementos visuais originais ._1om8K (em qualquer aba)
        modal.querySelectorAll('._1om8K').forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
        });

        // Detecta aba ativa: KCRlG é a classe que o Duolingo aplica à tab selecionada
        var tabs11 = Array.from(modal.querySelectorAll('[role="tab"]'));
        var amigosAtiva = tabs11.some(function(t) {
            return t.classList.contains('KCRlG') && /amigos/i.test(t.textContent || '');
        });

        // Remove duplicatas: mantém no máximo um h3[data-duofix-h3-amigos]
        var h3Lista = Array.from(modal.querySelectorAll('h3[data-duofix-h3-amigos]'));
        h3Lista.slice(1).forEach(function(h3) {
            if (h3.parentNode) h3.parentNode.removeChild(h3);
        });
        var h3Unico = h3Lista[0] || null;

        if (!amigosAtiva) {
            // Aba Pessoal ativa: oculta o h3 que possa ter sobrado de render anterior
            if (h3Unico) h3Unico.setAttribute('aria-hidden', 'true');
        } else {
            // Aba Amigos ativa: exibe h3 existente ou cria um novo
            if (h3Unico) {
                h3Unico.removeAttribute('aria-hidden');
            } else {
                var targetEl = modal.querySelector('._1om8K');
                if (targetEl) {
                    var h3 = document.createElement('h3');
                    h3.className = 'duofix-sr-only';
                    h3.setAttribute('data-duofix-h3-amigos', 'true');
                    h3.textContent = (targetEl.textContent || '').trim();
                    targetEl.parentNode.insertBefore(h3, targetEl);
                }
            }
        }
    })();

    // ── 12. Fotos de perfil: aria-hidden ─────────────────────────────────────
    modal.querySelectorAll('img._1yM9n:not([data-duofix-friend-img])').forEach(function(img) {
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix-friend-img', 'true');
    });

    // ── 13. Números de dias: "N dias" acessível ───────────────────────────────
    modal.querySelectorAll('._23mtE:not([data-duofix-dias-span]), ._3mhHB._23mtE:not([data-duofix-dias-span])').forEach(function(span) {
        var n = (span.textContent || '').trim();
        if (!n || isNaN(parseInt(n, 10))) return;
        span.setAttribute('aria-hidden', 'true');
        span.setAttribute('data-duofix-dias-span', 'true');
        var sr = document.createElement('span');
        sr.className = 'duofix-sr-only';
        sr.textContent = n + ' dias';
        span.parentNode.insertBefore(sr, span);
    });

    // ── 14. "Dar oi" com nome + "Uninvite" → "Retirar convite [Nome]" ─────────
    modal.querySelectorAll('._2OBb8').forEach(function(row) {
        var name = '';
        var nameEl = row.querySelector('._2vIsT');
        if (nameEl) name = (nameEl.textContent || '').trim();
        if (!name) {
            var avatarImg = row.querySelector('img._1yM9n[alt]');
            if (avatarImg) name = (avatarImg.getAttribute('alt') || '').trim();
        }
        if (!name) return;

        var darOiBtn = row.querySelector('button._2paU5');
        if (darOiBtn) {
            var labelDarOi = 'Dar oi para ' + name;
            if (darOiBtn.getAttribute('aria-label') !== labelDarOi) {
                darOiBtn.setAttribute('aria-label', labelDarOi);
            }
        }

        var uninviteBtn = row.querySelector('button._3ttwQ');
        if (uninviteBtn) {
            var labelUninvite = 'Retirar convite ' + name;
            if (uninviteBtn.getAttribute('aria-label') !== labelUninvite) {
                uninviteBtn.setAttribute('aria-label', labelUninvite);
            }
        }
    });
}

// ─── fixStreakFriendInviteModal ───────────────────────────────────────────────
//
// Corrige a modal "Comece uma nova ofensiva dos amigos!" (._1wlAB).
//
// Problemas:
//   a) role="dialog" sem accessible name (sem aria-label/aria-labelledby)
//   b) Título "Comece uma nova ofensiva dos amigos!" não tem semântica de h2
//   c) Fotos de perfil visíveis para AT mesmo com o nome já presente em ._3FnZP
//   d) Botões CONVIDAR e FEITO sem rótulo acessível (leitor anuncia apenas "CONVIDAR")
//
// Solução:
//   1. ._2ztT0 → role="heading" aria-level="2" + id → dialog aria-labelledby
//   2. img._1yM9n → aria-hidden="true" (nome disponível em ._3FnZP ou alt)
//   3. Por row ._2OBb8: detecta botão CONVIDAR ou FEITO e aplica label com nome
//
function fixStreakFriendInviteModal() {
    var modal = document.querySelector('._1yFTM._3fFQQ._1wlAB');
    if (!modal) return;

    // ── 1. Título → h2 + aria-labelledby no dialog ───────────────────────────
    var titleEl = modal.querySelector('._2ztT0:not([data-duofix-fimodal-title])');
    if (titleEl) {
        titleEl.id = 'duofix-fi-modal-title';
        titleEl.setAttribute('role', 'heading');
        titleEl.setAttribute('aria-level', '2');
        titleEl.setAttribute('data-duofix-fimodal-title', 'true');
    }
    if (modal.querySelector('#duofix-fi-modal-title')) {
        modal.setAttribute('aria-labelledby', 'duofix-fi-modal-title');
        modal.removeAttribute('aria-label');
    }

    // ── 2. Fotos de perfil → aria-hidden (nome já está em ._3FnZP) ───────────
    modal.querySelectorAll('img._1yM9n:not([data-duofix-friend-img])').forEach(function(img) {
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix-friend-img', 'true');
    });

    // ── 3. Botões CONVIDAR e FEITO com nome da pessoa ─────────────────────────
    // Nome: ._3FnZP (específico desta modal) ou alt da img de perfil.
    // Texto do botão: "CONVIDAR" → "Convidar [nome]" | "FEITO" → "Feito para [nome]"
    modal.querySelectorAll('._2OBb8').forEach(function(row) {
        var nameEl = row.querySelector('._3FnZP');
        var name = nameEl ? (nameEl.textContent || '').trim() : '';
        if (!name) {
            var imgEl = row.querySelector('img._1yM9n[alt]');
            if (imgEl) name = (imgEl.getAttribute('alt') || '').trim();
        }
        if (!name) return;

        var btn = row.querySelector('button');
        if (!btn) return;

        var btnText = (btn.textContent || '').trim().toUpperCase();
        if (btnText === 'FEITO') {
            var labelFeito = 'Feito para ' + name;
            if (btn.getAttribute('aria-label') !== labelFeito) btn.setAttribute('aria-label', labelFeito);
        } else if (btnText === 'CONVIDAR') {
            var labelConvidar = 'Convidar ' + name;
            if (btn.getAttribute('aria-label') !== labelConvidar) btn.setAttribute('aria-label', labelConvidar);
        }
    });
}

// ─── fixStreakGoalPanel ───────────────────────────────────────────────────────
//
// Corrige o painel de seleção de nova meta de ofensiva, exibido durante a
// lição quando o usuário supera a meta anterior ("Meta de ofensiva batida!").
//
// Problemas:
//   1. "Escolha uma nova meta de ofensiva!" é um div sem semântica de heading.
//   2. Cada opção de radio tem dois filhos block-level (.WMgCJ e .g4E00) que
//      o NVDA em browse mode lê como linhas separadas:
//        "175 dias de ofensiva" (linha 1)
//        "Ganhe 125 cristais"   (linha 2)
//      O correto é ler como uma unidade: "175 dias de ofensiva, Ganhe 125 cristais".
//   3. O aria-label do radiogroup está em inglês ("goal").
//
// Correções:
//   1. role="heading" aria-level="1" no título ._3wepv._2Aft6
//   2. aria-label="Meta de ofensiva" no radiogroup ._13-RH
//   3. aria-label combinado nos radios + aria-hidden nos filhos block-level,
//      para que o NVDA leia o par dias/recompensa como unidade coesa.
//
function fixStreakGoalPanel() {
    // Localiza o container principal do painel de nova meta.
    // Esse painel aparece dentro da lição quando o usuário supera a meta anterior.
    // Se o painel não estiver no DOM, não há nada a fazer — saímos cedo.
    var container = document.querySelector('._3iinJ.vWXsy._3DFXm');
    if (!container) return;

    // ── 1. TÍTULO → HEADING NÍVEL 1 ──────────────────────────────────────────
    //
    // O texto "Escolha uma nova meta de ofensiva!" é renderizado em um <div>
    // comum, sem nenhuma semântica de cabeçalho. Para o leitor de tela, ele é
    // apenas texto corrido — impossível de encontrar navegando por headings (H).
    //
    // Solução: adicionamos role="heading" + aria-level="1" ao elemento.
    // Isso transforma o div em um h1 virtual sem alterar o HTML real da página.
    //
    // O seletor :not([data-duofix-streakgoal-title]) é o "guard" de idempotência:
    // garante que não aplicamos o mesmo atributo duas vezes caso a função seja
    // chamada novamente pelo MutationObserver.
    //
    // aria-hidden !== 'true': verificação de segurança — se o Duolingo já ocultou
    // esse elemento do AT por algum motivo, não o ressuscitamos como heading.
    var titleEl = container.querySelector('._3wepv._2Aft6:not([data-duofix-streakgoal-title])');
    if (titleEl && titleEl.getAttribute('aria-hidden') !== 'true') {
        titleEl.setAttribute('role', 'heading');
        titleEl.setAttribute('aria-level', '1');
        titleEl.setAttribute('data-duofix-streakgoal-title', 'true'); // marca como processado
    }

    // ── 2. RADIOGROUP: TRADUZ O LABEL PARA PORTUGUÊS ─────────────────────────
    //
    // O Duolingo define aria-label="goal" (em inglês) no elemento radiogroup.
    // Leitores de tela em PT-BR leem esse nome ao entrar no grupo de opções,
    // então o usuário ouviria "goal" — confuso e sem contexto.
    //
    // Só substituímos se ainda for "goal" (caso o Duolingo mude o valor no futuro,
    // não sobrescrevemos algo que já foi corrigido ou que tenha outro conteúdo).
    var radioGroup = container.querySelector('[role="radiogroup"]._13-RH');
    if (!radioGroup) return;

    if (radioGroup.getAttribute('aria-label') === 'goal') {
        radioGroup.setAttribute('aria-label', 'Meta de ofensiva');
    }

    // ── 3. CADA OPÇÃO DE RÁDIO: ARIA-LABEL COMBINADO ─────────────────────────
    //
    // PROBLEMA — como o NVDA lê as opções sem essa correção:
    //   Cada [role="radio"] tem dois filhos block-level (divs):
    //     .WMgCJ  → ex.: "175 dias de ofensiva"
    //     [data-test="streak-goal-option"] → ex.: "Ganhe 125 cristais"
    //
    //   Em browse mode, o NVDA trata cada elemento block-level como uma linha
    //   virtual separada no buffer de leitura. Resultado: o usuário ouve
    //   duas linhas distintas ao navegar com seta para baixo:
    //     ↓ "175 dias de ofensiva"
    //     ↓ "Ganhe 125 cristais"
    //   — sem clareza de que pertencem à mesma opção de rádio.
    //
    // SOLUÇÃO — combinamos em um único aria-label no próprio radio:
    //   "175 dias de ofensiva, Ganhe 125 cristais"
    //
    //   A vírgula entre os fragmentos é intencional: provoca uma pausa natural
    //   na síntese de fala, deixando a leitura mais fluida e compreensível.
    //
    // Por que aria-hidden nos filhos?
    //   Quando um elemento interativo tem aria-label, o leitor de tela deveria
    //   usar apenas o aria-label. Na prática, porém, o NVDA em browse mode
    //   ignora o aria-label do radio e ainda atravessa os filhos block-level
    //   como linhas virtuais independentes.
    //   Ao marcar os filhos com aria-hidden="true", os retiramos do virtual
    //   buffer — o NVDA não os enxerga mais como linhas separadas.
    //   O aria-label do radio é então a única fonte de informação, lida corretamente.
    //
    radioGroup.querySelectorAll('[role="radio"]:not([data-duofix-streakgoal-radio])').forEach(function(radio) {
        // Lê o texto de cada filho separadamente para montar o rótulo combinado.
        var labelEl  = radio.querySelector('.WMgCJ');                         // "N dias de ofensiva"
        var rewardEl = radio.querySelector('[data-test="streak-goal-option"]'); // "Ganhe X cristais"

        var labelText  = labelEl  ? labelEl.textContent.trim()  : '';
        var rewardText = rewardEl ? rewardEl.textContent.trim() : '';

        // filter(Boolean) descarta strings vazias antes de unir.
        // Assim, se por algum motivo um dos filhos não existir, não
        // geramos uma vírgula extra no início ou no fim do rótulo.
        if (labelText || rewardText) {
            var combined = [labelText, rewardText].filter(Boolean).join(', ');
            radio.setAttribute('aria-label', combined);
        }

        // Oculta os dois filhos do AT: o aria-label do radio já contém tudo.
        // Sem isso, o NVDA leria o aria-label E depois os filhos como linhas extras.
        if (labelEl)  labelEl.setAttribute('aria-hidden', 'true');
        if (rewardEl) rewardEl.setAttribute('aria-hidden', 'true');

        // Guard: marca como processado para não reprocessar em chamadas futuras.
        radio.setAttribute('data-duofix-streakgoal-radio', 'true');
    });
}

// Sincroniza aria-selected e tabindex nas tabs da modal de ofensiva.
// KCRlG = classe da tab ativa (injetada pelo Duolingo ao selecionar).
function _syncStreakModalTabs(modal) {
    if (!modal) return;
    var tabContainer = modal.querySelector('._2INu7');
    if (!tabContainer) return;
    var activeTab = null;
    tabContainer.querySelectorAll('[role="tab"]').forEach(function(tab) {
        var isSelected = tab.classList.contains('KCRlG');
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');
        if (isSelected) activeTab = tab;
    });
    var tabPanel = modal.querySelector('._26ZT4[role="tabpanel"]');
    if (tabPanel && activeTab && activeTab.id) {
        tabPanel.setAttribute('aria-labelledby', activeTab.id);
    }
}

// Detecta troca de aba na modal de ofensiva e sincroniza os atributos ARIA.
//
// Observa mudanças de classe nos botões dentro de ._2INu7.
// Quando KCRlG migra de um botão para outro (aba trocada), aguarda 300 ms
// e então chama apenas _syncStreakModalTabs() para atualizar aria-selected
// e tabindex nos botões existentes.
//
// Por que NÃO chamamos fixStreakModal() aqui?
//   fixStreakModal() cria nós DOM novos e chama getComputedStyle() em 35+
//   células de calendário. Executá-la enquanto o React ainda está
//   reconciliando o conteúdo da nova aba causa conflito de render que
//   bloqueia a thread principal e exibe "Página sem resposta" no Chrome.
//   O MutationObserver global em main.js já cobre essa chamada: quando o
//   React terminar de renderizar a nova aba, o observer dispara
//   scheduleAccessibilityUpdate → updateAccessibility → fixStreakModal.
function _observeStreakModalTabSwitch(modal) {
    if (modal._duofixTabSwitchObserved) return;
    modal._duofixTabSwitchObserved = true;

    var tabCtr = modal.querySelector('._2INu7');
    if (!tabCtr) return;

    var _debounceTimer = null;
    var _lastActiveTabText = (function() {
        var t = tabCtr.querySelector('button.KCRlG');
        return t ? (t.textContent || '').trim() : '';
    })();

    new MutationObserver(function() {
        var activeTab = tabCtr.querySelector('button.KCRlG');
        var currentText = activeTab ? (activeTab.textContent || '').trim() : '';
        if (currentText === _lastActiveTabText) return;
        _lastActiveTabText = currentText;

        clearTimeout(_debounceTimer);
        _debounceTimer = setTimeout(function() {
            // Apenas sincroniza aria-selected/tabindex nos botões existentes.
            // NÃO chama fixStreakModal() aqui: o React ainda está reconciliando
            // o conteúdo da nova aba, e chamar fixStreakModal() nesse momento
            // (criando nós, chamando getComputedStyle em 35+ células, etc.)
            // interfere com o ciclo de render e congela o Chrome.
            // O MutationObserver global em main.js dispara scheduleAccessibilityUpdate
            // → updateAccessibility() → fixStreakModal() assim que o React termina.
            _syncStreakModalTabs(modal);
        }, 300);
    }).observe(tabCtr, {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true
    });
}

// Transforma um elemento folha com texto exato em um heading do nível indicado.
// Usa role+aria-level para não modificar o DOM gerenciado pelo React.
function _makeStreakModalHeading(modal, text, tag, guardAttr) {
    var level = tag.replace('h', '');
    Array.from(modal.querySelectorAll('*:not([' + guardAttr + '])')).forEach(function(el) {
        if (el.children.length > 0) return;
        if ((el.textContent || '').trim() !== text) return;
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', level);
        el.setAttribute(guardAttr, 'true');
    });
}

// Aplica semântica de tabela ARIA ao calendário mensal de ofensiva.
//
// Estrutura real do HTML do Duolingo:
//   ._2P8yJ (grid principal)
//     ._1lX_w  "maio de 2026"
//     ._2tRVw  linha de cabeçalho (D S T Q Q S S)
//     ._2Aad5  container das semanas
//       .Noj9m × N  linha de semana (pode ter sub-containers ._3pi9c / ._1Io_u / ._1Rar3)
//
// Classes de células de dia:
//   _1w8YO = concluído (estilo simples)   IUPBh = concluído (com animação de chama)
//   _1K1Y- = concluído (último dia)       _39RV4 = não concluído
//   _2N6dS = hoje                          _1G0LR = genérico (vazio ou futuro)
//   Todas as células têm também a classe _3SxKk.
function _fixStreakModalCalendar(modal) {
    var DAY_FULL = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

    // Tabela de nomes de meses em PT para detectar mês exibido
    var MONTH_NAMES_PT = {
        'janeiro': 0, 'fevereiro': 1, 'março': 2, 'abril': 3,
        'maio': 4, 'junho': 5, 'julho': 6, 'agosto': 7,
        'setembro': 8, 'outubro': 9, 'novembro': 10, 'dezembro': 11
    };
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var dispYear = today.getFullYear(), dispMonth = today.getMonth();
    var monthTextEl = modal.querySelector('._1lX_w');
    if (monthTextEl) {
        var mt = (monthTextEl.textContent || '').toLowerCase();
        var mm = mt.match(/(\w+)\s+de\s+(\d{4})/);
        if (mm && MONTH_NAMES_PT[mm[1]] !== undefined) {
            dispMonth = MONTH_NAMES_PT[mm[1]];
            dispYear  = parseInt(mm[2], 10);
        }
    }

    // Grid principal: ._2P8yJ (contém header + semanas, SEM botões de nav)
    var grid = modal.querySelector('._2P8yJ');
    if (!grid) return;

    if (!grid.getAttribute('data-duofix-cal-table')) {
        grid.setAttribute('data-duofix-cal-table', 'true');
        grid.setAttribute('role', 'table');
    }

    // Mês/ano (._1lX_w): oculta de dentro da tabela e insere antes dela como sr-only,
    // para que o leitor anuncie o mês antes de entrar na tabela.
    var monthYearInGrid = grid.querySelector('._1lX_w');
    if (monthYearInGrid) {
        if (!monthYearInGrid.getAttribute('data-duofix-cal-month')) {
            monthYearInGrid.setAttribute('aria-hidden', 'true');
            monthYearInGrid.setAttribute('data-duofix-cal-month', 'true');
        }
        // Atualiza (ou cria) o sr-only antes do grid com o texto atual do mês/ano
        var srMonthId = 'duofix-streak-cal-month';
        var srMonth = document.getElementById(srMonthId);
        if (!srMonth) {
            srMonth = document.createElement('p');
            srMonth.id = srMonthId;
            srMonth.className = 'duofix-sr-only';
            grid.parentNode.insertBefore(srMonth, grid);
        }
        srMonth.textContent = (monthYearInGrid.textContent || '').trim();
    }

    // Linha de cabeçalho: ._2tRVw com 7 filhos (D S T Q Q S S)
    var headerRow = grid.querySelector('._2tRVw');
    if (headerRow && !headerRow.getAttribute('data-duofix-cal-header')) {
        headerRow.setAttribute('role', 'row');
        headerRow.setAttribute('data-duofix-cal-header', 'true');
        Array.from(headerRow.children).forEach(function(cell, i) {
            if (i >= 7) return;
            cell.setAttribute('role', 'columnheader');
            cell.setAttribute('scope', 'col');
            // Oculta a abreviatura (D, S, T…) e insere nome completo sr-only
            Array.from(cell.childNodes).forEach(function(n) {
                if (n.nodeType === 1) n.setAttribute('aria-hidden', 'true');
                else if (n.nodeType === 3) n.textContent = '';
            });
            if (!cell.querySelector('.duofix-sr-only')) {
                var sr = document.createElement('span');
                sr.className = 'duofix-sr-only';
                sr.textContent = DAY_FULL[i];
                cell.appendChild(sr);
            }
        });
    }

    // Linhas de semana: cada .Noj9m é uma row; as células _3SxKk ficam dentro
    // (possivelmente em sub-containers ._3pi9c / ._1Io_u / ._1Rar3).
    // Atualiza aria-label a cada ciclo para refletir troca de mês.
    var weeksContainer = grid.querySelector('._2Aad5');
    if (!weeksContainer) return;

    weeksContainer.querySelectorAll('.Noj9m').forEach(function(weekRow) {
        if (!weekRow.getAttribute('role')) weekRow.setAttribute('role', 'row');

        // Coleta células de dia filtrando por _3SxKk (presente em todas as células,
        // mas NÃO nos divs de animação como bmfjK, bSe9c, WDtsb).
        var dayCells = Array.from(weekRow.querySelectorAll('._3SxKk'));
        dayCells.forEach(function(cell, colIdx) {
            if (!cell.getAttribute('role')) cell.setAttribute('role', 'cell');

            // ── Extrai número do dia via texto puro (sem classes CSS) ─────────
            var dateStr = _duofixExtractDayNumber(cell);
            if (!dateStr) {
                cell.setAttribute('aria-hidden', 'true');
                return;
            }
            cell.removeAttribute('aria-hidden');

            // _duofixDetectCellStatus aplica ARIA e retorna a string de status.
            var statusText = _duofixDetectCellStatus(cell);

            // Correção baseada em data: o Duolingo usa o mesmo estilo cinza médio para
            // dias passados sem atividade E para dias futuros ainda não ocorridos.
            // 'Dia perdido' e 'Sem atividade' precisam ser reclassificados como
            // 'Data futura' quando a data ainda não chegou.
            if (statusText === 'Bloqueio de ofensiva utilizado' || statusText === 'Sem atividade') {
                var dayNum   = parseInt(dateStr, 10);
                var cellDate = new Date(dispYear, dispMonth, dayNum);
                cellDate.setHours(0, 0, 0, 0);
                if (cellDate > today) {
                    statusText = 'Data futura';
                }
            }
            // Re-aplica o aria-label com o dateStr canônico (não o innerText do textNode)
            cell.setAttribute('aria-label', dateStr + ': ' + statusText);

            // Cria ou atualiza o span sr-only marcado com data-duofix-status
            var srStatus = cell.querySelector('.duofix-sr-only[data-duofix-status]');
            if (!srStatus) {
                srStatus = document.createElement('span');
                srStatus.className = 'duofix-sr-only';
                srStatus.setAttribute('data-duofix-status', 'true');
                cell.appendChild(srStatus);
            }
            srStatus.innerText = statusText;
        });
    });
}

// Injeta separadores sr-only entre itens concatenados pelo leitor de tela.
// "Sociedade da Chama Acesa", "Baú da meta de ofensiva" e "Parabéns…" são
// renderizados em blocos adjacentes sem whitespace semântico.
function _fixStreakModalSameLineItems(modal) {
    var TARGETS = ['Sociedade da Chama Acesa', 'Baú da meta de ofensiva'];
    TARGETS.forEach(function(text) {
        var el = Array.from(modal.querySelectorAll('*:not([data-duofix-sep])')).find(function(e) {
            return e.children.length === 0 && (e.textContent || '').trim() === text;
        });
        if (!el) return;
        el.setAttribute('data-duofix-sep', 'true');
        // Span sr-only com texto do item + quebra de linha evita que o leitor
        // concatene este elemento com o próximo sem pausa.
        var srBefore = document.createElement('span');
        srBefore.className = 'duofix-sr-only';
        srBefore.textContent = ' ';
        el.parentNode.insertBefore(srBefore, el);
    });

    // "Parabéns por atingir X dias de ofensiva!" — mesmo tratamento
    Array.from(modal.querySelectorAll('*:not([data-duofix-sep])')).forEach(function(el) {
        if (el.children.length > 0) return;
        if (!/Parabéns por atingir/i.test(el.textContent || '')) return;
        el.setAttribute('data-duofix-sep', 'true');
        var sr = document.createElement('span');
        sr.className = 'duofix-sr-only';
        sr.textContent = ' ';
        el.parentNode.insertBefore(sr, el);
    });
}

// ─── observeStreakModal ───────────────────────────────────────────────────────
// Observa a abertura da modal de ofensiva em #overlays e gerencia foco.
function observeStreakModal() {
    var overlays = document.getElementById('overlays');
    if (!overlays) return;

    // NÃO patcheamos history.pushState/replaceState.
    // A versão anterior fazia isso para bloquear a navegação ao trocar de aba,
    // mas causava um loop infinito: React disparava pushState → nós bloqueávamos
    // e chamávamos fixStreakModal() → fixStreakModal() alterava o DOM → React
    // re-renderizava e disparava outro pushState → … → Chrome "Página sem resposta".
    //
    // A troca de aba agora é detectada via MutationObserver na classe KCRlG
    // dos botões de aba (ver _observeStreakModalTabSwitch).

    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var modal = (node.classList && node.classList.contains('_2ezIc')) ? node
                    : (node.querySelector ? node.querySelector('._2ezIc') : null);
                if (!modal) return;

                fixStreakModal();
                _observeStreakModalMonthNav(modal);
                _observeStreakModalTabSwitch(modal);

                // ESC: apenas agenda retorno de foco.
                // Não chamamos closeBtn.click() — o Duolingo trata ESC nativamente.
                // Chamar .click() em capture phase conflitava com o estado React.
                function handleEsc(e) {
                    if (e.key !== 'Escape') return;
                    document.removeEventListener('keydown', handleEsc, true);
                    setTimeout(_returnFocusAfterStreakModal, 80);
                }
                document.addEventListener('keydown', handleEsc, true);

                // Observer de remoção: devolve foco quando o modal sai do DOM
                // por qualquer meio (ESC, botão Fechar, clique fora).
                new MutationObserver(function(muts, obs) {
                    if (document.contains(modal)) return;
                    obs.disconnect();
                    document.removeEventListener('keydown', handleEsc, true);
                    _returnFocusAfterStreakModal();
                }).observe(overlays, { childList: true, subtree: true });
            });
        });
    }).observe(overlays, { childList: true, subtree: true });
}

// Anuncia "{mês/ano} carregado" ao leitor de tela quando o usuário navega entre meses.
// O anúncio desaparece automaticamente após ~5 s (gerenciado por announceToScreenReader).
//
// Estrutura real: ._3i-VH contém APENAS os dois botões de nav; o texto "maio de 2026"
// fica em ._1lX_w dentro de ._2P8yJ (NÃO é irmão dos botões).
function _observeStreakModalMonthNav(modal) {
    if (modal._duofixMonthNavReady) return;
    modal._duofixMonthNavReady = true;

    function announce() {
        // Sempre re-query para evitar referência stale após React re-renderizar
        var el = modal.querySelector('._1lX_w') ||
                 modal.querySelector('[data-test="streak-month"]');
        if (!el) return;
        var text = (el.textContent || '').trim();
        if (!text) return;

        // Atualiza o sr-only antes da tabela com o mês atual
        var srMonth = document.getElementById('duofix-streak-cal-month');
        if (srMonth) srMonth.textContent = text;

        // Anuncia via aria-live
        announceToScreenReader(text + ' carregado', 3000);
    }

    // Anuncia o mês atual logo que a modal abre
    setTimeout(announce, 300);

    // Event delegation no modal: captura cliques em ._1jCTJ / ._3NcMX mesmo
    // após o React substituir os nós dos botões ao trocar de mês.
    // Usar referências diretas a prevBtn/nextBtn causava perda dos listeners
    // quando o React re-renderizava esses elementos.
    modal.addEventListener('click', function(e) {
        var btn = e.target.closest ? e.target.closest('._1jCTJ, ._3NcMX') : null;
        if (btn) { setTimeout(announce, 350); }
    });

    // MutationObserver no container pai do mês/ano para detectar troca de mês.
    //
    // ATENÇÃO — risco de loop infinito:
    //   Quando a modal abre na aba "Amigos", ._2P8yJ ainda não existe, então
    //   monthContainer cai para `modal` (o overlay inteiro).
    //   Sem guarda, o fluxo é: fixStreakModalCalendar cria srMonth e define
    //   srMonth.textContent → childList change em modal → observer dispara →
    //   observer define srMonth.textContent novamente → childList change →
    //   observer dispara → … → Chrome "Página sem resposta".
    //
    //   A guarda _lastMonthText interrompe o loop: se o texto não mudou,
    //   saímos sem tocar no DOM, então nenhuma nova mutação é gerada.
    var monthContainer = modal.querySelector('._2P8yJ') || modal;
    var _lastMonthText = '';
    new MutationObserver(function() {
        var el = modal.querySelector('._1lX_w');
        if (!el) return;
        var text = (el.textContent || '').trim();
        if (!text || text === _lastMonthText) return; // sem mudança → não toca no DOM
        _lastMonthText = text;
        var srMonth = document.getElementById('duofix-streak-cal-month');
        if (srMonth) srMonth.textContent = text;
    }).observe(monthContainer, { childList: true, subtree: true, characterData: true });
}

// Devolve o foco para "Ver lista de ofensivas dos amigos" ao fechar a modal.
function _returnFocusAfterStreakModal() {
    var verListaBtn = document.querySelector('button[aria-label="Ver lista de ofensivas dos amigos"]');
    if (verListaBtn && document.contains(verListaBtn)) { verListaBtn.focus(); return; }
    var skip = document.getElementById('duofix-skip');
    if (skip) skip.focus();
}

