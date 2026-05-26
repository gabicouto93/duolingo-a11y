// =============================================================================
// Duolingo A11y - modules/slides.js
// SLIDES PÓS-SESSÃO: telas de resultado, recompensa e conquista
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Após concluir uma sessão de lições, o Duolingo exibe uma sequência de
//   slides animados (XP ganho, ofensiva, liga, missão do dia, etc.). Este
//   arquivo corrige a acessibilidade desses slides:
//     - Adiciona headings semânticos (h1) aos títulos de cada slide
//     - Marca imagens decorativas com alt=""
//     - Descreve barras de progresso com aria-label e aria-valuetext
//     - Adiciona role="dialog" e aria-labelledby a modais sobrepostas
//
// CONCEITO: Slides como modais
//   Cada slide é um componente React que aparece como sobreposição na tela.
//   Do ponto de vista do AT, são como modais (diálogos): o foco deveria
//   estar contido neles. Muitas correções adicionam role="dialog" e
//   aria-labelledby para que o leitor de tela anuncie o título ao abrir.
//
// CONCEITO: Imagem decorativa (alt="")
//   Imagens que existem apenas para enfeitar, sem transmitir informação,
//   devem ter alt="" (string vazia). Isso instrui o AT a ignorá-las.
//   Se não tiver alt algum, o AT pode ler o nome do arquivo — ruído puro.
//
// =============================================================================

// ─── fixMonthlyBadgeSlide ────────────────────────────────────────────────────
//
// Corrige a tela de medalha mensal: heading semântico, imagens decorativas e
// leitura clara da barra de progresso.
//
function fixMonthlyBadgeSlide() {
    // WCAG 1.1.1, 1.3.1, 1.4.3 — Slide de progresso para medalha mensal
    var callToAction = document.querySelector('._3YTuk');
    if (!callToAction) return;
    var slide = callToAction.closest('._5PDF2');
    if (!slide || slide.hasAttribute('data-duofix-badge')) return;
    slide.setAttribute('data-duofix-badge', 'true');

    // 1. ._3YTuk "Continue pra ganhar a medalha de abril!" → h1
    if (!callToAction.querySelector('h1[data-duofix]')) {
        var h1 = document.createElement('h1');
        h1.setAttribute('data-duofix', 'true');
        h1.textContent = callToAction.textContent;
        callToAction.textContent = '';
        callToAction.appendChild(h1);
    }

    // 2. Ilustração decorativa (._3vfVi)
    var illus = slide.querySelector('img._3vfVi');
    if (illus && !illus.hasAttribute('alt')) illus.setAttribute('alt', '');

    // 3. Imagem da medalha (._19nrs) — decorativa pois o h1 já descreve o conteúdo
    var badge = slide.querySelector('img._19nrs');
    if (badge && !badge.hasAttribute('alt')) badge.setAttribute('alt', '');

    // 4. Progressbar: aria-label contextualizado + aria-valuetext em formato "X de Y"
    //    (ex.: "16 de 20") em vez de porcentagem — mais informativo para leitores de tela.
    //    O aria-label é sempre sobrescrito aqui; fixProgressBars() pula barras dentro de
    //    [data-duofix-badge] para não conflitar.
    var progressbar = slide.querySelector('[role="progressbar"]');
    if (progressbar) {
        progressbar.setAttribute('aria-label', 'Progresso mensal');
        var now = progressbar.getAttribute('aria-valuenow');
        var max = progressbar.getAttribute('aria-valuemax');
        if (now && max) {
            progressbar.setAttribute('aria-valuetext', now + ' de ' + max);
        }
    }
}

// ─── fixMonthlyBadgeCompletionSlide ────────────────────────────────────────────────────────
//
// Corrige a tela de CONCLUSÃO da missão mensal ("Parabéns, você ganhou
// a medalha de {mês}!"), exibida como modal em #overlays > ._1MlOY.
// Difere de fixMonthlyBadgeSlide(), que trata o slide PRE-conclusão
// ("Continue pra ganhar a medalha") que aparece dentro da sequência da lição.
//
// Problemas corrigidos:
// 1. Landmark: ._1Cygm e ._26M-r estão fora de qualquer landmark →
//    adiciona role="dialog" no container pai ._1MlOY.
// 2. img._3B1Nd (ilustração) sem alt → alt="".
// 3. img.lCGGT (medalha) sem alt → alt="" (o texto de parabéns já descreve).
// 4. Progressbar com aria-label="Progresso da lição" → "Progresso da missão mensal"
//    + aria-valuetext em formato "N de M" em vez de porcentagem.
function fixMonthlyBadgeCompletionSlide() {
    var modal = document.querySelector('._1MlOY');
    if (!modal || modal.hasAttribute('data-duofix-monthly-completion')) return;

    // Guard: só ativa quando o slide de conclusão está presente
    var inner = modal.querySelector('._1Cygm');
    if (!inner) return;

    modal.setAttribute('data-duofix-monthly-completion', 'true');

    // Landmark: main com label extraído do texto de parabéns
    var congrats = modal.querySelector('._2SWdB');
    var mainLabel = congrats ? congrats.textContent.trim() : 'Missão mensal concluída';
    modal.setAttribute('role', 'main');
    modal.setAttribute('aria-label', mainLabel);

    // Ilustração decorativa: nenhum valor informativo
    inner.querySelectorAll('img._3B1Nd').forEach(function(img) {
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
    });

    // Medalha: o texto de parabéns já identifica a medalha; imagem é decorativa
    modal.querySelectorAll('img.lCGGT').forEach(function(img) {
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
    });

    // Barra de progresso: corrige label e valuetext
    var progressbar = inner.querySelector('[role="progressbar"]');
    if (progressbar) {
        progressbar.setAttribute('aria-label', 'Progresso da missão mensal');
        var now = progressbar.getAttribute('aria-valuenow');
        var max = progressbar.getAttribute('aria-valuemax');
        if (now && max) {
            progressbar.setAttribute('aria-valuetext', now + ' de ' + max);
        }
    }
}

// ─── fixLeagueSlide ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//
// Corrige o slide de ranking semanal (liga): heading principal, lista de
// jogadores com leitura coerente e divisores de zona em HTML válido.
function fixLeagueSlide() {
    // WCAG 1.1.1, 1.3.1, 1.4.3 — Tela de ranking semanal (ligas)
    //
    // Bugs corrigidos em relação à versão anterior:
    // 1. Guard antigo usava [data-duofix-league] que o próprio Duolingo já coloca no HTML,
    //    fazendo :not([data-duofix-league]) falhar — a função nunca rodava.
    // 2. A lógica criava h1 dentro do h2 sem remover o h2 — o problema permanecia.
    // 3. Itens da <ol> não recebiam aria-hidden + sr-only label unificado.
    // 4. Imagens dos divisores de zona não eram silenciadas.
    var slide = document.querySelector('._1WSAm');
    if (!slide) return;

    // ── 1. Heading semântico (one-time) ─────────────────────────────────────
    if (!slide.dataset.duofixLeagueFixed) {
        slide.dataset.duofixLeagueFixed = 'true';

        // Variante com h2 (versão antiga do Duolingo)
        var h2 = slide.querySelector('h2._3X5vJ');
        if (h2) {
            var h1v = document.createElement('h1');
            h1v.setAttribute('data-duofix', 'true');
            h1v.className = h2.className;
            h1v.textContent = h2.textContent;
            h2.parentNode.replaceChild(h1v, h2);
        }

        // Variante com nó de texto solto (versão atual do Duolingo)
        if (!slide.querySelector('h1[data-duofix-league-h1]')) {
            var titleText = '';
            var textNodes = [];
            slide.childNodes.forEach(function(node) {
                if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                    titleText += node.textContent.trim();
                    textNodes.push(node);
                }
            });
            if (titleText && textNodes.length) {
                var h1t = document.createElement('h1');
                h1t.setAttribute('data-duofix', 'true');
                h1t.setAttribute('data-duofix-league-h1', 'true');
                h1t.textContent = titleText;
                slide.insertBefore(h1t, textNodes[0]);
                textNodes.forEach(function(n) { n.parentNode.removeChild(n); });
            }
        }

        // Ícone da liga no topo (decorativo)
        var leagueImg = slide.querySelector('img.d1wIU');
        if (leagueImg) leagueImg.setAttribute('alt', '');

        // Região rolável da lista precisa ser focável via teclado
        var ol = slide.querySelector('ol._3Ha8J');
        if (ol && !ol.hasAttribute('tabindex')) ol.setAttribute('tabindex', '0');
    }

    // ── 2. Itens da lista: aria-hidden nos filhos visuais + sr-only unificado ─
    var ol = slide.querySelector('ol._3Ha8J');
    if (!ol) return;

    // Coleta todos os itens de jogador em ordem para calcular posição pelo índice
    var rankItems = Array.from(ol.querySelectorAll('li.GgJXx'));

    rankItems.forEach(function(li, idx) {
        var rank = idx + 1;

        if (!li.dataset.duofixLeagueItemFixed) {
            li.dataset.duofixLeagueItemFixed = 'true';

            // Posição pelo índice — robusto para top 3 (medalhas) e demais (spans)
            var posicao = rank + '.º lugar';

            var nome  = (li.querySelector('._1_t4l') || {}).textContent || '';
            var tempo = (li.querySelector('._3PmEn') || {}).textContent || '';
            var xp    = (li.querySelector('._1abvI') || {}).textContent || '';

            var label = [posicao, nome.trim(), tempo.trim(), xp.trim()]
                .filter(Boolean).join(', ');

            // Oculta toda a sub-árvore visual do AT
            Array.from(li.children).forEach(function(child) {
                child.setAttribute('aria-hidden', 'true');
            });

            if (label) {
                var sr = document.createElement('span');
                sr.className = 'sr-only';
                sr.textContent = label;
                li.appendChild(sr);
            }
        } else {
            // Item já processado: corrige sr-only que ficou sem número de posição
            // (bug da versão anterior que lia ._3oTas na <img> em vez de <span>)
            var srSpan = li.querySelector('span.sr-only');
            if (srSpan && /^\.\u00ba/.test(srSpan.textContent)) {
                srSpan.textContent = srSpan.textContent.replace(/^\.\u00ba/, rank + '.º');
            }
        }
    });

    // ── 3. Divisores de zona: converter div→li (HTML válido) e silenciar imagens ─
    ol.querySelectorAll('._2Rt1l:not([data-duofix-zone-fixed])').forEach(function(div) {
        div.dataset.duofixZoneFixed = 'true';
        div.querySelectorAll('img').forEach(function(img) {
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('alt', '');
        });
        // <div> filho direto de <ol> é HTML inválido — substitui por <li>.
        // Usa aria-hidden (não role=presentation) para evitar violação axe:
        // "ol must only directly contain li" — role=presentation é interpretado
        // como filho não-listitem, quebrando a regra.
        if (div.parentNode && div.parentNode.tagName === 'OL') {
            var li = document.createElement('li');
            // NÃO setar aria-hidden no li — o texto "Zona de Promoção" / "Zona de Rebaixamento"
            // deve ser lido pelo leitor. As imagens internas já estão com aria-hidden.
            // Copia atributos relevantes
            Array.from(div.attributes).forEach(function(attr) {
                li.setAttribute(attr.name, attr.value);
            });
            // Move conteúdo
            while (div.firstChild) li.appendChild(div.firstChild);
            div.parentNode.replaceChild(li, div);
        }
    });

    // Corrige <li role="presentation"> e aria-hidden inseridos por versões anteriores
    ol.querySelectorAll('li._2Rt1l').forEach(function(li) {
        li.removeAttribute('role');
        li.removeAttribute('aria-hidden');
    });
}

// ─── fixDailyQuestSlide ──────────────────────────────────────────────────────
//
// Ajusta a tela de progresso das missões diárias, garantindo título semântico
// e aria-valuetext nas barras.
//
function fixDailyQuestSlide() {
    // WCAG 1.3.1, 1.4.3 — Tela de progresso de missões diárias
    //
    // Bugs corrigidos em relação à versão anterior:
    // 1. Guard antigo usava [data-duofix-quest] que o próprio Duolingo já coloca no HTML,
    //    fazendo a condição :not([data-duofix-quest]) falhar imediatamente — a função nunca rodava.
    // 2. A lógica criava um <h1> dentro do <h2> sem remover o <h2> — o problema permanecia.
    // 3. Barras de progresso não eram tratadas.
    var slide = document.querySelector('[data-test="daily-quest-progress-slide"]');
    if (!slide) return;

    // ── 1. Heading semântico (one-time, guard próprio) ──────────────────────
    if (!slide.dataset.duofixQuestFixed) {
        slide.dataset.duofixQuestFixed = 'true';

        var h2 = slide.querySelector('h2._10Fys');
        if (h2) {
            // Variante antiga: título dentro de um h2 — faz unwrap
            while (h2.firstChild) {
                h2.parentNode.insertBefore(h2.firstChild, h2);
            }
            h2.parentNode.removeChild(h2);
        }
    }

    // ── 1b. Título como nó de texto solto (variante atual do Duolingo) ───────
    // Ocorre quando não há h2 — o texto fica diretamente no div do slide.
    // Executa sem guard de slide para reagir mesmo quando o guard já foi marcado.
    if (!slide.querySelector('h1[data-duofix-quest-h1]')) {
        // Coleta nós de texto diretos não-vazios
        var titleText = '';
        var textNodes = [];
        slide.childNodes.forEach(function(node) {
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                titleText += node.textContent.trim();
                textNodes.push(node);
            }
        });
        if (titleText && textNodes.length) {
            var h1 = document.createElement('h1');
            h1.setAttribute('data-duofix', 'true');
            h1.setAttribute('data-duofix-quest-h1', 'true');
            h1.textContent = titleText;
            // Insere o h1 antes do primeiro nó de texto encontrado
            slide.insertBefore(h1, textNodes[0]);
            // Remove os nós de texto originais
            textNodes.forEach(function(n) { n.parentNode.removeChild(n); });
        }
    }

    // ── 2. Barras de progresso: aria-valuetext + ocultar texto visual ────────
    // Roda sem guard de slide para capturar atualizações de aria-valuenow
    slide.querySelectorAll('[role="progressbar"]').forEach(function(bar) {
        var now = bar.getAttribute('aria-valuenow');
        var max = bar.getAttribute('aria-valuemax');

        if (now !== null && max !== null) {
            bar.setAttribute('aria-valuetext', now + ' de ' + max);
        }

        // Oculta os spans visuais "15 / 20" dentro da barra (one-time por barra)
        // para evitar leitura duplicada com aria-valuetext
        if (!bar.dataset.duofixProgressFixed) {
            bar.dataset.duofixProgressFixed = 'true';
            var inner = bar.querySelector('.ThLWu');
            if (inner) inner.setAttribute('aria-hidden', 'true');
        }
    });
}

// ─── fixDailyQuestRewardSlide ────────────────────────────────────────────────
//
// Corrige a tela de recompensa da missão diária com h1 correto e ícones
// decorativos silenciosos para o leitor de tela.
//
function fixDailyQuestRewardSlide() {
    // WCAG 1.1.1, 1.3.1, 1.4.3 — Tela de recompensa de missão diária
    var slide = document.querySelector(
        '[data-test="daily-quest-reward-slide"]:not([data-duofix-quest-reward])'
    );
    if (!slide) return;
    slide.setAttribute('data-duofix-quest-reward', 'true');

    // 1. h2._3X5vJ → h1 semântico (substitui o h2, não aninha)
    var heading = slide.querySelector('h2._3X5vJ');
    if (heading) {
        var h1 = document.createElement('h1');
        h1.setAttribute('data-duofix', 'true');
        // Copia classes do h2 para preservar estilos visuais
        h1.className = heading.className;
        h1.textContent = heading.textContent;
        heading.parentNode.replaceChild(h1, heading);
    }

    // 2. Ícone decorativo de gema/cristal (._2QgBA)
    var gemImg = slide.querySelector('img._2QgBA');
    if (gemImg && !gemImg.hasAttribute('alt')) gemImg.setAttribute('alt', '');
}

// ─── fixXpPotionSlide ────────────────────────────────────────────────────────
//
// Ajusta a tela da poção de XP: heading semântico e contraste do texto-chave.
//
function fixXpPotionSlide() {
    // WCAG 1.3.1, 1.4.3 — Tela "Você achou uma poção de XP!"
    // Variante sem data-test fixo; identifica pelo container visual do slide.
    document.querySelectorAll('._5PDF2').forEach(function(slide) {
        // 1) Título principal em h1
        var heading = slide.querySelector('h2._3X5vJ');
        if (heading) {
            var h1 = document.createElement('h1');
            h1.setAttribute('data-duofix', 'true');
            h1.className = heading.className;
            h1.textContent = heading.textContent;
            heading.parentNode.replaceChild(h1, heading);
        }

        // 2) Contraste do trecho "15 minutos" (amarelo em branco estava abaixo de 3:1)
        slide.querySelectorAll('.zxKhL span span').forEach(function(el) {
            var txt = (el.textContent || '').trim().toLowerCase();
            if (txt.indexOf('minuto') !== -1) {
                // Cor com contraste >= 3:1 em fundo branco para texto grande/negrito.
                el.style.color = '#8A5A00';
            }
        });
    });
}

// ─── fixStreakSlide ──────────────────────────────────────────────────────────
//
// Torna o slide de ofensiva legível por leitores de tela, convertendo estados
// visuais (dias, progresso, ícones) em informações textuais acessíveis.
//
function fixStreakSlide() {
    // WCAG 1.1.1, 1.3.1 — Tela de ofensiva após lição
    // Sem guard de slide: todas as correções re-aplicam a cada ciclo para
    // resistir a re-renders do React que removem alt/aria-hidden.
    var slide = document.querySelector('[data-test="streak-slide"]');
    if (!slide) return;

    // [data-test="streak-slide"] aponta para _2ROxM, que contém apenas os canvas
    // e o h1. Os dias (_2wWMC), progressbar (_18ojP) e texto motivacional (_36njd)
    // ficam no div irmão _3kddW. Usa o pai comum para todas as queries periféricas.
    var container = slide.parentElement || slide;

    var DAY_NAMES = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
                     'Quinta-feira', 'Sexta-feira', 'Sábado'];
    var progressbar = container.querySelector('._18ojP [role="progressbar"]');
    var completedCount = null;

    if (progressbar) {
        var rawNow = parseFloat(progressbar.getAttribute('aria-valuenow') || '');
        var rawMax = parseFloat(progressbar.getAttribute('aria-valuemax') || '');
        var percent = null;

        if (!isNaN(rawNow) && !isNaN(rawMax) && rawMax > 0) {
            percent = Math.round((rawNow / rawMax) * 100);
            completedCount = Math.min(DAY_NAMES.length, Math.max(0, Math.floor(rawNow) + 1));
        } else {
            var stylePercent = (progressbar.getAttribute('style') || '').match(/--__internal__progress-bar-value:\s*([\d.]+)%/);
            if (stylePercent) {
                percent = Math.round(parseFloat(stylePercent[1]));
            }
        }

        progressbar.setAttribute('aria-label', 'Progresso da ofensiva semanal');
        if (percent !== null && !isNaN(percent)) {
            progressbar.setAttribute('aria-valuemin', '0');
            progressbar.setAttribute('aria-valuemax', '100');
            progressbar.setAttribute('aria-valuenow', String(percent));
            progressbar.setAttribute('aria-valuetext', percent + '%');
        }
    }

    // 1. Cabeçalhos dos dias da semana ─────────────────────────────────────
    // Suporta estrutura antiga (_2wWMC > _3u3Eq) e nova (_3LUJ9._1Uq-7 > _3ahcA).
    var weekRow = container.querySelector('._2wWMC') || container.querySelector('._3LUJ9._1Uq-7');
    if (weekRow) {
        var dayCells = Array.from(weekRow.querySelectorAll('._3u3Eq'));
        if (!dayCells.length) dayCells = Array.from(weekRow.querySelectorAll('._3ahcA'));

        // Mapeia nomes dos dias para as células.
        // _2wWMC SEMPRE exibe a semana na ordem fixa Dom–Sáb (D S T Q Q S S).
        // O _374yM marca o dia de hoje, NÃO o último slot.
        // A fórmula de janela deslizante anterior era incorreta para esta estrutura.
        var cellDayNames = DAY_NAMES.slice(); // Dom=0 … Sáb=6 fixo

        // Encontra o índice da célula "hoje" (_374yM)
        // Para uma ofensiva ativa, todos os dias de 0 até todayIdx foram concluídos.
        // As chamas de D e S são renderizadas por canvas/Lottie e NÃO têm classe
        // _1LkfC nos cells, por isso precisamos inferir pela posição relativa a hoje.
        var todayIdx = -1;
        for (var ti = 0; ti < dayCells.length; ti++) {
            if (dayCells[ti].classList.contains('_374yM')) { todayIdx = ti; break; }
        }

        var dayStatuses = [];
        dayCells.forEach(function(cell, i) {
            var dayName = cellDayNames[i] || ('Dia ' + (i + 1));

            // Detecção de estado — classes antigas e novas:
            // Estrutura nova: icon-container com .mpqqL = concluído, ._2VYm2 = não concluído,
            //                 ._3kN1c.Rewuq = hoje concluído (lottie laranja),
            //                 ._3kN1c (sem Rewuq) = concluído com bloqueio de ofensiva (azul),
            //                 ._2VYm2 + img._2TXWk = bloqueio de ofensiva utilizado em dia passado (azul estático).
            // Estrutura antiga: _374yM = hoje (concluído), _1LkfC = dias anteriores concluídos.
            // Porém, nesta tela as chamas de dias anteriores são pintadas pelo canvas —
            // _1LkfC NÃO aparece nas células; usamos todayIdx para inferir o estado.
            var iconEl = cell.querySelector('.OfNk6');
            var isCompleted;
            var isFrozen = false;      // _3kN1c sem Rewuq = dia protegido (freeze ativo)
            var isFreezeUsed = false;  // _2VYm2 + img = bloqueio utilizado em dia passado
            if (iconEl) {
                isCompleted = iconEl.classList.contains('mpqqL')
                    || (iconEl.classList.contains('_3kN1c') && iconEl.classList.contains('Rewuq'));
                isFrozen = iconEl.classList.contains('_3kN1c') && !iconEl.classList.contains('Rewuq');
                isFreezeUsed = !isCompleted && !isFrozen
                    && iconEl.classList.contains('_2VYm2') && !!iconEl.querySelector('img._2TXWk');
            } else if (todayIdx >= 0) {
                // Ofensiva ativa: todos os dias desde Domingo até hoje foram concluídos
                isCompleted = (i <= todayIdx);
            } else {
                // Fallback: detecta por classes ou completedCount (progressbar)
                isCompleted = cell.classList.contains('_374yM') || cell.classList.contains('_1LkfC')
                    || (completedCount !== null && i < completedCount);
            }

            var isPast   = !isCompleted && !isFrozen && !isFreezeUsed && todayIdx >= 0 && i < todayIdx;
            var isFutureDay = !isCompleted && !isFrozen && !isFreezeUsed && todayIdx >= 0 && i > todayIdx;
            var label;
            if (isCompleted) {
                label = dayName + ': Lição concluída';
            } else if (isFreezeUsed) {
                label = dayName + ': Bloqueio de ofensiva utilizado';
            } else if (isFrozen) {
                label = dayName + ': Dia protegido';
            } else if (isPast) {
                label = dayName + ': Dia perdido';
            } else {
                label = dayName + ': Data futura';
            }
            dayStatuses.push(label);

            // Oculta o conteúdo visual da célula (inicial + ícone)
            cell.setAttribute('aria-hidden', 'true');

            // Silencia SVG/Lottie de chama animada dentro da célula
            cell.querySelectorAll('svg').forEach(function(svg) {
                svg.setAttribute('aria-hidden', 'true');
            });
        });

        weekRow.setAttribute('aria-hidden', 'true');

        // Remove role+aria-label do wrapper — a lista sr-only abaixo já fornece a
        // informação completa ao NVDA; o aria-label duplicaria a leitura.
        var wrapper = weekRow.closest('._2Kk12') || weekRow.parentElement;
        if (wrapper) {
            wrapper.removeAttribute('role');
            wrapper.removeAttribute('aria-label');
        }

        // Lista sr-only com o estado de cada dia
        var srList = container.querySelector('[data-duofix-streak-week-sr]');
        if (!srList) {
            srList = document.createElement('ul');
            srList.className = 'duofix-sr-only';
            srList.setAttribute('data-duofix-streak-week-sr', 'true');
            weekRow.parentNode.insertBefore(srList, weekRow);
        }
        srList.textContent = '';
        dayStatuses.forEach(function(label) {
            var li = document.createElement('li');
            li.textContent = label;
            srList.appendChild(li);
        });
    }

    // 2. Alt vazio em ícones decorativos (imagens de chama nos dias)
    // Usa container porque ._38klf fica em ._3kddW, div irmão de [data-test="streak-slide"]
    container.querySelectorAll('._38klf > img._2TXWk').forEach(function(img) {
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
        if (!img.hasAttribute('aria-hidden')) img.setAttribute('aria-hidden', 'true');
    });
    // img._27Kpo — estrela decorativa na barra de progresso semanal
    container.querySelectorAll('img._27Kpo:not([data-duofix-streak-img])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix-streak-img', 'true');
    });

    // 3. Canvas do número animado: decorativo (h1 abaixo anuncia o valor)
    slide.querySelectorAll('._3XxHw._2Ylex, .R7KzO').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
    });

    // 4. H1: "N dias de ofensiva" — número vem de fontes alternativas (está em canvas)
    // Re-executa enquanto o número ainda não tiver sido injetado.
    var labelEl = slide.querySelector('.Ikkcc._33hhf');
    if (labelEl) {
        var streakNumber = null;

        function findBestStreakNumberInObject(obj, depth, seen) {
            if (!obj || depth > 8) return null;
            if (typeof obj !== 'object') return null;
            if (seen.indexOf(obj) !== -1) return null;
            seen.push(obj);

            var best = null;

            function scoreCandidate(key, value) {
                if (typeof value !== 'number' || !isFinite(value) || value < 0) return -1;
                var score = 0;
                if (/numdays|streak|streaklength|currentstreak/i.test(key || '')) score += 4;
                if (/day|days/i.test(key || '')) score += 2;
                if (value > 7) score += 2;
                return score;
            }

            Object.keys(obj).forEach(function(key) {
                var value = obj[key];
                var score = scoreCandidate(key, value);
                if (score < 0) return;

                if (!best || score > best.score || (score === best.score && value > best.value)) {
                    best = { value: value, score: score };
                }
            });

            Object.keys(obj).forEach(function(key) {
                var nested = obj[key];
                var found = findBestStreakNumberInObject(nested, depth + 1, seen);
                if (typeof found !== 'number') return;
                var nestedScore = scoreCandidate(key, found);
                if (nestedScore < 0) return;
                if (!best || nestedScore > best.score || (nestedScore === best.score && found > best.value)) {
                    best = { value: found, score: nestedScore };
                }
            });

            return best && best.score >= 4 ? best.value : null;
        }

        // Estratégia 1: stat de ofensiva no navbar
        var streakStat = document.querySelector('[data-test="streak-stat"]');
        if (streakStat) {
            var parsed = parseInt(streakStat.textContent.trim(), 10);
            if (!isNaN(parsed) && parsed >= 0) {
                duofixLastKnownStreakNumber = String(parsed);
                streakNumber = String(parsed);
            }
        }

        // Estratégia 2: React fiber (slide + container + ancestrais)
        if (!streakNumber) {
            try {
                var anchors = [
                    slide, labelEl,
                    container,
                    slide.parentElement,
                    slide.parentElement && slide.parentElement.parentElement,
                    container.parentElement,
                    container.parentElement && container.parentElement.parentElement
                ].filter(function(x) { return !!x; });

                for (var a = 0; a < anchors.length && !streakNumber; a++) {
                    var anchor = anchors[a];
                    var fiberKey = Object.keys(anchor).find(function(k) {
                        return k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance');
                    });
                    if (!fiberKey) continue;

                    var fiber = anchor[fiberKey];
                    var depth = 0;
                    while (fiber && depth < 90) {
                        var props = fiber.memoizedProps;
                        var foundProps = props ? findBestStreakNumberInObject(props, 0, []) : null;
                        if (typeof foundProps === 'number' && foundProps >= 1) {
                            streakNumber = String(foundProps);
                            break;
                        }

                        var mState = fiber.memoizedState;
                        var foundState = mState ? findBestStreakNumberInObject(mState, 0, []) : null;
                        if (typeof foundState === 'number' && foundState >= 1) {
                            streakNumber = String(foundState);
                            break;
                        }

                        fiber = fiber.return;
                        depth++;
                    }
                }
            } catch (e) {}
        }

        // Estratégia 3: texto motivacional "pra chegar a X dias" → atual = X-1
        if (!streakNumber) {
            var motivEl = container.querySelector('._36njd');
            if (motivEl) {
                var motivMatch = motivEl.textContent.match(/(\d+)\s+dias/);
                if (motivMatch) {
                    var motivTarget = parseInt(motivMatch[1], 10);
                    if (motivTarget > 1) streakNumber = String(motivTarget - 1);
                }
            }
        }

        if (!streakNumber && duofixLastKnownStreakNumber) {
            streakNumber = duofixLastKnownStreakNumber;
        }

        // Estratégia 4: estado global window.duo (busca profunda em múltiplos caminhos)
        if (!streakNumber) {
            try {
                var duo = window.duo;
                if (duo) {
                    var s4c = [
                        duo.session && duo.session.streakDays,
                        duo.session && duo.session.streak,
                        duo.session && duo.session.numDays,
                        duo.streak && duo.streak.currentStreak,
                        duo.streak && duo.streak.streak,
                        duo.streak && duo.streak.length,
                        duo.currentStreak,
                        duo.numDays,
                        duo.user && duo.user.streak,
                        duo.user && duo.user.currentStreak,
                        duo.user && duo.user.streakLength,
                    ];
                    for (var s4i = 0; s4i < s4c.length; s4i++) {
                        var s4v = parseInt(s4c[s4i], 10);
                        if (!isNaN(s4v) && s4v >= 0) { streakNumber = String(s4v); break; }
                    }
                }
            } catch (e) {}
        }

        // Estratégia 5: número capturado pelo patch de canvas fillText (Lottie .R7KzO)
        if (!streakNumber && typeof window._duofixStreakNumber === 'number') {
            streakNumber = String(window._duofixStreakNumber);
        }

        // ── Injeta / atualiza h1 de forma idempotente ─────────────────────────
        var existingH1 = labelEl.querySelector('h1[data-duofix]');
        var existingSrNumber = existingH1 ? existingH1.querySelector('[data-duofix-streak-number]') : null;

        if (streakNumber) {
            duofixLastKnownStreakNumber = streakNumber;
            var daysText = (existingH1 ? existingH1.textContent : labelEl.textContent).trim()
                .replace(/^\d+\s*/, ''); // remove número caso já esteja no textContent
            if (!daysText) daysText = 'dias de ofensiva';
            var ariaFull = streakNumber + ' ' + daysText;

            if (existingH1) {
                // h1 já presente — atualiza aria-label e span de número
                existingH1.setAttribute('aria-label', ariaFull);
                if (!existingSrNumber) {
                    var numSpanNew = document.createElement('span');
                    numSpanNew.className = 'duofix-sr-only';
                    numSpanNew.setAttribute('data-duofix-streak-number', 'true');
                    numSpanNew.textContent = streakNumber;
                    existingH1.insertBefore(numSpanNew, existingH1.firstChild);
                } else if (existingSrNumber.textContent !== streakNumber) {
                    existingSrNumber.textContent = streakNumber;
                }
            } else {
                // Cria h1 com número + texto
                var numSpan = document.createElement('span');
                numSpan.className = 'duofix-sr-only';
                numSpan.setAttribute('data-duofix-streak-number', 'true');
                numSpan.textContent = streakNumber;
                var visibleText = labelEl.textContent.trim();
                var h1 = document.createElement('h1');
                h1.setAttribute('data-duofix', 'true');
                h1.setAttribute('aria-label', streakNumber + ' ' + visibleText);
                h1.appendChild(numSpan);
                h1.appendChild(document.createTextNode(' ' + visibleText));
                labelEl.textContent = '';
                labelEl.appendChild(h1);
            }
        } else if (!existingH1) {
            // Sem número ainda — pelo menos garante que seja h1
            var h1b = document.createElement('h1');
            h1b.setAttribute('data-duofix', 'true');
            h1b.textContent = labelEl.textContent.trim();
            labelEl.textContent = '';
            labelEl.appendChild(h1b);
        }
    }
}

// ─── fixSessionComplete ──────────────────────────────────────────────────────
//
// Ajustes gerais do slide final de sessão para hierarquia, nomes acessíveis
// e leitura sem ruído de elementos puramente visuais.
//
function fixSessionComplete() {
    // Corrige acessibilidade da tela de fim de lição ("Que rapidez!", "Lição perfeita!", etc.).
    // WCAG 1.3.1, 1.1.1 — Estratégia "H1 Invisível + Parent Hidden + SR-Only com Polling":
    //   O MutationObserver dispara antes do React terminar de calcular as variáveis CSS da
    //   roleta animada. Usamos um loop de retentativa (até 15x a cada 200ms) para garantir
    //   que os valores estejam prontos antes de injetar o bloco acessível.

    var slide = document.querySelector('[data-test="session-complete-slide"]');
    if (!slide) return;

    // Guard global: já concluiu nesta montagem do slide
    if (slide.querySelector('.duo-sr-summary')) return;

    function aplicarAcessibilidadeRoleta(tentativas) {
        if (tentativas > 15) return; // ~3 s de espera máxima

        // ── Passo 1: H1 nativo invisível (sem ghosting do role="heading") ───────
        var tituloVisual = document.querySelector('._3z6AH');
        if (tituloVisual && !tituloVisual.getAttribute('data-h1-injetado')) {
            var textoTitulo = tituloVisual.innerText;
            tituloVisual.setAttribute('aria-hidden', 'true');
            tituloVisual.setAttribute('data-h1-injetado', 'true');

            var h1Acessivel = document.createElement('h1');
            h1Acessivel.innerText = textoTitulo;
            h1Acessivel.style.cssText = 'position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0);';
            // Sem .focus() — o usuário encontra o h1 naturalmente ao navegar com setas
            tituloVisual.parentNode.insertBefore(h1Acessivel, tituloVisual);
        }

        // ── Passo 2: Blinda o container da roleta ────────────────────────────────
        var statsContainer = document.querySelector('._21KAg');
        if (statsContainer) {
            statsContainer.setAttribute('aria-hidden', 'true');
        }

        // ── Passo 3: Cálculo via engenharia reversa das variáveis CSS ────────────
        var quadros = document.querySelectorAll('._23WOw');
        if (quadros.length === 0) {
            // React ainda não renderizou os cards — tenta novamente
            setTimeout(function() { aplicarAcessibilidadeRoleta(tentativas + 1); }, 200);
            return;
        }

        var partesTexto = [];
        var precisaRetentar = false;

        quadros.forEach(function(card) {
            if (precisaRetentar) return;

            var labelEl = card.querySelector('.d8ITn');
            var label   = labelEl ? labelEl.textContent.trim() : '';
            var colunas = card.querySelectorAll('._3lEig');
            var valorCard = '';

            colunas.forEach(function(col) {
                if (precisaRetentar) return;
                var spinner = col.querySelector('._1xrp_');
                if (!spinner) {
                    // Símbolo fixo "%"
                    valorCard += col.querySelector('._1dPdK') ? '%' : col.textContent.trim();
                    return;
                }
                var s       = spinner.style;
                var offset  = parseFloat(s.getPropertyValue('--counter-digit-offset'));
                var base    = parseFloat(s.getPropertyValue('--counter-digit-base-offset'));
                var height  = parseFloat(s.getPropertyValue('--counter-digit-height'));
                if (isNaN(offset) || isNaN(base) || isNaN(height) || height === 0) {
                    // Variáveis CSS ainda não disponíveis — aborta e retenta
                    precisaRetentar = true;
                    return;
                }
                valorCard += String(Math.round((offset - base) / height));
            });

            if (!precisaRetentar && (label || valorCard)) {
                partesTexto.push((label ? label + ' ' : '') + valorCard);
            }
        });

        if (precisaRetentar) {
            setTimeout(function() { aplicarAcessibilidadeRoleta(tentativas + 1); }, 200);
            return;
        }

        // ── Passo 4: Injeta div sr-only focável após ._21KAg ────────────────────
        var fraseFinal = partesTexto.join(', ');
        if (!fraseFinal || !statsContainer) return;

        // Guard de injeção (pode ter chegado por duas rotas de retentativa)
        if (statsContainer.parentNode.querySelector('.duo-sr-summary')) return;

        var summary = document.createElement('div');
        summary.className = 'duo-sr-summary';
        summary.setAttribute('tabindex', '-1');
        summary.style.cssText = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;';
        summary.innerText = fraseFinal;

        statsContainer.parentNode.insertBefore(summary, statsContainer.nextSibling);
        summary.focus();
    }

    aplicarAcessibilidadeRoleta(0);
}


// ─── fixUnitTestResultsSlide ────────────────────────────────────────────────
//
// Corrige a tela de resultados de teste de unidade para leitura estruturada
// de título, progresso e resumo.
//
function fixUnitTestResultsSlide() {
    // Tela de conclusão de seção ("Você concluiu a seção N!")
    // 1) h2 visualmente principal → promovido a h1
    // 2) Ilustração decorativa (._2Xeht) → alt="" aria-hidden
    // 3) Container ._1QQpk sem landmark → envolto em role="main"

    var slide = document.querySelector('[data-test="unit-test-results-slide"]');
    if (!slide) return;

    // 1) h2 → h1
    var h2 = slide.querySelector('h2:not([data-duofix-unit-h1])');
    if (h2) {
        var h1 = document.createElement('h1');
        h1.className = h2.className;
        h1.textContent = h2.textContent;
        h1.setAttribute('data-duofix-unit-h1', 'true');
        h2.parentNode.replaceChild(h1, h2);
    }

    // 2) Ilustração decorativa
    slide.querySelectorAll('img._2Xeht:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });

    // 3) Landmark: ._1QQpk não está dentro de nenhum landmark nativo ou role=main.
    //    Usamos o container _3yE3H já marcado por fixLandmarks; se por algum motivo
    //    ele não cobrir o slide, garantimos role="main" no ancestral mais próximo.
    var container = document.querySelector('._1QQpk:not([data-duofix-landmark])');
    if (container && !container.closest('[role="main"]') && !container.closest('main')) {
        var parent = container.closest('._3yE3H') || container.parentElement;
        if (parent && !parent.closest('[role="main"]') && !parent.closest('main')) {
            parent.setAttribute('role', 'main');
            if (!parent.id) parent.id = 'duofix-main';
        }
        container.setAttribute('data-duofix-landmark', 'true');
    }
}
