// =============================================================================
// Duolingo A11y - modules/home.js
// TELA INICIAL (HOME): trilha de aprendizado, navegação e layout
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Contém funções que corrigem acessibilidade da tela principal do Duolingo:
//   a trilha de lições, os botões de cada unidade, a barra de navegação lateral,
//   os popups de expansão de unidade e a ordem de leitura pelo NVDA.
//
// CONCEITO: Trilha de aprendizado (skill path)
//   A trilha é a sequência de botões que representa o progresso do usuário.
//   Cada "nó" é um botão com um tipo (lição, história, prática, teste de unidade)
//   dentro de uma "unidade", que por sua vez está dentro de uma "seção".
//   Visualmente isso está claro pela posição e cor dos botões, mas o leitor de
//   tela precisa de texto explícito — por isso reescrevemos os aria-labels.
//
// CONCEITO: Hierarquia de headings na trilha
//   h1 → Logo "Duolingo" (injetado por fixLogoHeading em global.js)
//   h2 → Link de seção (ex: "Seção 1 · Introdução")
//   h3 → Título de unidade (ex: "Básico 1")
//   h4 → Título dentro do popup de expansão (ao clicar em um nó)
//
// CONCEITO: Popups de expansão
//   Ao clicar num nó da trilha, um popup aparece com opções (Começar, Praticar).
//   São implementados com React e controlados por CSS (z-index). A extensão
//   converte isso em um padrão de accordion acessível (button[aria-expanded]).
//
// =============================================================================


// ─── fixHomeNavLabel ─────────────────────────────────────────────────────────
//
// Garante que o item "Aprender" no menu tenha nome acessível explícito.
// Alguns elementos visuais têm texto pouco confiável para leitores de tela,
// então reforçamos com aria-label.
//
function fixHomeNavLabel() {
    // Rotula o link "Aprender" na navegação
    var homeLink = document.querySelector('a[data-test="home-nav"]:not([data-duofix-homelabel])');
    if (homeLink) {
        homeLink.setAttribute('aria-label', 'Aprender');
        homeLink.setAttribute('data-duofix-homelabel', 'true');
    }
}

// ─── fixProfileAvatar ────────────────────────────────────────────────────────
//
// Esconde do leitor de tela a letra decorativa do avatar.
// Essa letra (inicial do nome) não é um controle — anunciá-la seria ruído
// repetitivo para quem navega a barra de navegação com as teclas de seta.
//
function fixProfileAvatar() {
    document.querySelectorAll('._1wd57._1N32S._3XNfN:not([data-duofix-avatar])').forEach(function(el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix-avatar', 'true');
    });
}

// ─── fixSkillPathStructure ───────────────────────────────────────────────
//
// Organiza a hierarquia semântica da trilha de aprendizado:
//   h2 para seção, h3 para unidade, h4 para título dentro do popup.
//
// CONCEITO: Hierarquia de headings
//   Headings funcionam como índice do documento. Pular níveis ou usar
//   níveis fora de contexto dificulta muito a navegação por leitores.
//
// Hierarquia de headings na trilha:
//   h2 → link de seção (a._3HqVu)
//   h3 → título de unidade (._3qGKs)
//   h4 → título dentro do popup de expansão (h1.QPQgr)
//
function fixSkillPathStructure() {
    document.querySelectorAll('a._3HqVu:not([data-duofix-sectionh2])').forEach(function(link) {
        if (link.parentNode && link.parentNode.tagName === 'H2') {
            link.setAttribute('data-duofix-sectionh2', 'true');
            return;
        }
        var h2 = document.createElement('h2');
        link.parentNode.insertBefore(h2, link);
        h2.appendChild(link);
        link.setAttribute('data-duofix-sectionh2', 'true');
        var innerH1 = link.querySelector('h1._2w8Ku, ._2w8Ku._3WYpp, h1._3WYpp');
        if (innerH1) {
            innerH1.setAttribute('role', 'none');
        }
    });

    // Títulos de unidade → heading nível 3 (h3), subordinado à seção (h2).
    // NÃO atribui role="region" nem aria-labelledby ao container, para evitar que
    // o NVDA anuncie "seção N, unidade Y" ao navegar ou carregar a página.
    // O nome da unidade é propagado para o aria-label de cada botão de lição
    // via fixSkillPathButtonLabels().
    document.querySelectorAll('[data-test^="skill-path-unit-"]:not([data-duofix-unit])').forEach(function(section) {
        var unitH = section.querySelector('h2._3qGKs, ._3qGKs');
        if (unitH) {
            unitH.setAttribute('role', 'heading');
            unitH.setAttribute('aria-level', '3');
        }
        // Remove atributos de landmark que causariam anúncio "seção N" pelo NVDA
        section.removeAttribute('role');
        section.removeAttribute('aria-labelledby');
        section.removeAttribute('aria-label');
        section.setAttribute('data-duofix-unit', 'true');
    });

    // Barras de divisão decorativas entre seções.
    // <hr> tem role="separator" implícito → NVDA anuncia como "separador".
    // Tornar decorativo com aria-hidden e role="presentation".
    document.querySelectorAll('[data-test="skill-path"] hr:not([data-duofix-sep])').forEach(function(hr) {
        hr.setAttribute('role', 'presentation');
        hr.setAttribute('aria-hidden', 'true');
        hr.setAttribute('data-duofix-sep', 'true');
    });

    // Subtítulo da unidade corrente (span.U_xpg, fora das seções do skill-path) → h3.
    // Fica logo após o link de seção (h2), portanto deve ser hierarquicamente subordinado a ele.
    document.querySelectorAll('span.U_xpg:not([data-duofix-unit-title])').forEach(function(span) {
        span.setAttribute('role', 'heading');
        span.setAttribute('aria-level', '3');
        span.setAttribute('data-duofix-unit-title', 'true');
    });

    // Botão flutuante "Ir pra unidade atual" (._2dnkd._1KSEa): a imagem interna
    // (._1FKvm) é decorativa — o botão já tem aria-label. Sem alt o axe reporta violação.
    document.querySelectorAll('button._2dnkd._1KSEa img._1FKvm:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });
}

// ─── fixSkillPathButtonLabels ────────────────────────────────────────────
//
// Reescreve o aria-label dos botões da trilha para incluir:
//   tipo da atividade + nome da unidade + estado de conclusão.
// Exemplo: "Lição - Present Tense, concluído".
//
// CONCEITO: Labels consistentes
//   O usuário deve ouvir o mesmo padrão em todos os botões para entender
//   rapidamente contexto e status sem depender da posição visual.
//
// Acrescenta (ou corrige) o nome da unidade ao rótulo de cada botão da trilha.
// Usa TYPE_LABELS para reconstruir o label completo quando o nome de unidade
// está ausente ou errado, sem duplicar sufixos de execuções anteriores.
function fixSkillPathButtonLabels() {
    var TYPE_LABELS = {
        'skill': 'Lição',
        'story': 'História',
        'practice': 'Praticar',
        'unit_review': 'Nível dos Titãs',
        // Tipos exclusivos dos nós de xadrez. 'chess_match' é o único que não
        // pode ser inferido pelas chaves genéricas acima (as outras cobrem
        // chess_skill → 'skill', chess_practice → 'practice',
        // chess_unit_review → 'unit_review'). Definida por último para
        // sobrescrever o match de 'skill' que vem de 'skill-path-level'.
        'chess_match': 'Partida',
    };

    document.querySelectorAll('[data-test^="skill-path-unit-"]').forEach(function(section) {
        var unitH = section.querySelector('h2._3qGKs, ._3qGKs');
        // Primeira unidade não tem h2 próprio — usa o subtítulo descritivo span.U_xpg
        var unitName = unitH
            ? unitH.textContent.trim()
            : (function() {
                var desc = document.querySelector('span.U_xpg');
                return desc ? desc.textContent.trim() : '';
              })();
        if (!unitName) return;

        // Seleciona:
        //   1. Botões que o Duolingo já rotulou (todos os tipos normais)
        //   2. Botões de nós de xadrez que NÃO recebem aria-label nativo
        //      (chess_skill, chess_practice, chess_match, chess_unit_review)
        //      Usa :not([data-duofix-unit-btn]) para evitar reprocessamento.
        section.querySelectorAll(
            'button[aria-label], button[data-test*="chess_"]:not([data-duofix-unit-btn])'
        ).forEach(function(btn) {
            var label = btn.getAttribute('aria-label') || '';

            // Label já contém o nome correto da unidade — apenas atualiza o guard e sai
            if (label.includes(unitName)) {
                btn.setAttribute('data-duofix-unit-btn', unitName);
                return;
            }

            // Determina o tipo a partir de data-test
            var test = btn.getAttribute('data-test') || '';
            var typeLabel = null;
            Object.keys(TYPE_LABELS).forEach(function(k) {
                if (test.includes(k)) typeLabel = TYPE_LABELS[k];
            });

            var isCompleted = btn.classList.contains('_2ucCV') && btn.classList.contains('_22TV_');

            if (typeLabel) {
                // Reconstrói o label inteiro a partir do tipo conhecido
                btn.setAttribute('aria-label', typeLabel + ' - ' + unitName + (isCompleted ? ', concluído' : ''));
                btn.setAttribute('data-duofix-unit-btn', unitName);
                if (isCompleted) btn.setAttribute('data-duofix-completed', 'true');
            } else {
                // Tipo desconhecido (ex: Baú) — extrai a parte antes de ' - ' do label antigo
                var typePart = label.split(' - ')[0] || label;
                btn.setAttribute('aria-label', typePart + ' - ' + unitName);
                btn.setAttribute('data-duofix-unit-btn', unitName);
            }
        });
    });
}

// ─── fixCompletedLessons ─────────────────────────────────────────────────
//
// Acrescenta ", concluído" no rótulo de lições já finalizadas.
// A classe visual de concluído não é suficiente para quem não vê a tela,
// então transformamos o estado visual em informação textual anunciada.
//
// Botões concluídos têm as classes _2ucCV + _22TV_ (estilo colorido/preenchido)
function fixCompletedLessons() {
    document.querySelectorAll('button._2ucCV._22TV_._3Jm09:not([data-duofix-completed])').forEach(function(btn) {
        var label = btn.getAttribute('aria-label') || '';
        if (label && !label.includes('concluído')) {
            btn.setAttribute('aria-label', label + ', concluído');
        }
        btn.setAttribute('data-duofix-completed', 'true');
    });
}

// ─── fixSkillPathPopupAccess ─────────────────────────────────────────────
//
// Ajusta acessibilidade dos popups da trilha:
//   1. Inicializa aria-expanded="false" nos botões
//   2. Oculta tooltip automático que aparece sem ação do usuário
//
// Isso evita anúncios inesperados no NVDA enquanto o usuário apenas
// percorre a trilha com setas.
//
function fixSkillPathPopupAccess() {
    document.querySelectorAll('._2t1Sd.Fw74a:not([data-duofix-popupfix])').forEach(function(wrapper) {
        var btn = wrapper.querySelector('button');
        if (btn && !btn.getAttribute('aria-expanded')) {
            btn.setAttribute('aria-expanded', 'false');
        }
        wrapper.setAttribute('data-duofix-popupfix', 'true');
    });

    // Mantém ._2nwbo oculto dos leitores de tela em TODOS os wrappers.
    // O Duolingo exibe este tooltip (com "COMEÇAR") automaticamente para a lição
    // ativa, mesmo sem o usuário ter expandido. Escondê-lo evita que o NVDA leia
    // "COMEÇAR" ao navegar pela trilha antes de qualquer expansão.
    // O popup completo (.eT0FC), que aparece ao clicar no botão, não é afetado.
    document.querySelectorAll('[data-test="skill-path"] ._2nwbo').forEach(function(popup) {
        popup.setAttribute('aria-hidden', 'true');
    });
}

// ─── observeSkillPathPopup ───────────────────────────────────────────────
//
// Observa abertura/fechamento dos popups da trilha em tempo real.
// Mantém padrão de accordion (um popup aberto por vez) e sincroniza
// aria-expanded do botão correspondente.
//
// CONCEITO: MutationObserver
//   Em apps SPA (como Duolingo), elementos entram/saem do DOM sem reload.
//   O observer detecta essas mudanças e reaplica correções automaticamente.
//
// Acordion exclusivo: somente um popup de lição aberto por vez.
// Processa remoções ANTES das adições para colapsar corretamente
// quando Duolingo fecha A e abre B no mesmo batch de mutations.
function observeSkillPathPopup() {
    function attachToPath(skillPath) {
        if (skillPath.getAttribute('data-duofix-popup-obs')) return;
        skillPath.setAttribute('data-duofix-popup-obs', 'true');

        var activeBtn = null;

        function collapseActive() {
            if (activeBtn) {
                activeBtn.setAttribute('aria-expanded', 'false');
                activeBtn = null;
            }
        }

        new MutationObserver(function(mutations) {
            var toAdd = [];
            var toRemove = [];

            mutations.forEach(function(mutation) {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return;
                    var popup = (node.classList && node.classList.contains('eT0FC')) ? node
                        : (node.querySelector && node.querySelector('.eT0FC'));
                    if (popup) toAdd.push(popup);
                });
                mutation.removedNodes.forEach(function(node) {
                    if (node.nodeType !== 1) return;
                    var wasPopup = (node.classList && node.classList.contains('eT0FC'))
                        || (node.querySelector && node.querySelector('.eT0FC'));
                    if (wasPopup) toRemove.push(node);
                });
            });

            // 1. Colapsa botão anterior (remoção processada primeiro)
            if (toRemove.length > 0) {
                collapseActive();
            }

            // 2. Expande novo botão
            toAdd.forEach(function(popup) {
                collapseActive(); // garante exclusividade mesmo sem evento de remoção

                var container = popup.closest ? popup.closest('.R7x3_._8Iu6E') : popup.parentNode;
                if (!container) return;

                var btnWrapper = container.querySelector('.HPdUG.fF_qH');
                if (!btnWrapper) return;
                var btn = btnWrapper.querySelector('button');
                if (!btn) return;

                activeBtn = btn;
                btn.setAttribute('aria-expanded', 'true');

                // h1 dentro do popup → heading nível 4 (subordinado às unidades = h3)
                popup.querySelectorAll('h1.QPQgr').forEach(function(h) {
                    h.setAttribute('role', 'heading');
                    h.setAttribute('aria-level', '4');
                });

                // Garante que popup esteja logo após o wrapper do botão
                if (btnWrapper.nextElementSibling !== popup) {
                    container.insertBefore(popup, btnWrapper.nextElementSibling);
                }
            });
        }).observe(skillPath, { childList: true, subtree: true });
    }

    var skillPath = document.querySelector('[data-test="skill-path"]');
    if (skillPath) { attachToPath(skillPath); }

    var bodyWatcher = new MutationObserver(function() {
        var sp = document.querySelector('[data-test="skill-path"]:not([data-duofix-popup-obs])');
        if (sp) { attachToPath(sp); }
    });
    bodyWatcher.observe(document.body, { childList: true, subtree: true });
}

// ─── fixNavTriggerSpans ──────────────────────────────────────────────────────
//
// Converte o span clicável do menu "Mais" em um botão semântico com disclosure:
// button[aria-expanded] controlando um painel [hidden].
//
// POR QUE SUBSTITUIR O SPAN POR UM BUTTON?
//   O Duolingo implementa o menu "Mais" com um <span tabindex=0> que parece
//   um botão visualmente mas não tem semântica de botão para o AT. O padrão
//   aria-haspopup/menuitem força o modo de aplicação do NVDA, impedindo a
//   navegação por setas no modo de navegação (browse mode).
//
// ESTRUTURA ORIGINAL DO DUOLINGO:
//   span[tabindex=0] > [conteúdo visível] + div._3OfAS[aria-hidden]
//
// ESTRUTURA APÓS A CORREÇÃO:
//   button[type=button][aria-expanded=false][aria-controls=ID] > [conteúdo clonado]
//   span.duofix-btn-hidden[aria-hidden=true]  ← span original, display:none + hidden de AT
//   div#ID[hidden]                             ← popup movido para fora do button
//
// O span original é mantido no DOM (display:none via CSS) para preservar os
// event handlers do React. btn.click() → span.click() delega para o React.
// Quando React muda z-index do popup (abrir/fechar), nosso MutationObserver
// sincroniza o atributo hidden e aria-expanded do button.
//
// Resultado para NVDA browse mode:
//   – Setas percorrem: button → conteúdo do painel (heading + texto + links/botões)
//   – Nenhum aria-hidden bloqueando leitura
//   – Sem nested interactive controls (controles dentro de controles)
//   – Sem role="menu"/"menuitem" forçando o modo de aplicação
//
// WCAG 4.1.2, 2.1.1
//
function fixNavTriggerSpans() {
    var configs = [
        { containerSel: '[data-test="more-nav"]',     spanSel: '._3tK_c', panelId: 'duofix-more-popup',    label: 'Mais'        },
    ];

    configs.forEach(function(cfg) {
        var container = document.querySelector(cfg.containerSel);
        if (!container) return;

        // Guard novo (data-duofix-btn-replaced) — independente do guard antigo
        var span = container.querySelector(cfg.spanSel + ':not([data-duofix-btn-replaced])');
        if (!span) return;

        var popup = span.querySelector('div._3OfAS._3zpnU');
        if (!popup) return;

        span.setAttribute('data-duofix-btn-replaced', 'true');

        // ── 1. Preparar popup ────────────────────────────────────────────────
        popup.id = cfg.panelId;
        popup.setAttribute('data-duofix-popup-managed', 'true');

        // Remover attrs antigos da abordagem aria-hidden
        popup.removeAttribute('aria-hidden');
        popup.removeAttribute('data-duofix-nav-popup');

        // Restaurar tabindex guardado pela versão anterior da extensão
        popup.querySelectorAll('[data-duofix-tab-saved]').forEach(function(el) {
            var saved = el.getAttribute('data-duofix-tab-saved');
            el.removeAttribute('data-duofix-tab-saved');
            if (saved === '__none__') {
                el.removeAttribute('tabindex');
            } else {
                el.setAttribute('tabindex', saved);
            }
        });

        // Remover role="menuitem"/"menu" — forçam o NVDA a entrar em application mode
        popup.querySelectorAll('[role="menuitem"], [role="menu"]').forEach(function(el) {
            el.removeAttribute('role');
        });
        popup.removeAttribute('role');

        // Remover tabindex="-1" de containers estruturais não interativos
        popup.querySelectorAll('[tabindex="-1"]:not(button):not(a):not(input):not(select):not(textarea)').forEach(function(el) {
            el.removeAttribute('tabindex');
        });

        // Remover aria-orientation de containers de lista
        var listContainer = popup.querySelector('[aria-orientation]');
        if (listContainer) {
            listContainer.removeAttribute('aria-orientation');
            listContainer.removeAttribute('tabindex');
        }

        // ── 2. Mover popup para fora do span (irmão no container externo) ────
        // Popup usa transform/z-index inline → React continua controlando visualmente
        container.appendChild(popup);
        popup.setAttribute('hidden', '');

        // ── 3. Criar button acessível ────────────────────────────────────────
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', cfg.panelId);
        btn.setAttribute('data-duofix-btn-replaced', 'true');
        btn.setAttribute('data-duofix-nav-btn', cfg.panelId);
        // Herdar classes CSS do span (mantém aparência visual)
        btn.className = span.className;

        // Prefixo sr-only com label descritivo ("Meus cursos, 12" → AT lê corretamente)
        var srPrefix = document.createElement('span');
        srPrefix.className = 'duofix-sr-only';
        srPrefix.textContent = cfg.label + ', ';
        btn.appendChild(srPrefix);

        // Clonar conteúdo visível do span (excluindo o popup, já movido)
        Array.from(span.childNodes).forEach(function(child) {
            if (child.nodeType === 3) {
                btn.appendChild(document.createTextNode(child.textContent));
            } else if (child.nodeType === 1 && !child.classList.contains('_3OfAS')) {
                btn.appendChild(child.cloneNode(true));
            }
        });

        // ── 4. Ocultar span original (DOM intacto para React) ─────────────────
        span.setAttribute('aria-hidden', 'true');
        span.removeAttribute('tabindex');
        span.classList.add('duofix-btn-hidden'); // display:none via CSS

        span.parentNode.insertBefore(btn, span);

        // ── 5. Delegação de clique: btn → span → handler React ───────────────
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            span.click(); // dispara handler React mesmo com display:none
        });

        // ── 6. Sincronizar estado open/close via z-index do popup ─────────────
        // Duolingo abre o popup mudando z-index de 0 para >0 via React
        new MutationObserver(function() {
            var isOpen = parseInt(popup.style.zIndex || '0', 10) > 0;
            btn.setAttribute('aria-expanded', String(isOpen));
            if (isOpen) {
                popup.removeAttribute('hidden');
            } else {
                popup.setAttribute('hidden', '');
            }
        }).observe(popup, { attributeFilter: ['style', 'class'] });

        // ── 7. ESC fecha popup e devolve foco ao button ───────────────────────
        popup.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                span.click(); // fecha via handler React
                btn.focus();
            }
        });
    });
}

// ─── fixHomeReadingOrder ─────────────────────────────────────────────────
//
// Reordena o DOM para alinhar a leitura do NVDA com a ordem visual:
//   navegação → trilha principal → painéis laterais (stats, liga, missões).
//
// O Duolingo coloca ._2SBm1 (sidebar) ANTES de ._2HEhk (trilha) no DOM,
// mas visualmente a trilha aparece à esquerda/centro e a sidebar à direita.
// Como a sidebar é posicionada fora do fluxo normal (position sticky/absolute
// + --sidebar-offset), mover o nó no DOM não altera o layout visual.
//
// Não usa guard de "já feito": verifica a ordem real a cada chamada para
// reaplicar caso o React reverta o DOM entre re-renders.
//
function fixHomeReadingOrder() {
    var wl71D = document.querySelector('.wl71D[data-test="home"]');
    if (!wl71D) return;

    var trail = wl71D.querySelector(':scope > ._2HEhk');
    var sidebar = wl71D.querySelector(':scope > ._2SBm1');

    if (!trail || !sidebar) return;

    // Só move se a trilha ainda vem DEPOIS da sidebar no DOM
    if (sidebar.compareDocumentPosition(trail) & Node.DOCUMENT_POSITION_FOLLOWING) {
        wl71D.insertBefore(trail, sidebar);
    }
}

// As funções fixSectionDetailsPage() e fixSectionsPage() foram movidas para
// modules/section-details.js e modules/sections.js respectivamente.
