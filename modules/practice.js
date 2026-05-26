// =============================================================================
// Duolingo A11y - modules/practice.js
// PÁGINA DE PRATICAR (/practice-hub): corrige hierarquia e ordem de leitura
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   A página /practice-hub do Duolingo permite praticar fala, escuta e revisar
//   erros, palavras e histórias. O problema: os títulos das seções usam
//   elementos <div> e <h4> em vez das tags semânticas corretas, e a ordem dos
//   elementos no DOM coloca a barra lateral antes do conteúdo principal,
//   prejudicando a navegação por leitor de tela.
//
// CONCEITO: Hierarquia de títulos (headings)
//   Títulos em HTML vão de <h1> (mais importante) a <h6> (menos importante).
//   Leitores de tela usam essa hierarquia como índice para navegar rapidamente
//   entre seções, como um sumário de livro.
//
//   Estrutura correta para esta página:
//     h1 → Logo "Duolingo" (injetado por fixLogoHeading em global.js)
//     h2 → "Revisão de hoje" (seção principal)
//     h3 → "Relembre a unidade", "Conversação", "Suas coleções"
//
// CONCEITO: Ordem de leitura no DOM
//   Leitores de tela seguem a ordem dos nós no HTML, não a posição visual
//   criada por CSS. Se a barra lateral vier antes do conteúdo no DOM, ela
//   será lida primeiro — o que não corresponde à ordem visual da tela.
//
// CONCEITO: WCAG 1.3.1 — "Informação e Relacionamentos"
//   Estrutura visual deve ser transmitida de forma semântica no HTML.
//
// CONCEITO: WCAG 1.3.2 — "Sequência com Significado"
//   A ordem de leitura do conteúdo deve fazer sentido.
//
// CONCEITO: WCAG 2.4.2 — "Página com Título"
//   Cada página deve ter um título descritivo no <title> do documento.
//
// =============================================================================

// ─── fixPracticeHubCards ─────────────────────────────────────────────────────
// WCAG 1.3.1, 4.1.2, 1.1.1 — Corrige rótulos e imagens dos botões de coleção.
//
// Problema 1 (NVDA): os spans .RgiqJ (título) e ._1K4cg (descrição) ficam juntos
//   no DOM sem separador semântico — NVDA lê "FalaMelhore a sua fala com essas
//   frases." sem pausa. O aria-label injetado usa ": " como separador:
//   "Fala: Melhore a sua fala com essas frases."
//
// Problema 2: badge ._2TZCt ("5" no card Erros) é anunciado sem contexto;
//   como o botão já tem aria-label completo, o badge recebe aria-hidden.
//
// Problema 3: ícones ._3Ym-n sem alt — decorativos dado o aria-label do botão.
function fixPracticeHubCards() {
    document.querySelectorAll('[data-test="practice-hub-collection-button"]:not([data-duofix-ph-card])').forEach(function(btn) {
        var titleEl = btn.querySelector('.RgiqJ');
        var descEl = btn.querySelector('._1K4cg');
        if (titleEl && descEl) {
            btn.setAttribute('aria-label', titleEl.textContent.trim() + ': ' + descEl.textContent.trim());
        }
        btn.setAttribute('data-duofix-ph-card', 'true');
        // Badge numérico (ex: "5"): oculto — já excluído do aria-label do botão
        var badge = btn.querySelector('._2TZCt');
        if (badge && !badge.hasAttribute('aria-hidden')) {
            badge.setAttribute('aria-hidden', 'true');
        }
        // Ícone decorativo: redundante com aria-label do botão
        var icon = btn.querySelector('._3Ym-n');
        if (icon && !icon.hasAttribute('alt')) {
            icon.setAttribute('alt', '');
            icon.setAttribute('role', 'presentation');
        }
        // Marca o container pai para empilhamento vertical (WCAG 1.3.2):
        // os botões podem ser renderizados lado a lado (flex/grid), fazendo
        // o NVDA ler vários cards de uma vez. data-duofix-ph-container + CSS
        // garante flex-direction: column, lendo cada card em seta separada.
        var container = btn.parentElement;
        if (container && !container.hasAttribute('data-duofix-ph-container')) {
            container.setAttribute('data-duofix-ph-container', 'true');
        }
    });
}

// ─── fixPracticeHubStoriesTab ───────────────────────────────────────────────
// WCAG 4.1.2 — O link "Praticar" interno (a.TU2J0) repete o item já presente
// no menu principal. Oculto do leitor de tela e do teclado para evitar
// duplicação; mantém visibilidade visual para usuários com mouse.
// Corrige também: img._3qSXA sem alt (WCAG 1.1.1).
function fixPracticeHubStoriesTab() {
    document.querySelectorAll('a.TU2J0:not([data-duofix-ph-tab])').forEach(function (link) {
        link.setAttribute('aria-hidden', 'true');
        link.setAttribute('tabindex', '-1');
        // Contraste: #afafaf (2.19:1) → #595959 (7.27:1)
        link.style.color = '#595959';
        link.setAttribute('data-duofix-ph-tab', 'true');
        var img = link.querySelector('img._3qSXA');
        if (img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
        }
    });
}

// ─── fixPracticeHubFeaturedStory ─────────────────────────────────────────────
// WCAG 1.3.1, 1.1.1, 1.4.3 — Semântica e contraste da história em destaque.
//   - h1._3qP67: h1 nativo, mas h1 é reservado ao logo Duolingo;
//     role="heading" aria-level="2" reclassifica sem substituir o elemento React.
//   - hr._3oXWS: separador visual sem conteúdo semântico → aria-hidden.
//   - img._2-ugK: ilustração da história → aria-hidden (título já nomeia).
//   - ._1ao-A._2H4Az: #777777 em #fff → 4.47:1 (falha); #767676 → 4.54:1 ✓
function fixPracticeHubFeaturedStory() {
    // Raiz /practice-hub e /practice-hub/stories: título deve ser h2 (h1 = logo).
    // Em /practice-hub/mistakes, o h1 nativo é rebaixado para h2 em fixPracticeHubMistakes.
    var path = window.location.pathname;
    if (path !== '/practice-hub' && !path.startsWith('/practice-hub/stories')) return;
    // Substituição real por <h2>: mais confiável que aria-level no NVDA,
    // que pode ignorar o override de nível em elementos <h1> nativos.
    document.querySelectorAll('._3qP67.O6MuF._108HH:not([data-duofix-ph-story-h2])').forEach(function (el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        Array.from(el.childNodes).forEach(function(n) { h2.appendChild(n.cloneNode(true)); });
        h2.setAttribute('data-duofix-ph-story-h2', 'true');
        el.parentNode.replaceChild(h2, el);
    });
    document.querySelectorAll('hr._3oXWS:not([data-duofix])').forEach(function (el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });
    document.querySelectorAll('img._2-ugK:not([data-duofix])').forEach(function (el) {
        el.setAttribute('alt', '');
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });
    document.querySelectorAll('._1ao-A._2H4Az:not([data-duofix-ph-desc])').forEach(function (el) {
        el.style.color = '#767676';
        el.setAttribute('data-duofix-ph-desc', 'true');
    });
}

// ─── fixPracticeHubLibrarySection ────────────────────────────────────────────
// WCAG 1.3.1 — "Sua biblioteca": div._2CgTh sem papel semântico.
// A h2 da página é a história em destaque → esta seção é subordinada → h3.
// Substitui o <div> por <h3> real: role="heading" em div não é anunciado pelo NVDA.
function fixPracticeHubLibrarySection() {
    document.querySelectorAll('._2CgTh:not([data-duofix-ph-h3lib])').forEach(function (el) {
        var h3 = document.createElement('h3');
        h3.className = el.className;
        h3.textContent = el.textContent;
        h3.setAttribute('data-duofix-ph-h3lib', 'true');
        el.parentNode.replaceChild(h3, el);
    });
}

// ─── fixPracticeHubStoryCards ─────────────────────────────────────────────────
// WCAG 1.3.1, 4.1.2, 1.1.1 — Cards de histórias na biblioteca.
//
// Problema — div.HPdUG[role="button"] contém button._1uX8J focusável:
//   • "Interactive controls must not be nested" (axe).
//   • button._1uX8J tem apenas img sem alt → sem nome acessível.
//   • O título da história (._3tq-8) está no DOM mas não é vinculado ao botão.
//
// Solução — padrão accordion:
//   • div.HPdUG: aria-label = título da história + aria-expanded.
//   • button._1uX8J: aria-hidden + tabindex="-1" (remove de AT e foco).
//   • img._30Xba: alt="" + aria-hidden (decorativa).
//   • ._3tq-8 (título visual): aria-hidden (já exposto em aria-label).
//   • Listener de clique atualiza aria-expanded após React re-renderizar.
function fixPracticeHubStoryCards() {
    var library = document.querySelector('._14kXl:not([data-duofix-ph-library])');
    if (!library) return;
    library.setAttribute('data-duofix-ph-library', 'true');
    library.querySelectorAll('._2tGkM').forEach(function (card) {
        var btn = card.querySelector('.HPdUG');
        if (!btn || btn.hasAttribute('data-duofix-ph-card-btn')) return;

        var titleEl = btn.querySelector('._3tq-8');
        var title = titleEl ? titleEl.textContent.trim() : '';

        // Corrige controles interativos aninhados (axe: interactive controls must not be nested).
        // Solução: o button._1uX8J interno é o único elemento interativo.
        // O outer div.HPdUG perde role/tabindex e os atributos AT vão para o button.
        var innerBtn = btn.querySelector('button._1uX8J');
        if (innerBtn) {
            // Remove acessibilidade anterior (caso já tenha sido processado pela abordagem antiga)
            innerBtn.removeAttribute('aria-hidden');
            innerBtn.removeAttribute('tabindex');
            if (title) innerBtn.setAttribute('aria-label', title);
            innerBtn.setAttribute('aria-expanded', card.querySelector('.eT0FC') ? 'true' : 'false');
        } else {
            // Fallback: sem button interno, mantém aria-label no outer
            if (title) btn.setAttribute('aria-label', title);
            btn.setAttribute('aria-expanded', card.querySelector('.eT0FC') ? 'true' : 'false');
        }

        // Outer div: remove do AT e do tab order (apenas container visual)
        btn.removeAttribute('role');
        btn.removeAttribute('tabindex');
        btn.removeAttribute('aria-label');
        btn.removeAttribute('aria-expanded');

        // Imagem da capa: decorativa
        var coverImg = btn.querySelector('img._30Xba');
        if (coverImg) {
            coverImg.setAttribute('alt', '');
            coverImg.setAttribute('aria-hidden', 'true');
        }

        // Título textual: oculto — já exposto pelo aria-label do button
        if (titleEl) titleEl.setAttribute('aria-hidden', 'true');

        // Atualiza aria-expanded no button interno após React processar o clique
        btn.addEventListener('click', function () {
            setTimeout(function () {
                library.querySelectorAll('._2tGkM').forEach(function (c) {
                    var outerDiv = c.querySelector('.HPdUG[data-duofix-ph-card-btn]');
                    if (!outerDiv) return;
                    var ib = outerDiv.querySelector('button._1uX8J');
                    var expanded = c.querySelector('.eT0FC') ? 'true' : 'false';
                    if (ib) ib.setAttribute('aria-expanded', expanded);
                    else outerDiv.setAttribute('aria-expanded', expanded);
                });
            }, 150);
        });
        btn.setAttribute('data-duofix-ph-card-btn', 'true');
    });
}

// ─── fixPracticeHubMistakes ────────────────────────────────────────────────────────────
// WCAG 1.3.1, 1.1.1, 1.4.3 — Página /practice-hub/mistakes.
//   - ._3qP67.O6MuF._108HH: h1 nativo ("Revise os seus erros recentes") → h2 real.
//     (h1 é reservado ao logo injetado por fixLogoHeading; DOM replacement porque
//      NVDA ignora aria-level em elementos <h1> nativos.)
//   - hr._3oXWS: separador visual decorativo → aria-hidden.
//   - ._348b_ "N erros": h2 semântico → papel h3 (hierarquia: h2 página → h3 seção).
//   - ._1sREz (instrução do exercício, ex: "Traduza esta frase:"): div sem papel
//     → h4 + cor inline #767676 (4.54:1 ✓) + img._2cbhF decorativa → aria-hidden.
function fixPracticeHubMistakes() {
    if (!window.location.pathname.startsWith('/practice-hub/mistakes')) return;

    // Título da página: h1 nativo → <h2> real (NVDA não honra aria-level em <h1>)
    document.querySelectorAll('._3qP67.O6MuF._108HH:not([data-duofix-ph-mistakes-h2])').forEach(function (el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        Array.from(el.childNodes).forEach(function(n) { h2.appendChild(n.cloneNode(true)); });
        h2.setAttribute('data-duofix-ph-mistakes-h2', 'true');
        el.parentNode.replaceChild(h2, el);
    });

    document.querySelectorAll('hr._3oXWS:not([data-duofix])').forEach(function (el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });

    document.querySelectorAll('._348b_:not([data-duofix-ph-err-h3])').forEach(function (el) {
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', '3');
        el.setAttribute('data-duofix-ph-err-h3', 'true');
    });

    document.querySelectorAll('._1sREz:not([data-duofix-ph-err-h4])').forEach(function (el) {
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', '4');
        el.style.color = '#767676';
        el.setAttribute('data-duofix-ph-err-h4', 'true');
        var img = el.querySelector('img._2cbhF');
        if (img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
        }
    });

    // Ilustração decorativa ._2-ugK (capa da seção de erros) → alt vazio
    document.querySelectorAll('img._2-ugK:not([data-duofix])').forEach(function (img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });
}

// ─── fixPracticeHubWords ───────────────────────────────────────────────────────
// WCAG 1.3.1, 1.1.1, 1.4.3, 4.1.2, 2.4.3 — Página /practice-hub/words.
//   - h1._3qP67: título da página → rebaixar para h2 (h1 reservado ao logo).
//   - hr._3oXWS: separador decorativo → aria-hidden.
//   - h2._2V_FI "N palavras": contagem → h3.
//   - h3 em li._2g-qq: nome de cada palavra → h4.
//   - ._33q67._2bftX: botão de ordenação vazio → aria-label.
//   - ._3xxe1 "Mais recentes": #afafaf (2.19:1) → inline #595959 (7:1 ✓).
//   - img._2-ugK: ilustração decorativa → aria-hidden.
//   - li._2NNqw._2g-qq[role="button"]: role inválido em <li> → remove role,
//     adiciona tabindex + tecla Enter/Espaço + img decorativa aria-hidden.
//   - .m2Q7T .AeY9P p: traduções #777777 (4.47:1) → inline #767676 (4.54:1 ✓).
//   - Clique em "Ver mais": foco no botão de áudio da 1ª palavra nova.
function fixPracticeHubWords() {
    if (!window.location.pathname.startsWith('/practice-hub/words')) return;

    // ── 1. Título da página: h1 nativo → papel h2 ────────────────────────────
    document.querySelectorAll('._3qP67.O6MuF._108HH:not([data-duofix-words-h2])').forEach(function (el) {
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', '2');
        el.setAttribute('data-duofix-words-h2', 'true');
    });

    // ── 2. Separador decorativo → aria-hidden ────────────────────────────────
    document.querySelectorAll('hr._3oXWS:not([data-duofix])').forEach(function (el) {
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('data-duofix', 'true');
    });

    // ── 3. Contagem "N palavras": h2 nativo → papel h3 ───────────────────────
    document.querySelectorAll('._2V_FI:not([data-duofix-words-h3])').forEach(function (el) {
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', '3');
        el.setAttribute('data-duofix-words-h3', 'true');
    });

    // ── 4. Nome de cada palavra: h3 nativo → papel h4 ────────────────────────
    document.querySelectorAll('._2g-qq:not(._2NNqw) h3:not([data-duofix-words-h4])').forEach(function (el) {
        el.setAttribute('role', 'heading');
        el.setAttribute('aria-level', '4');
        el.setAttribute('data-duofix-words-h4', 'true');
    });

    // ── 4b. Botão de áudio: rótulo inclui o nome da palavra ─────────────────
    document.querySelectorAll('li._2g-qq:not(._2NNqw) .AeY9P').forEach(function (row) {
        var btn = row.querySelector('button:not([data-duofix-words-audio])');
        if (!btn) return;
        var wordEl = row.querySelector('h3[data-duofix-words-h4]');
        if (!wordEl) return;
        var word = wordEl.textContent.trim();
        if (word) {
            btn.setAttribute('aria-label', 'Reproduzir áudio: ' + word);
            btn.setAttribute('data-duofix-words-audio', 'true');
        }
    });

    // ── 5. Botão de ordenação: rótulo acessível ───────────────────────────────
    document.querySelectorAll('._33q67._2bftX:not([data-duofix])').forEach(function (btn) {
        btn.setAttribute('aria-label', 'Ordenar palavras');
        btn.setAttribute('data-duofix', 'true');
    });

    // ── 6. "Mais recentes": contraste #afafaf → #595959 ──────────────────────
    document.querySelectorAll('._3xxe1:not([data-duofix-words-contrast])').forEach(function (el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-words-contrast', 'true');
    });

    // ── 7. Imagem decorativa ._2-ugK → aria-hidden ───────────────────────────
    document.querySelectorAll('img._2-ugK:not([data-duofix])').forEach(function (img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });

    // ── 8. Traduções: contraste #777777 → #767676 (4.54:1 ✓) ─────────────────
    document.querySelectorAll('._2g-qq .m2Q7T .AeY9P p:not([data-duofix-words-p])').forEach(function (el) {
        el.style.color = '#767676';
        el.setAttribute('data-duofix-words-p', 'true');
    });

    // ── 9. "Ver mais": garante role="button" + img + foco ────────────────────
    document.querySelectorAll('li._2NNqw._2g-qq:not([data-duofix-words-more])').forEach(function (li) {
        // O Duolingo renderiza este <li> com role="button" (às vezes sem).
        // Garantimos explicitamente role="button" e tabindex para que o leitor
        // anuncie "Ver mais, botão" e o usuário possa ativá-lo por teclado.
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');
        li.setAttribute('data-duofix-words-more', 'true');

        // Ícone decorativo dentro do "Ver mais"
        var img = li.querySelector('img');
        if (img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
        }

        // Teclado: Enter e Espaço disparam o clique nativo do React
        li.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                li.click();
            }
        });

        // Foco: ao carregar novas palavras, move foco para o botão de áudio
        // da primeira palavra recém-inserida.
        li.addEventListener('click', function () {
            var list = li.closest('ul._4JTMa');
            if (!list) return;
            var beforeCount = list.querySelectorAll('li._2g-qq:not(._2NNqw)').length;
            var obs = new MutationObserver(function () {
                var items = list.querySelectorAll('li._2g-qq:not(._2NNqw)');
                if (items.length > beforeCount) {
                    obs.disconnect();
                    var newCount = items.length - beforeCount;
                    var liveRegion = document.getElementById('duofix-live');
                    if (liveRegion) {
                        liveRegion.textContent = newCount + ' ' + (newCount === 1 ? 'palavra carregada' : 'palavras carregadas');
                        setTimeout(function () { liveRegion.textContent = ''; }, 3000);
                    }
                    var firstNew = items[beforeCount];
                    if (firstNew) {
                        var audioBtn = firstNew.querySelector('button');
                        if (audioBtn) {
                            audioBtn.focus();
                        } else {
                            firstNew.setAttribute('tabindex', '-1');
                            firstNew.focus();
                        }
                    }
                }
            });
            obs.observe(list, { childList: true, subtree: false });
        });
    });
}

// ─── fixPracticeHub ──────────────────────────────────────────────────────────
// Corrige acessibilidade da tela Praticar (/practice-hub).
function fixPracticeHub() {
    // WCAG 1.3.1, 2.4.2, 1.3.2 — Tela de prática com três seções principais.
    //
    // Correções:
    //   1. Título da aba: "Duolingo: Praticar" (feito em fixLessonTitle)
    //   2. "Revisão de hoje" (div._3ik82) → h2
    //   3. "Relembre a unidade" (h4.ydKok) → h3
    //   4. "Conversação" e "Suas coleções" (div._11GK6) → h3
    //   5. Ordem de leitura: move coluna principal antes da barra lateral
    //      (mesmo padrão de fixHomeReadingOrder para o DOM do practice-hub)
    if (!window.location.pathname.startsWith('/practice-hub')) return;

    // ── 2. "Revisão de hoje" → h2 ────────────────────────────────────────────
    document.querySelectorAll('._3ik82.O6MuF._108HH:not([data-duofix-ph-h2])').forEach(function(el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        h2.textContent = el.textContent;
        h2.setAttribute('data-duofix-ph-h2', 'true');
        el.parentNode.replaceChild(h2, el);
    });

    // ── 3. "Relembre a unidade" h4 → h3 ────────────────────────────────────
    document.querySelectorAll('h4.ydKok:not([data-duofix-ph-h3])').forEach(function(el) {
        var h3 = document.createElement('h3');
        h3.className = el.className;
        h3.textContent = el.textContent;
        h3.setAttribute('data-duofix-ph-h3', 'true');
        el.parentNode.replaceChild(h3, el);
    });

    // ── 4. "Conversação" e "Suas coleções" (div._11GK6) → h3 ────────────────
    document.querySelectorAll('._11GK6.O6MuF._108HH:not([data-duofix-ph-h3])').forEach(function(el) {
        var h3 = document.createElement('h3');
        h3.className = el.className;
        h3.textContent = el.textContent;
        h3.setAttribute('data-duofix-ph-h3', 'true');
        el.parentNode.replaceChild(h3, el);
    });

    // ── 5. Ordem de leitura: coluna principal antes da barra lateral ─────────
    // No DOM original: ._2SBm1 (barra direita) vem antes de ._2HEhk (conteúdo).
    // Após mover ._2HEhk para o início, o CSS flex (data-duofix-practice-hub)
    // preserva o layout visual: conteúdo no centro, barra à direita.
    var wl71d = document.querySelector('.wl71D:not([data-test])');
    if (!wl71d) wl71d = document.querySelector('.wl71D');
    if (wl71d) {
        wl71d.setAttribute('data-duofix-practice-hub', 'true');
        var sidebar = wl71d.querySelector(':scope > ._2SBm1');
        var mainCol = wl71d.querySelector(':scope > ._2HEhk');
        if (sidebar && mainCol &&
            (sidebar.compareDocumentPosition(mainCol) & Node.DOCUMENT_POSITION_FOLLOWING)) {
            wl71d.insertBefore(mainCol, sidebar);
        }
    }

    // ── 6. Rótulos e imagens dos botões de coleção ───────────────────────────
    fixPracticeHubCards();

    // ── 7. Imagem decorativa "Relembre a unidade" ─────────────────────────────
    // WCAG 1.1.1 — ._2lx0q._219j- é ilustração decorativa; contexto no texto.
    document.querySelectorAll('._2lx0q._219j-:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('role', 'presentation');
        img.setAttribute('data-duofix', 'true');
    });

    // ── 8. Tab "Praticar" interna: redundante com o menu principal ────────────
    fixPracticeHubStoriesTab();

    // ── 9. História em destaque: semântica e contraste ────────────────────────
    fixPracticeHubFeaturedStory();

    // ── 10. "Sua biblioteca": heading h3 ──────────────────────────────────────
    fixPracticeHubLibrarySection();

    // ── 11. Cards de histórias: padrão accordion ──────────────────────────────
    fixPracticeHubStoryCards();

    // ── 12. Revisão de erros: hierarquia e contraste ─────────────────────────
    fixPracticeHubMistakes();

    // ── 13. Vocabulário: hierarquia, contraste e interatividade ───────────────
    fixPracticeHubWords();
}
