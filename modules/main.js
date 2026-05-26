// =============================================================================
// Duolingo A11y - modules/main.js
// PONTO DE ENTRADA: orquestra todas as correções e inicializa a extensão
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Define a função principal updateAccessibility(), que chama todas as outras
//   funções de acessibilidade na ordem correta. Também registra os eventos
//   que iniciam e mantêm a extensão funcionando enquanto o usuário navega.
//
// CONCEITO: Por que precisamos de um "ponto de entrada"?
//   Como a extensão tem 9 módulos, precisamos de um lugar que "ligue tudo".
//   main.js é esse lugar — ele não faz nenhuma correção sozinho, apenas
//   chama as funções dos outros módulos na ordem certa.
//
// CONCEITO: SPA (Single Page Application)
//   O Duolingo não recarrega a página ao navegar entre telas. Em vez disso,
//   o React troca partes do HTML dinamicamente. Por isso precisamos:
//   a) Registrar um MutationObserver para detectar mudanças no DOM
//   b) Re-executar as correções sempre que o DOM mudar
// =============================================================================
// =============================================================================
// FUNÇÃO: updateAccessibility
// =============================================================================
//
// Função "maestro" — chama todas as correções de acessibilidade, uma por uma.
//
// A ORDEM IMPORTA: algumas funções dependem do resultado de outras.
//   Por exemplo, fixLandmarks() deve rodar antes das funções de lição,
//   pois ela cria o landmark <main> que as outras usam como referência.
//
// CONCEITO: Idempotência
//   Cada função usa "guards" (verificações como :not([data-duofix])) para não
//   aplicar a mesma correção duas vezes no mesmo elemento. Isso permite que
//   updateAccessibility() seja chamada repetidamente sem causar bugs.
//
function updateAccessibility() {
    // ── Correções globais (afetam todas as páginas) ──
    fixLanguage();              // corrige lang="pt" → lang="pt-BR" no <html>
    addSkipNav();               // adiciona link "Pular para o conteúdo principal"
    addLiveRegions();           // cria <div aria-live> para anúncios ao leitor
    fixViewport();              // permite zoom (remove user-scalable=no)
    fixImages();                // coloca alt="" em imagens decorativas
    fixHearts();                // descreve contador de vidas para o leitor
    fixHeartsModal();           // corrige a modal "Continue a aprender agora!" (recarregar vidas)
    fixButtonLabels();          // adiciona rótulos a botões que têm apenas ícone
    fixEnglishLabels();         // traduz textos em inglês da interface
    fixProgressBars();          // descreve barras de progresso
    fixStreakBadge();           // descreve o emblema de ofensiva
    fixForms();                 // associa labels a campos de formulário
    fixDialogs();               // melhora diálogos (modais) para acessibilidade
    fixHeadings();              // corrige hierarquia de títulos (h1, h2, h3...)
    fixAudio();                 // adiciona rótulos a botões de áudio
    fixSpecialLinks();          // adiciona rótulos a links especiais
    fixNavBar();                // corrige a barra de navegação lateral
    fixLandmarks();             // adiciona landmarks ARIA (main, nav, etc.)
    fixNestedControls();        // corrige controles dentro de outros controles
    fixNavTriggerSpans();       // corrige spans que funcionam como botões no menu
    fixHintTokens();            // corrige tokens de dica nas frases
    fixTranslateHints();        // corrige dicas de tradução
    fixVerifyButton();          // melhora o botão "Verificar"
    fixWordBank();              // corrige o banco de palavras (arrastar/soltar)
    fixSelectedWords();         // rotula área de palavras selecionadas e botões "Remover"
    fixAnswerArea();            // corrige a área de resposta
    fixLessonTitle();           // adiciona título à lição
    fixDecorative();            // oculta elementos puramente visuais
    fixNotification();          // melhora notificações da tela
    fixReportModal();           // corrige a modal "Reportar usuário" (sobrescreve label genérico)
    fixCourseUpdateModal();     // corrige o modal de atualização de curso
    fixReviewModal();           // corrige o modal de revisão da lição
    fixLegendaryStartModal();   // corrige o modal de início do modo Lendário
    fixLegendaryEarnedSlide();  // corrige o slide de conquista lendária
    observeManagedDialogs();    // inicia observação de diálogos gerenciados
    fixLeaderboardContrast();   // melhora contraste no ranking
    fixSessionSplashAccess();   // corrige tela de splash de sessão
    // ── Correções específicas de Stories (histórias interativas) ──
    fixStoriesSceneAccess();    // torna cenas de histórias acessíveis
    // ── Correções de desafios de lição ──
    removeChallengeChoiceLabels(); // remove rótulos redundantes nas opções
    fixGapFillChallenge();      // corrige desafio de preencher lacunas
    fixTapCompleteChallenge();  // corrige desafio de completar tocando
    fixOrderTapComplete();      // corrige desafio de ordenar palavras
    fixPatternTapComplete();    // corrige padrão de toque e completar
    fixSpeechBubble();          // corrige balão de fala do personagem
    fixSpeakChallenge();        // corrige desafio de fala (microfone)
    fixListenSpeakChallenge();  // auto-expande conteúdo oculto no listenSpeak
    fixChessBoardChallenge();   // overlay semântico sobre o canvas do desafio de xadrez
    // ── Correções específicas da tela inicial (Home) ──
    fixHomeNavLabel();          // rotula link "Aprender" na navegação
    fixProfileAvatar();         // oculta letra inicial do avatar (decorativa)
    fixLogoHeading();           // transforma o logo em h1 semântico
    fixSkillPathStructure();    // corrige hierarquia de headings na trilha
    fixSkillPathButtonLabels(); // adiciona rótulos aos botões da trilha
    fixCompletedLessons();      // marca lições concluídas com descrição
    fixSkillPathPopupAccess();  // melhora popup de expansão da unidade
    fixHomeReadingOrder();      // reordena DOM para leitura do NVDA: trilha antes da sidebar
    fixPracticeHub();           // corrige acessibilidade da tela Praticar
    // ── Correções de desafios de escuta e correspondência ──
    fixListenMatchChallenge();  // corrige desafio de escutar e combinar
    fixMatchChallenge();        // corrige desafio de correspondência
    // ── Correções de slides de conclusão de sessão ──
    fixSessionComplete();       // slide de sessão completa
    fixUnitTestResultsSlide();  // slide de resultado de teste de unidade
    fixStreakSlide();            // slide de ofensiva
    fixFriendStreaks();          // slide de ofensivas dos amigos
    fixFriendsStreakA11y();     // ofensivas dos amigos via React fiber (lição)
    fixLeagueSlide();           // slide de liga
    fixDailyQuestSlide();       // slide de missão diária
    fixDailyQuestRewardSlide(); // slide de recompensa de missão
    fixXpPotionSlide();         // slide de poção de XP
    fixMonthlyBadgeSlide();     // slide de distintivo mensal (pré-conclusão)
    fixMonthlyBadgeCompletionSlide(); // slide de conclusão da missão mensal
    // ── Correções da página de seleção de curso ──
    fixChooseCoursePage();      // página de escolha de curso (/choose-course/...)
    // ── Correções da Loja ──
    fixShopPage();              // página de loja (/shop)
    // ── Correções da página de Missões ──
    fixQuestsPage();            // página de missões (/quests)
    // ── Correções da página de Ligas ──
    fixLeaguesPage();           // página de ligas (/leaderboard)
    // ── Correções da página de Perfil ──
    fixProfilePage();           // página de perfil (/profile/...)
    // ── Outras correções ──
    fixCharactersPage();        // página de personagens (/characters)
    fixStreakPanel();            // painel lateral de ofensiva
    fixStreakModal();            // modal de ofensiva (overlay)
    fixStreakFriendInviteModal(); // modal "Comece uma nova ofensiva dos amigos!" (._1wlAB)
    fixStreakGoalPanel();        // painel de seleção de nova meta de ofensiva
    fixSettingsPages();         // página de configurações, avatar e atualizações de amigos
    fixCourseRemovalModal();    // modal de confirmação de remoção de curso
    fixLanguagesModal();        // modal "Todos os idiomas"
    fixFriendsModal();          // modal "Segue / Seguidores"
    fixFriendSuggestions();     // seção/modal "Sugestões de amigos"
    fixInviteFriendsModal();    // modal "Convidar amigos" (link de convite)
    fixFindFriendsPage();       // página "Procurar amigos" (landmark + contraste)
    registerStoriesExtractor(); // registra extrator de stories
    // ── Correções da página de Guia da Unidade (/guidebook/*) ──
    fixGuidebookPage();         // título, ordem de leitura, h3, acordeons, contraste
    fixSectionDetailsPage();    // título, ordem, breadcrumb, CEFR, gramática, contraste
    fixSectionsPage();          // título, ordem, h2/h3, progresso, Revisar, contraste
}
// =============================================================================
// EVENTO: window 'load'
// =============================================================================
//
// CONCEITO: Eventos do navegador
//   O navegador dispara "eventos" em momentos específicos. Podemos registrar
//   funções para serem chamadas quando esses eventos ocorrem.
//
//   'load' = disparado quando a página terminou de carregar completamente
//   (HTML, CSS, imagens, scripts — tudo pronto)
//
// O que fazemos aqui:
//   1. Executamos updateAccessibility() uma primeira vez
//   2. Iniciamos todos os "observadores" que ficam em segundo plano
//   3. Criamos um MutationObserver para re-executar quando o DOM mudar
//
window.addEventListener('load', function() {
    // Primeira execução das correções de acessibilidade
    updateAccessibility();
    // Inicia observadores que ficam rodando continuamente em segundo plano:
    observeAnswerFeedback();    // observa feedback de resposta (correto/errado)
    observeHintPopover();       // observa popover de dicas de tradução
    observeVerifyButton();      // observa o botão Verificar
    observeQuitModal();         // observa o modal de sair da lição
    observeCourseUpdateModal(); // observa o modal de atualização de curso
    observeManagedDialogs();    // observa diálogos modais gerenciados
    observeSkillPathPopup();    // observa popup da trilha de habilidades
    observeStreakModal();       // observa modal de ofensiva + gerencia foco
    observeStreakMenuA11y();    // observa menu de ofensiva na nav bar (acordeon semântico)
    observeCourseRemovalModal(); // observa modal de remoção de curso + gerencia foco
    observeLanguagesModal();          // observa modal "Todos os idiomas" + gerencia foco
    observeFriendsModal();            // observa modal "Segue/Seguidores" + gerencia foco
    observeInviteFriendsModal();      // observa modal "Convidar amigos" + gerencia foco
    observeChessOnboardingModal();    // observa modal de onboarding de xadrez + gerencia foco
    observeHeartsMenu();              // observa menu de vidas (acordeon) + gerencia foco
    focusFirstElement();        // move o foco para o primeiro elemento interativo
    // ── MutationObserver: detecta mudanças no DOM ──────────────────────────
    //
    // CONCEITO: MutationObserver
    //   É uma API do navegador que "vigia" o DOM (a árvore HTML da página).
    //   Quando algo muda (elemento adicionado, removido, atributo alterado),
    //   a função de callback é chamada.
    //
    //   Por que precisamos disso? O Duolingo é um SPA — ao navegar entre
    //   telas, o React modifica o DOM sem recarregar a página. Sem o
    //   MutationObserver, nossas correções desapareceriam a cada navegação.
    //
    var observer = new MutationObserver(function() {
        // A cada mudança no DOM, agenda uma nova atualização (com debounce)
        scheduleAccessibilityUpdate(320);
    });
    // Começa a observar o body inteiro, incluindo todos os descendentes
    observer.observe(document.body, {
        childList: true,  // detecta elementos adicionados ou removidos
        subtree: true,    // observa todos os descendentes, não só filhos diretos
        attributes: false,// não precisamos detectar mudanças de atributos aqui
    });
});
// =============================================================================
// ATALHO DE TECLADO: Ctrl+Enter
// =============================================================================
//
// CONCEITO: Evento 'keydown'
//   Disparado quando o usuário pressiona uma tecla. e.ctrlKey e e.key
//   permitem verificar qual combinação foi pressionada.
//
// POR QUE CTRL+ENTER?
//   Na lição, o botão "Verificar" e "Continuar" ficam no rodapé, longe do foco.
//   Com Ctrl+Enter, o usuário de leitor de tela avança sem precisar usar o mouse
//   ou Tab repetidamente para chegar ao botão.
//
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.key === 'Enter') {
        // Busca o botão "Próximo/Verificar/Continuar" que não esteja desabilitado
        var nextBtn = document.querySelector('[data-test="player-next"]:not([aria-disabled="true"])');
        if (nextBtn) {
            nextBtn.click(); // clica programaticamente
        }
    }
});