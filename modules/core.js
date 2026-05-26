// =============================================================================
// Duolingo A11y - modules/core.js
// MÓDULO BASE: variáveis globais, patch do canvas e funções utilitárias
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
// Este é o "coração" da extensão. Ele é carregado primeiro e define:
//   1. Variáveis compartilhadas por todos os outros módulos
//   2. Um patch (modificação) do canvas para capturar o número de ofensiva
//   3. Funções utilitárias usadas pelos outros módulos
//
// CONCEITO: Por que separar em módulos?
//   Um arquivo único com 5.000 linhas é difícil de ler e manter.
//   Separando por responsabilidade, cada arquivo tem uma missão clara.
// =============================================================================
// ─── VARIÁVEIS GLOBAIS ───────────────────────────────────────────────────────
//
// CONCEITO: Variável global
//   "var" fora de qualquer função cria uma variável acessível por todos os
//   outros arquivos carregados na mesma página (escopo global).
//   Usamos o prefixo "duofix" para não colidir com variáveis do Duolingo.
// Contador simples para gerar IDs únicos (1, 2, 3...) para elementos que criamos.
// IDs únicos são necessários para aria-labelledby e aria-describedby funcionarem.
var duofixIdCounter = 0;
// ── Variáveis de controle do módulo de Stories (histórias interativas) ──
var duofixStoriesPolling = false;          // true = está verificando periodicamente
var duofixStoriesObserver = null;          // referência ao MutationObserver ativo
var duofixStoriesObserverTimer = null;     // timer de segurança (reinicia observer)
var duofixStoriesObservedRoot = null;      // elemento HTML que está sendo observado
var duofixStoriesHeartbeat = null;         // verificação periódica de integridade
var duofixStoriesMaxAudioCount = 0;        // maior número de áudios visto até agora
var duofixStoriesMaxPhraseCount = 0;       // maior número de frases visto até agora
var duofixLastStoriesFeedback = '';        // último feedback que foi anunciado
// ── Variáveis de controle de foco ──
var duofixReturnFocusToQuitButton = false;  // true = voltar foco ao botão Sair
var duofixReturnFocusToReviewButton = false; // true = voltar foco ao botão Revisar lição
var duofixLastKnownStreakNumber = null;    // último número de ofensiva capturado
// ── Variáveis de controle de diálogos gerenciados ──
// (diálogos = popups modais que precisam de gerenciamento de foco)
var duofixManagedDialogsInitialized = false;       // sistema já foi iniciado?
var duofixManagedDialogsObservedRoot = null;        // elemento raiz observado
var duofixManagedDialogsObserver = null;            // observador de mudanças
var duofixManagedDialogsActiveDialog = null;        // diálogo aberto agora
var duofixManagedDialogsLastFocus = null;           // foco antes de abrir o diálogo
var duofixManagedDialogsKeydownAttached = false;    // listener de teclado já existe?
// ── Controle de atualização com debounce ──
// (debounce = espera a "poeira baixar" antes de executar — veja scheduleAccessibilityUpdate)
var duofixUpdateDebounceTimer = null;      // ID do timer atual (para cancelar se precisar)
var duofixUpdateInProgress = false;        // proteção contra execução simultânea
// =============================================================================
// PATCH DO CANVAS
// =============================================================================
//
// PROBLEMA: O Duolingo usa animação Lottie desenhada em <canvas> para mostrar
//   o número de dias de ofensiva. Uma imagem desenhada no canvas não tem texto
//   real — o leitor de tela vê apenas um retângulo vazio.
//
// SOLUÇÃO: Interceptamos a função fillText() (que desenha texto no canvas)
//   para capturar o número no momento em que ele é desenhado.
//
// CONCEITO: O que é IIFE? (Immediately Invoked Function Expression)
//   É uma função que se chama sozinha no momento em que é definida:
//     (function() { ... })();
//   Usamos para não vazar variáveis temporárias para o escopo global.
//
// CONCEITO: O que é prototype?
//   Em JavaScript, cada tipo de objeto compartilha um "modelo" chamado prototype.
//   Modificar CanvasRenderingContext2D.prototype.fillText afeta TODOS os canvas
//   da página — mas fazemos isso apenas uma vez (verificado pelo flag _duofixPatched).
//
// REQUISITO: world: "MAIN" no manifest.json — sem isso, o Chrome isola o script
//   da extensão em uma "bolha" e não deixa modificar o prototype da página.
//
(function() {
    // Guard: se já fizemos o patch nesta sessão, não faz de novo
    if (CanvasRenderingContext2D.prototype._duofixPatched) return;
    CanvasRenderingContext2D.prototype._duofixPatched = true;
    // Salva a função original antes de substituí-la
    var _origFT = CanvasRenderingContext2D.prototype.fillText;
    // Substitui fillText por nossa versão "espiã"
    CanvasRenderingContext2D.prototype.fillText = function(text, x, y, maxWidth) {
        try {
            // Só nos interessa o canvas dentro de .R7KzO (painel de ofensiva do Duolingo)
            if (this.canvas && this.canvas.parentElement &&
                this.canvas.parentElement.classList.contains('R7KzO')) {
                var str = String(text).trim();
                var n = parseInt(str, 10);
                // Valida: deve ser número inteiro positivo, sem texto extra junto
                if (!isNaN(n) && n > 0 && n < 10000 && String(n) === str) {
                    window._duofixStreakNumber = n; // salva globalmente para uso posterior
                }
            }
        } catch(e) {
            // Nunca deixa um erro nosso quebrar a animação do Duolingo
        }
        // Chama a função original para realmente desenhar o texto na tela
        // (arguments.length verifica se maxWidth foi passado)
        return arguments.length >= 4
            ? _origFT.call(this, text, x, y, maxWidth)
            : _origFT.call(this, text, x, y);
    };
})();
// =============================================================================
// FUNÇÃO: scheduleAccessibilityUpdate
// =============================================================================
//
// Agenda uma chamada de updateAccessibility() com debounce.
//
// CONCEITO: Debounce
//   O Duolingo é um SPA (Single Page Application) — o React modifica o DOM
//   dezenas de vezes por segundo. Se chamássemos updateAccessibility() a cada
//   mudança, a página ficaria lenta.
//
//   O debounce resolve isso: "só execute depois que parar de mudar por X ms".
//   É como esperar a fumaça baixar antes de entrar no quarto.
//
//   Exemplo visual:
//     mudanças: ||| || | |                 (muitas em sequência)
//     execução:                  ↑ (uma só, 300ms após a última)
//
// PARÂMETRO: delay (número) — tempo de espera em milissegundos (padrão: 300ms)
//
function scheduleAccessibilityUpdate(delay) {
    // Cancela o timer anterior — reinicia a contagem se outra mudança chegar
    clearTimeout(duofixUpdateDebounceTimer);
    duofixUpdateDebounceTimer = setTimeout(function() {
        // Se uma atualização já está rodando, espera mais 120ms e tenta de novo
        if (duofixUpdateInProgress) {
            scheduleAccessibilityUpdate(120);
            return;
        }
        duofixUpdateInProgress = true; // marca como "em execução"
        try {
            updateAccessibility(); // função definida em main.js
        } finally {
            // "finally" garante que a flag seja limpa MESMO se ocorrer um erro
            // (sem isso, a extensão travaria após o primeiro erro)
            duofixUpdateInProgress = false;
        }
    }, typeof delay === 'number' ? delay : 300);
}
// =============================================================================
// FUNÇÃO: generateId
// =============================================================================
//
// Gera um ID único a cada chamada: "duofix-id-1", "duofix-id-2", etc.
//
// POR QUE PRECISAMOS DE IDs ÚNICOS?
//   Atributos ARIA como aria-labelledby="XXXX" precisam referenciar um
//   elemento pelo seu id. Se dois elementos tivessem o mesmo id, o
//   leitor de tela conectaria a referência errada.
//
function generateId() {
    duofixIdCounter++;                    // incrementa o contador global
    return 'duofix-id-' + duofixIdCounter; // retorna "duofix-id-1", "duofix-id-2"...
}
// =============================================================================
// FUNÇÃO: announceToScreenReader
// =============================================================================
//
// Anuncia uma mensagem para o leitor de tela usando uma região "ao vivo".
//
// CONCEITO: aria-live
//   aria-live="polite" é um atributo HTML que instrui o leitor de tela a
//   anunciar automaticamente quando o conteúdo de um elemento muda.
//   "polite" = espera o usuário terminar o que está fazendo antes de anunciar.
//
//   Criamos um elemento <div id="duofix-live" aria-live="polite"> escondido
//   na página (em addLiveRegions, dentro de global.js). Quando colocamos
//   texto dentro dele, o leitor de tela lê em voz alta.
//
// POR QUE LIMPAR ANTES E ESPERAR 100ms?
//   O leitor de tela só anuncia quando o conteúdo MUDA.
//   Se o elemento já tiver o mesmo texto, nada acontece.
//   Solução: limpa → espera 100ms → coloca o novo texto → leitor anuncia!
//
// PARÂMETRO: msg (string) — mensagem a ser anunciada
//
function announceToScreenReader(msg, clearAfterMs) {
    var live = document.getElementById('duofix-live');
    if (!live) return; // proteção: se o elemento não existe, não faz nada
    live.textContent = '';        // 1. Limpa o texto atual
    setTimeout(function() {
        live.textContent = msg;   // 2. Após 100ms, coloca a nova mensagem
        // 3. Limpa após o delay indicado (padrão 5 s) para não ser relido ao navegar
        setTimeout(function() {
            live.textContent = '';
        }, typeof clearAfterMs === 'number' ? clearAfterMs : 5000);
    }, 100);
}