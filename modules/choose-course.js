// =============================================================================
// Duolingo A11y - modules/choose-course.js
// PÁGINA DE SELEÇÃO DE CURSO (/choose-course/...): corrige semântica e contraste
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   A página de seleção de curso exibe a lista de idiomas disponíveis para
//   quem fala português (ou outro idioma configurado). Problemas identificados:
//
//     1. h1._3J7Wh "Cursos para quem fala português:" deveria ser h2
//        (o logo Duolingo já ocupa o h1 via fixLogoHeading)
//     2. Links dos cursos lidos pelo NVDA em duas linhas separadas:
//        "Inglês" + quebra + "23,3 mi alunos"
//        → deve ser lido como "Inglês - 23,3 mi alunos" em linha única
//     3. Landmark principal ausente → todo o conteúdo fora de landmarks
//     4. select._2bftX (selector de idioma de origem) sem nome acessível
//     5. ._3xxe1 "Eu falo português" → #afafaf/2.19:1 (mínimo: 4.5:1)
//     6. ._2xVei._1E3L- contadores de alunos → #777777/4.47:1 no branco e
//        4.18:1 no #f7f7f7 (ambos abaixo de 4.5:1)
//
// WCAG referenciados:
//   1.3.1 — Informação e Relacionamentos (semântica de heading / landmark)
//   1.4.3 — Contraste (Mínimo)
//   2.4.2 — Página com Título
//   4.1.2 — Nome, Função, Valor (select sem label; links com nome incompleto)
// =============================================================================

// ─── 1. Landmark principal ────────────────────────────────────────────────────
//
// ._2bWyt._2zMTM é o wrapper de todo o conteúdo da página de cursos.
// Sem role="main" nenhum conteúdo da página está dentro de um landmark.
// Adicionamos role="main" somente se ainda não houver um na página
// (para não criar duplicata caso fixLandmarks cubra esta página no futuro).

function _fixCoursePageLandmark(container) {
    if (container.hasAttribute('data-duofix-choose-main')) return;
    container.setAttribute('data-duofix-choose-main', 'true');

    var alreadyHasMain =
        !!document.querySelector('[role="main"]') ||
        !!document.querySelector('main');

    if (!alreadyHasMain) {
        container.setAttribute('role', 'main');
        if (!container.id) container.id = 'duofix-choose-course-main';
    }
}

// ─── 2. h1 → h2 semântico ────────────────────────────────────────────────────
//
// h1._3J7Wh "Cursos para quem fala português:" não deve ser h1:
//   - O logo Duolingo já é h1 (fixLogoHeading transforma o link do logo em h1)
//   - Esta é uma seção da página, não o título do documento
//
// Solução: role="heading" aria-level="2" (sem alterar a tag HTML do React)

function _fixCoursePageHeading(container) {
    var h1 = container.querySelector('h1._3J7Wh:not([data-duofix-choose-h])');
    if (!h1) return;
    h1.setAttribute('role', 'heading');
    h1.setAttribute('aria-level', '2');
    h1.setAttribute('data-duofix-choose-h', 'true');
}

// ─── 3. Select de idioma: nome acessível ──────────────────────────────────────
//
// select._2bftX lista os idiomas de origem ("Eu falo …"). Está visualmente
// precedido por <span class="_3xxe1">Eu falo português</span>, mas não há
// <label> associado → violação "Select must have an accessible name".
//
// Solução: aria-label="Eu falo" (sintetiza o rótulo sem depender do span).

function _fixCoursePageSelect(container) {
    var sel = container.querySelector('select._2bftX:not([data-duofix-choose-sel])');
    if (!sel) return;
    sel.setAttribute('aria-label', 'Eu falo');
    sel.setAttribute('data-duofix-choose-sel', 'true');
}

// ─── 4. Links dos cursos: aria-label combinado ────────────────────────────────
//
// Estrutura atual de cada card:
//   <a href="/enroll/…">
//     <div class="_3xBT6 _29k2o">Inglês</div>        ← nome
//     <div class="_2xVei _1E3L-">23,3 mi alunos</div> ← contagem
//   </a>
//
// O NVDA lê o nome e a contagem como dois blocos separados (cada div é uma
// "linha" no modo de navegação), causando a leitura:
//   "Inglês — link" [pausa] "23,3 mi alunos"
//
// Solução: aria-label no <a> com "Nome - Contagem" em linha única.
//   aria-hidden nos divs filhos evita a releitura redundante.
//
// Nota:   (non-breaking space do &nbsp;) é normalizado para espaço comum
// para que o NVDA leia "23,3 mi alunos" e não "23,3 mi alunos" com pausa.

function _fixCourseLinkLabels(container) {
    container.querySelectorAll(
        'a[data-test$="language-card"]:not([data-duofix-coursecard])'
    ).forEach(function (link) {
        var nameEl  = link.querySelector('._3xBT6._29k2o');
        var countEl = link.querySelector('._2xVei._1E3L-');
        var name    = nameEl  ? nameEl.textContent.trim()                            : '';
        var count   = countEl ? countEl.textContent.replace(/ /g, ' ').trim()   : '';
        if (!name) return;

        link.setAttribute('aria-label', count ? name + ' - ' + count : name);
        link.setAttribute('data-duofix-coursecard', 'true');

        // Oculta subconteúdo do AT: o aria-label do link já cobre tudo
        if (nameEl)  nameEl.setAttribute('aria-hidden', 'true');
        if (countEl) countEl.setAttribute('aria-hidden', 'true');
    });
}

// ─── 5 + 6. Contraste ─────────────────────────────────────────────────────────
//
//   ._3xxe1          #afafaf on #ffffff → 2.19:1  (bold 15px: mínimo 4.5:1)
//   ._2xVei._1E3L-   #777777 on #ffffff → 4.47:1  (normal 17px: mínimo 4.5:1)
//   ._2xVei._1E3L-   #777777 on #f7f7f7 → 4.18:1  (cards ._10qD5 desabilitados)
//
// Correção: #595959 garante ≥7:1 em ambos os fundos (#ffffff e #f7f7f7).

function _fixCoursePageContrast(container) {
    // "Eu falo português" (bold) — contraste crítico: 2.19:1
    container.querySelectorAll('._3xxe1:not([data-duofix-contrast])').forEach(function (el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-contrast', 'true');
    });

    // Contadores de alunos e "Só para Android e iOS"
    container.querySelectorAll('._2xVei._1E3L-:not([data-duofix-contrast])').forEach(function (el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-contrast', 'true');
    });
}

// ─── Ponto de entrada ─────────────────────────────────────────────────────────
//
// Detecção por elemento: a presença de ._2bWyt._2zMTM com h1._3J7Wh é
// exclusiva da página de seleção de curso (não depende de pathname que pode
// variar conforme o idioma de UI do usuário).

function fixChooseCoursePage() {
    var container = document.querySelector('._2bWyt._2zMTM');
    if (!container) return;
    // Confirma que estamos na página correta pelo heading exclusivo
    if (!container.querySelector('h1._3J7Wh, h2._3J7Wh, ._3J7Wh')) return;

    _fixCoursePageLandmark(container);
    _fixCoursePageHeading(container);
    _fixCoursePageSelect(container);
    _fixCourseLinkLabels(container);
    _fixCoursePageContrast(container);
}
