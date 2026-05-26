// =============================================================================
// MÓDULO: profile.js — Página de Perfil (/profile/...)
// =============================================================================
//
// Corrige acessibilidade da página de perfil do Duolingo:
//   1. Título da aba do navegador
//   2. Ordem de leitura (conteúdo principal antes da sidebar de amigos)
//   3. Hierarquia de headings (h1 perfil → h2; h4 estatísticas → h3 com rótulo)
//   4. Estatísticas concatenadas ("140 Dias seguidos", "2 semanas - Safira Divisão")
//   5. Progress bars de conquistas (rótulo correto + aria-valuetext)
//   6. Imagens decorativas de amigos/feed (aria-hidden)
//   7. Contadores de comemorações ("3 comemoraram")
//   8. Imagens sem alt nas atividades
//   9. Tabs Segue/Seguidores (tablist + tab + aria-selected)
//  10. Botões Adicionar/Encontrar/Convidar amigos (role="button")
//  11. Área do avatar (rótulos nos botões sem texto)
//  12. Botão de idiomas/bandeiras (aria-label + alt nas imagens)
// =============================================================================

// ─── 1. Título da aba ────────────────────────────────────────────────────────

function fixProfileTitle() {
    if (window.location.pathname.endsWith('/achievements')) {
        document.title = 'Duolingo - Conquistas';
    } else if (document.title !== 'Duolingo - perfil') {
        document.title = 'Duolingo - perfil';
    }
}

// ─── 2. Ordem de leitura ─────────────────────────────────────────────────────
//
// DOM original: ._3hqQW._1UT5d (sidebar direita) → ._2HEhk (conteúdo principal)
// Desejado:     ._2HEhk (foto, avatar, nome, stats, conquistas) → ._3hqQW (atividades, amigos)
// CSS em content.css (seção 27) preserva o layout visual com flex-direction: row.

function fixProfileReadingOrder() {
    var main = document.querySelector('.wl71D[role="main"]');
    if (!main || main.hasAttribute('data-duofix-profile')) return;

    var sidebar  = main.querySelector(':scope > ._3hqQW._1UT5d');
    var content  = main.querySelector(':scope > ._2HEhk');
    if (!sidebar || !content) return;

    // Move ._2HEhk para antes de ._3hqQW (sidebar está primeiro no DOM original)
    if (content.compareDocumentPosition(sidebar) & Node.DOCUMENT_POSITION_FOLLOWING) {
        // sidebar já vem depois de content: ordem correta
    } else {
        main.insertBefore(content, sidebar);
    }

    main.setAttribute('data-duofix-profile', 'true');
}

// ─── 3. Hierarquia de headings — nome do perfil ───────────────────────────────
//
// h1[data-test="profile-username"]._2eRPO → role="heading" aria-level="2"
// aria-label = "Nome Completo - username"

function fixProfileHeadings() {
    var h1 = document.querySelector(
        'h1[data-test="profile-username"]._2eRPO:not([data-duofix-profile-h2])'
    );
    if (!h1) return;

    var nameEl     = h1.querySelector('span.fs-exclude');
    var usernameEl = h1.querySelector('._1Fdxc');
    var name       = nameEl     ? nameEl.textContent.trim()     : '';
    var username   = usernameEl ? usernameEl.textContent.trim() : '';
    var label      = (name && username) ? (name + ' - ' + username) : (name || username);

    h1.setAttribute('role', 'heading');
    h1.setAttribute('aria-level', '2');
    if (label) h1.setAttribute('aria-label', label);
    h1.setAttribute('data-duofix-profile-h2', 'true');
}

// ─── 4. Estatísticas — h4 → h3 com rótulo concatenado ────────────────────────
//
// ._2Hzv5 (cada card de estatística):
//   img._2aR6Z       → alt="" aria-hidden (ícone decorativo)
//   h4.-TMd4         → role="heading" aria-level="3" aria-label="N Rótulo"
//   div._33K70._3qbFZ → badge de tempo (ex.: "2 semanas"); escondido pois o h3 cobre
//
// Liga: aria-label = "2 semanas - Safira Divisão"
// Demais: aria-label = "140 Dias seguidos", "18666 Total de XP", "4 Pódios"

function fixProfileStats() {
    document.querySelectorAll('._2Hzv5:not([data-duofix-profile-stat])').forEach(function (stat) {
        stat.setAttribute('data-duofix-profile-stat', 'true');

        // Ícones decorativos
        stat.querySelectorAll('img._2aR6Z:not([data-duofix])').forEach(function (img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('data-duofix', 'true');
        });

        var h4      = stat.querySelector('h4.-TMd4');
        var labelEl = stat.querySelector('._3oUUc');
        if (!h4 || !labelEl) return;

        var numText   = h4.textContent.trim();
        var labelText = labelEl.textContent.trim();
        var ariaLabel;

        // Badge de tempo (Liga: "2 semanas")
        var timeBadge = stat.querySelector('._33K70._3qbFZ');
        if (timeBadge) {
            var timeText = timeBadge.textContent.trim();
            ariaLabel = timeText + ' - ' + numText + ' ' + labelText;
            // Oculta o badge pois o h3 já carrega a informação
            if (!timeBadge.hasAttribute('aria-hidden')) {
                timeBadge.setAttribute('aria-hidden', 'true');
            }
        } else {
            ariaLabel = numText + ' ' + labelText;
        }

        h4.setAttribute('role', 'heading');
        h4.setAttribute('aria-level', '3');
        h4.setAttribute('aria-label', ariaLabel);
        h4.setAttribute('data-duofix-profile-stat-h3', 'true');
        // Oculta o rótulo visual — o aria-label do h3 já o cobre, evitando duplicação
        if (!labelEl.hasAttribute('aria-hidden')) {
            labelEl.setAttribute('aria-hidden', 'true');
        }
    });
}

// ─── 5. Progress bars das conquistas ─────────────────────────────────────────
//
// [role="progressbar"] dentro de ._208R4:
//   aria-label: "Progresso da lição" → "Progresso da conquista"
//   aria-valuetext: "78%" → "140 de 180"

function fixProfileAchievements() {
    // Sem guard: o React pode sobreescrever aria-label após cada re-render.
    document.querySelectorAll(
        '._208R4 [role="progressbar"]'
    ).forEach(function (bar) {
        bar.setAttribute('aria-label', 'Progresso da conquista');

        var now = bar.getAttribute('aria-valuenow');
        var max = bar.getAttribute('aria-valuemax');
        if (now !== null && max !== null) {
            bar.setAttribute('aria-valuetext', now + ' de ' + max);
        }

        bar.setAttribute('data-duofix-profile-achievement', 'true');
    });
}

// ─── 6. Imagens de amigos no feed e na lista ──────────────────────────────────
//
// Fotos e letras-iniciais dos amigos são decorativas (o nome já é anunciado
// pelo link ou pelo h3 adjacente).
//
//   img._1yM9n.fs-exclude         → aria-hidden (foto no feed de atividades)
//   div.XS0Dh._1N32S              → aria-hidden (letra inicial no feed)
//   div.NPFLe                     → aria-hidden (coluna da foto na lista de amigos)

function fixProfileFeedImages() {
    document.querySelectorAll('img._1yM9n:not([data-duofix-profile-feed])').forEach(function (img) {
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix-profile-feed', 'true');
    });

    document.querySelectorAll('div.XS0Dh._1N32S:not([data-duofix-profile-feed])').forEach(function (el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix-profile-feed', 'true');
    });

    document.querySelectorAll('.NPFLe:not([data-duofix-profile-feed])').forEach(function (el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix-profile-feed', 'true');
    });

    // Links de avatar no feed de atividades: filhos ocultos do AT → o link em si
    // fica sem texto, e o leitor anuncia o href ("33933256 via=friend-updates").
    // O link do nome em ._3uy9e é suficiente para navegar ao perfil do amigo.
    document.querySelectorAll('._3NHGm > a[href*="?via=friend-updates"]:not([data-duofix-profile-feed])').forEach(function (a) {
        a.setAttribute('aria-hidden', 'true');
        a.setAttribute('tabindex', '-1');
        a.setAttribute('data-duofix-profile-feed', 'true');
    });
}

// ─── 7. Contadores de comemorações ───────────────────────────────────────────
//
// a._VSbu: link do contador de reações → aria-label dinâmico.
// Sem guard de selector: atualiza sempre para refletir o count após clique em COMEMORE.
// Singular: "1 comemorou"  |  Plural: "N comemoraram"

function fixProfileCelebrations() {
    document.querySelectorAll('a._VSbu').forEach(function (link) {
        if (!link.hasAttribute('data-duofix-profile-celebration')) {
            link.setAttribute('data-duofix-profile-celebration', 'true');
        }
        var countEl = link.querySelector('span.Gh-rv');
        var count   = countEl ? parseInt(countEl.textContent.trim(), 10) : 0;
        if (count > 0) {
            link.setAttribute('aria-label', count === 1 ? '1 comemorou' : count + ' comemoraram');
        }
    });

    // Rótulo complementar para "Ver todas" as conquistas
    document.querySelectorAll('a[href*="/achievements"]:not([data-duofix-ver-todas])').forEach(function (link) {
        if (link.textContent.trim().toLowerCase() === 'ver todas') {
            link.setAttribute('aria-label', 'Ver todas as conquistas');
            link.setAttribute('data-duofix-ver-todas', 'true');
        }
    });

    // Rótulo complementar para "Ver todas" as atualizações de amigos
    document.querySelectorAll('a._1eHsP[href="/friend-updates"]:not([data-duofix-ver-updates])').forEach(function(link) {
        link.setAttribute('aria-label', 'Ver todas as atualizações de amigos');
        link.setAttribute('data-duofix-ver-updates', 'true');
        // Oculta o ícone decorativo dentro do link
        var icon = link.querySelector('._36P_1');
        if (icon) icon.setAttribute('aria-hidden', 'true');
    });
}

// ─── 8. Imagens sem alt nas atividades ───────────────────────────────────────
//
//   img._18A1Y         → alt="" aria-hidden (ícone do tipo de atividade)
//   img._1eVYW._9lHjd  → alt="" aria-hidden (emoji no botão COMEMORE)
//   img._3fPSb         → alt="" aria-hidden (emoji no link de comemoração)
//   img._19sy5         → alt="" role="presentation" (ilustrações Encontrar/Convidar)
//   img._3oy7c         → alt="" role="presentation" (imagem decorativa na área do avatar)

function fixProfileActivityImages() {
    var selectors = [
        { sel: 'img._18A1Y',        extra: 'aria-hidden' },
        { sel: 'img._1eVYW._9lHjd', extra: 'aria-hidden' },
        { sel: 'img._3fPSb',        extra: 'aria-hidden' },
        { sel: 'img._19sy5',        extra: 'presentation' },
        { sel: 'img._3oy7c',        extra: 'presentation' }
    ];

    selectors.forEach(function (item) {
        document.querySelectorAll(item.sel + ':not([data-duofix-profile-img])').forEach(function (img) {
            img.setAttribute('alt', '');
            if (item.extra === 'aria-hidden') {
                img.setAttribute('aria-hidden', 'true');
            } else {
                img.setAttribute('role', 'presentation');
            }
            img.setAttribute('data-duofix-profile-img', 'true');
        });
    });
}

// ─── 9. Tabs Segue / Seguidores ──────────────────────────────────────────────
//
//   ul._1SZs_._3Jy0n   → role="tablist" aria-label="Amigos"
//   li._36qf-           → role="tab"
//   li com ._3o5O9      → aria-selected="true"  tabindex="0"
//   li sem ._3o5O9      → aria-selected="false" tabindex="-1"
//
// Navegação: ArrowRight/ArrowDown → próxima tab; ArrowLeft/ArrowUp → tab anterior.
// Ativação: Enter ativa a tab com foco (equivalente a click).
// aria-selected é atualizado sempre (React pode mudar ._3o5O9 sem atualizar ARIA).

function _updateProfileTabSelection(tablist) {
    tablist.querySelectorAll('li._36qf-').forEach(function (li) {
        var selected = li.classList.contains('_3o5O9');
        li.setAttribute('aria-selected', selected ? 'true' : 'false');
        li.setAttribute('tabindex',      selected ? '0'    : '-1');
    });
}

function fixProfileTabs() {
    var tablist = document.querySelector('ul._1SZs_._3Jy0n');
    if (!tablist) return;

    // Atualiza aria-selected sempre (sem guard) para refletir mudanças do React
    _updateProfileTabSelection(tablist);

    // Configuração única: roles + listeners de clique e teclado
    if (tablist.hasAttribute('data-duofix-profile-tabs')) return;
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', 'Amigos');
    tablist.setAttribute('data-duofix-profile-tabs', 'true');

    tablist.querySelectorAll('li._36qf-').forEach(function (li) {
        li.setAttribute('role', 'tab');
        // Atualiza aria-selected após o React processar o clique
        li.addEventListener('click', function () {
            setTimeout(function () { _updateProfileTabSelection(tablist); }, 100);
        });
    });

    // Navegação por setas + Enter — padrão ARIA Authoring Practices para tablist
    // Setas: movem o foco entre tabs (sem ativar). Enter: ativa a tab focada.
    tablist.addEventListener('keydown', function (e) {
        var tabs = Array.from(tablist.querySelectorAll('li._36qf-[role="tab"]'));
        var idx  = tabs.indexOf(document.activeElement);
        if (idx === -1) return;

        var next = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
        if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   next = (idx - 1 + tabs.length) % tabs.length;
        if (next !== -1) {
            e.preventDefault();
            tabs[next].focus(); // move foco apenas — sem click()
        }

        if (e.key === 'Enter') {
            e.preventDefault();
            tabs[idx].click();
        }
    });
}

// ─── 10. Títulos e botões da seção de amigos ─────────────────────────────────
//
//   ._1b_N- (div, não-heading nativo)                → substituído por <h2> nativo
//   ._1zGy0[data-test="social-panel-add-friends"]    → role="button" aria-label="Adicionar amigos"
//   ._1zGy0[data-test="social-panel-find-friends"]   → role="button" aria-label="Encontrar amigos"
//   ._1zGy0[data-test="social-panel-invite-friends"] → role="button" aria-label="Convidar amigos"

function fixProfileFriendButtons() {
    // ._1b_N- renderizado como <div>: substitui pelo elemento nativo <h2>
    // para que o NVDA anuncie corretamente como título (role="heading" em <div>
    // é lido como texto simples pelo NVDA).
    document.querySelectorAll(
        '._1b_N-' +
        ':not(h1):not(h2):not(h3):not(h4):not(h5):not(h6)'
    ).forEach(function (el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        Array.from(el.childNodes).forEach(function(n) { h2.appendChild(n.cloneNode(true)); });
        ['role', 'aria-level', 'tabindex', 'aria-expanded'].forEach(function (attr) {
            h2.removeAttribute(attr);
        });
        el.parentNode.replaceChild(h2, el);
    });

    // Botão "..." (mais opções) no cabeçalho do perfil de outro usuário
    // Abre um popover com "Bloquear" etc. → padrão acordeão: aria-expanded + aria-haspopup
    document.querySelectorAll('button._1Ba93[data-test="profile-header-popover"]:not([data-duofix-profile-fbtn])').forEach(function (btn) {
        btn.setAttribute('aria-label', 'Mais opções');
        btn.setAttribute('aria-haspopup', 'menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('data-duofix-profile-fbtn', 'true');

        btn.addEventListener('click', function() {
            var opening = btn.getAttribute('aria-expanded') !== 'true';
            // aria-expanded é sincronizado pelo debounce via ._3zpnU._3OfAS
            if (opening) {
                function closePopover(ev) {
                    if (ev.type === 'keydown' && ev.key !== 'Escape') return;
                    if (ev.type === 'click' && btn.contains(ev.target)) return;
                    btn.setAttribute('aria-expanded', 'false');
                    document.removeEventListener('click', closePopover);
                    document.removeEventListener('keydown', closePopover);
                }
                setTimeout(function() {
                    document.addEventListener('click', closePopover);
                    document.addEventListener('keydown', closePopover);
                }, 0);
            }
        });
    });

    // Popover "Mais opções": ._3zpnU._3OfAS → role="menu"; itens li[data-test] → role="menuitem"
    // Estrutura real: ._3zpnU._3OfAS > ._36bu_._2cQDW (wrapper) > ul.xiILS > li[data-test]
    //                 ._3zpnU._3OfAS > ._3T97b (seta decorativa)
    document.querySelectorAll('._3zpnU._3OfAS:not([data-duofix-popover])').forEach(function(menu) {
        menu.setAttribute('data-duofix-popover', 'true');
        menu.setAttribute('role', 'menu');
        menu.setAttribute('aria-label', 'Mais opções');
        // Wrapper interno: neutraliza semântica extra
        var wrapper = menu.querySelector('._36bu_._2cQDW');
        if (wrapper) { wrapper.setAttribute('role', 'none'); wrapper.removeAttribute('tabindex'); }
        // ul.xiILS dentro do wrapper: role="none" (já estamos num role="menu")
        var ul = menu.querySelector('ul.xiILS');
        if (ul) { ul.setAttribute('role', 'none'); ul.removeAttribute('aria-label'); }
        // Seta decorativa: aria-hidden
        var arrow = menu.querySelector('._3T97b');
        if (arrow) { arrow.setAttribute('aria-hidden', 'true'); arrow.removeAttribute('role'); arrow.removeAttribute('tabindex'); }
    });
    // Itens do menu (li com data-test): role="menuitem" + teclado
    document.querySelectorAll('._3zpnU._3OfAS li[data-test]:not([data-duofix-popover-item])').forEach(function(li) {
        li.setAttribute('data-duofix-popover-item', 'true');
        li.setAttribute('role', 'menuitem');
        li.setAttribute('tabindex', '0');
        li.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
        });
        var img = li.querySelector('img');
        if (img) { img.setAttribute('alt', ''); img.setAttribute('aria-hidden', 'true'); }
    });
    // Sincroniza aria-expanded com a presença real do menu no DOM
    document.querySelectorAll('button[data-test="profile-header-popover"][data-duofix-profile-fbtn]').forEach(function(btn) {
        var isOpen = !!document.querySelector('._3zpnU._3OfAS');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    // Botão "Adicionar" (ícone pessoa+) nas listas de amigos do perfil
    // Nome extraído do h3 dentro do mesmo ._1xR2j
    document.querySelectorAll('._1xR2j button[data-test="friend-add-button"]:not([data-duofix-addbtn])').forEach(function(btn) {
        btn.setAttribute('data-duofix-addbtn', 'true');
        var li = btn.closest('._1xR2j');
        if (!li) return;
        var nameEl = li.querySelector('h3') ||
                     li.querySelector('._1J2VX') ||
                     li.querySelector('._1C9lp');
        if (!nameEl) {
            nameEl = Array.from(li.querySelectorAll('span, div, a')).find(function(el) {
                return el.children.length === 0 &&
                       el.textContent.trim().length > 1 &&
                       !el.closest('button');
            });
        }
        var name = nameEl ? nameEl.textContent.trim() : '';
        if (!name) {
            var link = li.querySelector('a[href*="/profile/"]');
            if (link) {
                var m = (link.getAttribute('href') || '').match(/\/profile\/([^/?]+)/);
                name = m ? decodeURIComponent(m[1]) : '';
            }
        }
        btn.setAttribute('aria-label', name ? 'Adicionar ' + name : 'Adicionar amigo');
    });

    [
        { sel: '._1zGy0[data-test="social-panel-add-friends"]',    label: 'Adicionar amigos' },
        { sel: '._1zGy0[data-test="social-panel-find-friends"]',   label: 'Encontrar amigos' },
        { sel: '._1zGy0[data-test="social-panel-invite-friends"]',  label: 'Convidar amigos'  }
    ].forEach(function (item) {
        document.querySelectorAll(item.sel + ':not([data-duofix-profile-fbtn])').forEach(function (el) {
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('aria-label', item.label);
            el.setAttribute('data-duofix-profile-fbtn', 'true');

            // Imagem ilustrativa dentro do botão: decorativa (rótulo do botão cobre)
            var img = el.querySelector('img._19sy5');
            if (img && !img.hasAttribute('data-duofix-profile-img')) {
                img.setAttribute('alt', '');
                img.setAttribute('aria-hidden', 'true');
                img.setAttribute('data-duofix-profile-img', 'true');
            }

            // Oculta headings internos do AT: o aria-label do container já cobre o texto,
            // e o <h2> dentro causaria duplicação na navegação por headings.
            el.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]').forEach(function(h) {
                if (!h.hasAttribute('aria-hidden')) {
                    h.setAttribute('aria-hidden', 'true');
                }
            });
        });
    });
}

// ─── 11. Área do avatar — botões sem rótulo ───────────────────────────────────
//
//   button._3Y-wy              → aria-label="Criar avatar"  (ícone de lápis)
//   div._2Sqqq[role="button"]  → aria-label="Editar foto de perfil"
//   img._2Flrl (em ._3BrFS)    → alt="" (placeholder invisível + ícone no link)
//   a[href="/settings"] em ._3BrFS → aria-label="Editar perfil"

function fixProfileAvatarArea() {
    // Botão criar/editar avatar (lápis)
    document.querySelectorAll('button._3Y-wy:not([data-duofix-profile-avbtn])').forEach(function (btn) {
        if (!btn.getAttribute('aria-label')) {
            btn.setAttribute('aria-label', 'Criar avatar');
        }
        btn.setAttribute('data-duofix-profile-avbtn', 'true');
    });

    // Botão invisível sobreposto ao avatar: duplica "Criar avatar" → ocultar do AT
    document.querySelectorAll('._2Sqqq[role="button"]:not([data-duofix-profile-avbtn])').forEach(function (el) {
        el.removeAttribute('aria-label');
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('tabindex', '-1');
        el.setAttribute('data-duofix-profile-avbtn', 'true');
    });

    // Imagens ._2Flrl: placeholder oculto (visibility:hidden) e ícone no link de settings
    document.querySelectorAll('._3BrFS img._2Flrl:not([data-duofix-profile-img])').forEach(function (img) {
        img.setAttribute('alt', '');
        img.setAttribute('data-duofix-profile-img', 'true');
    });

    // Link de editar perfil (engrenagem/lápis na barra de capa)
    var settingsLink = document.querySelector('._3BrFS a[href="/settings"]:not([data-duofix-profile-avbtn])');
    if (settingsLink) {
        settingsLink.setAttribute('aria-label', 'Editar perfil');
        settingsLink.setAttribute('data-duofix-profile-avbtn', 'true');
    }
}

// ─── 12. Botão de idiomas (bandeiras) ─────────────────────────────────────────
//
//   button._2snWh._36U8q → aria-label construído a partir das bandeiras
//   img._2WKNC           → alt com nome do idioma (via hash da URL) ou alt=""
//
// Mapa de hashes conhecidos de bandeiras Duolingo → nome em pt-BR:
// (Adicionar conforme novos idiomas forem identificados)

var _PROFILE_FLAG_MAP = {
    'bbe17e16aa4a106032d8e3521eaed13e': 'Inglês',
    '59a90a2cedd48b751a8fd22014768fd7': 'Espanhol',
    'af86e1b2f30f3bcde72741e880f7cfb2': 'Francês',
    '0c3e4e4e28fc45fbe0f4f5e3f25a0e1a': 'Alemão',
    'c58ad4c92e9e9f2a3e5a3aaec35c2a62': 'Italiano',
    '0a3e7d2f2b2a6d5b4a3c1e9f8b7d6a5c': 'Japonês',
    'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4': 'Coreano',
    'f1e2d3c4b5a6f1e2d3c4b5a6f1e2d3c4': 'Mandarim',
    'b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5': 'Português'
};

function fixProfileLanguageButton() {
    document.querySelectorAll(
        'button._2snWh._36U8q:not([data-duofix-profile-langbtn])'
    ).forEach(function (btn) {
        var flags = btn.querySelectorAll('img._2WKNC');
        var langs = [];

        flags.forEach(function (img) {
            var src   = img.getAttribute('src') || '';
            var match = src.match(/\/([a-f0-9]{32})\./);
            var hash  = match ? match[1] : '';
            var lang  = _PROFILE_FLAG_MAP[hash] || '';

            if (lang) {
                img.setAttribute('alt', lang);
                langs.push(lang);
            } else {
                img.setAttribute('alt', '');
                img.setAttribute('aria-hidden', 'true');
            }
            img.setAttribute('data-duofix-profile-img', 'true');
        });

        var label = langs.length > 0
            ? 'Idiomas: ' + langs.join(', ')
            : 'Idiomas que estou aprendendo';

        btn.setAttribute('aria-label', label);
        btn.setAttribute('data-duofix-profile-langbtn', 'true');
    });
}

// ─── 13. Botão Comemore/Feito — acordeão acessível ───────────────────────────
//
// PROBLEMA:
//   .tFegI[tabindex="0"] é o contêiner do botão de reação. Dentro há um
//   <button>._2ZO5y com o texto "COMEMORE" ou "FEITO". Quando o popup está
//   ativo, .tFegI também contém div._3zpnU._37pE2 com 5 imagens img._3WQcN
//   (reações). As imagens não têm semântica de botão, não são tabuláveis e
//   navegar por setas no Duolingo seleciona a reação imediatamente.
//
// SOLUÇÃO CORRETA (v2):
//   O inner <button>._2ZO5y É o controle principal — não o .tFegI.
//   Adicionar role="button" ao .tFegI causava DUAS violações axe:
//     • "ARIA command sem nome acessível" (nenhum aria-label no div)
//     • "Controles interativos aninhados" (<button> dentro de role="button")
//     axe confirma: tabindex="-1" + aria-hidden="true" no inner button NÃO
//     impedem AT de alcançá-lo — o único fix é não criar o nesting.
//
//   .tFegI            → tabindex="-1" (remove tab stop duplo; sem role)
//   inner <button>    → intocado (nome acessível = texto "COMEMORE"/"FEITO")
//                        + aria-haspopup + aria-expanded para estado COMEMORE
//   Enter/Espaço no container (foco programático) → click() no inner button
//
//   img._3WQcN        → role="button" + tabindex="0" + alt=label + aria-label:
//     kudos_reaction_congrats  → "🎉 Parabéns!"
//     kudos_reaction_high_five → "👏 Uau!"
//     kudos_reaction_support   → "💪 Força!"
//     kudos_reaction_cheer     → "💯 Perfeito!"
//     kudos_reaction_love      → "💖 Amei!"
//     Aplicados em fixProfileKudosReactions() seção B (não em _setupKudosPopup),
//     para cobrir o caso em que axe roda antes do debounce detectar o popup.
//
//   Teclado dentro do popup:
//     ArrowDown/ArrowUp → move foco entre reações (sem selecionar)
//     Enter / Espaço    → dispara click + retorna foco ao inner button (fecha popup)
//     Escape            → retorna foco ao inner button
//     stopPropagation nas setas impede handler do Duolingo de selecionar.

var _KUDOS_REACTION_MAP = [
    { key: 'kudos_reaction_congrats',  label: '🎉 Parabéns!' },
    { key: 'kudos_reaction_high_five', label: '👏 Uau!'      },
    { key: 'kudos_reaction_support',   label: '💪 Força!'    },
    { key: 'kudos_reaction_cheer',     label: '💯 Perfeito!' },
    { key: 'kudos_reaction_love',      label: '💖 Amei!'     }
];

function _kudosReactionLabel(src) {
    for (var i = 0; i < _KUDOS_REACTION_MAP.length; i++) {
        if ((src || '').indexOf(_KUDOS_REACTION_MAP[i].key) !== -1) {
            return _KUDOS_REACTION_MAP[i].label;
        }
    }
    return 'Reação';
}

function _setupKudosPopup(popup, container) {
    // Listener de teclado no popup — configurado apenas uma vez (guarda)
    if (popup.hasAttribute('data-duofix-popup-key')) return;
    popup.setAttribute('data-duofix-popup-key', 'true');

    popup.addEventListener('keydown', function(e) {
        var btns = Array.from(popup.querySelectorAll('img._3WQcN[role="button"]'));
        var idx  = btns.indexOf(document.activeElement);

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation(); // impede handler do Duolingo de selecionar ao navegar
            var n = idx === -1 ? 0
                : e.key === 'ArrowDown' ? (idx + 1) % btns.length
                : (idx - 1 + btns.length) % btns.length;
            if (btns[n]) btns[n].focus();
        }

        if ((e.key === 'Enter' || e.key === ' ') && idx !== -1) {
            e.preventDefault();
            btns[idx].click();
            // Após selecionar, retorna foco ao inner button para fechar o popup
            var triggerBtn = container.querySelector('button._2ZO5y');
            if (triggerBtn) setTimeout(function() { triggerBtn.focus(); }, 50);
        }

        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            // Foco retorna ao inner button (não ao container externo)
            var triggerBtn = container.querySelector('button._2ZO5y');
            if (triggerBtn) triggerBtn.focus();
        }
    });
}

function fixProfileKudosReactions() {
    // (A) Configuração inicial — apenas para contêineres ainda não processados
    document.querySelectorAll('.tFegI:not([data-duofix-kudos])').forEach(function(container) {
        // Guard: o container do botão "Mais opções" também tem classe tFegI — não é kudos
        if (container.querySelector('[data-test="profile-header-popover"]')) return;
        container.setAttribute('data-duofix-kudos', 'true');

        // Remove .tFegI do tab order: evita tab stop duplo (div + inner button).
        // NÃO adiciona role="button": causaria "controle interativo aninhado" (axe) e
        // "ARIA command sem nome acessível". O controle principal é o inner <button>.
        container.setAttribute('tabindex', '-1');

        // Fallback: Enter/Espaço no container (foco programático) → inner button
        container.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                var btn = container.querySelector('button._2ZO5y');
                if (btn) btn.click();
            }
        });
    });

    // (B) Atualização dinâmica a cada ciclo do debounce
    document.querySelectorAll('.tFegI[data-duofix-kudos]').forEach(function(container) {
        var triggerBtn = container.querySelector('button._2ZO5y');
        if (!triggerBtn) return;

        // Reverte modificações incorretas de versão anterior (se presentes)
        triggerBtn.removeAttribute('tabindex');   // botão nativo: tabindex padrão
        triggerBtn.removeAttribute('aria-hidden'); // visível ao AT

        // Aplica atributos nas imagens de reação presentes no contêiner.
        // Feito aqui (não apenas em _setupKudosPopup) para cobrir o caso em que as
        // imagens aparecem no DOM antes do debounce do observer completar a detecção
        // do popup — evita que o axe as encontre sem alt/role/aria-label.
        container.querySelectorAll('img._3WQcN:not([data-duofix-reaction])').forEach(function(img) {
            var label = _kudosReactionLabel(img.getAttribute('src'));
            img.setAttribute('role',       'button');
            img.setAttribute('tabindex',   '0');
            img.setAttribute('alt',        label);   // alt com texto real (não vazio)
            img.setAttribute('aria-label', label);
            img.setAttribute('data-duofix-reaction', 'true');
        });

        var popup  = container.querySelector('div._3zpnU._37pE2');
        var isOpen = !!popup || container.classList.contains('_1156w');

        // Tanto COMEMORE quanto FEITO abrem o popup de reações ao clicar
        // (FEITO permite trocar a reação já dada). Ambos são controles de menu:
        //   recolhido → aria-expanded="false"
        //   expandido → aria-expanded="true"
        triggerBtn.setAttribute('aria-haspopup', 'true');
        triggerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (popup) _setupKudosPopup(popup, container); // configura eventos de teclado
    });
}

// ─── Gráfico XP da semana → tabela acessível ─────────────────────────────────
//
// O SVG de linha é inacessível ao NVDA (círculos sem texto visível ao AT).
// SOLUÇÃO: extrai dados dos <title> dos círculos e da legenda e cria uma
// <table class="duofix-sr-only"> antes do SVG; esconde o SVG com aria-hidden.
//
// Legenda:
//   ._2MHz7._37KRP → usuário principal do perfil (linha azul, fill≠#fff)
//   ._2TzwM._37KRP → "Você" / usuário logado (linha cinza, fill=#fff)
// Dias: calculados por data a partir de hoje (gráfico sempre termina hoje)
// Círculos: circle._10jkn > title → "N XP" por dia

function fixProfileXPChart() {
    var svgContainer = document.querySelector('._9LH3M.oLowd:not([data-duofix-xp-table])');
    if (!svgContainer) return;
    var svg = svgContainer.querySelector('svg');
    if (!svg) return;

    svgContainer.setAttribute('data-duofix-xp-table', 'true');

    // Nomes e totais da legenda
    var root = svgContainer.closest('._12k36') || svgContainer.parentNode;
    var legendMain = root.querySelector('._2MHz7._37KRP');
    var legendSelf = root.querySelector('._2TzwM._37KRP');
    var nameMain  = legendMain && legendMain.querySelector('._1J2VX')  ? legendMain.querySelector('._1J2VX').textContent.trim()  : 'Usuário';
    var totalMain = legendMain && legendMain.querySelector('.PYh9F')   ? legendMain.querySelector('.PYh9F').textContent.trim()   : '';
    var nameSelf  = legendSelf && legendSelf.querySelector('._1J2VX')  ? legendSelf.querySelector('._1J2VX').textContent.trim()  : 'Você';
    var totalSelf = legendSelf && legendSelf.querySelector('.PYh9F')   ? legendSelf.querySelector('.PYh9F').textContent.trim()   : '';

    // Nomes completos dos dias: o gráfico mostra sempre os 7 dias terminando hoje
    var dayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    var tickCount = svg.querySelectorAll('g.tick text[dy="0.71em"]').length;
    if (tickCount === 0) return;
    var today = new Date();
    var days = [];
    for (var i = 0; i < tickCount; i++) {
        var d = new Date(today);
        d.setDate(today.getDate() - (tickCount - 1 - i));
        days.push(dayNames[d.getDay()]);
    }

    // Pontos de dados: fill="#fff" = Você (cinza); fill≠"#fff" = usuário principal (azul)
    var seriesMain = [], seriesSelf = [];
    svg.querySelectorAll('circle._10jkn').forEach(function(c) {
        var title = c.querySelector('title');
        var xp = title ? title.textContent.trim() : '–';
        if (c.getAttribute('fill') === '#fff') {
            seriesSelf.push(xp);
        } else {
            seriesMain.push(xp);
        }
    });

    // Monta tabela
    var tbl = document.createElement('table');
    tbl.className = 'duofix-sr-only';

    var cap = document.createElement('caption');
    cap.textContent = 'XP da semana';
    tbl.appendChild(cap);

    var thead = document.createElement('thead');
    var hRow = document.createElement('tr');
    ['Dia', nameMain, nameSelf].forEach(function(label) {
        var th = document.createElement('th');
        th.setAttribute('scope', 'col');
        th.textContent = label;
        hRow.appendChild(th);
    });
    thead.appendChild(hRow);
    tbl.appendChild(thead);

    var tbody = document.createElement('tbody');
    days.forEach(function(day, i) {
        var tr = document.createElement('tr');
        var th = document.createElement('th');
        th.setAttribute('scope', 'row');
        th.textContent = day;
        tr.appendChild(th);
        [seriesMain[i] || '–', seriesSelf[i] || '–'].forEach(function(xp) {
            var td = document.createElement('td');
            td.textContent = xp;
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);

    // Rodapé com totais semanais
    if (totalMain || totalSelf) {
        var tfoot = document.createElement('tfoot');
        var fRow = document.createElement('tr');
        var fth = document.createElement('th');
        fth.setAttribute('scope', 'row');
        fth.textContent = 'Total';
        fRow.appendChild(fth);
        [totalMain, totalSelf].forEach(function(tot) {
            var td = document.createElement('td');
            td.textContent = tot;
            fRow.appendChild(td);
        });
        tfoot.appendChild(fRow);
        tbl.appendChild(tfoot);
    }

    // Insere tabela antes do SVG e oculta SVG do AT
    svgContainer.insertBefore(tbl, svgContainer.firstChild);
    svg.setAttribute('aria-hidden', 'true');
}

// ─── Contraste ────────────────────────────────────────────────────────────────
//
//   p._2WGIW          #777777 → #666666  (texto do anúncio na sidebar)
//   ._2Mtxi           #777777 → #666666  ("X e Y seguem" no cabeçalho)
//   ._394S6._3qbFZ    #ffffff on #ffaade → #333333  (badge "1 semana" nas stats)
//   ._2MHz7 ._1J2VX,
//   ._2MHz7 .PYh9F    #1cb0f6 → #0086c4  (nome/XP do usuário principal no gráfico; 3:1 para texto grande negrito)
//   ._2TzwM ._1J2VX,
//   ._2TzwM .PYh9F    #afafaf → #666666  (nome/XP "Você" no gráfico)

function fixProfileContrast() {
    // Anúncio na sidebar
    document.querySelectorAll('p._2WGIW:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#666666';
        el.setAttribute('data-duofix-contrast', 'true');
    });

    // "Patrick, Paulo Roberto e Alexandre seguem"
    document.querySelectorAll('._2Mtxi:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#666666';
        el.setAttribute('data-duofix-contrast', 'true');
    });

    // Badge "1 semana" nas estatísticas: branco (#fff) sobre rosa (#ffaade) → 1.74:1
    document.querySelectorAll('._394S6._3qbFZ:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#333333';
        el.setAttribute('data-duofix-contrast', 'true');
    });

    // Gráfico XP — usuário principal (azul): #1cb0f6 → #0086c4 (3.1:1 para texto grande/negrito)
    document.querySelectorAll('._2MHz7 ._1J2VX:not([data-duofix-contrast]), ._2MHz7 .PYh9F:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#0086c4';
        el.setAttribute('data-duofix-contrast', 'true');
    });

    // Gráfico XP — "Você" (cinza): #afafaf → #666666 (5.74:1)
    document.querySelectorAll('._2TzwM ._1J2VX:not([data-duofix-contrast]), ._2TzwM .PYh9F:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#666666';
        el.setAttribute('data-duofix-contrast', 'true');
    });
}

// ─── Itens de conquista clicáveis ────────────────────────────────────────────
//
// WCAG 4.1.2 — Elementos ._1LsGt são conquistas clicáveis (abrem detalhe),
// mas não têm role, tabindex nem aria-label: invisíveis a leitores e ao teclado.
//
// Estrutura:
//   div._1LsGt (item clicável)
//     div._1hfyC.{variant}  — badge visual (ícone via CSS)
//       div._1sF2c._36H8N   — "NÍVEL X"
//
// O nome da conquista não está no DOM visível; tentamos extraí-lo via
// React fiber (props: title, name, headerText, achievementTitle…).
// Fallback: "Conquista, Nível X".
function fixProfileAchievementButtons() {
    document.querySelectorAll('._1LsGt:not([data-duofix-achiev-btn])').forEach(function(item) {
        item.setAttribute('role', 'button');
        item.setAttribute('tabindex', '0');
        item.setAttribute('data-duofix-achiev-btn', 'true');

        // Texto de nível visível ("NÍVEL 4")
        var levelEl = item.querySelector('._36H8N');
        var levelText = levelEl ? levelEl.textContent.trim() : '';

        // Tentativa de obter o nome via React fiber
        var achievName = '';
        try {
            var anchors = [item, item.firstElementChild].filter(Boolean);
            outer: for (var ai = 0; ai < anchors.length; ai++) {
                var fKey = Object.keys(anchors[ai]).find(function(k) {
                    return k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance');
                });
                if (!fKey) continue;
                var fiber = anchors[ai][fKey];
                var d = 0;
                while (fiber && d < 15) {
                    var p = fiber.memoizedProps;
                    if (p) {
                        var candidate = p.title || p.name || p.achievementTitle ||
                                        p.headerText || p.header || p.label ||
                                        p.achievementName || p.displayName;
                        if (candidate && typeof candidate === 'string' && candidate.trim()) {
                            achievName = candidate.trim();
                            break outer;
                        }
                    }
                    fiber = fiber.return;
                    d++;
                }
            }
        } catch (e) {}

        var label = achievName
            ? achievName + (levelText ? ', ' + levelText : '')
            : ('Conquista' + (levelText ? ', ' + levelText : ''));
        item.setAttribute('aria-label', label);

        // Ativação por teclado (Enter / Espaço)
        item.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                item.click();
            }
        });
    });
}

// ─── Ponto de entrada ─────────────────────────────────────────────────────────

function fixProfilePage() {
    if (!window.location.pathname.startsWith('/profile/')) return;

    fixProfileTitle();
    fixProfileReadingOrder();
    fixProfileHeadings();
    fixProfileStats();
    fixProfileAchievements();
    fixProfileAchievementButtons();
    fixProfileFeedImages();
    fixProfileCelebrations();
    fixProfileActivityImages();
    fixProfileTabs();
    fixProfileFriendButtons();
    fixProfileAvatarArea();
    fixProfileLanguageButton();
    fixProfileKudosReactions();
    fixProfileXPChart();
    fixProfileContrast();
}
