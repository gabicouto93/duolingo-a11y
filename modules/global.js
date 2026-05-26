// =============================================================================
// Duolingo A11y - modules/global.js
// CORREÇÕES GLOBAIS: funções que afetam todas as páginas do Duolingo
// =============================================================================
//
// O QUE ESTE ARQUIVO FAZ?
//   Contém funções que corrigem problemas de acessibilidade presentes em
//   TODAS as páginas (não só na lição ou na home). São as correções mais
//   fundamentais da extensão.
//
// CONCEITO: ARIA (Accessible Rich Internet Applications)
//   É um conjunto de atributos HTML extras que comunicam ao leitor de tela
//   informações que o código visual não transmite. Exemplos:
//     aria-label="Fechar"    → diz o nome de um botão sem texto visível
//     aria-hidden="true"     → esconde um elemento do leitor de tela
//     role="navigation"      → diz que um elemento é uma barra de navegação
//
// CONCEITO: WCAG (Web Content Accessibility Guidelines)
//   Diretrizes internacionais de acessibilidade web. Numeradas como 1.1.1,
//   1.3.1, 4.1.2 etc. Referenciadas nos comentários das funções abaixo.
//
// =============================================================================

// ─── observeStreakMenuA11y ────────────────────────────────────────────────────
//
// Converte o menu de ofensiva (streak-menu) da barra de navegação em um
// accordion acessível: button[aria-expanded] + painel associado por aria-controls.
//
// POR QUE UM OBSERVER E NÃO SÓ UMA FUNÇÃO?
//   O menu de ofensiva muda constantemente: o número de dias é animado por
//   CSS e o painel abre/fecha com mudanças no DOM. Precisamos de um
//   MutationObserver para detectar e sincronizar essas mudanças em tempo real.
//
// CONCEITO: Debounce
//   O observer pode ser disparado dezenas de vezes por segundo durante uma
//   animação. O debounce adia a execução real por 50ms após a última mudança,
//   evitando processamento excessivo e travamentos.
//
// CONCEITO: "Desarmar" o wrapper
//   O Duolingo coloca aria-haspopup e aria-expanded no container ._3KUWP,
//   mas o padrão correto é ter esses atributos no botão filho (streak-stat).
//   "Desarmamos" o wrapper removendo esses atributos e "armamos" o botão.
//
function observeStreakMenuA11y() {
    var _streakMenuDebounceTimer = null; // timer do debounce do MutationObserver
    function updateSemantics() {
        var streakMenu = document.querySelector('div[data-test="streak-menu"]');
        if (!streakMenu) return;

        // O wrapper nativo do Duolingo
        var wrapper = streakMenu.querySelector('span._3KUWP');
        if (!wrapper) return;

        // O span com o número (nosso botão Accordion)
        var statBtn = wrapper.querySelector('[data-test="streak-stat"]');
        if (!statBtn) return;

        var panel = wrapper.querySelector('div[data-test="streak-panel"]');
        var isExpanded = !!panel;

        var baseLabel = 'Ofensiva' + (statBtn.textContent ? ': ' + statBtn.textContent.trim() : '');

        // 1. DESARMAR O WRAPPER
        if (wrapper.getAttribute('role') !== 'group') wrapper.setAttribute('role', 'group');
        if (wrapper.getAttribute('tabindex') !== '-1') wrapper.setAttribute('tabindex', '-1');
        wrapper.removeAttribute('aria-haspopup');
        wrapper.removeAttribute('aria-expanded');
        wrapper.removeAttribute('aria-label');
        wrapper.setAttribute('data-duofix-streak-menu', 'true');

        // 2. ARMAR O BOTÃO DE OFENSIVA
        if (statBtn.getAttribute('role') !== 'button') statBtn.setAttribute('role', 'button');
        if (statBtn.getAttribute('tabindex') !== '0') statBtn.setAttribute('tabindex', '0');
        if (statBtn.getAttribute('aria-label') !== baseLabel) statBtn.setAttribute('aria-label', baseLabel);
        
        var expandedStr = isExpanded ? 'true' : 'false';
        if (statBtn.getAttribute('aria-expanded') !== expandedStr) {
            statBtn.setAttribute('aria-expanded', expandedStr);
        }

        // 3. CONECTAR E GERENCIAR O PAINEL
        if (isExpanded) {
            // Cria um ID único para a relação ARIA se não existir
            if (!panel.id) panel.id = generateId();
            
            if (statBtn.getAttribute('aria-controls') !== panel.id) {
                statBtn.setAttribute('aria-controls', panel.id);
            }
            
            // Limpa qualquer resquício da região anterior, se houver
            panel.removeAttribute('role');
            panel.removeAttribute('aria-label');
            panel.removeAttribute('tabindex');

            // 4. LABELS ACESSÍVEIS PARA OS BOTÕES INTERNOS
            var internalButtons = panel.querySelectorAll('button');
            internalButtons.forEach(function(btn) {
                var text = btn.textContent.trim().toLowerCase();
                if (text === 'ver lista') {
                    if (btn.getAttribute('aria-label') !== 'Ver lista de ofensivas dos amigos') {
                        btn.setAttribute('aria-label', 'Ver lista de ofensivas dos amigos');
                    }
                } else if (text === 'ver mais') {
                    if (btn.getAttribute('aria-label') !== 'Ver mais detalhes sobre bloqueios de ofensiva') {
                        btn.setAttribute('aria-label', 'Ver mais detalhes sobre bloqueios de ofensiva');
                    }
                }
            });

            // 5. ACESSIBILIDADE PARA A BARRA DE PROGRESSO SEMANAL
            var weekBar = panel.querySelector('[data-test="streak-week-bar"]');
            if (weekBar) {
                weekBar.removeAttribute('aria-label');
                weekBar.setAttribute('role', 'list');
                weekBar.setAttribute('data-duofix-week-bar', 'true');

                var days = weekBar.querySelectorAll('[data-test="streak-week-bar-day"]');
                var dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
                days.forEach(function(day, idx) {
                    var abbr = day.textContent.trim().charAt(0);
                    var done = day.classList.contains('completed') || day.getAttribute('aria-checked') === 'true';
                    var diaNome = dias[idx % 7] || abbr;
                    var label = diaNome + ': ' + (done ? 'concluído' : 'não concluído');
                    day.setAttribute('role', 'listitem');
                    day.setAttribute('aria-label', label);
                });
            }

        } else {
            statBtn.removeAttribute('aria-controls');
        }
    }

    var observer = new MutationObserver(function(mutations) {
        var needsUpdate = false;
        
        for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            
            if (m.type === 'childList') {
                needsUpdate = true;
                break;
            } else if (m.type === 'attributes') {
                if (m.target && m.target.closest && m.target.closest('div[data-test="streak-menu"]')) {
                    needsUpdate = true;
                    break;
                }
            }
        }

        if (needsUpdate) {
            clearTimeout(_streakMenuDebounceTimer);
            _streakMenuDebounceTimer = setTimeout(updateSemantics, 50);
        }
    });

    var rootContainer = document.getElementById('root') || document.body;

    observer.observe(rootContainer, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['role', 'tabindex', 'aria-expanded']
    });

    // Chamada inicial
    updateSemantics();
}

// ─── fixLanguage ─────────────────────────────────────────────────────────────
//
// PROBLEMA: O Duolingo define lang="pt" no elemento <html>. Isso é impreciso
//   pois "pt" pode ser português de Portugal ou do Brasil. Leitores de tela
//   usam essa informação para escolher a voz de síntese de fala correta.
//
// SOLUÇÃO: Corrigir para lang="pt-BR" (português do Brasil).
//
// WCAG 3.1.1 — "Idioma da página"
//
function fixLanguage() {
    var html = document.documentElement;
    if (html.getAttribute('lang') === 'pt') {
        html.setAttribute('lang', 'pt-BR');
    }
}

// ─── addSkipNav ──────────────────────────────────────────────────────────────
//
// PROBLEMA: Usuários de teclado precisam apertar Tab muitas vezes para chegar
//   ao conteúdo principal, passando por todos os links de navegação.
//
// SOLUÇÃO: Adiciona um link "Pular para o conteúdo principal" invisível no topo
//   da página. Ele só aparece quando recebe foco (Tab). Ao ativá-lo com Enter,
//   o usuário vai direto para o conteúdo, sem passar pela navegação.
//
// WCAG 2.4.1 — "Ignorar blocos"
//
// NOTA: Páginas de lição não têm skip nav — a navegação é mínima e o foco
//   vai automaticamente para o primeiro elemento da lição.
//
function addSkipNav() {
    var path = window.location.pathname;
    // Skip nav presente apenas nas telas de navegação principal.
    // Páginas de lição, pronúncia e outras telas imersivas não têm skip nav.
    var allowed = ['/learn', '/characters', '/practice-hub', '/leaderboard', '/quests', '/shop'];
    var shouldShow = path === '/' || allowed.some(function(p) {
        return path === p || path.startsWith(p + '/');
    }) || path.startsWith('/profile/');
    var existing = document.getElementById('duofix-skip');
    // Sessão de lição ativa (ex.: lição de letras em /characters) — sem skip nav
    var inSession = !!document.getElementById('session/PlayerFooter')
        || !!document.querySelector('[data-test="session-complete-slide"]');
    if (!shouldShow || inSession) {
        if (existing) existing.parentNode.removeChild(existing);
        return;
    }
    if (existing) return;
    var skip = document.createElement('a');
    skip.id = 'duofix-skip';
    skip.href = '#duofix-main';
    skip.textContent = 'Pular para o conteúdo principal';
    skip.setAttribute('data-duofix', 'true');
    skip.style.cssText = 'position:fixed;top:-40px;left:0;z-index:9999;background:#000;color:#fff;padding:8px 16px;text-decoration:none;border-radius:0 0 4px 0;font-family:sans-serif;font-size:14px;';
    skip.addEventListener('focus', function() { skip.style.top = '0'; });
    skip.addEventListener('blur', function() { skip.style.top = '-40px'; });
    document.body.insertBefore(skip, document.body.firstChild);
}

// ─── addLiveRegions ──────────────────────────────────────────────────────────
//
// Cria o elemento <div id="duofix-live" aria-live="polite"> que é usado por
// announceToScreenReader() (core.js) para enviar mensagens ao leitor de tela.
//
// CONCEITO: aria-live="polite"
//   Quando o conteúdo desse elemento muda, o leitor de tela anuncia a mudança
//   assim que o usuário parar de interagir. "polite" = educado, não interrompe.
//   Alternativa: "assertive" interrompe imediatamente — usamos apenas para erros urgentes.
//
// O elemento fica posicionado fora da tela (left: -9999px) para ser invisível,
// mas ainda anunciado pelo leitor de tela.
//
function addLiveRegions() {
    var live = document.getElementById('duofix-live');
    if (live) {
        // chess.js (document_start) pode ter criado o elemento com aria-live="assertive".
        // Corrige para "polite" para que os anúncios não interrompam o leitor de tela.
        if (live.getAttribute('aria-live') !== 'polite') live.setAttribute('aria-live', 'polite');
        return;
    }
    live = document.createElement('div');
    live.id = 'duofix-live';
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    live.setAttribute('data-duofix', 'true');
    live.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;';
    document.body.appendChild(live);
}

// ─── fixViewport ─────────────────────────────────────────────────────────────
//
// PROBLEMA: O Duolingo usa user-scalable=no e maximum-scale=1 na meta viewport,
//   impedindo o usuário de aumentar o zoom da página.
//
// SOLUÇÃO: Remove a restrição de zoom, permitindo até 500% de ampliação.
//
// WCAG 1.4.4 — "Redimensionamento de texto"
//   O texto deve poder ser ampliado até 200% sem perda de conteúdo ou funcionalidade.
//
function fixViewport() {
    var meta = document.querySelector('meta[name="viewport"]');
    if (meta) {
        var content = meta.getAttribute('content') || '';
        if (content.indexOf('user-scalable=no') !== -1) {
            content = content.replace('user-scalable=no', 'user-scalable=yes');
            meta.setAttribute('content', content);
        }
        if (content.indexOf('maximum-scale=1') !== -1) {
            content = content.replace('maximum-scale=1', 'maximum-scale=5');
            meta.setAttribute('content', content);
        }
    }
}

// ─── fixImages ───────────────────────────────────────────────────────────────
//
// PROBLEMA: Imagens decorativas sem alt="" são anunciadas pelo leitor de tela
//   com o nome do arquivo (ex.: "53727b0c96103443bc616435bb1f2fbc.svg"),
//   criando uma experiência confusa e ruidosa.
//
// SOLUÇÃO: Adiciona alt="" e aria-hidden="true" em imagens puramente visuais.
//
// CONCEITO: alt="" vs sem alt
//   - alt="Duolingo" → imagem informativa, leitor lê "Duolingo"
//   - alt=""         → imagem decorativa, leitor ignora completamente
//   - sem atributo   → leitor lê o nome do arquivo (bug de acessibilidade!)
//
// WCAG 1.1.1 — "Conteúdo não textual"
//
function fixImages() {
    // Imagens decorativas — devem ter alt="" para ocultar dos leitores de tela
    var decorativeSelectors = [
        '._101n8',                    // ícones de navegação lateral
        '.jNMwi',                     // flag do idioma — ícone decorativo
        '._1CQ4X',                    // ícone de ofensiva
        '._2Jf7o',                    // ícone de lingots/gemas
        '._1lWMr._1gma8',             // ícone Super
        '._3Pwj0',                    // imagem de liga
        '._3d6BP',                    // imagem de missão
        '._3_MbI',                    // ícone de recompensa de missão
        '._1B6UH[draggable="false"]', // ícones do caminho de aprendizado
        '._3ucmv.TI9Is',              // imagem do baú (missão)
        '.TI9Is',                     // imagem do baú (variante)
        '._3wVBw',                    // ícone de próxima seção
        '._3X5b9._9lHjd',             // ícone do botão sair da lição
        '._3HqVu > img',              // imagem de seção do caminho
        '._1bppN',                    // personagens do caminho
        '._1oMMz',                    // imagem calendário de ofensiva
        '._1MbNk',                    // imagem de conquista de ofensiva
        '._3UmsK',                    // imagem de ofensiva
        '._2TgZn',                    // imagem streak society
        '._3m2qa',                    // ícone decorativo de menu
        '._2ww2C',                    // imagem de liga (leaderboard)
        '._1ikeZ',                    // ícone decorativo (barra lateral)
        '._2gM2G',                    // imagem calendário de ofensiva (variante)
        '._2rgPQ',                    // ilustração de personagem no tapComplete
    ];

    decorativeSelectors.forEach(function(selector) {
        document.querySelectorAll(selector + ':not([data-duofix])').forEach(function(img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('data-duofix', 'true');
        });
    });

    // Corações da lição — imagens decorativas (o container recebe label em fixHearts)
    document.querySelectorAll('._3ww7z img:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });

    // Personagem da bolha de diálogo — decorativo (o sr-only da frase supre o contexto)
    document.querySelectorAll('img._3rnxr:not([data-duofix-char])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix-char', 'true');
    });

    // Ícone de cristais: label acessível
    document.querySelectorAll('._2Jf7o:not([data-duofix-cristais])').forEach(function(img) {
        var parent = img.closest('span, div, button');
        if (parent) {
            var value = '';
            var valueEl = parent.querySelector('._2NcvD, [data-test="lingot-stat"]');
            if (valueEl) value = valueEl.textContent.trim();
            var label = 'Cristais';
            if (value) label += ': ' + value;
            parent.setAttribute('aria-label', label);
            parent.setAttribute('data-duofix-cristais', 'true');
        }
    });
    // Logo do Duolingo — precisa de alt descritivo
    document.querySelectorAll('.sOuBs:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', 'Duolingo');
        img.setAttribute('data-duofix', 'true');
    });

    // Imagem "Guia" com alt redundante — tornar decorativa
    document.querySelectorAll('img.uGhFr:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });
}


// ─── _avatarColorName ────────────────────────────────────────────────────────
// Converte um valor RGB em nome de cor em português para o avatar.
// Usado nos radio buttons de cor (Tom da pele, Cor do cabelo, Cor dos olhos, etc.)
function _avatarColorName(r, g, b, groupName) {
    // Tom da pele: classificação por luminância percebida (claro → escuro)
    if (/tom d[ae] pele/i.test(groupName)) {
        var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255 * 100;
        if (lum < 37) return 'muito escuro';
        if (lum < 50) return 'escuro';
        if (lum < 63) return 'médio';
        if (lum < 78) return 'claro';
        return 'muito claro';
    }
    // Outros grupos: nome baseado em HSL
    var rn = r / 255, gn = g / 255, bn = b / 255;
    var max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    var l = (max + min) / 2;
    var s = 0, h = 0;
    if (max !== min) {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn)      h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        else if (max === gn) h = ((bn - rn) / d + 2) / 6;
        else                 h = ((rn - gn) / d + 4) / 6;
    }
    h = Math.round(h * 360);
    s = Math.round(s * 100);
    l = Math.round(l * 100);

    // Acromático (cinza/branco/preto)
    if (s < 12) {
        if (l < 15) return 'preto';
        if (l < 35) return 'cinza muito escuro';
        if (l < 55) return 'cinza escuro';
        if (l < 72) return 'cinza';
        if (l < 88) return 'cinza claro';
        return 'branco';
    }
    // Cor + modificador de luminosidade
    var mod = l < 25 ? ' muito escuro' : l < 42 ? ' escuro' : l < 62 ? '' : l < 78 ? ' claro' : ' muito claro';
    if (h < 15 || h >= 345) return 'vermelho' + mod;
    if (h < 45)  return 'laranja' + mod;
    if (h < 75)  return 'amarelo' + mod;
    if (h < 150) return 'verde' + mod;
    if (h < 195) return 'verde-azulado' + mod;
    if (h < 255) return 'azul' + mod;
    if (h < 285) return 'roxo' + mod;
    if (h < 315) return 'magenta' + mod;
    return 'rosa' + mod;
}

// ─── _avatarCanvasLabels ──────────────────────────────────────────────────────
// Rótulos fixos por posição para grupos de avatar.
// Tom da pele: tem swatch .Wi9di mas recebe rótulos fixos (prioridade sobre cor).
// Corpo: baseado em canvas (sem cor extraível).
// Índice = posição da opção da esquerda para a direita (começando em 0).
var _avatarCanvasLabels = {
    // Tom da pele: 15 tons do mais escuro (índice 0) ao mais claro (índice 14)
    'Tom da pele': [
        'Preto',
        'Preto levemente mais claro',
        'Preto mais claro',
        'Moreno escuro',
        'Moreno',
        'Moreno claro',
        'Intermediário escuro',
        'Intermediário',
        'Intermediário claro',
        'Branco suave',
        'Branco muito suave',
        'Branco moderado',
        'Branco médio',
        'Branco claro',
        'Branco'
    ],
    // Corpo: tipos de enquadramento/recorte do avatar
    'Corpo': [
        'Corpo completo com busto e quadril',
        'Busto apenas',
        'Rosto e ombros',
        'Rosto com foco superior',
        'Rosto em primeiro plano',
        'Rosto com detalhes faciais'
    ],
    // Cor dos olhos: 13 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor dos olhos': [
        'Preto',
        'Marrom',
        'Avelã / Dourado escuro',
        'Verde',
        'Azul-esverdeado / Turquesa',
        'Azul',
        'Cinza',
        'Roxo',
        'Magenta',
        'Rosa',
        'Vermelho',
        'Laranja',
        'Amarelo'
    ],
    // Expressão: 57 opções baseadas em canvas
    'Expressão': [
        'Sorriso leve, boca fechada',
        'Séria, boca levemente aberta',
        'Sorriso contido, olhar lateral',
        'Alegria, dentes à mostra, boca larga',
        'Pensativa, boca pequena de lado',
        'Satisfeita, sorriso fechado',
        'Descontraída, língua no canto da boca',
        'Foco, lábios levemente entreabertos',
        'Confiança, sorriso fechado e suave',
        'Surpresa, boca aberta com dente inferior',
        'Curiosidade, boca neutra e olhar fixo',
        'Alegria suave, sorriso fechado',
        'Deslumbrada, olhos com brilho colorido',
        'Admirada, boca aberta, olhos brilhantes',
        'Entusiasmada, olhos com brilho colorido',
        'Olhos marejados, sorriso tímido',
        'Olhos marejados, sorriso aberto',
        'Olhos marejados, língua de fora',
        'Bochechas infladas, olhar neutro',
        'Sorriso de lado, olhar confiante',
        'Sorriso travesso, dente à mostra',
        'Olhar sério, sobrancelhas arqueadas',
        'Olhar de desaprovação, boca reta',
        'Bravo, sobrancelhas franzidas, boca fechada',
        'Olhar desconfiado, sobrancelhas baixas',
        'Olhar crítico, boca reta',
        'Irritado, boca em linha fina',
        'Olhar sonolento, pálpebras baixas',
        'Olhar entediado, pálpebras baixas',
        'Cansado, olhar pesado',
        'Sorriso tímido, olhos voltados para cima',
        'Expressão confusa, boca torta',
        'Séria, olhar fixo',
        'Sorriso irônico, olhar de lado',
        'Sarcástica, olhar desdenhoso',
        'Cética, boca pequena e contraída',
        'Pensativa, boca de lado',
        'Divertida, sorriso de canto',
        'Desconfiada, olhar estreitado',
        'Bravo, sobrancelhas muito franzidas',
        'Focada, olhos semicerrados',
        'Decidida, olhar firme',
        'Cansada, olhar pesado',
        'Desanimada, pálpebras baixas',
        'Sonolenta, olhos quase fechados',
        'Bravo, olhar fixo',
        'Sarcástico, sorriso de canto',
        'Satisfeito, sorriso largo',
        'Sério, sobrancelhas retas',
        'Bravo, sobrancelhas franzidas',
        'Confiante, sorriso discreto',
        'Irônico, sobrancelha arqueada',
        'Divertido, sorriso lateral',
        'Cético, olhar desconfiado',
        'Nervoso, gotas de suor, boca reta',
        'Preocupado, gotas de suor, sobrancelhas baixas',
        'Ansioso, gotas de suor, sorriso tímido'
    ],
    // Cor do cabelo: 16 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor do cabelo': [
        'Preto',
        'Castanho muito escuro',
        'Castanho escuro',
        'Castanho médio',
        'Vermelho escuro',
        'Cinza frio',
        'Castanho claro',
        'Ruivo',
        'Dourado',
        'Bege claro',
        'Cinza muito claro',
        'Branco',
        'Rosa vibrante',
        'Roxo intenso',
        'Azul brilhante',
        'Verde esmeralda'
    ],
    // Cabelo: 72 tipos de corte/estilo baseados em canvas
    'Cabelo': [
        'Cabelo curto básico, liso',
        'Cabelo com corte degradê nas laterais',
        'Cabelo curto nas laterais e topo volumoso',
        'Cabelo com mecha central, tipo topete',
        'Cabelo com corte espetado e desfiado',
        'Cabelo com corte curto e alinhado',
        'Cabelo curto, arredondado e liso',
        'Cabelo com corte curto nas laterais e topo arredondado',
        'Cabelo com corte reto e alinhado',
        'Cabelo curto com detalhe de mecha central (topete)',
        'Cabelo com corte espetado e desfiado',
        'Cabelo com textura crespa e topo reto',
        'Cabelo com textura crespa e lateral baixa',
        'Cabelo com corte curto e textura ondulada',
        'Cabelo com volume no topo e laterais curtas',
        'Cabelo longo e liso',
        'Cabelo curto com topete volumoso',
        'Cabelo ondulado, volumoso e curto',
        'Cabelo liso, curto e arredondado',
        'Cabelo ondulado, curto e volumoso',
        'Cabelo ondulado, médio e arredondado',
        'Cabelo liso, com franja reta',
        'Cabelo ondulado, médio e solto',
        'Cabelo cacheado, médio e volumoso',
        'Cabelo liso, curto e alinhado',
        'Cabelo ondulado, curto e solto',
        'Cabelo cacheado, curto e volumoso',
        'Cabelo curto, liso e alinhado',
        'Cabelo ondulado, curto e volumoso',
        'Cabelo cacheado, curto e volumoso',
        'Cabelo liso, longo e com franja',
        'Cabelo ondulado, médio e com volume lateral',
        'Cabelo cacheado, médio e arredondado',
        'Cabelo liso, curto com franja reta',
        'Cabelo ondulado, curto e solto',
        'Cabelo cacheado, curto e volumoso',
        'Cabelo liso, curto e arredondado',
        'Cabelo ondulado, curto e desconectado',
        'Cabelo cacheado, curto e definido',
        'Cabelo ondulado, curto e volumoso',
        'Cabelo cacheado, médio e arredondado',
        'Cabelo liso, curto e com volume',
        'Cabelo liso, longo com pontas retas',
        'Cabelo ondulado, médio e solto',
        'Cabelo cacheado, longo e volumoso',
        'Cabelo ondulado, médio e solto',
        'Cabelo liso, com franja e volume lateral',
        'Cabelo cacheado, preso em coque alto',
        'Cabelo preso em coque alto e compacto',
        'Cabelo preso em coque alto com volume',
        'Cabelo com coque alto e mecha solta',
        'Cabelo com trança lateral longa',
        'Cabelo ondulado, curto e volumoso',
        'Cabelo com dois coques laterais pequenos',
        'Cabelo com trança lateral curta',
        'Cabelo ondulado, médio e solto',
        'Cabelo com dois coques laterais altos',
        'Cabelo cacheado, curto e definido',
        'Cabelo com tranças laterais duplas',
        'Cabelo liso, curto e alinhado',
        'Cabelo curto, com textura crespa',
        'Cabelo com tranças laterais finas',
        'Cabelo ondulado, curto e desconectado',
        'Cabelo com trança lateral longa',
        'Cabelo ondulado, curto e volumoso',
        'Cabelo com dois coques laterais altos',
        'Cabelo com trança lateral curta',
        'Cabelo ondulado, curto e solto',
        'Cabelo cacheado, médio e arredondado',
        'Cabelo com tranças laterais duplas',
        'Cabelo liso, curto e alinhado',
        'Cabelo cacheado, curto e volumoso'
    ],
    // Cor dos óculos: 8 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor dos óculos': [
        'Roxo',
        'Azul',
        'Verde oliva',
        'Laranja',
        'Vermelho',
        'Rosa',
        'Bege',
        'Cinza chumbo'
    ],
    // Óculos: 7 tipos de armação baseados em canvas
    'Óculos': [
        'Sem óculos',
        'Armação arredondada fina',
        'Armação retangular clássica',
        'Armação redonda espessa',
        'Armação estilo gatinho',
        'Armação quadrada com cantos arredondados',
        'Armação esportiva com lentes escuras'
    ],
    // Detalhes do rosto: 3 opções baseadas em canvas
    'Detalhes do rosto': [
        'Sem detalhes no rosto',
        'Linhas de expressão ao redor da boca',
        'Sardas nas bochechas'
    ],
    // Brincos: 7 opções baseadas em canvas
    'Brincos': [
        'Sem brincos',
        'Brincos de argola pequena dourada',
        'Brincos circulares simples',
        'Sem brincos',
        'Brincos de argola grande dourada',
        'Brincos pendentes claros',
        'Sem brincos'
    ],
    // Piercing no nariz: 4 opções baseadas em canvas
    'Piercing no nariz': [
        'Sem piercing',
        'Piercing tipo argola simples',
        'Piercing tipo ponto brilhante',
        'Piercing tipo argola espessa'
    ],
    // Cor da barba ou bigode: 13 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor da barba ou bigode': [
        'Preto',
        'Castanho muito escuro',
        'Castanho escuro',
        'Castanho médio',
        'Vermelho escuro',
        'Castanho claro',
        'Laranja queimado',
        'Bege claro',
        'Cinza',
        'Branco',
        'Roxo',
        'Azul',
        'Verde'
    ],
    // Barba ou bigode: 7 tipos baseados em canvas
    'Barba ou bigode': [
        'Sem barba ou bigode',
        'Bigode fino clássico',
        'Bigode grosso e volumoso',
        'Barba por fazer (estilo rala)',
        'Barba cheia e aparada',
        'Barba curta com contorno definido',
        'Cavanhaque clássico'
    ],
    // Cor do acessório: 9 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor do acessório': [
        'Roxo',
        'Azul',
        'Verde',
        'Amarelo',
        'Laranja',
        'Vermelho escuro',
        'Rosa',
        'Cinza claro',
        'Cinza escuro'
    ],
    // Chapéus e afins: 12 tipos baseados em canvas
    'Chapéus e afins': [
        'Sem chapéu ou acessório',
        'Boné básico',
        'Gorro de lã',
        'Chapéu de aba larga',
        'Boina clássica',
        'Chapéu de festa',
        'Tiara com laço',
        'Coroa decorativa',
        'Viseira esportiva',
        'Chapéu de pescador',
        'Gorro com pompom',
        'Tiara com orelhas'
    ],
    // Cor da roupa: 9 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor da roupa': [
        'Roxo',
        'Azul claro',
        'Verde limão',
        'Amarelo',
        'Laranja',
        'Vermelho escuro',
        'Rosa',
        'Branco',
        'Cinza escuro'
    ],
    // Cor do fundo: 24 cores, tem swatch .Wi9di mas recebe rótulos fixos
    'Cor do fundo': [
        'Cinza claro',
        'Cinza médio',
        'Cinza escuro',
        'Lilás muito claro',
        'Lilás claro',
        'Roxo',
        'Azul celeste',
        'Azul claro',
        'Azul marinho',
        'Verde água',
        'Verde menta',
        'Verde esmeralda',
        'Verde lima',
        'Verde claro',
        'Verde oliva',
        'Amarelo claro',
        'Amarelo',
        'Laranja',
        'Rosa pastel',
        'Rosa claro',
        'Vermelho',
        'Rosa vibrante',
        'Rosa escuro',
        'Magenta'
    ]
};

// ─── fixSettingsPages ───────────────────────────────────────────────────────
// Corrige as páginas de Configurações, Avatar, Atualizações de Amigos e Modais.
function fixSettingsPages() {
    var path = window.location.pathname;

    // --- Avatar (/settings/avatar) ---
    if (path === '/settings/avatar') {
        document.title = 'Duolingo - Crie o seu avatar';

        // "Crie o seu avatar" → h2 via ARIA; aria-label exclui a seta do texto lido
        document.querySelectorAll('._3D5fk:not([data-duofix-avatar-h2])').forEach(function(el) {
            el.setAttribute('role', 'heading');
            el.setAttribute('aria-level', '2');
            el.setAttribute('aria-label', 'Crie o seu avatar');
            el.setAttribute('data-duofix-avatar-h2', 'true');
            el.style.color = '#666666'; // contraste: #afafaf → #666666
        });

        // Seta "voltar" (img._1RdBE): role="button" é inválido em <img>; oculta do leitor
        document.querySelectorAll('img._1RdBE:not([data-duofix-back])').forEach(function(img) {
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('alt', '');
            img.setAttribute('data-duofix-back', 'true');
        });

        // Canvas de pré-visualização
        document.querySelectorAll('._2mQiK canvas:not([data-duofix-canvas])').forEach(function(c) {
            c.setAttribute('role', 'img');
            c.setAttribute('aria-label', 'Pré-visualização do avatar');
            c.setAttribute('data-duofix-canvas', 'true');
        });

        // Tablist de categorias do avatar — navegação por setas (padrão ARIA tablist)
        var catLabels = ['Corpo', 'Rosto', 'Cabelo', 'Olhos', 'Pelos faciais', 'Acessórios', 'Roupas', 'Fundo'];

        function _updateAvatarTabSelection(tablist) {
            tablist.querySelectorAll('.tFegI.E9Sws[role="tab"]').forEach(function(tab, idx) {
                var isSelected = !!tab.querySelector('.eUXKx.FDKtw') || tab.classList.contains('_1Yfh6');
                tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
                tab.setAttribute('tabindex', isSelected ? '0' : '-1');
                tab.setAttribute('aria-label', catLabels[idx] || 'Categoria ' + (idx + 1));
            });
        }

        var tablistEl = document.querySelector('._1qsHg');
        if (tablistEl) {
            // Atualiza aria-selected e tabindex a cada ciclo (React muda seleção sem ARIA)
            _updateAvatarTabSelection(tablistEl);

            // Configuração única: roles + listeners
            if (!tablistEl.getAttribute('data-duofix-tablist')) {
                tablistEl.setAttribute('role', 'tablist');
                tablistEl.setAttribute('aria-label', 'Partes do avatar');
                tablistEl.setAttribute('data-duofix-tablist', 'true');

                tablistEl.querySelectorAll('.tFegI.E9Sws').forEach(function(tab, idx) {
                    tab.setAttribute('role', 'tab');
                    tab.querySelectorAll('img._1Q57u:not([data-duofix])').forEach(function(img) {
                        img.setAttribute('alt', '');
                        img.setAttribute('aria-hidden', 'true');
                        img.setAttribute('data-duofix', 'true');
                    });
                    // Atualiza aria-selected após clique do React
                    tab.addEventListener('click', function() {
                        setTimeout(function() { _updateAvatarTabSelection(tablistEl); }, 100);
                    });
                });

                // Navegação por setas — padrão ARIA Authoring Practices para tablist
                tablistEl.addEventListener('keydown', function(e) {
                    var tabs = Array.from(tablistEl.querySelectorAll('.tFegI.E9Sws[role="tab"]'));
                    var idx = tabs.indexOf(document.activeElement);
                    if (idx === -1) return;
                    var next = -1;
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
                    if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   next = (idx - 1 + tabs.length) % tabs.length;
                    if (next !== -1) { e.preventDefault(); tabs[next].focus(); }
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tabs[idx].click(); }
                });
            }
        }

        // Radiogroups: associa label da seção + rotula cada radio com cor ou índice
        document.querySelectorAll('._2ygNc').forEach(function(section, sIdx) {
            var labelEl = section.querySelector('span._3nniu');
            var rg = section.querySelector('[role="radiogroup"]');
            if (!labelEl || !rg) return;
            var groupName = labelEl.textContent.trim();
            if (!labelEl.id) labelEl.id = 'duofix-rg-label-' + sIdx;
            rg.setAttribute('aria-labelledby', labelEl.id);
            var radios = rg.querySelectorAll('[role="radio"]');
            var total = radios.length;
            radios.forEach(function(radio, rIdx) {
                var label;
                // Rótulos fixos têm prioridade sobre extração de cor.
                // Cobre grupos com swatch .Wi9di (Tom da pele) e canvas (Corpo, etc.)
                var fixedLabels = _avatarCanvasLabels[groupName];
                if (fixedLabels && fixedLabels[rIdx] !== undefined) {
                    label = groupName + ': ' + fixedLabels[rIdx] + ' (' + (rIdx + 1) + ' de ' + total + ')';
                } else {
                    var colorDiv = radio.querySelector('.Wi9di');
                    if (colorDiv) {
                        // Swatch de cor: extrai RGB do style inline ou computado
                        var bg = colorDiv.style.background || colorDiv.style.backgroundColor || '';
                        var m = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
                        if (!m) {
                            var cs = window.getComputedStyle(colorDiv);
                            bg = cs.background || cs.backgroundColor || '';
                            m = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
                        }
                        if (m) {
                            var colorName = _avatarColorName(+m[1], +m[2], +m[3], groupName);
                            label = groupName + ': ' + colorName + ' (' + (rIdx + 1) + ' de ' + total + ')';
                        } else {
                            label = groupName + ' ' + (rIdx + 1) + ' de ' + total;
                        }
                    } else {
                        // Canvas sem rótulo fixo: rótulo genérico de posição
                        label = groupName + ' ' + (rIdx + 1) + ' de ' + total;
                    }
                }
                radio.setAttribute('aria-label', label);
            });
        });
    }

    // --- Super (/settings/super) ---
    if (path === '/settings/super') {
        document.title = 'Duolingo - Configurações Super';

        // "Gerenciar assinatura" h1 → h2 nativo (logo já é h1)
        document.querySelectorAll('h1._2J1Sk:not([data-duofix-super-h2])').forEach(function(h1) {
            h1.setAttribute('data-duofix-super-h2', 'true');
            h1.setAttribute('aria-hidden', 'true');
            var h2 = document.createElement('h2');
            h2.className = 'duofix-sr-only';
            h2.textContent = h1.textContent.trim();
            h1.parentNode.insertBefore(h2, h1);
        });

        // Seções ._203-l ("Benefícios do Super Duolingo") → h3
        // Guard data-duofix-h2 impede re-aplicação pelo bloco geral startsWith('/settings/')
        document.querySelectorAll('._203-l:not([data-duofix-h2])').forEach(function(el) {
            el.setAttribute('role', 'heading');
            el.setAttribute('aria-level', '3');
            el.setAttribute('data-duofix-h2', 'true');
        });

        // h4.qyEhl (itens de benefício) → texto simples; remove semântica de heading
        document.querySelectorAll('h4.qyEhl:not([data-duofix-benefit-text])').forEach(function(h4) {
            h4.setAttribute('data-duofix-benefit-text', 'true');
            h4.setAttribute('role', 'none');
        });

        // "Plano atual" → h4 nativo (busca por texto, qualquer elemento)
        var _superRoot = document.querySelector('[role="main"], .wl71D') || document.body;
        var superEls = _superRoot.querySelectorAll('*:not([data-duofix-super-h4])');
        for (var spi = 0; spi < superEls.length; spi++) {
            var spEl = superEls[spi];
            if (spEl.children.length === 0 && /^plano atual$/i.test(spEl.textContent.trim())) {
                spEl.setAttribute('data-duofix-super-h4', 'true');
                spEl.setAttribute('aria-hidden', 'true');
                var spH4 = document.createElement('h4');
                spH4.className = 'duofix-sr-only';
                spH4.textContent = spEl.textContent.trim();
                spEl.parentNode.insertBefore(spH4, spEl);
                break;
            }
        }

        // Imagens decorativas e logo Super
        document.querySelectorAll('img._22aYT._219j-:not([data-duofix])').forEach(function(img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('data-duofix', 'true');
        });
        document.querySelectorAll('img.ZEFkS._24WQp:not([data-duofix])').forEach(function(img) {
            img.setAttribute('alt', 'Super Duolingo');
            img.setAttribute('data-duofix', 'true');
        });
        document.querySelectorAll('img._1xOxM:not([data-duofix]), img._1W2Dt:not([data-duofix])').forEach(function(img) {
            img.setAttribute('alt', '');
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('data-duofix', 'true');
        });

        // Botões: "Desativar" com complemento; "Sair" com label explícito; "Ativar" com nome do benefício
        document.querySelectorAll('button._2paU5:not([data-duofix-super-btn])').forEach(function(btn) {
            btn.setAttribute('data-duofix-super-btn', 'true');
            var text = btn.textContent.trim();
            if (text.includes('Desativar')) {
                btn.setAttribute('aria-label', 'Desativar Vidas ilimitadas');
            } else if (text.includes('Sair')) {
                btn.setAttribute('aria-label', 'Sair da conta');
            } else if (text.includes('Ativar')) {
                var li = btn.closest('li._17J_p');
                var benefitEl = li && li.querySelector('h4.qyEhl, [data-duofix-benefit-text]');
                var benefitText = benefitEl ? benefitEl.textContent.trim() : '';
                btn.setAttribute('aria-label', benefitText ? 'Ativar ' + benefitText : 'Ativar');
            }
        });

        // Contraste: ._3bZi_ (#777777 = 4.47:1) → #666666
        document.querySelectorAll('._3bZi_:not([data-duofix-contrast])').forEach(function(el) {
            el.style.color = '#666666';
            el.setAttribute('data-duofix-contrast', 'true');
        });

        fixSettingsReadingOrder();
    }

    // --- Perfil (/settings/profile) ---
    if (path === '/settings/profile') {
        document.title = 'Duolingo - Configurações Perfil';

        document.querySelectorAll('h1._2J1Sk:not([data-duofix-profile-h2])').forEach(function(h1) {
            h1.setAttribute('data-duofix-profile-h2', 'true');
            h1.setAttribute('aria-hidden', 'true');
            var h2 = document.createElement('h2');
            h2.className = 'duofix-sr-only';
            h2.textContent = h1.textContent.trim();
            h1.parentNode.insertBefore(h2, h1);
        });

        // Avatar: oculta label "Avatar" e inicial; adiciona aria-label ao link
        var avatarSection = document.querySelector('._1V_7V:not([data-duofix-avatar-section])');
        if (avatarSection) {
            avatarSection.setAttribute('data-duofix-avatar-section', 'true');
            var avatarLabel = avatarSection.querySelector('label.rPUWm');
            if (avatarLabel) avatarLabel.setAttribute('aria-hidden', 'true');
            var initialDiv = avatarSection.querySelector('._1N32S');
            if (initialDiv) initialDiv.setAttribute('aria-hidden', 'true');
            var avatarLink = avatarSection.querySelector('a._1VC2W');
            if (avatarLink && !avatarLink.getAttribute('aria-label')) {
                avatarLink.setAttribute('aria-label', 'Avatar');
            }
        }

        // Botões ícone dentro dos campos de formulário
        document.querySelectorAll('._3zSI5:not([data-duofix-profile-field])').forEach(function(field) {
            field.setAttribute('data-duofix-profile-field', 'true');
            var label = field.querySelector('label._17QjI');
            var btn = field.querySelector('button.ypJiL._1gEmM.rQJD2');
            if (!label || !btn) return;
            var fieldName = label.textContent.trim();
            var isClearBtn = btn.classList.contains('_3as_M');
            btn.setAttribute('aria-label', isClearBtn
                ? ('Limpar campo ' + fieldName)
                : ('Mostrar ou ocultar ' + fieldName));
        });

        // Contraste: .c0ApZ span (#777777) → #666666
        document.querySelectorAll('.c0ApZ span:not([data-duofix-contrast])').forEach(function(el) {
            el.style.color = '#666666';
            el.setAttribute('data-duofix-contrast', 'true');
        });
        // Contraste: a.hBgxi "Exportar os meus dados" (#afafaf) → #666666
        document.querySelectorAll('a.hBgxi:not([data-duofix-contrast])').forEach(function(el) {
            el.style.color = '#666666';
            el.setAttribute('data-duofix-contrast', 'true');
        });
        // Contraste: a._2FVDQ "Excluir a minha conta" (#ff4b4b) → #cc0000
        document.querySelectorAll('a._2FVDQ:not([data-duofix-contrast])').forEach(function(el) {
            el.style.color = '#cc0000';
            el.setAttribute('data-duofix-contrast', 'true');
        });

        fixSettingsReadingOrder();
    }

    // --- Account, Notifications, Courses, LinkedIn, Schools, Social, Privacy ---
    if (path.startsWith('/settings/')) {
        if (path === '/settings/account')       document.title = 'Duolingo - Configurações Conta';
        if (path === '/settings/notifications') document.title = 'Duolingo - Configurações Notificações';
        if (path === '/settings/courses')       document.title = 'Duolingo - Perfil Cursos';
        if (path === '/settings/linkedin')      document.title = 'Duolingo - Configurações Score no LinkedIn';
        if (path === '/settings/schools')       document.title = 'Duolingo - Duolingo for Schools';
        if (path === '/settings/social')        document.title = 'Duolingo - Contas em redes sociais';
        if (path === '/settings/privacy')       document.title = 'Duolingo - Configurações de privacidade';

        document.querySelectorAll('._203-l:not([data-duofix-h2])').forEach(function(h2) {
            h2.setAttribute('data-duofix-h2', 'true');
            h2.setAttribute('role', 'heading');
            h2.setAttribute('aria-level', '2');
        });

        // "Preferências" h1 → h2 (logo já é h1)
        if (path === '/settings/account') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-account-h2])').forEach(function(h1) {
                h1.setAttribute('role', 'heading');
                h1.setAttribute('aria-level', '2');
                h1.setAttribute('data-duofix-account-h2', 'true');
            });

            // "Experiência" e "Visual" → h3 (subseções da página de conta)
            var accountH3Texts = ['Experiência', 'Visual'];
            var _accountRoot = document.querySelector('[role="main"], .wl71D') || document.body;
            accountH3Texts.forEach(function(text) {
                var els = _accountRoot.querySelectorAll('*:not([data-duofix-account-h3])');
                for (var i = 0; i < els.length; i++) {
                    var el = els[i];
                    if (el.children.length === 0 && el.textContent.trim() === text) {
                        el.setAttribute('data-duofix-account-h3', 'true');
                        el.setAttribute('aria-hidden', 'true');
                        var h3 = document.createElement('h3');
                        h3.className = 'duofix-sr-only';
                        h3.textContent = text;
                        el.parentNode.insertBefore(h3, el);
                        break;
                    }
                }
            });
        }

        // "Cursos" h1 → h2 nativo (logo já é h1)
        if (path === '/settings/courses') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-courses-h2])').forEach(function(h1) {
                h1.setAttribute('data-duofix-courses-h2', 'true');
                h1.setAttribute('aria-hidden', 'true');
                var h2 = document.createElement('h2');
                h2.className = 'duofix-sr-only';
                h2.textContent = h1.textContent.trim();
                h1.parentNode.insertBefore(h2, h1);
            });
        }

        // "Notificações" h1 → h2 nativo; "Geral" e "Lembretes diários" → h3 nativo
        if (path === '/settings/notifications') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-notif-h2])').forEach(function(h1) {
                h1.setAttribute('data-duofix-notif-h2', 'true');
                h1.setAttribute('aria-hidden', 'true');
                var h2 = document.createElement('h2');
                h2.className = 'duofix-sr-only';
                h2.textContent = h1.textContent.trim();
                h1.parentNode.insertBefore(h2, h1);
            });

            // "Geral" e "Lembretes diários" → h3 nativo
            var notifH3Texts = ['Geral', 'Lembretes diários'];
            var _notifRoot = document.querySelector('[role="main"], .wl71D') || document.body;
            notifH3Texts.forEach(function(text) {
                _notifRoot.querySelectorAll('*:not([data-duofix-notif-h3])').forEach(function(el) {
                    if (el.children.length === 0 && el.textContent.trim() === text) {
                        el.setAttribute('data-duofix-notif-h3', 'true');
                        el.setAttribute('aria-hidden', 'true');
                        var h3 = document.createElement('h3');
                        h3.className = 'duofix-sr-only';
                        h3.textContent = text;
                        el.parentNode.insertBefore(h3, el);
                    }
                });
            });

            // Separadores hr._3D1uH: decorativos — ignorar pelo leitor
            document.querySelectorAll('hr._3D1uH:not([data-duofix-sep])').forEach(function(hr) {
                hr.setAttribute('aria-hidden', 'true');
                hr.setAttribute('role', 'presentation');
                hr.setAttribute('data-duofix-sep', 'true');
            });

            // Contraste: ._24YAw "E-mail" (#777777 sobre branco = 4.47:1, mínimo 4.5:1)
            // Usa #666666 (5.74:1) para conformidade WCAG AA.
            document.querySelectorAll('._24YAw:not([data-duofix-contrast])').forEach(function(el) {
                el.style.color = '#666666';
                el.setAttribute('data-duofix-contrast', 'true');
            });
        }

        document.querySelectorAll('li.Ej0kW:not([data-duofix-course])').forEach(function(li) {
            li.setAttribute('data-duofix-course', 'true');
            var langName = li.querySelector('._1pWku');
            // Botão de remoção: tenta data-test="reset" primeiro, depois qualquer botão na linha
            var btn = li.querySelector('button[data-test="reset"]') ||
                li.querySelector('button._2rQ98') ||
                li.querySelector('button');
            // Bandeira do curso (._14sul): decorativa — o idioma é lido via ._1pWku
            var img = li.querySelector('._14sul');
            if (img) {
                img.setAttribute('alt', '');
                img.setAttribute('aria-hidden', 'true');
            }
            if (langName && btn) {
                btn.setAttribute('aria-label', 'Remover ' + langName.textContent.trim());
                btn.setAttribute('aria-haspopup', 'dialog');
                // Registra este botão como trigger para devolução de foco ao fechar a modal
                if (!btn._duofixRemoveTriggerBound) {
                    btn._duofixRemoveTriggerBound = true;
                    btn.addEventListener('click', function() {
                        window._duofixCourseRemovalTrigger = btn;
                    });
                }
            }
        });

        // Contraste: ._2WGIW (#777777 sobre branco = 4.47:1) → #666666 (5.74:1)
        document.querySelectorAll('._2WGIW:not([data-duofix-contrast])').forEach(function(el) {
            el.style.color = '#666666';
            el.setAttribute('data-duofix-contrast', 'true');
        });

        // Contraste: botão Remover de curso/LinkedIn (._2rQ98 > ._9lHjd: #ff4b4b sobre branco = 3.3:1)
        // Escurece para #cc0000 (~5.9:1) mantendo cor vermelha de ação destrutiva.
        document.querySelectorAll('button._2rQ98 ._9lHjd:not([data-duofix-contrast])').forEach(function(span) {
            span.style.color = '#cc0000';
            span.setAttribute('data-duofix-contrast', 'true');
        });

        // "Score no LinkedIn" h1 → h2 nativo
        if (path === '/settings/linkedin') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-linkedin-h2])').forEach(function(h1) {
                h1.setAttribute('data-duofix-linkedin-h2', 'true');
                h1.setAttribute('aria-hidden', 'true');
                var h2 = document.createElement('h2');
                h2.className = 'duofix-sr-only';
                h2.textContent = h1.textContent.trim();
                h1.parentNode.insertBefore(h2, h1);
            });
        }

        // "Duolingo for Schools" h1 → h2 nativo; "Entre em uma turma" → h3 nativo
        if (path === '/settings/schools') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-schools-h2])').forEach(function(h1) {
                h1.setAttribute('data-duofix-schools-h2', 'true');
                h1.setAttribute('aria-hidden', 'true');
                var h2 = document.createElement('h2');
                h2.className = 'duofix-sr-only';
                h2.textContent = h1.textContent.trim();
                h1.parentNode.insertBefore(h2, h1);
            });
            var _schoolsRoot = document.querySelector('[role="main"], .wl71D') || document.body;
            var allEls = _schoolsRoot.querySelectorAll('*:not([data-duofix-schools-h3])');
            for (var si = 0; si < allEls.length; si++) {
                var sel = allEls[si];
                if (sel.children.length === 0 && /entre em uma turma/i.test(sel.textContent.trim())) {
                    sel.setAttribute('data-duofix-schools-h3', 'true');
                    sel.setAttribute('aria-hidden', 'true');
                    var sh3 = document.createElement('h3');
                    sh3.className = 'duofix-sr-only';
                    sh3.textContent = sel.textContent.trim();
                    sel.parentNode.insertBefore(sh3, sel);
                    break;
                }
            }
        }

        // "Contas em redes sociais" h1 → h2 nativo
        if (path === '/settings/social') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-social-h2])').forEach(function(h1) {
                h1.setAttribute('data-duofix-social-h2', 'true');
                h1.setAttribute('aria-hidden', 'true');
                var h2 = document.createElement('h2');
                h2.className = 'duofix-sr-only';
                h2.textContent = h1.textContent.trim();
                h1.parentNode.insertBefore(h2, h1);
            });
        }

        // "Configurações de privacidade" h1 → h2 nativo; contraste ._36Fgp
        if (path === '/settings/privacy') {
            document.querySelectorAll('h1._2J1Sk:not([data-duofix-privacy-h2])').forEach(function(h1) {
                h1.setAttribute('data-duofix-privacy-h2', 'true');
                h1.setAttribute('aria-hidden', 'true');
                var h2 = document.createElement('h2');
                h2.className = 'duofix-sr-only';
                h2.textContent = h1.textContent.trim();
                h1.parentNode.insertBefore(h2, h1);
            });

            // Contraste: ._36Fgp (#777777 sobre branco = 4.47:1) → #666666 (5.74:1)
            document.querySelectorAll('._36Fgp:not([data-duofix-contrast])').forEach(function(el) {
                el.style.color = '#666666';
                el.setAttribute('data-duofix-contrast', 'true');
            });
        }

        document.querySelectorAll('li._3kq-_:not([data-duofix-linkedin])').forEach(function(li) {
            li.setAttribute('data-duofix-linkedin', 'true');
            var img = li.querySelector('._3Ednk > img, ._3Ednk img');
            var score = li.querySelector('._2XaUd');
            var btn = li.querySelector('button._2rQ98, button._2Eokw');

            // Tenta identificar o idioma/país pelo src da imagem ou por React fiber
            var lang = 'Idioma';
            if (img) {
                if (img.src.includes('bbe17e16aa4a106032d8e3521eaed13e')) lang = 'Inglês';
                else {
                    // Tenta React fiber para extrair nome do idioma/país
                    try {
                        var fKey = Object.keys(img).find(function(k) {
                            return k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance');
                        });
                        if (fKey) {
                            var fiber = img[fKey];
                            var depth = 0;
                            while (fiber && depth < 12) {
                                var p = fiber.memoizedProps || {};
                                if (p.language && typeof p.language === 'string') { lang = p.language; break; }
                                if (p.fromLanguage && typeof p.fromLanguage === 'string') { lang = p.fromLanguage; break; }
                                if (p.country && typeof p.country === 'string') { lang = p.country; break; }
                                fiber = fiber.return;
                                depth++;
                            }
                        }
                    } catch (e) {}
                }
                var scoreText = score ? score.textContent.trim() : '';
                // A bandeira anuncia o idioma; o span de pontuação anuncia o valor
                img.setAttribute('alt', lang);
                img.setAttribute('data-duofix-flag', 'true');
                // Oculta o span numérico do leitor e substitui por descrição completa
                if (score && !score.getAttribute('data-duofix-score')) {
                    score.setAttribute('aria-hidden', 'true');
                    score.setAttribute('data-duofix-score', 'true');
                    var srScore = document.createElement('span');
                    srScore.className = 'duofix-sr-only';
                    srScore.textContent = lang + ': ' + scoreText + ' pontos';
                    li.insertBefore(srScore, li.firstChild);
                }
            }

            // Rótulo do botão Remover com contexto de idioma e pontuação
            if (btn && !btn.getAttribute('data-duofix-remover')) {
                var scoreText2 = score ? score.textContent.trim() : '';
                btn.setAttribute('aria-label', 'Remover Score LinkedIn - ' + lang + ', ' + scoreText2 + ' pontos');
                btn.setAttribute('data-duofix-remover', 'true');
            }

            // Contraste: "Remover" em vermelho #ff4b4b sobre branco (3.3:1 < 4.5:1)
            // Escurece para #cc0000 (~5.9:1) mantendo cor vermelha de ação destrutiva.
            li.querySelectorAll('button._2rQ98 ._9lHjd:not([data-duofix-contrast])').forEach(function(span) {
                span.style.color = '#cc0000';
                span.setAttribute('data-duofix-contrast', 'true');
            });
        });

        document.querySelectorAll('select._2bftX:not([data-duofix-select])').forEach(function(sel) {
            sel.setAttribute('data-duofix-select', 'true');
            sel.setAttribute('aria-label', 'Horário do lembrete diário');
        });

        fixSettingsReadingOrder();
    }

    // --- Friend Updates (/friend-updates) ---
    if (path === '/friend-updates') {
        document.title = 'Duolingo - Atualizações de amigos';

        // Landmark principal (esta página não usa a estrutura wl71D)
        var friendMain = document.querySelector('._1bKCJ:not([role="main"])');
        if (friendMain) {
            friendMain.setAttribute('role', 'main');
            if (!friendMain.id) friendMain.id = 'duofix-main';
        }

        // "Atualizações de amigos" → h2 nativo (NVDA não re-indexa role="heading" dinâmico)
        document.querySelectorAll('._2AVpJ:not([data-duofix-h2])').forEach(function(el) {
            el.setAttribute('data-duofix-h2', 'true');
            el.setAttribute('aria-hidden', 'true');
            var h2 = document.createElement('h2');
            h2.className = 'duofix-sr-only';
            h2.textContent = el.textContent.trim();
            el.parentNode.insertBefore(h2, el);
        });

        // "Anteriores" é texto separador (não é link) — oculta apenas as linhas decorativas
        document.querySelectorAll('._3rgyV:not([data-duofix-sep])').forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('data-duofix-sep', 'true');
        });

        // Fotos e letras-iniciais dos amigos no feed: decorativas (o nome é anunciado pelo link ._3uy9e).
        document.querySelectorAll('img._1yM9n:not([data-duofix-fu-img])').forEach(function(img) {
            img.setAttribute('aria-hidden', 'true');
            img.setAttribute('alt', '');
            img.setAttribute('data-duofix-fu-img', 'true');
        });
        document.querySelectorAll('div.XS0Dh._1N32S:not([data-duofix-fu-img])').forEach(function(el) {
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('data-duofix-fu-img', 'true');
        });

        // Links de avatar no feed: filho oculto ao AT → link sem texto legível.
        // O link do nome em ._3uy9e já permite navegar ao perfil; ocultar o duplicado.
        document.querySelectorAll('._3NHGm > a[href*="?via=friend-updates"]:not([data-duofix-avatar-link])').forEach(function(a) {
            a.setAttribute('aria-hidden', 'true');
            a.setAttribute('tabindex', '-1');
            a.setAttribute('data-duofix-avatar-link', 'true');
        });

        // COMEMORE/FEITO: setup inicial — label com nome do amigo
        document.querySelectorAll('button._38b4b:not([data-duofix-kudos])').forEach(function(btn) {
            btn.setAttribute('data-duofix-kudos', 'true');
            btn.setAttribute('aria-haspopup', 'true');
            btn.setAttribute('aria-expanded', 'false');
            var item = btn.closest('._2tJ8I');
            var nameEl = item ? item.querySelector('._1C9lp') : null;
            var friendName = nameEl ? nameEl.textContent.trim() : '';
            var isFEITO = btn.classList.contains('_2_3df');
            if (friendName) {
                btn.setAttribute('aria-label', isFEITO
                    ? ('Feito para ' + friendName + ', expandir reações')
                    : ('Comemore ' + friendName + ', expandir reações'));
            }
        });

        // COMEMORE/FEITO: atualização dinâmica — reações no popup e aria-expanded
        document.querySelectorAll('button._38b4b[data-duofix-kudos]').forEach(function(btn) {
            var item = btn.closest('._2tJ8I');
            if (!item) return;

            // Imagens de reação: role="button" + label por tipo (igual ao perfil)
            item.querySelectorAll('img._3WQcN:not([data-duofix-reaction])').forEach(function(img) {
                var label = typeof _kudosReactionLabel === 'function'
                    ? _kudosReactionLabel(img.getAttribute('src'))
                    : 'Reação';
                img.setAttribute('role', 'button');
                img.setAttribute('tabindex', '0');
                img.setAttribute('alt', label);
                img.setAttribute('aria-label', label);
                img.setAttribute('data-duofix-reaction', 'true');
            });

            // aria-expanded reflete estado real do popup (não depende de clique)
            var popup = item.querySelector('div._3zpnU._37pE2');
            btn.setAttribute('aria-expanded', popup ? 'true' : 'false');

            // Navegação por teclado dentro do popup (igual ao perfil)
            if (popup && typeof _setupKudosPopup === 'function') {
                var fakeContainer = { querySelector: function() { return btn; } };
                _setupKudosPopup(popup, fakeContainer);
            }
        });

        // Link de contagem de reações → label acessível
        document.querySelectorAll('a._VSbu:not([data-duofix-reactions])').forEach(function(link) {
            link.setAttribute('data-duofix-reactions', 'true');
            var item = link.closest('._2tJ8I');
            var nameEl = item ? item.querySelector('._1C9lp') : null;
            var friendName = nameEl ? nameEl.textContent.trim() : '';
            var countEl = link.querySelector('span.Gh-rv');
            var count = countEl ? countEl.textContent.trim() : '';
            if (friendName) {
                var countLabel = count === '1' ? '1 reação' : (count || '0') + ' reações';
                link.setAttribute('aria-label', 'Ver ' + countLabel + ' para ' + friendName);
            }
        });

        // Número de comemorações
        document.querySelectorAll('span.Gh-rv:not([data-duofix-num])').forEach(function(span) {
            span.setAttribute('data-duofix-num', 'true');
            var n = parseInt(span.textContent.trim(), 10);
            span.setAttribute('aria-label', n === 1 ? '1 comemorou' : (n || span.textContent.trim()) + ' comemoraram');
        });
    }

    // Elementos decorativos invisíveis globalmente nas configurações
    document.querySelectorAll('img:not([alt]), hr._3D1uH, ._1N32S').forEach(function(el) {
        if (el.tagName === 'IMG') el.setAttribute('alt', '');
        el.setAttribute('aria-hidden', 'true');
        if (el.tagName === 'HR') el.setAttribute('role', 'presentation');
    });
}

// ─── fixSettingsReadingOrder ──────────────────────────────────────────────────
//
// Nas páginas de configurações, a sidebar (menu Conta/Assinatura/Sair) vem ANTES
// do conteúdo principal no DOM, mas visualmente aparece à esquerda.
// Reordena para que o conteúdo seja lido antes da sidebar.
//
function fixSettingsReadingOrder() {
    // Nas páginas de configurações, o layout tem dois elementos filhos diretos de main:
    //   1. ._2SBm1 (sidebar: Conta, Assinatura, Suporte, Sair) — vem PRIMEIRO no DOM
    //   2. ._2HEhk (conteúdo principal: Cursos, Score no LinkedIn, etc.) — vem depois
    // Para o leitor de tela, a ordem correta é: conteúdo → sidebar.
    // Solução: move ._2HEhk para antes de ._2SBm1 no DOM e aplica CSS order para
    // preservar o layout visual (sidebar à esquerda, conteúdo à direita).
    var main = document.querySelector('.wl71D[role="main"]');
    if (!main || main.hasAttribute('data-duofix-settings-order')) return;

    var sidebar = main.querySelector(':scope > ._2SBm1');
    var content = main.querySelector(':scope > ._2HEhk');
    if (!sidebar || !content) return;

    // Troca somente se sidebar precede o conteúdo no DOM
    if (sidebar.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING) {
        main.insertBefore(content, sidebar);
        // CSS order: conteúdo permanece visualmente à direita, sidebar à esquerda
        content.style.order = '1';
        sidebar.style.order = '0';
        main.setAttribute('data-duofix-settings-order', 'true');
    }
}

// ─── fixCourseRemovalModal ────────────────────────────────────────────────────
// Aplica semântica de dialog ARIA à modal de confirmação de remoção de curso.
// Classes: .rs95t._3fIZ6._19idO (aparece em #overlays ao clicar em Remover curso).
function fixCourseRemovalModal() {
    var modal = document.querySelector('._19idO');
    if (!modal) return;

    // 1. Semântica de dialog (a modal não tem role nativo)
    if (!modal.getAttribute('role')) {
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('tabindex', '-1');
    }

    // 2. "Tem certeza que quer remover o curso de espanhol?" → h2
    var titleEl = modal.querySelector('._2ac0P:not([data-duofix-h2])');
    if (titleEl) {
        titleEl.setAttribute('role', 'heading');
        titleEl.setAttribute('aria-level', '2');
        if (!titleEl.id) titleEl.id = 'duofix-course-removal-title';
        titleEl.setAttribute('data-duofix-h2', 'true');
    }
    if (!modal.getAttribute('aria-labelledby') && modal.querySelector('#duofix-course-removal-title')) {
        modal.setAttribute('aria-labelledby', 'duofix-course-removal-title');
    }

    // 3. Imagem de coruja (._2RLC5) → decorativa
    modal.querySelectorAll('._2RLC5:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });

    // 4. Contraste: ._3OWkn (#777777 sobre branco = 4.47:1, mínimo 4.5:1)
    //    Usa #666666 (5.74:1) para conformidade WCAG AA.
    modal.querySelectorAll('._3OWkn:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#666666';
        el.setAttribute('data-duofix-contrast', 'true');
    });
}

// ─── observeCourseRemovalModal ────────────────────────────────────────────────
// Observa a abertura da modal de remoção de curso em #overlays:
// – Move foco para o h2 interno ao abrir
// – Prende Tab/Shift+Tab dentro da modal (focus trap)
// – Cancelar e Esc devolvem foco ao botão "Remover" que originou a abertura
function observeCourseRemovalModal() {
    var overlays = document.getElementById('overlays');
    if (!overlays || overlays._duofixCourseRemovalObserved) return;
    overlays._duofixCourseRemovalObserved = true;

    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var modal = (node.classList && node.classList.contains('_19idO')) ? node
                    : (node.querySelector ? node.querySelector('._19idO') : null);
                if (!modal) return;

                // Aplica correções de acessibilidade
                fixCourseRemovalModal();

                // Lê o trigger registrado pelo botão clicado em fixSettingsPages()
                var savedFocus = window._duofixCourseRemovalTrigger || document.activeElement;

                // Move foco para o h2 da modal
                setTimeout(function() {
                    var heading = modal.querySelector('[role="heading"]');
                    if (heading) {
                        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
                        heading.focus();
                    }
                }, 80);

                function returnFocus() {
                    if (savedFocus && document.contains(savedFocus)) savedFocus.focus();
                    window._duofixCourseRemovalTrigger = null;
                }

                // Cancelar → devolver foco ao botão de origem
                // Tenta seletor específico; fallback: qualquer botão com texto "Cancelar" na modal
                var cancelBtn = modal.querySelector('[data-test="notification-drawer-no-thanks-button"]') ||
                    Array.from(modal.querySelectorAll('button')).find(function(b) {
                        return /cancelar/i.test(b.textContent.trim());
                    });
                if (cancelBtn) {
                    cancelBtn.addEventListener('click', function() { setTimeout(returnFocus, 80); });
                }

                // ESC → devolver foco ao botão de origem
                function handleEsc(e) {
                    if (e.key !== 'Escape') return;
                    document.removeEventListener('keydown', handleEsc, true);
                    setTimeout(returnFocus, 80);
                }
                document.addEventListener('keydown', handleEsc, true);

                // Confirmar remoção → limpa trigger (item some da lista)
                var removeBtn = modal.querySelector('[data-test="notification-button"]') ||
                    Array.from(modal.querySelectorAll('button')).find(function(b) {
                        return /remover/i.test(b.textContent.trim());
                    });
                if (removeBtn) {
                    removeBtn.addEventListener('click', function() {
                        document.removeEventListener('keydown', handleEsc, true);
                        window._duofixCourseRemovalTrigger = null;
                    });
                }

                // Modal removida do DOM (ex: Esc tratado pelo React) → devolve foco se trigger ainda válido
                var removalWatcher = new MutationObserver(function() {
                    if (!document.contains(modal)) {
                        removalWatcher.disconnect();
                        document.removeEventListener('keydown', handleEsc, true);
                        if (window._duofixCourseRemovalTrigger) setTimeout(returnFocus, 80);
                    }
                });
                removalWatcher.observe(overlays, { childList: true, subtree: true });

                // Focus trap: Tab e Shift+Tab ficam dentro da modal
                modal.addEventListener('keydown', function(e) {
                    if (e.key !== 'Tab') return;
                    var focusable = Array.from(modal.querySelectorAll(
                        'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                    )).filter(function(el) {
                        return el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null;
                    });
                    if (!focusable.length) return;
                    var first = focusable[0];
                    var last = focusable[focusable.length - 1];
                    if (e.shiftKey && document.activeElement === first) {
                        e.preventDefault();
                        last.focus();
                    } else if (!e.shiftKey && document.activeElement === last) {
                        e.preventDefault();
                        first.focus();
                    }
                });
            });
        });
    }).observe(overlays, { childList: true, subtree: true });
}

// ─── fixLanguagesModal ────────────────────────────────────────────────────────
// Corrige a modal "Todos os idiomas" (._1yFTM._3fFQQ.FohH5.OEob0 com ._3Rvts).
function fixLanguagesModal() {
    var modal = document.querySelector('._1yFTM._3fFQQ.FohH5.OEob0');
    // Distingue da modal de amigos que também usa OEob0
    if (!modal || modal.querySelector('[data-test="friend-following-list"]')) return;

    // Título: "Todos os idiomas" → h2 com id, modal aponta aria-labelledby
    var titleEl = modal.querySelector('._3Rvts:not([data-duofix-h2])');
    if (titleEl) {
        if (!titleEl.id) titleEl.id = 'duofix-languages-modal-title';
        titleEl.setAttribute('role', 'heading');
        titleEl.setAttribute('aria-level', '2');
        titleEl.setAttribute('data-duofix-h2', 'true');
        if (!titleEl.getAttribute('data-duofix-contrast')) {
            titleEl.style.color = '#666666';
            titleEl.setAttribute('data-duofix-contrast', 'true');
        }
    }
    var titleId = modal.querySelector('#duofix-languages-modal-title');
    if (titleId && modal.getAttribute('aria-labelledby') !== 'duofix-languages-modal-title') {
        modal.setAttribute('aria-labelledby', 'duofix-languages-modal-title');
        modal.removeAttribute('aria-label');
    }

    // HR separador → oculto
    modal.querySelectorAll('hr._30ja8:not([data-duofix])').forEach(function(hr) {
        hr.setAttribute('aria-hidden', 'true');
        hr.setAttribute('role', 'presentation');
        hr.setAttribute('data-duofix', 'true');
    });

    // Links de idioma: rótulo combinando nome + XP; imagens e seta decorativas
    modal.querySelectorAll('a._1QdQa:not([data-duofix-lang-link])').forEach(function(link) {
        link.setAttribute('data-duofix-lang-link', 'true');
        var nameEl = link.querySelector('._1sqld');
        var xpEl   = link.querySelector('.vAc4a');
        var name   = nameEl ? nameEl.textContent.trim() : '';
        var xp     = xpEl  ? xpEl.textContent.trim()  : '';
        if (name) link.setAttribute('aria-label', xp ? name + ': ' + xp : name);
        link.querySelectorAll('img._16TbE:not([data-duofix]), ._1BS4F:not([data-duofix])').forEach(function(el) {
            if (el.tagName === 'IMG') el.setAttribute('alt', '');
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('data-duofix', 'true');
        });
        if (xpEl && !xpEl.getAttribute('data-duofix-contrast')) {
            xpEl.style.color = '#666666';
            xpEl.setAttribute('data-duofix-contrast', 'true');
        }
    });

    // Botão fechar (div) → acessível via teclado
    var closeBtn = modal.querySelector('[data-test="close-button"]._2csbn:not([data-duofix-close])');
    if (closeBtn) {
        closeBtn.setAttribute('data-duofix-close', 'true');
        closeBtn.setAttribute('role', 'button');
        closeBtn.setAttribute('tabindex', '0');
        closeBtn.setAttribute('aria-label', 'Fechar');
        var closeImg = closeBtn.querySelector('img');
        if (closeImg) { closeImg.setAttribute('alt', ''); closeImg.setAttribute('aria-hidden', 'true'); }
        closeBtn.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeBtn.click(); }
        });
    }
}

// ─── observeLanguagesModal ────────────────────────────────────────────────────
// Observa a abertura da modal "Todos os idiomas" em #overlays:
// – Move foco para o h2 ao abrir
// – Devolve foco ao elemento que originou a abertura ao fechar (Esc ou botão fechar)
function observeLanguagesModal() {
    var overlays = document.getElementById('overlays');
    if (!overlays || overlays._duofixLanguagesObserved) return;
    overlays._duofixLanguagesObserved = true;

    var _triggerEl = null;

    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var modal = (node.classList && node.classList.contains('OEob0') &&
                             node.classList.contains('FohH5')) ? node
                    : (node.querySelector ? node.querySelector('._1yFTM._3fFQQ.FohH5.OEob0') : null);
                // Só processa a modal de idiomas (não a de amigos)
                if (!modal || modal.querySelector('[data-test="friend-following-list"]')) return;

                _triggerEl = document.activeElement;
                fixLanguagesModal();

                // Foco inicial no h2
                setTimeout(function() {
                    var heading = modal.querySelector('#duofix-languages-modal-title');
                    if (heading) {
                        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
                        heading.focus();
                    }
                }, 80);

                function returnFocus() {
                    if (_triggerEl && document.contains(_triggerEl)) _triggerEl.focus();
                    _triggerEl = null;
                }

                // Botão fechar → devolver foco
                var closeBtn = modal.querySelector('[data-test="close-button"]');
                if (closeBtn) {
                    closeBtn.addEventListener('click', function() { setTimeout(returnFocus, 80); });
                }

                // Esc → devolver foco
                function handleEsc(e) {
                    if (e.key !== 'Escape') return;
                    document.removeEventListener('keydown', handleEsc, true);
                    setTimeout(returnFocus, 80);
                }
                document.addEventListener('keydown', handleEsc, true);

                // Limpa listener se o modal sair do DOM
                new MutationObserver(function(muts, obs) {
                    if (!document.contains(modal)) {
                        document.removeEventListener('keydown', handleEsc, true);
                        obs.disconnect();
                    }
                }).observe(overlays, { childList: true, subtree: true });
            });
        });
    }).observe(overlays, { childList: true, subtree: true });
}

// ─── fixFriendsModal ─────────────────────────────────────────────────────────
// Corrige a modal "Segue / Seguidores" (._1yFTM._3fFQQ.FohH5.OEob0 com friend-following-list).
function fixFriendsModal() {
    var modal = document.querySelector('._1yFTM._3fFQQ.FohH5.OEob0');
    if (!modal || !modal.querySelector('[data-test="friend-following-list"]')) return;

    // Título da modal: reflete a tab activa
    function _updateModalLabel() {
        var activeTab = modal.querySelector('li._3NDYA.cwfCJ._3o5O9');
        var text = activeTab ? activeTab.textContent.trim() : 'Amigos';
        modal.setAttribute('aria-label', text);
    }
    _updateModalLabel();

    // HR separador → decorativo
    modal.querySelectorAll('hr._1vO97:not([data-duofix])').forEach(function(hr) {
        hr.setAttribute('aria-hidden', 'true');
        hr.setAttribute('role', 'presentation');
        hr.setAttribute('data-duofix', 'true');
    });

    // Botão fechar
    var closeBtn = modal.querySelector('[data-test="close-button"]._2csbn:not([data-duofix-close])');
    if (closeBtn) {
        closeBtn.setAttribute('data-duofix-close', 'true');
        closeBtn.setAttribute('role', 'button');
        closeBtn.setAttribute('tabindex', '0');
        closeBtn.setAttribute('aria-label', 'Fechar');
        var closeImg = closeBtn.querySelector('img');
        if (closeImg) { closeImg.setAttribute('alt', ''); closeImg.setAttribute('aria-hidden', 'true'); }
        closeBtn.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeBtn.click(); }
        });
    }

    // Tabs: ul._1SZs_._3Jy0n._2Rt1l
    var tablist = modal.querySelector('ul._1SZs_._3Jy0n._2Rt1l');
    if (!tablist) return;

    // Atualiza aria-selected sempre (React altera _3o5O9 sem avisar)
    tablist.querySelectorAll('li._3NDYA.cwfCJ').forEach(function(li) {
        var selected = li.classList.contains('_3o5O9');
        li.setAttribute('aria-selected', selected ? 'true' : 'false');
        li.setAttribute('tabindex',      selected ? '0'    : '-1');
    });

    if (tablist.hasAttribute('data-duofix-friends-tabs')) return;
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', 'Amigos');
    tablist.setAttribute('data-duofix-friends-tabs', 'true');

    tablist.querySelectorAll('li._3NDYA.cwfCJ').forEach(function(li) {
        li.setAttribute('role', 'tab');
        li.addEventListener('click', function() {
            setTimeout(function() {
                tablist.querySelectorAll('li._3NDYA.cwfCJ').forEach(function(t) {
                    var sel = t.classList.contains('_3o5O9');
                    t.setAttribute('aria-selected', sel ? 'true' : 'false');
                    t.setAttribute('tabindex',      sel ? '0'    : '-1');
                });
                _updateModalLabel();
            }, 100);
        });
    });

    // Painel de conteúdo
    var panel = modal.querySelector('._3HM7s._2cW1D');
    if (panel && !panel.getAttribute('role')) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-label', 'Lista de amigos');
    }

    // Botão "Adicionar" (ícone pessoa+) na lista da modal — sem rótulo
    modal.querySelectorAll('._1xR2j button[data-test="friend-add-button"]:not([data-duofix-addbtn])').forEach(function(btn) {
        btn.setAttribute('data-duofix-addbtn', 'true');
        var li = btn.closest('._1xR2j');
        if (!li) return;
        var nameEl = li.querySelector('h3') ||
                     li.querySelector('._1J2VX') ||
                     li.querySelector('._1C9lp') ||
                     li.querySelector('p');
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

    // Navegação por setas + Enter (padrão ARIA tablist)
    tablist.addEventListener('keydown', function(e) {
        var tabs = Array.from(tablist.querySelectorAll('li._3NDYA.cwfCJ[role="tab"]'));
        var idx  = tabs.indexOf(document.activeElement);
        if (idx === -1) return;
        var next = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Enter') { tabs[idx].click(); return; }
        if (next >= 0) { e.preventDefault(); tabs[next].focus(); }
    });
}

// ─── fixFriendSuggestions ─────────────────────────────────────────────────────
// Corrige a seção "Sugestões de amigos" na home e a modal correspondente.
// Problemas:
//   1. Botão "Ver todos" (._1nf6U.c1Mv-) não descreve o contexto
//   2. Botões de adicionar/dispensar (._2FpYw) dentro de ._18ikm não têm rótulo
function fixFriendSuggestions() {
    // "Ver todos" → "Ver todas as sugestões de amigos"
    // Salta botões que já receberam um label específico de outro contexto
    // (ex.: data-duofix-medals-btn na seção Medalhas da página /quests),
    // pois fixFriendSuggestions() roda depois de fixQuestsPage() no pipeline
    // e sobrescreveria o label correto.
    document.querySelectorAll('button._1nf6U.c1Mv-:not([data-duofix-fs])').forEach(function(btn) {
        if (btn.hasAttribute('data-duofix-medals-btn')) return;
        btn.setAttribute('aria-label', 'Ver todas as sugestões de amigos');
        btn.setAttribute('data-duofix-fs', 'true');
    });

    // Contraste insuficiente nos subtítulos de cards de sugestão (._142Ad.LH3xS):
    // foreground #afafaf sobre fundo branco → razão 2.19:1 (mínimo WCAG AA: 4.5:1).
    // Corrige para #767676 (razão 4.54:1 sobre branco).
    document.querySelectorAll('._142Ad.LH3xS:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#767676';
        el.setAttribute('data-duofix-contrast', 'true');
    });

    // Botões de ação (._2FpYw) dentro de itens de sugestão (._18ikm)
    // Extrai o nome do amigo do item pai e usa como parte do rótulo
    document.querySelectorAll('._18ikm button._2FpYw:not([data-duofix-fs])').forEach(function(btn) {
        btn.setAttribute('data-duofix-fs', 'true');
        var item = btn.closest('._18ikm');
        if (!item) { btn.setAttribute('aria-label', 'Adicionar amigo'); return; }

        // Tenta extrair o nome: link de perfil, depois texto folha do item
        var name = '';
        var profileLink = item.querySelector('a[href*="/profile/"]');
        if (profileLink) {
            var m = (profileLink.getAttribute('href') || '').match(/\/profile\/([^/?#]+)/);
            if (m) name = decodeURIComponent(m[1]);
        }
        if (!name) {
            var nameEl = item.querySelector('h3') ||
                Array.from(item.querySelectorAll('span, p, div')).find(function(el) {
                    return el.children.length === 0 && el.textContent.trim().length > 1 && !el.closest('button');
                });
            if (nameEl) name = nameEl.textContent.trim();
        }
        btn.setAttribute('aria-label', name ? 'Adicionar ' + name : 'Adicionar amigo');
    });
}

// ─── observeFriendsModal ──────────────────────────────────────────────────────
// Observa a abertura da modal "Segue/Seguidores" em #overlays:
// – Aplica fixFriendsModal ao abrir
// – Move foco para a tab activa
// – Devolve foco ao trigger ao fechar (Esc ou botão fechar)
function observeFriendsModal() {
    var overlays = document.getElementById('overlays');
    if (!overlays || overlays._duofixFriendsObserved) return;
    overlays._duofixFriendsObserved = true;

    var _triggerEl = null;

    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                var modal = (node.classList && node.classList.contains('OEob0') &&
                             node.classList.contains('FohH5')) ? node
                    : (node.querySelector ? node.querySelector('._1yFTM._3fFQQ.FohH5.OEob0') : null);
                if (!modal || !modal.querySelector('[data-test="friend-following-list"]')) return;

                _triggerEl = document.activeElement;
                fixFriendsModal();

                // Foco inicial na tab activa
                setTimeout(function() {
                    var activeTab = modal.querySelector('li._3NDYA.cwfCJ._3o5O9[role="tab"]');
                    if (activeTab) activeTab.focus();
                }, 80);

                function returnFocus() {
                    if (_triggerEl && document.contains(_triggerEl)) _triggerEl.focus();
                    _triggerEl = null;
                }

                var closeBtn = modal.querySelector('[data-test="close-button"]');
                if (closeBtn) {
                    closeBtn.addEventListener('click', function() { setTimeout(returnFocus, 80); });
                }

                function handleEsc(e) {
                    if (e.key !== 'Escape') return;
                    document.removeEventListener('keydown', handleEsc, true);
                    setTimeout(returnFocus, 80);
                }
                document.addEventListener('keydown', handleEsc, true);

                new MutationObserver(function(muts, obs) {
                    if (!document.contains(modal)) {
                        document.removeEventListener('keydown', handleEsc, true);
                        obs.disconnect();
                    }
                }).observe(overlays, { childList: true, subtree: true });
            });
        });
    }).observe(overlays, { childList: true, subtree: true });
}

// ─── fixInviteFriendsModal ────────────────────────────────────────────────────
//
// Corrige a modal "Convidar amigos" (._1yFTM._3fFQQ.FohH5 com input._1Pb8x).
//
// Problemas WCAG identificados:
//   1. Modal usa aria-label="Notificação" genérico → deve usar aria-labelledby
//      apontando para h2.L6guv "Convidar amigos" (WCAG 4.1.2)
//   2. Área de copiar link (._1CdbA.DLitl) sem semântica de botão (WCAG 4.1.2)
//   3. Ao clicar em copiar: sem feedback acessível → anuncia "Link copiado!"
//      via aria-live e limpa o anúncio após 3 s (WCAG 4.1.3)
//   4. "Compartilhe:" (._2OhJh) é parágrafo sem semântica de título (WCAG 1.3.1)
//   5. Contraste insuficiente (WCAG 1.4.3):
//      ._2tYxV "Copiado" #afafaf/2.19:1 · ._2OhJh #afafaf/2.19:1
//   6. Input ._1Pb8x sem nome acessível (WCAG 4.1.2)
//   7. Ao fechar (X ou ESC): foco retorna ao elemento que abriu a modal
//      (WCAG 2.4.3)
//
// observeInviteFriendsModal() controla abertura/foco/retorno de foco.
// fixNotification() retorna cedo quando ._1Pb8x está presente para não
// sobrescrever os atributos definidos aqui.
function fixInviteFriendsModal() {
    var modal = document.querySelector('._1yFTM._3fFQQ');
    if (!modal || !modal.querySelector('._1Pb8x')) return;

    // 1. Modal: aria-labelledby → h2.L6guv "Convidar amigos"
    var titleH2 = modal.querySelector('h2.L6guv');
    if (titleH2) {
        if (!titleH2.id) titleH2.id = 'duofix-invite-modal-title';
        if (modal.getAttribute('aria-labelledby') !== titleH2.id) {
            modal.setAttribute('aria-labelledby', titleH2.id);
            modal.removeAttribute('aria-label');
        }
        // Sinaliza a observeManagedDialogs que ao fechar o foco deve retornar ao trigger
        modal.setAttribute('data-duofix-return-focus', 'trigger');
    }

    // 2. Área de copiar link: role="button" + label + teclado + live region
    var copyArea = modal.querySelector('._1CdbA.DLitl');
    if (copyArea && !copyArea.getAttribute('data-duofix-copy-btn')) {
        copyArea.setAttribute('role', 'button');
        copyArea.setAttribute('tabindex', '0');
        copyArea.setAttribute('aria-label', 'Copiar link de convite');
        copyArea.setAttribute('data-duofix-copy-btn', 'true');

        // Input readonly: ocultar do AT (dentro do role="button")
        var inviteInput = copyArea.querySelector('._1Pb8x');
        if (inviteInput) {
            inviteInput.setAttribute('aria-hidden', 'true');
            inviteInput.setAttribute('tabindex', '-1');
        }

        // Span "Copiado": feedback visual — live region anuncia textualmente
        var copiedSpan = copyArea.querySelector('._2tYxV');
        if (copiedSpan) copiedSpan.setAttribute('aria-hidden', 'true');

        // Enter / Space → aciona clique
        copyArea.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                copyArea.click();
            }
        });

        // Clique → copia URL para a área de transferência e anuncia via aria-live
        copyArea.addEventListener('click', function() {
            var live = document.getElementById('duofix-live');
            var input = copyArea.querySelector('._1Pb8x');
            var url = input ? input.value : '';

            function announce() {
                if (!live) return;
                live.textContent = '';
                setTimeout(function() { live.textContent = 'Link copiado!'; }, 50);
                setTimeout(function() { live.textContent = '';              }, 3100);
            }

            if (url) {
                navigator.clipboard.writeText(url).then(announce).catch(function() {
                    // Fallback para contextos sem Clipboard API
                    try {
                        input.removeAttribute('aria-hidden');
                        input.select();
                        document.execCommand('copy');
                        input.setAttribute('aria-hidden', 'true');
                    } catch (_) {}
                    announce();
                });
            } else {
                announce();
            }
        });
    }

    // 3. "Compartilhe:" → heading semântico nível 2
    var shareLabel = modal.querySelector('._2OhJh:not([data-duofix-share-h])');
    if (shareLabel) {
        shareLabel.setAttribute('role', 'heading');
        shareLabel.setAttribute('aria-level', '2');
        shareLabel.setAttribute('data-duofix-share-h', 'true');
    }

    // 4. Contraste (WCAG 1.4.3) — elementos dentro da modal
    modal.querySelectorAll('._2tYxV:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-contrast', 'true');
    });
    modal.querySelectorAll('._2OhJh:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-contrast', 'true');
    });
}

// ─── observeInviteFriendsModal ────────────────────────────────────────────────
//
// Observa a abertura da modal "Convidar amigos" em #overlays:
//   – Captura o elemento com foco antes de a modal abrir (trigger)
//   – Aplica fixInviteFriendsModal() e move foco para o h2
//   – Fecha (botão X ou ESC): devolve foco ao trigger
function observeInviteFriendsModal() {
    var overlays = document.getElementById('overlays');
    if (!overlays || overlays._duofixInviteObserved) return;
    overlays._duofixInviteObserved = true;

    var _triggerEl = null;

    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;

                // Detecta a modal pelo input de link de convite (._1Pb8x)
                var modal = null;
                if (node.matches && node.matches('._1yFTM._3fFQQ') && node.querySelector('._1Pb8x')) {
                    modal = node;
                } else if (node.querySelector) {
                    var candidate = node.querySelector('._1yFTM._3fFQQ');
                    if (candidate && candidate.querySelector('._1Pb8x')) modal = candidate;
                }
                if (!modal) return;

                _triggerEl = document.activeElement;
                fixInviteFriendsModal();

                // Foco inicial no h2 "Convidar amigos"
                setTimeout(function() {
                    var h2 = modal.querySelector('h2.L6guv, [id="duofix-invite-modal-title"]');
                    if (h2) h2.focus();
                }, 80);

                function returnFocus() {
                    if (_triggerEl && document.contains(_triggerEl)) _triggerEl.focus();
                    _triggerEl = null;
                }

                // Botão X → retorna foco ao trigger
                var closeBtn = modal.querySelector('[data-test="close-button"]');
                if (closeBtn) {
                    closeBtn.addEventListener('click', function() { setTimeout(returnFocus, 80); });
                }

                // ESC → retorna foco ao trigger
                function handleEsc(e) {
                    if (e.key !== 'Escape') return;
                    document.removeEventListener('keydown', handleEsc, true);
                    setTimeout(returnFocus, 80);
                }
                document.addEventListener('keydown', handleEsc, true);

                // Limpa listener ESC quando o modal sair do DOM
                new MutationObserver(function(muts, obs) {
                    if (!document.contains(modal)) {
                        document.removeEventListener('keydown', handleEsc, true);
                        obs.disconnect();
                    }
                }).observe(overlays, { childList: true, subtree: true });
            });
        });
    }).observe(overlays, { childList: true, subtree: true });
}

// ─── fixFindFriendsPage ───────────────────────────────────────────────────────
//
// Corrige a página "Procurar amigos" (detecção por h1._16En2 dentro de ._74cF6).
//
// Estrutura DOM relevante:
//   div.AkzqY
//     div._2SgNI                ← container que recebe role="main"
//       div._74cF6
//         h1._16En2             ← deve ser h2 (logo já ocupa o h1)
//       div._3_CLa
//         div._2q4Pw            ← tagline com contraste insuficiente
//         div._2Nu7i → h2._347iz
//         [data-test="social-panel-invite-friends"]  ← deve ser button
//           div.VQsMH → div._265to (contraste insuficiente)
//
// Problemas WCAG:
//   1. h1._16En2 "Procurar amigos" → deve ser h2 pois o logo é o h1 (WCAG 1.3.1)
//   2. Todo conteúdo está fora de landmarks (WCAG 1.3.6 / WCAG 2.4.1)
//      → role="main" em ._2SgNI (parentNode de ._74cF6)
//   3. [data-test="social-panel-invite-friends"] sem semântica de botão (WCAG 4.1.2)
//   4. Contraste insuficiente (WCAG 1.4.3):
//      ._2q4Pw #777777/4.47:1  ·  ._265to #afafaf/2.19:1
//      → color: #595959 (≥7:1 sobre fundo branco)
function fixFindFriendsPage() {
    var searchArea = document.querySelector('._74cF6');
    if (!searchArea) return;
    var pageH1 = searchArea.querySelector('h1._16En2, h1');
    if (!pageH1) return;

    // 1. "Procurar amigos" → heading nível 2 (logo já é h1)
    if (!pageH1.getAttribute('data-duofix-find-h')) {
        pageH1.setAttribute('role', 'heading');
        pageH1.setAttribute('aria-level', '2');
        pageH1.setAttribute('data-duofix-find-h', 'true');
    }

    // 2. Landmark main — one-time; usa ._2SgNI (parentNode de ._74cF6)
    //    que contém todo o conteúdo da página
    if (!searchArea.getAttribute('data-duofix-find-main')) {
        searchArea.setAttribute('data-duofix-find-main', 'true');
        var alreadyHasMain = !!document.querySelector('[role="main"], main');
        if (!alreadyHasMain) {
            var pageRoot = searchArea.parentNode; // ._2SgNI
            if (pageRoot && !pageRoot.getAttribute('data-duofix-find-root')) {
                pageRoot.setAttribute('role', 'main');
                pageRoot.setAttribute('data-duofix-find-root', 'true');
            }
        }
    }

    // 3. Card "Convidar amigos" → botão acessível por teclado
    //    data-test="social-panel-invite-friends" é o elemento clicável nativo.
    //    Texto interno (_3zTJf + _265to) fica aria-hidden para evitar leitura
    //    redundante (o aria-label do botão já expressa o nome).
    document.querySelectorAll('[data-test="social-panel-invite-friends"]:not([data-duofix-invite-btn])').forEach(function(card) {
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', 'Convidar amigos');
        card.setAttribute('data-duofix-invite-btn', 'true');

        // Filhos textuais → aria-hidden (label do botão cobre o nome)
        var titleDiv = card.querySelector('._3zTJf');
        if (titleDiv) titleDiv.setAttribute('aria-hidden', 'true');
        var descDiv  = card.querySelector('._265to');
        if (descDiv)  descDiv.setAttribute('aria-hidden', 'true');

        // Enter / Space → clique (ativa o modal de convite)
        card.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                card.click();
            }
        });
    });

    // 4. Contraste — tagline e descrição do card (fora da modal)
    document.querySelectorAll('._2q4Pw:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-contrast', 'true');
    });
    document.querySelectorAll('._265to:not([data-duofix-contrast])').forEach(function(el) {
        el.style.color = '#595959';
        el.setAttribute('data-duofix-contrast', 'true');
    });
}

// ─── fixButtonLabels ───────────────────────────────────────────────────────
//
// PROBLEMA: Botões que contêm apenas ícones (sem texto visível) são lidos pelo
//   leitor de tela como "botão" — sem nome, sem contexto.
//
// SOLUÇÃO: Adiciona aria-label com texto descritivo a cada botão.
//
// CONCEITO: aria-label
//   Define o nome acessível de um elemento. Tem prioridade sobre o texto
//   visível e é lido pelo leitor de tela no lugar do conteúdo visual.
//
// WCAG 4.1.2 — "Nome, Função e Valor"
//
function fixButtonLabels() {
    // Botão sair da lição — sem aria-label visível
    document.querySelectorAll('button[data-test="quit-button"]:not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Sair da lição');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botão de áudio principal da lição
    document.querySelectorAll('._1GJVt:not([data-duofix])').forEach(function(btn) {
        if (!btn.getAttribute('aria-label')) {
            btn.setAttribute('aria-label', 'Reproduzir áudio');
            btn.setAttribute('data-duofix', 'true');
        }
    });

    // Botão fechar do banner de notificação (email verificado, etc.)
    document.querySelectorAll('button._19Bdj:not([data-duofix])').forEach(function(btn) {
        if (!btn.getAttribute('aria-label') && !btn.textContent.trim()) {
            btn.setAttribute('aria-label', 'Fechar');
            btn.setAttribute('data-duofix', 'true');
        }
    });
}

// ─── fixEnglishLabels ──────────────────────────────────────────────────────
//
// PROBLEMA: Algumas partes da interface do Duolingo têm aria-labels em inglês
//   mesmo quando o idioma da interface está em português.
//   Ex.: aria-label="Lesson" em vez de "Lição", "Story" em vez de "História".
//
// SOLUÇÃO: Substitui os rótulos em inglês pelos equivalentes em português.
//   O atributo data-duofix-translated garante que não processamos duas vezes.
//
function fixEnglishLabels() {
    // Traduz aria-labels que chegam em inglês para português
    var TRANSLATIONS = {
        'Lesson': 'Lição',
        'Practice': 'Praticar',
        'Story': 'História',
        'Chest': 'Baú de tesouro',
        'Bonus': 'Conteúdo bônus',
    };

    document.querySelectorAll('[aria-label]:not([data-duofix-translated])').forEach(function(el) {
        var label = el.getAttribute('aria-label');
        if (TRANSLATIONS[label]) {
            el.setAttribute('aria-label', TRANSLATIONS[label]);
            el.setAttribute('data-duofix-translated', 'true');
        }
    });
}

// ─── fixProgressBars ───────────────────────────────────────────────────────
//
// PROBLEMA: Barras de progresso (role="progressbar") sem aria-label são
//   anunciadas apenas com o valor numérico, sem contexto (ex.: "30 de 30").
//
// SOLUÇÃO: Adiciona aria-label com o nome da missão ou da lição ao elemento.
//   Também atualiza aria-valuetext com a porcentagem calculada.
//
// CONCEITO: role="progressbar"
//   Elemento ARIA que representa uma barra de progresso. Deve ter:
//     aria-valuenow = valor atual
//     aria-valuemin = valor mínimo
//     aria-valuemax = valor máximo
//     aria-label    = nome descritivo (o que estamos medindo)
//
// WCAG 4.1.2 — "Nome, Função e Valor"
//
function fixProgressBars() {
    // Barras de progresso das missões — usar texto da missão como rótulo
    document.querySelectorAll('.oCRfA._2nasW[role="progressbar"]:not([data-duofix])').forEach(function(bar) {
        var missionContainer = bar.closest('._1VUBr._39l1o');
        var missionTextEl = missionContainer && missionContainer.querySelector('.tFxI7._1LC6x');
        if (missionTextEl) {
            var now = bar.getAttribute('aria-valuenow') || '0';
            var max = bar.getAttribute('aria-valuemax') || '1';
            bar.setAttribute('aria-label', missionTextEl.textContent.trim() + ': ' + now + ' de ' + max);
        } else {
            bar.setAttribute('aria-label', 'Progresso da missão');
        }
        bar.setAttribute('data-duofix', 'true');
    });

    // Barra de progresso da lição (sem ._2nasW) — reavalia a cada ciclo para refletir o valor atual
    document.querySelectorAll('.oCRfA[role="progressbar"]').forEach(function(bar) {
        if (bar.classList.contains('_2nasW')) return;

        // Barra de progresso da medalha mensal — gerenciada exclusivamente por fixMonthlyBadgeSlide()
        if (bar.closest('[data-duofix-badge]')) return;

        // Barra da ofensiva semanal (streak-slide) não deve receber rótulo de lição.
        if (bar.closest('[data-test="streak-slide"]') || bar.classList.contains('_2_dlH')) {
            bar.setAttribute('aria-label', 'Progresso da ofensiva semanal');
            return;
        }

        var rawNow  = parseFloat(bar.getAttribute('aria-valuenow')  || '0');
        var rawMin  = parseFloat(bar.getAttribute('aria-valuemin')  || '0');
        var rawMax  = parseFloat(bar.getAttribute('aria-valuemax')  || '1');
        var range   = rawMax - rawMin;
        var percent = (range > 0) ? Math.round((rawNow - rawMin) / range * 100) : 0;
        percent = Math.max(0, Math.min(100, percent));
        bar.setAttribute('aria-label', 'Progresso da lição');
        bar.setAttribute('aria-valuetext', percent + '%');
    });
}

// ─── fixStreakBadge ─────────────────────────────────────────────────────────
//
// Quando o usuário acerta a sequência de questões, o Duolingo mostra
// "X seguidos!" dentro da barra de progresso. Leitores de tela não
// leem conteúdo filho de progressbars — apenas os atributos aria-*.
// Usamos a região aria-live para anunciar esse texto.
//
function fixStreakBadge() {
    // O texto "X seguidos!" aparece dentro do role="progressbar" da lição.
    // Leitores de tela não leem o conteúdo filho de progressbars — só os atributos aria-*.
    // Ao detectar o span pela primeira vez, anuncia o texto via aria-live (polite).
    document.querySelectorAll('._345XU span._1bQxR:not([data-duofix-streak])').forEach(function(badge) {
        var text = badge.textContent.trim();
        if (!text) return;
        badge.setAttribute('data-duofix-streak', 'true');
        announceToScreenReader(text);
    });
}

// ─── fixForms ───────────────────────────────────────────────────────────────
//
// PROBLEMA: Campos de texto (<input>) sem <label> associada são anunciados
//   como apenas "editável" pelo leitor de tela — sem dizer o que deve ser digitado.
//
// SOLUÇÃO: Quando não há label, usa o atributo placeholder como aria-label.
//
// WCAG 1.3.1 — "Informação e Relacionamentos" | 4.1.2 — "Nome, Função e Valor"
//
function fixForms() {
    // Campos de entrada sem label associada
    document.querySelectorAll('input:not([aria-label]):not([aria-labelledby]):not([data-duofix])').forEach(function(input) {
        var placeholder = input.getAttribute('placeholder');
        if (placeholder) {
            input.setAttribute('aria-label', placeholder);
            input.setAttribute('data-duofix', 'true');
        }
    });
}

// ─── fixDialogs ─────────────────────────────────────────────────────────────
//
// PROBLEMA: Elementos com role="dialog" (caixas de diálogo / modais) sem
//   aria-label ou aria-labelledby são anunciados como apenas "diálogo" —
//   sem dizer o propósito do modal.
//
// SOLUÇÃO: Usa o primeiro título (h1, h2, h3...) dentro do diálogo como
//   referência de rótulo via aria-labelledby.
//
// CONCEITO: aria-labelledby
//   Referencia o ID de outro elemento como rótulo. Diferente de aria-label
//   (que é um texto literal), aria-labelledby aponta para conteúdo já existente.
//
// WCAG 4.1.2 — "Nome, Função e Valor"
//
function fixDialogs() {
    // Diálogos sem rótulo — usar o primeiro título como referência
    document.querySelectorAll('[role="dialog"]:not([aria-label]):not([aria-labelledby]):not([data-duofix])').forEach(function(dialog) {
        var heading = dialog.querySelector('h1, h2, h3, [role="heading"]');
        if (heading) {
            if (!heading.id) {
                heading.id = generateId();
            }
            dialog.setAttribute('aria-labelledby', heading.id);
            dialog.setAttribute('data-duofix', 'true');
        }
    });

    // Botão Fechar: qualquer [data-test="close-button"] que não seja um <button>
    // real precisa de role, tabindex, aria-label e ativação por teclado.
    document.querySelectorAll('[data-test="close-button"]:not([data-duofix-close])').forEach(function(el) {
        el.setAttribute('data-duofix-close', 'true');
        if (el.tagName.toLowerCase() !== 'button') {
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
        }
        if (!el.getAttribute('aria-label')) {
            el.setAttribute('aria-label', 'Fechar');
        }
        el.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
        });
    });
}

// ─── getDialogFocusableElements / getDialogInitialFocusTarget ──────────────────
//
// Funções auxiliares usadas por observeManagedDialogs para gerenciar o foco
// dentro de diálogos modais.
//
// CONCEITO: Foco (focus) em acessibilidade
//   "Foco" é o cursor do teclado — o elemento que recebe teclas digitadas.
//   Em um modal, o foco deve ficar preso dentro dele (focus trap) para que
//   o usuário não navegue acidentalmente para elementos ocultos atrás do modal.
//
function getDialogFocusableElements(dialog) {
    return Array.from(dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
        'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function(el) {
        return !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true';
    });
}

// ─── getDialogInitialFocusTarget ──────────────────────────────────────────────
//
// Decide para onde o foco deve ir ao abrir uma modal:
//   1. Primeiro heading dentro da modal (h1, h2, h3 ou role="heading")
//   2. Se não houver heading, primeiro elemento interativo (botão, link)
//   3. Como último recurso, o próprio container da modal
//
// Preferimos o heading porque o NVDA, ao receber foco em um heading,
// anuncia o texto do título — informando o usuário do contexto da modal.
//
function getDialogInitialFocusTarget(dialog) {
    var heading = dialog.querySelector('[role="heading"], h1, h2, h3');
    if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        return heading;
    }
    var focusable = getDialogFocusableElements(dialog);
    return focusable[0] || dialog;
}

// ─── observeManagedDialogs ─────────────────────────────────────────────────────
//
// Observa o container #overlays onde o Duolingo insere modais dinâmicamente.
// Quando um modal abre:
//   1. Guarda onde o foco estava antes de abrir
//   2. Move o foco para dentro do modal
//   3. Prende o foco (Tab e Shift+Tab ficam dentro do modal)
// Quando o modal fecha:
//   4. Devolve o foco para onde estava antes
//
// CONCEITO: Focus trap (armadilha de foco)
//   Sem focus trap, um usuário de teclado poderia pressionar Tab várias vezes
//   e sair do modal sem fechar — e às vezes nem percebe que saiu.
//   O trap garante que Tab cicle apenas pelos elementos do modal.
//
function observeManagedDialogs() {
    var overlays = document.getElementById('overlays');
    if (!overlays) return;
    duofixManagedDialogsInitialized = true;

    if (duofixManagedDialogsObservedRoot === overlays && duofixManagedDialogsObserver) {
        return;
    }

    if (duofixManagedDialogsObserver) {
        duofixManagedDialogsObserver.disconnect();
        duofixManagedDialogsObserver = null;
    }

    duofixManagedDialogsObservedRoot = overlays;
    overlays.setAttribute('data-duofix-modal-observer', 'true');

    var rootEl = document.getElementById('root');

    function focusSkip() {
        var skip = document.getElementById('duofix-skip');
        if (skip) {
            skip.focus();
            return true;
        }
        if (duofixManagedDialogsLastFocus && duofixManagedDialogsLastFocus.focus && document.contains(duofixManagedDialogsLastFocus)) {
            duofixManagedDialogsLastFocus.focus();
            return true;
        }
        return false;
    }

    function resolveDialog(node) {
        if (!node || node.nodeType !== 1) return null;
        if (node.matches && node.matches('[role="dialog"]')) return node;
        if (node.matches && node.matches('._1yFTM')) return node;
        return node.querySelector ? (node.querySelector('[role="dialog"]') || node.querySelector('._1yFTM')) : null;
    }

    function armDialog(dialog) {
        if (!dialog || dialog.getAttribute('data-duofix-focus-managed')) return;
        dialog.setAttribute('data-duofix-focus-managed', 'true');
        if (!dialog.getAttribute('role')) dialog.setAttribute('role', 'dialog');
        if (!dialog.getAttribute('aria-modal')) dialog.setAttribute('aria-modal', 'true');
        if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');

        if (!duofixManagedDialogsActiveDialog) {
            duofixManagedDialogsLastFocus = document.activeElement;
        }
        duofixManagedDialogsActiveDialog = dialog;
        // Só aplica aria-hidden no root se for um diálogo/modal real
        if (rootEl && dialog.getAttribute('role') === 'dialog' && dialog.getAttribute('aria-modal') === 'true') {
            rootEl.setAttribute('aria-hidden', 'true');
        }

        function handleFocusIn(e) {
            if (!duofixManagedDialogsActiveDialog || !duofixManagedDialogsActiveDialog.contains(e.target)) return;
            document.removeEventListener('focusin', handleFocusIn, true);
            var target = getDialogInitialFocusTarget(duofixManagedDialogsActiveDialog);
            if (target && target !== e.target) target.focus();
        }

        document.removeEventListener('focusin', handleFocusIn, true);
        document.addEventListener('focusin', handleFocusIn, true);

        // Anuncia a modal via aria-live logo que ela é armada, antes de mover o
        // foco. Isso garante que o NVDA saiba da existência do diálogo mesmo que
        // o foco seja disputado pelo React Focus Lock na carga inicial da página.
        (function() {
            var label = dialog.getAttribute('aria-label') || '';
            var headingEl = dialog.querySelector('[role="heading"], h1, h2, h3');
            var headingText = headingEl ? headingEl.textContent.trim() : '';
            var msg = label ? ('Diálogo: ' + label + (headingText && headingText !== label ? '. ' + headingText : '')) : headingText;
            if (msg) announceToScreenReader(msg);
        })();

        // Tentativa primária (80 ms): foca o heading mesmo se o React Focus Lock
        // já tiver movido o foco para outro elemento dentro do diálogo.
        setTimeout(function() {
            if (duofixManagedDialogsActiveDialog !== dialog) return;
            var target = getDialogInitialFocusTarget(dialog);
            if (target) target.focus();
        }, 80);

        // Tentativa de segurança (220 ms): garante que o foco permanece no heading
        // mesmo após o React Focus Lock fazer uma segunda passagem.
        setTimeout(function() {
            if (duofixManagedDialogsActiveDialog !== dialog) return;
            var target = getDialogInitialFocusTarget(dialog);
            if (target && document.activeElement !== target) target.focus();
        }, 220);

        // Tentativa adicional (600 ms): para modais que aparecem no carregamento
        // inicial da página, quando o NVDA ainda está construindo o buffer virtual
        // e pode ignorar as tentativas anteriores.
        setTimeout(function() {
            if (duofixManagedDialogsActiveDialog !== dialog) return;
            var target = getDialogInitialFocusTarget(dialog);
            if (target && document.activeElement !== target) target.focus();
        }, 600);
    }

    if (!duofixManagedDialogsKeydownAttached) {
        duofixManagedDialogsKeydownAttached = true;
        document.addEventListener('keydown', function(e) {
            if (!duofixManagedDialogsActiveDialog || e.key !== 'Tab') return;
            var focusable = getDialogFocusableElements(duofixManagedDialogsActiveDialog);
            if (!focusable.length) return;
            var first = focusable[0];
            var last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }, true);
    }

    duofixManagedDialogsObserver = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            // Detecta role="dialog" adicionado por fixLegendaryStartModal a
            // elemento já presente no DOM (observer de childList não captura isto).
            if (mutation.type === 'attributes' && mutation.target &&
                    mutation.target.getAttribute('role') === 'dialog') {
                armDialog(mutation.target);
                return;
            }

            mutation.addedNodes.forEach(function(node) {
                var dialog = resolveDialog(node);
                if (dialog) armDialog(dialog);
            });

            mutation.removedNodes.forEach(function(node) {
                var dialog = resolveDialog(node);
                if (!dialog || dialog !== duofixManagedDialogsActiveDialog) return;
                var closedDialog = dialog; // captura antes de nulificar
                duofixManagedDialogsActiveDialog = null;
                // Só remove aria-hidden do root se for um diálogo/modal real
                if (rootEl && dialog.getAttribute('role') === 'dialog' && dialog.getAttribute('aria-modal') === 'true') {
                    rootEl.removeAttribute('aria-hidden');
                }
                setTimeout(function() {
                    if (duofixReturnFocusToQuitButton) {
                        var quitBtn = document.querySelector('[data-test="quit-button"]');
                        if (quitBtn) {
                            quitBtn.focus();
                        } else {
                            focusSkip();
                        }
                        duofixReturnFocusToQuitButton = false;
                    } else if (duofixReturnFocusToReviewButton) {
                        duofixReturnFocusToReviewButton = false;
                        var reviewBtn = Array.from(document.querySelectorAll('button')).find(function(b) {
                            return b.textContent.trim().indexOf('Revisar') !== -1;
                        });
                        if (reviewBtn) reviewBtn.focus(); else focusSkip();
                    } else if (closedDialog.getAttribute('data-duofix-return-focus') === 'trigger') {
                        // Modal de conquista de amigo (Btr72) → retorna ao elemento que estava ativo
                        if (duofixManagedDialogsLastFocus && duofixManagedDialogsLastFocus.focus && document.contains(duofixManagedDialogsLastFocus)) {
                            duofixManagedDialogsLastFocus.focus();
                        } else {
                            focusSkip();
                        }
                    } else {
                        focusSkip();
                    }
                    duofixManagedDialogsLastFocus = null;
                }, 50);
            });
        });
    });
    duofixManagedDialogsObserver.observe(overlays, { childList: true, subtree: true, attributes: true, attributeFilter: ['role'] });

    Array.from(overlays.querySelectorAll('[role="dialog"], ._1yFTM')).forEach(function(dialog) {
        armDialog(dialog);
    });
}

// ─── fixHeadings ──────────────────────────────────────────────────────────────
//
// Corrige a hierarquia de headings em contextos específicos:
//   1. O cabeçalho do desafio de lição deve ser h1 (pois é o título principal)
//   2. O título de feedback ("Correto!", "Errado!") deve ser h2
//
// POR QUE SUBSTITUIR h4._2U7Gm POR h2?
//   O Duolingo usa h4 para o título do feedback de acerto/erro, mas na
//   hierarquia da página ele deveria ser h2 (logo após o h1 do desafio).
//   h4 sem h2 e h3 acima dele viola a WCAG 1.3.1.
//
function fixHeadings() {
    // Cabeçalho do desafio na lição — deve ser heading nível 1
    document.querySelectorAll('[data-test="challenge-header"]:not([data-duofix])').forEach(function(el) {
        if (el.tagName !== 'H1' && el.tagName !== 'H2') {
            el.setAttribute('role', 'heading');
            el.setAttribute('aria-level', '1');
        }
        el.setAttribute('data-duofix', 'true');
    });

    // Feedback de acerto/erro: h4._2U7Gm → h2 sempre (lições e histórias).
    document.querySelectorAll('h4._2U7Gm').forEach(function(el) {
        var h2 = document.createElement('h2');
        h2.className = el.className;
        h2.textContent = el.textContent;
        h2.setAttribute('data-duofix-feedback-h', 'true');
        el.parentNode.replaceChild(h2, el);
    });
}

// ─── fixAudio ────────────────────────────────────────────────────────────────
//
// Adiciona aria-label="Reproduzir áudio" a todos os botões de áudio da lição.
// O Duolingo tem várias variantes de botão de áudio (velocidade normal,
// velocidade lenta, áudio de comparação), cada uma com uma classe CSS diferente.
// Por isso verificamos múltiplos seletores.
//
// WCAG 4.1.2 — "Nome, Função e Valor"
//
function fixAudio() {
    // Botão de áudio secundário (variante sem data-test)
    document.querySelectorAll('._1GJVt:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botão de áudio com data-test
    document.querySelectorAll('[data-test="audio-button"]:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botão de áudio do challenge selectPronunciation (._3U_eC)
    document.querySelectorAll('._3U_eC:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botões de áudio do challenge de comparação (matchAudio): primeiro e segundo
    document.querySelectorAll('._336SO:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir primeiro áudio');
        btn.setAttribute('data-duofix', 'true');
    });
    document.querySelectorAll('._19V_x:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir segundo áudio');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botão principal de áudio do challenge listenTap (velocidade normal)
    document.querySelectorAll('.yJbco:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botão de áudio lento do challenge listenTap (dentro de .g8o0T)
    document.querySelectorAll('.g8o0T .rnwSx:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio lentamente');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botões de áudio do challenge listenComplete (velocidade normal e lenta)
    document.querySelectorAll('._2iVKu:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio');
        btn.setAttribute('data-duofix', 'true');
    });
    document.querySelectorAll('._1dsPf:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio lentamente');
        btn.setAttribute('data-duofix', 'true');
    });

    // Botão de áudio do challenge readComprehension (speaker no bloco de texto de leitura).
    // Fica dentro de ._3IpYc — o container do parágrafo — sem data-test nem aria-label.
    document.querySelectorAll('._3IpYc button:not([aria-label]):not([data-duofix])').forEach(function(btn) {
        btn.setAttribute('aria-label', 'Reproduzir áudio');
        btn.setAttribute('data-duofix', 'true');
    });
}

// ─── fixLogoHeading ────────────────────────────────────────────────────────────
//
// Envolve o link do logo do Duolingo em um elemento <h1>.
//
// POR QUE O LOGO DEVE SER h1?
//   Em páginas onde não há outro título principal ("/learn", "/characters"),
//   o logo "Duolingo" é o identificador principal da página. Envolvê-lo em
//   <h1> permite que usuários de leitor de tela naveguem por headings e
//   encontrem facilmente o início da página.
//
// CONCEITO: Link dentro de heading
//   <h1><a href="/learn">Duolingo</a></h1> é válido em HTML5 e
//   permite que o elemento seja ao mesmo tempo título e link clicavel.
//
function fixLogoHeading() {
    // Envolve o link do logo em <h1> para que seja simultaneamente h1 e link
    var path = window.location.pathname;
    var isLogoH1Page = path.indexOf('/learn') !== -1 ||
                       path.startsWith('/characters') ||
                       path.indexOf('/alphabets/') !== -1 ||
                       path === '/practice-hub' ||
                       path.startsWith('/practice-hub/words') ||
                       path.startsWith('/practice-hub/stories') ||
                       path === '/leaderboard' ||
                       path.startsWith('/quests') ||
                       path === '/shop' ||
                       path.startsWith('/profile/') ||
                       path === '/friend-updates' ||
                       path.startsWith('/guidebook');
    if (!isLogoH1Page) return;
    // Remove o h1 sr-only inserido pela abordagem anterior, se ainda existir
    var old = document.getElementById('duofix-logo-h1');
    if (old && old.classList && old.classList.contains('duofix-sr-only')) {
        old.parentNode && old.parentNode.removeChild(old);
    }
    var logoLink = document.querySelector('a._3qEOY:not([data-duofix-logoh1])');
    if (!logoLink) return;
    if (logoLink.parentNode && logoLink.parentNode.tagName === 'H1') {
        logoLink.setAttribute('data-duofix-logoh1', 'true');
        return;
    }
    var h1 = document.createElement('h1');
    h1.id = 'duofix-logo-h1';
    logoLink.parentNode.insertBefore(h1, logoLink);
    h1.appendChild(logoLink);
    logoLink.setAttribute('data-duofix-logoh1', 'true');
}

// ─── fixSpecialLinks ──────────────────────────────────────────────────────────
//
// Adiciona rótulos acessíveis a links importantes que só contêm imagens:
//   - Logo do Duolingo (link para /learn)
//   - Link de assinatura Super/Plus
//   - Links de seção na trilha de aprendizado
//
// POR QUE LINKS DE IMAGEM PRECISAM DE aria-label?
//   Um <a href="/learn"><img src="logo.svg"></a> sem alt e sem aria-label
//   é lido como "link" — sem nome. É como uma porta sem placa.
//
function fixSpecialLinks() {
    // Link do logo do Duolingo — sem texto acessível
    document.querySelectorAll('a._3qEOY:not([data-duofix])').forEach(function(link) {
        if (!link.getAttribute('aria-label')) {
            link.setAttribute('aria-label', 'Duolingo - página inicial');
        }
        // Imagens dentro do link logo devem ser decorativas
        link.querySelectorAll('img:not([alt])').forEach(function(img) {
            img.setAttribute('alt', '');
        });
        link.setAttribute('data-duofix', 'true');
    });

    // Link Super/Plus — sem texto acessível
    document.querySelectorAll('a._3PS7Y:not([data-duofix])').forEach(function(link) {
        if (!link.getAttribute('aria-label')) {
            link.setAttribute('aria-label', 'Assinar Duolingo Super');
        }
        link.querySelectorAll('img:not([alt])').forEach(function(img) {
            img.setAttribute('alt', '');
        });
        link.setAttribute('data-duofix', 'true');
    });

    // Link da seção (h1 "SEÇÃO X, UNIDADE Y") — confirma accessible name explícito
    document.querySelectorAll('a._3HqVu:not([data-duofix-sectionlink])').forEach(function(link) {
        var h1 = link.querySelector('h1');
        if (h1) {
            link.setAttribute('aria-label', h1.textContent.trim());
        }
        link.setAttribute('data-duofix-sectionlink', 'true');
    });
    // Corrige aria-label incorreto em links já processados (Duolingo pode enviar valor errado)
    document.querySelectorAll('a._3HqVu[data-duofix-sectionlink]').forEach(function(link) {
        var h1 = link.querySelector('h1');
        if (!h1) return;
        var correct = h1.textContent.trim();
        if (link.getAttribute('aria-label') !== correct) {
            link.setAttribute('aria-label', correct);
        }
    });
}

// ─── fixNavBar ────────────────────────────────────────────────────────────────
//
// Garante que a barra de navegação lateral tenha o landmark <nav> (ou
// role="navigation") com aria-label="Navegação principal".
//
// CONCEITO: Landmarks (pontos de referência)
//   São áreas da página com papéis bem definidos:
//     <main>       → conteúdo principal
//     <nav>        → navegação
//     <header>     → cabeçalho
//     <footer>     → rodapé
//   Usuários de leitor de tela pulam entre landmarks pressionando D (NVDA)
//   ou R (VoiceOver).
//
function fixNavBar() {
    // Barra de navegação lateral sem landmark adequado
    var nav = document.querySelector('nav[data-test="more-nav"], ._3P5E_._14v8V');
    if (nav && !nav.getAttribute('data-duofix')) {
        if (nav.tagName !== 'NAV' && !nav.getAttribute('role')) {
            nav.setAttribute('role', 'navigation');
            nav.setAttribute('aria-label', 'Navegação principal');
        }
        nav.setAttribute('data-duofix', 'true');
    }
}

// ─── fixLandmarks ───────────────────────────────────────────────────────────────
//
// Garante que haja exatamente UM elemento <main> (role="main") na página.
// O Duolingo às vezes exibe um overlay de pontuação que fica "em cima" do main.
// Nesses casos, transferimos o role="main" para o overlay para que o leitor
// de tela consiga encontrar o conteúdo relevante.
//
// WCAG 2.4.1 — "Ignorar blocos" | 1.3.6 — "Identificação do propósito"
//
function fixLandmarks() {
    var scoreOverlay = document.querySelector('#overlays ._1JAhp._2CoFd');
    var overlayVisible = !!(scoreOverlay && (scoreOverlay.offsetParent || scoreOverlay.getClientRects().length));

    // Em telas com overlay ativo (ex.: score), manter apenas UM main no documento.
    if (overlayVisible) {
        document.querySelectorAll('#root [role="main"]').forEach(function(el) {
            el.removeAttribute('role');
            if (el.id === 'duofix-main') {
                el.removeAttribute('id');
            }
        });

        if (scoreOverlay.tagName !== 'MAIN') {
            scoreOverlay.setAttribute('role', 'main');
        }
        if (!scoreOverlay.id) {
            scoreOverlay.id = 'duofix-main';
        }
        scoreOverlay.setAttribute('data-duofix-main', 'true');

        var footerOverlay = document.querySelector('[data-test="footer-links"]');
        if (footerOverlay && !footerOverlay.getAttribute('data-duofix')) {
            footerOverlay.setAttribute('data-duofix', 'true');
        }
        return;
    }

    // Sem overlay, garante que o main temporário do overlay não permaneça ativo.
    document.querySelectorAll('#overlays ._1JAhp._2CoFd[role="main"]').forEach(function(el) {
        el.removeAttribute('role');
        if (el.id === 'duofix-main') {
            el.removeAttribute('id');
        }
    });

    // Adicionar landmark main ao conteúdo principal da página inicial
    var mainCandidates = [
        document.querySelector('.wl71D'),
        document.querySelector('._3yE3H'),
        document.querySelector('[data-test="home-page"]'),
        document.querySelector('[data-test="lesson-page"]'),
        document.querySelector('._19Bnt'),
    ];

    mainCandidates.forEach(function(el) {
        if (el && !el.getAttribute('data-duofix-main')) {
            if (!el.closest('main') && el.tagName !== 'MAIN' && el.getAttribute('role') !== 'main') {
                el.setAttribute('role', 'main');
                if (!el.id) {
                    el.id = 'duofix-main';
                }
            }
            el.setAttribute('data-duofix-main', 'true');
        }
    });

    // Rodapé
    // `role="contentinfo"` não é permitido em <ul> (viola ARIA) e quebra a semântica de lista.
    // Apenas marca o elemento para não reprocessar; o <ul> mantém seu papel implícito de lista.
    var footer = document.querySelector('[data-test="footer-links"]');
    if (footer && !footer.getAttribute('data-duofix')) {
        footer.setAttribute('data-duofix', 'true');
    }

    // Banner de notificação (ex.: "O seu e-mail foi verificado.") fora de qualquer landmark
    document.querySelectorAll('div.eob-w:not([data-duofix-region])').forEach(function(banner) {
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', 'Notificação');
        banner.setAttribute('data-duofix-region', 'true');
    });

    // Aside do anúncio de xadrez — remove o landmark complementary (role="none")
    // para não violar a regra "aside não pode estar dentro de outro landmark".
    // O conteúdo continua acessível; apenas a semântica de landmark é removida.
    var chessAd = document.querySelector('aside[data-test="chess-sidebar-ad"]');
    if (chessAd) {
        if (chessAd.getAttribute('role') !== 'none') {
            chessAd.setAttribute('role', 'none');
        }
        // Torna o título do anúncio um h2 nativo para NVDA (role="heading" não é re-indexado)
        if (!chessAd.getAttribute('data-duofix-chess-h2')) {
            chessAd.setAttribute('data-duofix-chess-h2', 'true');
            var allEls = chessAd.querySelectorAll('*');
            for (var ci = 0; ci < allEls.length; ci++) {
                var cel = allEls[ci];
                if (cel.children.length === 0 && /quer aprender xadrez/i.test(cel.textContent.trim())) {
                    cel.setAttribute('aria-hidden', 'true');
                    var chessH2 = document.createElement('h2');
                    chessH2.className = 'duofix-sr-only';
                    chessH2.textContent = cel.textContent.trim();
                    cel.parentNode.insertBefore(chessH2, cel);
                    break;
                }
            }
        }
    }
}

// ─── fixNestedControls ──────────────────────────────────────────────────────────
//
// PROBLEMA: O Duolingo envolve botões em divs com role="button" e tabindex="0",
//   criando "controles interativos aninhados" — um botão dentro de outro botão.
//   Isso viola WCAG 4.1.2 e causa erros na ferramenta axe.
//
// SOLUÇÃO: Remove role="button" e tabindex do elemento externo, mantendo
//   apenas o <button> nativo interno como elemento interativo.
//
function fixNestedControls() {
    // Remover role="button" e tabindex de divs que envolvem botões nativos
    // Isso resolve o erro "nested interactive controls" do axe
    document.querySelectorAll('.HPdUG.fF_qH[role="button"]:not([data-duofix])').forEach(function(wrapper) {
        wrapper.removeAttribute('role');
        wrapper.removeAttribute('tabindex');
        wrapper.setAttribute('data-duofix', 'true');
    });

    // Botão de lingots/gemas (data-test="lingot-menu"):
    // Problema: span._3w8he tem role="button" com popup aninhado contendo link →
    //   NVDA anuncia "botão de menu" para cada filho ao navegar por setas (browse mode)
    //   e axe reporta "nested interactive controls".
    // Solução: mover o popup para fora do span (irmão do botão) via DOM.
    //   - O span mantém role="button" + aria-haspopup + aria-expanded (anúncio correto)
    //   - O popup usa _3OfAS (position relativo ao container); mover para irmão do span
    //     mantém o mesmo contexto de posicionamento (igual ao padrão courses-menu)
    //   - span.removeChild é interceptado para redirecionar ao pai real do popup movido
    document.querySelectorAll('div[data-test="lingot-menu"] span._3w8he').forEach(function(btn) {
        var parent = btn.parentElement;
        if (!parent) return;

        if (!btn.hasAttribute('data-duofix-lingots')) {
            btn.setAttribute('aria-haspopup', 'true');
            btn.setAttribute('data-duofix-lingots', 'true');

            Object.defineProperty(btn, 'removeChild', {
                value: function(child) {
                    if (child && child.parentNode && child.parentNode !== btn) {
                        return child.parentNode.removeChild(child);
                    }
                    return Node.prototype.removeChild.call(btn, child);
                },
                writable: true,
                configurable: true
            });
        }

        var popupInBtn = btn.querySelector(':scope > div._3zpnU._3OfAS');
        if (popupInBtn) {
            popupInBtn.setAttribute('id', 'duofix-lingots-popup');
            parent.appendChild(popupInBtn);
        }

        var isOpen = !!(popupInBtn || document.getElementById('duofix-lingots-popup'));
        btn.setAttribute('role',     'button');
        btn.setAttribute('tabindex', '0');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    // Botão "Mais" da navegação esquerda (data-test="more-nav"):
    // Problema: span._3tK_c tem role="button" com links/botões aninhados no popup →
    //   NVDA anuncia "botão de menu expandido subMenu" para cada filho (browse mode)
    //   e axe reporta "nested interactive controls".
    // Solução: mover o popup para fora do span (irmão do botão) via DOM.
    //   - O span mantém role="button" + aria-haspopup + aria-expanded (anúncio correto)
    //   - O popup usa position:fixed; mover no DOM não altera a posição visual
    //   - span.removeChild é interceptado para redirecionar ao pai real do popup movido,
    //     evitando exceção quando o React tenta remover o nó do pai original
    document.querySelectorAll('div[data-test="more-nav"] span._3tK_c').forEach(function(btn) {
        var parent = btn.parentElement;
        if (!parent) return;

        if (!btn.hasAttribute('data-duofix-more-nav')) {
            btn.setAttribute('aria-haspopup', 'true');
            btn.setAttribute('data-duofix-more-nav', 'true');

            // Intercepta removeChild: se o popup foi movido para fora do span,
            // redireciona a remoção para o pai real (evita exceção do React)
            Object.defineProperty(btn, 'removeChild', {
                value: function(child) {
                    if (child && child.parentNode && child.parentNode !== btn) {
                        return child.parentNode.removeChild(child);
                    }
                    return Node.prototype.removeChild.call(btn, child);
                },
                writable: true,
                configurable: true
            });
        }

        // Se o popup apareceu dentro do span, mover para irmão do span.
        // O popup usa position:fixed, então a posição visual não se altera.
        var popupInBtn = btn.querySelector(':scope > div._3zpnU.D0iFS');
        if (popupInBtn) {
            popupInBtn.id = 'duofix-mais-popup';
            parent.appendChild(popupInBtn);
            btn.setAttribute('aria-controls', 'duofix-mais-popup');
        }

        var isOpen = !!(popupInBtn || document.getElementById('duofix-mais-popup'));
        btn.setAttribute('role',     'button');
        btn.setAttribute('tabindex', '0');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    // Menu "Meus cursos" (data-test="courses-menu"):
    // Problema: span._1zl6C tem role="button" com popup contendo role="menu" aninhado →
    //   NVDA anuncia "botão de menu" para cada menuitem ao navegar por setas (browse mode)
    //   e axe reporta "nested interactive controls".
    // O Duolingo já define aria-haspopup="menu" e aria-controls no span.
    // Solução: mover o popup para fora do span (irmão do botão) via DOM.
    //   - O span mantém role="button" + aria-haspopup (já do Duolingo)
    //   - Adicionamos aria-expanded para refletir estado aberto/fechado
    //   - span.removeChild é interceptado para redirecionar ao pai real do popup movido
    document.querySelectorAll('div[data-test="courses-menu"] span._1zl6C[role="button"]').forEach(function(btn) {
        var parent = btn.parentElement;
        if (!parent) return;

        if (!btn.hasAttribute('data-duofix-courses-menu')) {
            btn.setAttribute('data-duofix-courses-menu', 'true');

            Object.defineProperty(btn, 'removeChild', {
                value: function(child) {
                    if (child && child.parentNode && child.parentNode !== btn) {
                        return child.parentNode.removeChild(child);
                    }
                    return Node.prototype.removeChild.call(btn, child);
                },
                writable: true,
                configurable: true
            });
        }

        // Se o popup apareceu dentro do span, mover para irmão do span.
        // O container data-test="courses-menu" é o ancestral posicionado do popup,
        // então mover para irmão do span mantém a mesma referência de posicionamento.
        var popupInBtn = btn.querySelector(':scope > div._3zpnU._3OfAS');
        if (popupInBtn) {
            popupInBtn.setAttribute('id', 'duofix-courses-popup');
            parent.appendChild(popupInBtn);
        }

        var isOpen = !!(popupInBtn || document.getElementById('duofix-courses-popup'));
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

        // Adiciona label acessível com nome do curso selecionado e número
        var flagImg = btn.querySelector('img.jNMwi, img._1ZBbO');
        var courseName = '';
        var courseEl = btn.querySelector('._3BhSk, ._1aVVk');
        if (courseEl) {
            courseName = courseEl.textContent.trim();
        }
        var numberEl = btn.querySelector('._2pjbW, ._17UWM');
        var number = numberEl ? numberEl.textContent.trim() : '';
        var label = 'Meus cursos';
        if (number) label += ', ' + number;
        if (courseName) label += ', curso selecionado: ' + courseName;
        btn.setAttribute('aria-label', label);
    });

    // Menu "Ofensivas" (data-test="streak-menu"):
    // Problema: span._3KUWP tem role="button" com popup aninhado (data-test="streak-panel")
    //   contendo botões nativos → NVDA anuncia "botão de menu" para cada filho (browse mode)
    //   e axe reporta "nested interactive controls".
    // Solução: alternar role="button"↔"group" conforme popup presente (mesmo padrão ._3w8he).
    //   NÃO mover popup no DOM: o streak-panel usa posicionamento dependente do contexto
    //   CSS do ancestral (position:absolute relativo a container distante); mover o nó
    //   quebra o layout visual.
    //   - Fechado: role="button" tabindex="0"  aria-expanded="false"
    //   - Aberto:  role="group"  tabindex="-1" aria-expanded="true"
    // O seletor não filtra por [role] pois o role é trocado dinamicamente.
    document.querySelectorAll('div[data-test="streak-menu"] span._3KUWP').forEach(function(btn) {
        if (!btn.hasAttribute('data-duofix-streak-menu')) {
            btn.setAttribute('aria-haspopup', 'true');
            btn.setAttribute('data-duofix-streak-menu', 'true');
        }
        var panel = btn.querySelector('div[data-test="streak-panel"]');
        var isOpen = false;
        if (panel) {
            var style = window.getComputedStyle(panel);
            isOpen = style.visibility !== 'hidden' && style.display !== 'none' && panel.offsetParent !== null;
        }
        if (isOpen) {
            btn.setAttribute('role',     'group');
            btn.setAttribute('tabindex', '-1');
            btn.setAttribute('aria-expanded', 'true');
        } else {
            btn.setAttribute('role',     'button');
            btn.setAttribute('tabindex', '0');
            btn.setAttribute('aria-expanded', 'false');
        }
    });
}



// ─── fixDecorative ──────────────────────────────────────────────────────────────
//
// PROBLEMA GRAVE: aria-hidden="true" num elemento PAI esconde todos os filhos,
//   inclusive botões e links. Se um botão focalizavel ficar dentro de um elemento
//   aria-hidden, o teclado ainda chega a ele (Tab funciona), mas o leitor de tela
//   não o anuncia — o usuário fica preso sem saber o que está acontecendo.
//
// SOLUÇÃO: Remove aria-hidden de qualquer elemento que contenha controles
//   focalizaveis (a, button, input, select, textarea, [tabindex]).
//
function fixDecorative() {
    // Em lições, o Duolingo mantém telas/estados antigos no DOM com aria-hidden.
    // Remover esse atributo globalmente reexpõe conteúdo anterior ao leitor e
    // aumenta muito o custo de processamento em páginas dinâmicas.
    if (window.location.pathname.startsWith('/lesson')) return;

    // Remove aria-hidden de elementos que contêm controles focalizáveis
    // (aria-hidden em pai esconde todos os filhos, incluindo botões — bug grave)
    document.querySelectorAll('[aria-hidden="true"]:not([data-duofix-decofix])').forEach(function(el) {
        // Span original de navegação ocultado intencionalmente por fixNavTriggerSpans()
        if (el.hasAttribute('data-duofix-btn-replaced')) return;

        var hasFocusable = el.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (hasFocusable) {
            el.removeAttribute('aria-hidden');
            el.setAttribute('data-duofix-decofix', 'true');
        }
    });
}


// ─── removeChallengeChoiceLabels ─────────────────────────────────────────────
// ─── removeChallengeChoiceLabels ─────────────────────────────────────────────
//
// Remove spans auxiliares injetados em execuções anteriores para anunciar
// "correto/errado". Se não removidos, ficam presos no DOM e causam leitura
// duplicada ao re-processar as opções de escolha na próxima pergunta.
//
function removeChallengeChoiceLabels() {
    document.querySelectorAll('[data-duofix-choice-correct]').forEach(function(span) {
        if (span.parentNode) {
            span.parentNode.removeChild(span);
        }
    });
}

// ─── fixGapFillChallenge ─────────────────────────────────────────────────────
// Corrige desafio de preencher lacunas para foco e leitura previsíveis.
function fixGapFillChallenge() {
    // WCAG 1.3.1 — Exercício "Complete o espaço vazio" (challenge-gapFill).
    // A lacuna (._3AISd) não tem rótulo acessível — adiciona sr-only "lacuna" inline.
    document.querySelectorAll(
        '[data-test^="challenge challenge-gapFill"] ._3AISd:not([data-duofix-gap])'
    ).forEach(function(gap) {
        var sr = document.createElement('span');
        sr.className = 'duofix-sr-only';
        sr.textContent = 'lacuna';
        gap.insertBefore(sr, gap.firstChild);
        gap.setAttribute('data-duofix-gap', 'true');
    });
}

// ─── fixTapCompleteChallenge ─────────────────────────────────────────────────
// Ajusta o desafio tap-complete com atualização correta de rótulos.
function fixTapCompleteChallenge() {
    // WCAG 1.3.1, 1.1.1 — Exercício "Complete o espaço vazio" (challenge-tapComplete).
    //
    // Correções:
    //   1. Imagem decorativa ._2rgPQ sem alt → alt="" + aria-hidden="true"
    //   2. Região da frase (hint tokens de pronúncia) com label descritivo
    //   3. Sr-only antes da lacuna indicando sua posição ("entre X e Y")
    //   4. aria-label dinâmico na lacuna — atualiza ao selecionar/remover palavra
    //   5. Botões de palavras dentro da lacuna recebem label "Remover '[palavra]'"

    var tapCompleteCandidates = Array.from(document.querySelectorAll('[data-test="challenge challenge-tapComplete"]'));
    if (!tapCompleteCandidates.length) return;

    var container = tapCompleteCandidates.find(function(el) {
        return el.getAttribute('aria-hidden') !== 'true' && !!(el.offsetParent || el.getClientRects().length);
    }) || tapCompleteCandidates[0];

    // ── 1. Imagem decorativa ──────────────────────────────────────────────────
    container.querySelectorAll('img._2rgPQ:not([data-duofix])').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('data-duofix', 'true');
    });

    // ── 2. Frase com leitura única (sem landmark de região) ──────────────────
    var sentenceArea = container.querySelector('._35PZ2._35mGI');
    if (sentenceArea && !sentenceArea.getAttribute('data-duofix-sent-region')) {
        sentenceArea.removeAttribute('role');
        sentenceArea.setAttribute('aria-label', 'Frase para completar');
        sentenceArea.setAttribute('data-duofix-sent-region', 'true');
    }
    if (sentenceArea) {
        sentenceArea.removeAttribute('role');
        sentenceArea.querySelectorAll('[data-duofix-gap-word], [data-duofix-tapcomplete-summary]').forEach(function(el) {
            el.remove();
        });
    }

    function buildTapCompleteSentenceText() {
        if (!sentenceArea) return '';

        var parts = [];
        var blankIndex = 0;

        Array.from(sentenceArea.children).forEach(function(node) {
            if (!node || node.nodeType !== 1) return;

            if (node.classList.contains('_5HFLU')) {
                var piece = Array.from(node.querySelectorAll('span._2IGwo, span._1ELE3'))
                    .map(function(s) { return s.textContent || ''; })
                    .join('');
                if (piece) parts.push(piece);
                return;
            }

            if (node.classList.contains('_17wB6')) {
                blankIndex++;
                var chosenButtons = Array.from(node.querySelectorAll('button[data-test*="-challenge-tap-token"]')).filter(function(btn) {
                    var wrapper = btn.closest('span._3BS5Z, span.fQWHl');
                    return !(wrapper && wrapper.classList.contains('_2tbfR'));
                });

                if (chosenButtons.length > 0) {
                    var chosenText = chosenButtons.map(function(btn) {
                        var txt = btn.querySelector('[data-test="challenge-tap-token-text"]');
                        return txt ? txt.textContent.trim() : '';
                    }).filter(Boolean).join(' ');
                    parts.push(chosenText || ' lacuna ');
                } else {
                    parts.push(' lacuna ');
                }
            }
        });

        return parts.join('').replace(/\s+/g, ' ').trim();
    }

    function syncTapCompleteSentenceSummary() {
        if (!sentenceArea) return;
        var summaryText = buildTapCompleteSentenceText();
        if (!summaryText) return;

        var fullLabel = 'Frase para completar: ' + summaryText;
        sentenceArea.setAttribute('aria-label', fullLabel);

        // NVDA ignora aria-label em divs sem role — injeta span sr-only
        // no início da área para que o leitor leia a frase completa antes das lacunas.
        var srSummary = sentenceArea.querySelector('[data-duofix-tapcomplete-summary]');
        if (!srSummary) {
            srSummary = document.createElement('span');
            srSummary.className = 'duofix-sr-only';
            srSummary.setAttribute('data-duofix-tapcomplete-summary', 'true');
            sentenceArea.insertBefore(srSummary, sentenceArea.firstChild);
        }
        if (srSummary.textContent !== fullLabel) {
            srSummary.textContent = fullLabel;
        }
    }

    function getPlacedButtonsInSentence() {
        if (!sentenceArea) return [];
        return Array.from(sentenceArea.querySelectorAll('._17wB6 button[data-test*="-challenge-tap-token"]')).filter(function(btn) {
            var wrapper = btn.closest('span._3BS5Z, span.fQWHl');
            return !(wrapper && wrapper.classList.contains('_2tbfR'));
        });
    }

    function syncTapCompleteSelectedGroup() {
        // Grupo com aria-owns removido: causava leitura dos botões "Remover"
        // antes da frase. Os botões colocados são lidos naturalmente na posição
        // da lacuna (sem _2tbfR → não são CSS-hidden).
        if (!sentenceArea) return;
        var stale = sentenceArea.querySelector('[data-duofix-selected-group]');
        if (stale) stale.remove();
    }

    // ── 3 + 4 + 5. Lacunas: texto "Lacuna" no ponto da frase + labels "Remover" ──
    container.querySelectorAll('._17wB6').forEach(function(gap) {
        if (!sentenceArea.contains(gap)) return;

        gap.setAttribute('data-duofix-gap', 'true');

        // Remove semântica de agrupamento/label legado da lacuna.
        gap.removeAttribute('role');
        gap.removeAttribute('aria-label');

        function syncGapWordLabel() {
            if (!sentenceArea) return;
            sentenceArea.querySelectorAll('[data-duofix-gap-word]').forEach(function(el) {
                el.remove();
            });
        }

        function updateGapButtons() {
            var btns = Array.from(gap.querySelectorAll('button[data-test*="-challenge-tap-token"]'));
            var ghostBtns = btns.filter(function(btn) {
                var wrapper = btn.closest('span._3BS5Z, span.fQWHl');
                return wrapper && wrapper.classList.contains('_2tbfR');
            });
            var placedBtns = btns.filter(function(btn) {
                return ghostBtns.indexOf(btn) === -1;
            });

            syncGapWordLabel();

            // Quando há palavras selecionadas: lacuna vira grupo "Palavras selecionadas"
            // para o NVDA anunciar contexto ao navegar até o botão "Remover".
            // Quando vazia: sem role de grupo; sr-only "Lacuna" serve de âncora.
            var srLabel = gap.querySelector('[data-duofix-gap-sr]');
            if (!srLabel) {
                srLabel = document.createElement('span');
                srLabel.className = 'duofix-sr-only';
                srLabel.setAttribute('data-duofix-gap-sr', 'true');
                gap.insertBefore(srLabel, gap.firstChild);
            }
            if (placedBtns.length > 0) {
                gap.setAttribute('role', 'group');
                gap.setAttribute('aria-label', 'Palavras selecionadas');
                srLabel.setAttribute('aria-hidden', 'true');
                srLabel.textContent = '';
            } else {
                gap.removeAttribute('role');
                gap.removeAttribute('aria-label');
                srLabel.removeAttribute('aria-hidden');
                srLabel.textContent = 'Lacuna';
            }

            // Botões fantasma: ocultar do leitor (já são CSS-hidden, mas
            // garantimos com aria-hidden para não vazar conteúdo).
            ghostBtns.forEach(function(btn) {
                btn.setAttribute('aria-hidden', 'true');
            });

            // ── 5. Labels "Remover" nos botões colocados ────────────────────
            placedBtns.forEach(function(btn) {
                btn.removeAttribute('aria-hidden');
                var txt = btn.querySelector('[data-test="challenge-tap-token-text"]');
                var word = txt ? txt.textContent.trim() : '';
                if (word) {
                    var placedLabel = 'Remover "' + word + '"';
                    if (btn.getAttribute('aria-label') !== placedLabel) {
                        btn.setAttribute('aria-label', placedLabel);
                    }
                }
            });

            syncTapCompleteSentenceSummary();
            syncTapCompleteSelectedGroup();
        }

        var gapUpdateScheduled = false;
        function scheduleGapButtonsUpdate() {
            if (gapUpdateScheduled) return;
            gapUpdateScheduled = true;
            requestAnimationFrame(function() {
                gapUpdateScheduled = false;
                updateGapButtons();
            });
        }

        if (!gap.getAttribute('data-duofix-gap-observer')) {
            gap.setAttribute('data-duofix-gap-observer', 'true');
            new MutationObserver(scheduleGapButtonsUpdate).observe(gap, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class', 'aria-disabled', 'aria-label'],
            });
        }
        updateGapButtons();
    });

    syncTapCompleteSentenceSummary();
    syncTapCompleteSelectedGroup();
}

// ─── fixOrderTapComplete ─────────────────────────────────────────────────────
//
// Corrige o desafio "Siga o padrão" (challenge-orderTapComplete): o usuário
// clica em lacunas dentro da frase e depois escolhe a palavra do banco.
//
// WCAG 1.3.1 — Sem esta função, as lacunas não têm semântica nem rótulo.
//
// Estratégia:
//   A. Região .mldTA: aria-label com a frase completa + "_____" na lacuna
//      Ex: "Frase: No, you _____ ."
//   B. Sr-only "Palavras da frase:" antes do primeiro hint token
//   C. Lacuna (._23_dH): role="button" + label dinâmico com estado atual
//      ("Lacuna vazia" / "Lacuna selecionada" / "Remover 'palavra'")
//      MutationObserver sincroniza o label a cada mudança no DOM.
//
function fixOrderTapComplete() {

    // ── C. Lacuna: role + label dinâmico ──────────────────────────────────────
    // O Duolingo usa dois estados nativos no aria-label de ._23_dH:
    //   "Click to select this gap" → lacuna vazia, aguarda ser selecionada
    //   "Selected gap"             → lacuna atualmente selecionada (receberá o próximo clique do banco)
    // Traduzimos esses labels para PT-BR e, quando a lacuna é preenchida (botão sem _2tbfR),
    // substituímos pelo texto da palavra colocada.
    // Botões com classe _2tbfR no span pai são "fantasmas" (opções disponíveis) e não recebem label.
    var GAP_LABELS = {
        'Click to select this gap': 'Lacuna vazia, clique para selecionar',
        'Selected gap': 'Lacuna selecionada',
    };

    document.querySelectorAll('._23_dH:not([data-duofix-gap])').forEach(function(gap) {
        gap.setAttribute('data-duofix-gap', 'true');
        gap.setAttribute('role', 'button');
        gap.setAttribute('tabindex', '0');

        if (!gap.getAttribute('data-duofix-gap-button')) {
            gap.setAttribute('data-duofix-gap-button', 'true');
            gap.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    gap.click();
                }
            });
        }

        var gapObs = null;

        function updateGap() {
            if (gapObs) gapObs.disconnect();

            // 1. Traduz label nativa do Duolingo
            var native = gap.getAttribute('aria-label') || '';
            var translated = GAP_LABELS[native];
            if (translated) {
                gap.setAttribute('aria-label', translated);
            }

            var selected = !!gap.querySelector('._2qcGF');
            gap.setAttribute('aria-pressed', selected ? 'true' : 'false');

            // 2. Distingue botões colocados (sem _2tbfR no pai .fQWHl) de opções fantasma (com _2tbfR)
            var btns = Array.from(gap.querySelectorAll('[data-test*="-challenge-tap-token"]'));
            var placedWords = [];
            btns.forEach(function(btn) {
                var parentSpan = btn.closest('.fQWHl');
                var isGhost = parentSpan && parentSpan.classList.contains('_2tbfR');
                if (isGhost) return; // opção disponível, não recebeu label "Remover"
                var txt = btn.querySelector('[data-test="challenge-tap-token-text"]');
                var word = txt ? txt.textContent.trim() : '';
                if (word) {
                    placedWords.push(word);
                    btn.setAttribute('aria-label', 'Remover "' + word + '"');
                }
            });

            // 3. Se há palavras colocadas, reflete no label da lacuna
            if (placedWords.length > 0) {
                gap.setAttribute('aria-label', 'Lacuna preenchida: ' + placedWords.join(', '));
            }

            if (gapObs) gapObs.observe(gap, {
                childList: true, subtree: true,
                attributes: true, attributeFilter: ['aria-label']
            });
        }

        updateGap();

        gapObs = new MutationObserver(updateGap);
        gapObs.observe(gap, {
            childList: true, subtree: true,
            attributes: true, attributeFilter: ['aria-label']
        });
    });

    // ── A + B. Área de resposta: frase com "_____" para cada lacuna ──────────
    document.querySelectorAll('.mldTA:not([data-duofix-prefix])').forEach(function(responseArea) {
        responseArea.setAttribute('data-duofix-prefix', 'true');

        var firstGap = responseArea.querySelector('._23_dH');
        if (!firstGap) return;

        // ── A. Rótulo da frase cobrindo TODAS as lacunas ─────────────────────
        // Ex. duas lacunas: "Frase: And _____ , Max is _____ upset."
        var labelParts = [];
        var seg = '';
        var c = responseArea.firstChild;
        while (c) {
            if (c.nodeType === 1 && c.classList) {
                if (c.classList.contains('_23_dH')) {
                    if (seg.trim()) { labelParts.push(seg.trim()); seg = ''; }
                    labelParts.push('_____');
                } else if (c.classList.contains('_5HFLU')) {
                    seg += Array.from(c.querySelectorAll('span._2IGwo[aria-hidden="true"]'))
                        .map(function(x) { return x.textContent; }).join('');
                }
            }
            c = c.nextSibling;
        }
        if (seg.trim()) labelParts.push(seg.trim());

        responseArea.setAttribute('role', 'group');
        responseArea.setAttribute('aria-label', 'Frase');

        // ── B. Sr-only " _____" apenas quando há UMA lacuna ──────────────────
        // Em frases com duas lacunas, não inserir/mostrar "_____" para evitar
        // redundância. Nesses casos, o foco fica só nas labels das lacunas.
        var gaps = Array.from(responseArea.querySelectorAll('._23_dH'));
        var hasMultipleGaps = gaps.length > 1;
        var existingSrBlanks = Array.from(responseArea.querySelectorAll('[data-duofix-gap-srblank]'));

        if (hasMultipleGaps) {
            existingSrBlanks.forEach(function(el) { el.remove(); });
        } else {
            // Com uma única lacuna, mantém o marcador sr-only antes dela.
            gaps.forEach(function(gapEl) {
                if (!gapEl.previousElementSibling ||
                    !gapEl.previousElementSibling.getAttribute('data-duofix-gap-srblank')) {
                    var srBlank = document.createElement('span');
                    srBlank.className = 'duofix-sr-only';
                    srBlank.setAttribute('data-duofix-gap-srblank', 'true');
                    srBlank.textContent = ' Lacuna';
                    gapEl.parentNode.insertBefore(srBlank, gapEl);
                }
            });
        }

        // Remove prefixo sr-only legado para não anunciar "And" solto.
        Array.from(responseArea.querySelectorAll('[data-duofix-gap-prefix]')).forEach(function(el) {
            el.remove();
        });
    });
}

// ─── fixPatternTapComplete ───────────────────────────────────────────────────
//
// Corrige o desafio "Escolha a palavra que falta" (challenge-patternTapComplete):
// uma tabela com 2-3 frases de exemplo onde a última linha tem uma lacuna.
//
// Problema: todos os caracteres são aria-hidden; o leitor de tela lê apenas
// botões "Reproduzir X" sem indicar qual frase está sendo exibida.
//
// Correções:
//   1. Sr-only "Primeira frase:", "Segunda frase:", etc. no início de cada <tr>
//   2. Sr-only "_____" antes da lacuna (._3sKWR) na linha com a lacuna
//   3. Botões da lacuna (._8g3cL): label "Remover 'X'" se selecionado, "X" se disponível
//   MutationObserver no banco de palavras mantém o label sincronizado.
//
function fixPatternTapComplete() {
    // WCAG 1.3.1 — Exercício "Escolha a palavra que falta" (challenge-patternTapComplete).
    //
    // Problema: o exercício exibe uma tabela com 2-3 frases de exemplo.
    // Todos os caracteres são aria-hidden=true; o leitor lê apenas botões
    // de pronúncia "Reproduzir X" sem indicar qual frase está sendo lida.
    // Na última linha há uma lacuna com os tokens de escolha (._8g3cL).
    //
    // Correções:
    //   1. "Primeira frase:", "Segunda frase:", etc. como sr-only no início de cada <tr>
    //   2. Sr-only "_____" antes da lacuna (._3sKWR) na linha com a lacuna
    //   3. Botões dentro da lacuna (._8g3cL): "Remover "X"" se já selecionado
    //      (= token correspondente no banco de palavras está aria-disabled=true),
    //      ou ""X"" se disponível como opção.
    //      MutationObserver no banco de palavras mantém sync dinâmico.

    var challenge = document.querySelector('[data-test="challenge challenge-patternTapComplete"]:not([data-duofix-pattern])');
    if (!challenge) return;
    challenge.setAttribute('data-duofix-pattern', 'true');

    var table = challenge.querySelector('table._2WX-v');
    if (!table) return;

    var ordinals = ['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta'];

    table.querySelectorAll('tr._3o0Vl').forEach(function(row, idx) {
        var td = row.querySelector('td');
        if (!td) return;

        // ── 1. Label "Primeira frase:" etc. ──────────────────────────────────
        if (!td.querySelector('[data-duofix-row-label]')) {
            var label = (ordinals[idx] || ('Frase ' + (idx + 1)));
            var srLabel = document.createElement('span');
            srLabel.className = 'duofix-sr-only';
            srLabel.setAttribute('data-duofix-row-label', 'true');
            srLabel.textContent = label + ' frase:';
            td.insertBefore(srLabel, td.firstChild);
        }

        // ── 2. Sr-only "_____" antes da lacuna ───────────────────────────────
        var gap = td.querySelector('._3sKWR');
        if (gap && !td.querySelector('[data-duofix-gap-blank]')) {
            var srBlank = document.createElement('span');
            srBlank.className = 'duofix-sr-only';
            srBlank.setAttribute('data-duofix-gap-blank', 'true');
            srBlank.textContent = 'Lacuna';
            gap.parentNode.insertBefore(srBlank, gap);
        }
    });

    // ── 3. Labels dos botões na lacuna — sincroniza com o banco de palavras ──
    var wordBank = challenge.querySelector('[data-test="word-bank"]');

    function updateGapBtnLabels() {
        // Mapeia data-test → aria-disabled do banco de palavras
        var bankState = {};
        if (wordBank) {
            wordBank.querySelectorAll('[data-test*="-challenge-tap-token"]').forEach(function(btn) {
                var key = btn.getAttribute('data-test');
                if (key) bankState[key] = btn.getAttribute('aria-disabled') === 'true';
            });
        }

        challenge.querySelectorAll('._8g3cL [data-test*="-challenge-tap-token"]').forEach(function(btn) {
            var key = btn.getAttribute('data-test');
            var txt = btn.querySelector('[data-test="challenge-tap-token-text"]');
            var word = txt ? txt.textContent.trim() : btn.textContent.trim();
            if (!word) return;
            var isPlaced = key ? !!bankState[key] : false;
            btn.setAttribute('aria-label', isPlaced ? 'Remover "' + word + '"' : '"' + word + '"');
        });

        // Atualiza grupo da lacuna: role="group" "Palavras selecionadas" quando há
        // palavra colocada; span "Lacuna" sr-only quando a lacuna está vazia.
        var anyPlaced = Object.keys(bankState).some(function(k) { return bankState[k]; });
        var srBlank = challenge.querySelector('[data-duofix-gap-blank]');
        var gapContainer = challenge.querySelector('._3sKWR');
        if (gapContainer && srBlank) {
            if (anyPlaced) {
                gapContainer.setAttribute('role', 'group');
                gapContainer.setAttribute('aria-label', 'Palavras selecionadas');
                srBlank.setAttribute('aria-hidden', 'true');
                srBlank.textContent = '';
            } else {
                gapContainer.removeAttribute('role');
                gapContainer.removeAttribute('aria-label');
                srBlank.removeAttribute('aria-hidden');
                srBlank.textContent = 'Lacuna';
            }
        }
    }

    updateGapBtnLabels();

    // Observa mudanças no banco de palavras (aria-disabled toggle ao selecionar/remover)
    if (wordBank) {
        new MutationObserver(updateGapBtnLabels)
            .observe(wordBank, { attributes: true, attributeFilter: ['aria-disabled'], subtree: true });
    }
}

// ─── fixSpeakChallenge ───────────────────────────────────────────────────────
//
// Corrige o desafio de fala ("Fale esta frase", challenge-speak): o botão de
// gravação contém apenas ícones SVG/Lottie sem texto acessível.
//
// Problema: o botão do microfone troca de ícone durante a gravação (começar →
// pausar → enviar), mas essas mudanças de estado não são comunicadas ao AT.
//
// Correções:
//   1. aria-label descritivo no botão ("Começar gravação" / "Parar gravação")
//   2. MutationObserver no botão: atualiza o label a cada mudança de estado
//   3. Imagem do áudio de referência: aria-hidden + alt=""
//
// WCAG 4.1.2 — Nome, Função e Valor: o estado do controle deve ser acessível.
//
function fixSpeakChallenge() {
    // WCAG 4.1.2 — Exercício "Fale esta frase:" (challenge-speak).
    // O botão de gravação (._3xDVI) contém apenas SVG/Lottie sem texto acessível.
    // Atribui aria-label descritivo e observa mudanças de estado (gravando/parado).
    document.querySelectorAll(
        '[data-test="challenge challenge-speak"] button._3xDVI'
    ).forEach(function(btn) {
        if (!btn.getAttribute('data-duofix-mic')) {
            btn.setAttribute('data-duofix-mic', 'true');
        }

        // Atualiza label quando o Duolingo muda estado visual/semântico do botão.
        function updateMicLabel() {
            var ariaDisabled = btn.getAttribute('aria-disabled');
            var isDisabled = btn.disabled || ariaDisabled === 'true';
            var buttonText = (btn.textContent || '').replace(/\s+/g, ' ').trim();

            // Quando o botão está bloqueado não há gravação ativa.
            if (isDisabled) {
                btn.setAttribute('aria-label', 'Clique para falar');
                return;
            }

            if (/clique\s+para\s+falar/i.test(buttonText)) {
                btn.setAttribute('aria-label', 'Clique para falar');
                return;
            }

            if (/parar\s+grava[cç][aã]o/i.test(buttonText)) {
                btn.setAttribute('aria-label', 'Parar gravação');
                return;
            }

            // Fallback via classe visual do Duolingo quando o texto ainda não refletiu o estado.
            var isRecording = !btn.classList.contains('_2wryV');
            btn.setAttribute('aria-label', isRecording ? 'Parar gravação' : 'Clique para falar');
        }

        // Fallback confiável: ao acionar o botão, alterna imediatamente o rótulo
        // e em seguida deixa o observer corrigir para o estado final real.
        if (!btn.getAttribute('data-duofix-mic-events')) {
            btn.setAttribute('data-duofix-mic-events', 'true');
            btn.addEventListener('click', function() {
                var current = btn.getAttribute('aria-label');
                btn.setAttribute('aria-label', current === 'Parar gravação' ? 'Clique para falar' : 'Parar gravação');
                setTimeout(updateMicLabel, 150);
            });
            btn.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    var current = btn.getAttribute('aria-label');
                    btn.setAttribute('aria-label', current === 'Parar gravação' ? 'Clique para falar' : 'Parar gravação');
                    setTimeout(updateMicLabel, 150);
                }
            });
        }

        if (!btn.getAttribute('data-duofix-mic-observer')) {
            btn.setAttribute('data-duofix-mic-observer', 'true');
            new MutationObserver(updateMicLabel).observe(btn, {
                childList: true,
                subtree: true,
                characterData: true,
                attributes: true,
                attributeFilter: ['class', 'disabled', 'aria-disabled']
            });
        }

        updateMicLabel();
    });
}

// ─── fixSpeechBubble ─────────────────────────────────────────────────────────
//
// Corrige a leitura do balão de fala do personagem nas lições.
// Cada caractere da frase está em um span individual com aria-hidden="true"
// (o Duolingo faz isso para animar a frase letra por letra). Sem correção,
// o leitor de tela não lê nenhuma parte da frase.
//
// Solução: injeta um span sr-only com a frase completa reconstituída antes
// dos spans de caracteres, para que o AT a leia uma vez corretamente.
//
function fixSpeechBubble() {
    // Exercício de tradução: cada caractere da frase tem aria-hidden="true",
    // tornando o texto invisível para leitores de tela.
    // Adiciona um span sr-only com a frase completa (personagem é decorativo — tratado em fixImages).
    document.querySelectorAll('._31yjb:not([data-duofix-bubble])').forEach(function(container) {
        // Frase: reconstruir a partir dos spans de caracteres (aria-hidden)
        var sentenceSpan = container.querySelector('._5HFLU');
        if (sentenceSpan && !sentenceSpan.querySelector('[data-duofix-sentence]')) {
            var chars = Array.from(sentenceSpan.querySelectorAll('span._2IGwo, span._1ELE3, span._3OOoT'))
                .map(function(s) { return s.textContent; })
                .join('');
            if (chars) {
                var srSpan = document.createElement('span');
                srSpan.className = 'duofix-sr-only';
                srSpan.setAttribute('data-duofix-sentence', 'true');
                srSpan.textContent = chars;
                sentenceSpan.insertBefore(srSpan, sentenceSpan.firstChild);
            }
        }
        container.setAttribute('data-duofix-bubble', 'true');
    });
}

// ─── fixNotification ─────────────────────────────────────────────────────────
//
// Corrige a acessibilidade de notificações flutuantes (._1yFTM._3fFQQ).
// O Duolingo usa o mesmo container para múltiplos tipos de notificação:
//   1. Proteção de ofensiva — "Agora não" presente
//   2. Conquista de amigo (liga) — ._3r1YP presente
//   3. Convite de amigos — ._1Pb8x (input) presente → delegado a fixInviteFriendsModal
//   4. Modal genérica de kudos — classe .Btr72
//
// Cada tipo precisa de tratamento diferente para aria-labelledby e foco.
//
function fixNotification() {
    // Painel de notificação — dois tipos possíveis:
    //   1. Proteção de ofensiva  → botão "Agora não" presente
    //   2. Kudos de amigo        → ._3r1YP presente (texto de conquista na liga)
    var notification = document.querySelector('._1yFTM._3fFQQ');
    if (!notification) return;

    // ─── Tipo: modal de convite de amigos ─────────────────────────────────────
    // Identificada por ._1Pb8x (input com o link de convite).
    // fixInviteFriendsModal() gerencia este modal — retorna aqui para não
    // sobrescrever aria-labelledby nem aria-label com "Notificação".
    if (notification.querySelector('._1Pb8x')) return;

    // ─── Tipo: notificação de conquista de amigo (Btr72) ───────────────────────
    // Estrutura: ._1K2bC._1sF2c._1PhTu "NÍVEL 10" + div.DvN07 título + div.fbrtE descrição
    // Problemas:
    //   1. "NÍVEL 10" não tem semântica de heading → role="heading" aria-level="2"
    //   2. Modal usa aria-label="Notificação" genérico → deve usar o título div.DvN07
    //   3. Ao fechar (botão X ou ESC) o foco vai para o skip link em vez de retornar
    //      ao elemento que estava ativo antes da modal abrir
    if (notification.classList.contains('Btr72')) {
        // 1. Badge "NÍVEL N" → heading semântico nível 2
        var levelBadge = notification.querySelector('._1K2bC._1sF2c._1PhTu');
        if (levelBadge && !levelBadge.getAttribute('data-duofix-badge-h')) {
            levelBadge.setAttribute('role', 'heading');
            levelBadge.setAttribute('aria-level', '2');
            levelBadge.setAttribute('data-duofix-badge-h', 'true');
        }
        // 2. Título da conquista (div.DvN07) → modal usa aria-labelledby
        var achTitleEl = notification.querySelector('.DvN07');
        if (achTitleEl) {
            if (!achTitleEl.id) achTitleEl.id = 'duofix-ach-notif-title';
            if (notification.getAttribute('aria-labelledby') !== achTitleEl.id) {
                notification.setAttribute('aria-labelledby', achTitleEl.id);
                notification.removeAttribute('aria-label');
            }
        }
        // 3. Sinaliza ao observeQuitModal e observeManagedDialogs que ao fechar
        //    o foco deve retornar ao elemento que estava ativo antes da modal abrir
        notification.setAttribute('data-duofix-return-focus', 'trigger');
        notification.setAttribute('data-duofix', 'true');
        return;
    }

    // Garante role/aria-modal (one-time)
    if (!notification.getAttribute('role')) {
        notification.setAttribute('role', 'dialog');
        notification.setAttribute('aria-modal', 'true');
    }

    // Detecta tipo e re-aplica label a cada ciclo (resistente a re-render)
    // Quit dialog usa ._3r1YP para o aviso, mas tem "Sair da lição" — diferencia de kudos
    var quitLessonBtn = Array.from(notification.querySelectorAll('button')).find(function(b) {
        return b.textContent.trim() === 'Sair da lição';
    });
    var noThanksBtn = Array.from(notification.querySelectorAll('button')).find(function(b) {
        return b.textContent.trim() === 'Agora não';
    });
    var avatarDismissNode = notification.querySelector('[data-test="avatars-intro-dismiss-button"]');
    var headingNode = notification.querySelector('._3r1YP');
    var headingText = headingNode ? (headingNode.textContent || '').replace(/\s+/g, ' ').trim() : '';
    var promoHeadingNode = notification.querySelector('._2sSyM');
    var promoHeadingText = promoHeadingNode ? (promoHeadingNode.textContent || '').replace(/\s+/g, ' ').trim() : '';
    var isAvatarIntro = !!avatarDismissNode || /crie\s+o\s+seu\s+avatar/i.test(headingText);
    // Modal "Quer mesmo sair?" do criador de avatar: tem botão com texto
    // "Sair do criador de avatar" mas NÃO tem "Sair da lição" nem "Agora não".
    // Sem esta guarda, cai incorrectamente no ramo kudosText (._3r1YP existe)
    // e recebe aria-label="Conquista de amigo na liga".
    var isAvatarQuit = !isAvatarIntro && Array.from(notification.querySelectorAll('button')).some(function(b) {
        return /criador de avatar/i.test(b.textContent);
    });
    var kudosText = (!quitLessonBtn && !noThanksBtn && !isAvatarQuit) ? notification.querySelector('._3r1YP') : null;
    var hasPromoNotification = !quitLessonBtn && !noThanksBtn && !kudosText && !!promoHeadingText;
    // Modal de reporte tem checkboxes de motivos
    var hasReportCheckboxes = !!notification.querySelector('input[type="checkbox"]');
    var label = quitLessonBtn ? 'Confirmar saída da lição'
              : hasReportCheckboxes ? 'Reportar'
              : isAvatarIntro ? 'Crie o seu avatar'
              : isAvatarQuit ? (headingText || 'Quer mesmo sair?')
              : kudosText ? 'Conquista de amigo na liga'
              : hasPromoNotification ? promoHeadingText
              : noThanksBtn ? 'Proteção de ofensiva'
              : 'Notificação';

    if (headingNode) {
        headingNode.setAttribute('role', 'heading');
        headingNode.setAttribute('aria-level', '2');
        headingNode.setAttribute('tabindex', '-1');
    }

    if (hasPromoNotification && promoHeadingNode) {
        promoHeadingNode.setAttribute('role', 'heading');
        promoHeadingNode.setAttribute('aria-level', '2');
        promoHeadingNode.setAttribute('tabindex', '-1');
    }

    if ((isAvatarIntro || isAvatarQuit) && headingNode) {
        if (!headingNode.id) headingNode.id = generateId();
        notification.setAttribute('aria-labelledby', headingNode.id);
        notification.removeAttribute('aria-label');
    } else if (hasPromoNotification && promoHeadingNode) {
        if (!promoHeadingNode.id) promoHeadingNode.id = generateId();
        notification.setAttribute('aria-labelledby', promoHeadingNode.id);
        notification.removeAttribute('aria-label');
    } else {
        notification.setAttribute('aria-label', label);
        notification.removeAttribute('aria-labelledby');
    }

    // Imagens decorativas dentro de ._19Kyl (escudos animados de ofensiva)
    notification.querySelectorAll('._19Kyl img.u-S94').forEach(function(img) {
        img.setAttribute('alt', '');
        img.setAttribute('aria-hidden', 'true');
    });

    // Badge de posição do ranking (kudos) — decorativo
    notification.querySelectorAll('img._3hDdu').forEach(function(img) {
        img.setAttribute('alt', '');
    });

    // Link do avatar do amigo: usa o nome presente no texto principal da modal.
    var friendLink = notification.querySelector('a._19Gq9');
    if (friendLink && kudosText) {
        var friendText = (kudosText.textContent || '')
            .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        var friendNameMatch = friendText.match(/^([^\s]+)/);
        if (friendNameMatch && friendNameMatch[1]) {
            friendLink.setAttribute('aria-label', friendNameMatch[1]);
        }
    }

    // Foto de perfil do amigo — ignorar pelo leitor (nome está no texto ._3r1YP)
    notification.querySelectorAll('a._19Gq9 img, ._2gzGh a img').forEach(function(img) {
        img.setAttribute('aria-hidden', 'true');
    });

    notification.setAttribute('data-duofix', 'true');

    // Modal de confirmação para sair da lição (aparece em #overlays)
    // Adiciona alt à imagem sem texto alternativo
    var quitDialog = document.querySelector('._3Mzt6 ._1yFTM');
    if (quitDialog) {
        var heroImg = quitDialog.querySelector('img._2g5dx:not([data-duofix])');
        if (heroImg) {
            heroImg.setAttribute('alt', '');
            heroImg.setAttribute('aria-hidden', 'true');
            heroImg.setAttribute('data-duofix', 'true');
        }
        if (!quitDialog.getAttribute('data-duofix')) {
            if (!quitDialog.getAttribute('role')) {
                quitDialog.setAttribute('role', 'dialog');
                quitDialog.setAttribute('aria-modal', 'true');
            }
            if (!quitDialog.getAttribute('aria-label') && !quitDialog.getAttribute('aria-labelledby')) {
                quitDialog.setAttribute('aria-label', 'Confirmar saída da lição');
            }
            quitDialog.setAttribute('data-duofix', 'true');
        }

        // Mensagem principal da modal de saída deve ser heading semântico nível 2.
        var quitMsg = quitDialog.querySelector('span._3r1YP');
        if (quitMsg && quitMsg.parentNode) {
            var quitH2 = document.createElement('h2');
            quitH2.className = quitMsg.className;
            quitH2.textContent = quitMsg.textContent;
            Array.from(quitMsg.attributes).forEach(function(attr) {
                if (attr.name === 'class') return;
                quitH2.setAttribute(attr.name, attr.value);
            });
            quitMsg.parentNode.replaceChild(quitH2, quitMsg);
        }
    }
}

// ─── fixReportModal ───────────────────────────────────────────────────────────
// Corrige a modal "Reportar usuário" que aparece na página de perfil.
// Identificada pelo select com opção "Escolha o motivo para reportar" — seletor
// único que não confunde com o select de lembrete das configurações.
// Roda sem guard de ciclo para sobrescrever qualquer aria-label incorreto.
function fixReportModal() {
    // Captura o botão "Reportar" que abre a modal (uma vez por página)
    // para devolver o foco tanto no Fechar quanto no Esc.
    if (!window._duofixReportTriggerListenerAdded) {
        window._duofixReportTriggerListenerAdded = true;
        document.addEventListener('click', function(e) {
            var btn = e.target.closest('button');
            if (!btn || btn.closest('[role="dialog"]')) return;
            if (/^reportar$/i.test((btn.textContent || '').trim()) ||
                btn.getAttribute('data-test') === 'report-user') {
                window._duofixReportTrigger = btn;
            }
        }, true);
    }

    var reportSelect = document.querySelector('select._2bftX');
    if (!reportSelect) return;
    var hasReportOption = Array.from(reportSelect.options).some(function(o) {
        return /escolha o motivo/i.test(o.text);
    });
    if (!hasReportOption) return;

    var dialog = reportSelect.closest('[role="dialog"]');
    if (!dialog) return;

    // Select → label visual <span class="_3xxe1">
    var labelSpan = dialog.querySelector('span._3xxe1');
    if (labelSpan) {
        if (!labelSpan.id) labelSpan.id = generateId();
        reportSelect.setAttribute('aria-labelledby', labelSpan.id);
        reportSelect.removeAttribute('aria-label');
    }

    // h1._2KW8K → h2 nativo oculto (NVDA não re-indexa role="heading" dinâmico)
    var h1 = dialog.querySelector('h1._2KW8K');
    if (h1) {
        h1.setAttribute('aria-hidden', 'true');
        h1.removeAttribute('tabindex');

        if (!h1.getAttribute('data-duofix-report-h2')) {
            h1.setAttribute('data-duofix-report-h2', 'true');
            var h2 = document.createElement('h2');
            h2.className = 'duofix-sr-only';
            h2.textContent = h1.textContent.trim();
            h2.id = generateId();
            h2.setAttribute('tabindex', '-1');
            h1.parentNode.insertBefore(h2, h1);
        }

        var srH2 = dialog.querySelector('h2.duofix-sr-only');
        if (srH2 && srH2.id) {
            dialog.setAttribute('aria-labelledby', srH2.id);
            dialog.removeAttribute('aria-label');
        }
    }

    // Botão Fechar → devolve foco ao botão "Reportar" que abriu a modal
    var closeBtn = dialog.querySelector('[data-test="close-button"]') ||
        dialog.querySelector('[aria-label="Fechar"]') ||
        Array.from(dialog.querySelectorAll('button')).find(function(b) {
            return /^fechar$/i.test((b.getAttribute('aria-label') || b.textContent || '').trim());
        });
    if (closeBtn && !closeBtn._duofixReportCloseBound) {
        closeBtn._duofixReportCloseBound = true;
        closeBtn.addEventListener('click', function() {
            setTimeout(function() {
                var trigger = window._duofixReportTrigger;
                if (trigger && document.contains(trigger)) trigger.focus();
                window._duofixReportTrigger = null;
            }, 80);
        });
    }
}

// ─── _fixChessOnboardingTitle ─────────────────────────────────────────────────
// Auxiliar idempotente: oculta as duas cópias animadas do título (._22PfY e
// .lzH6D) e garante um <h2> limpo.
//
// Por que aria-label no dialog em vez de aria-labelledby?
//   Com aria-labelledby apontando para o h2 no conteúdo, o NVDA leria o título
//   DUAS vezes: uma ao anunciar o dialog ("Quanto você sabe de xadrez? dialog")
//   e outra ao navegar até o h2 no conteúdo. Usando aria-label no dialog, o
//   anúncio usa a string diretamente; o h2 permanece no flow semântico e é lido
//   UMA única vez quando o usuário chega a ele pelo cursor virtual.
//
// Chamado tanto na abertura quanto via MutationObserver quando o React
// atualiza o modal in-place entre etapas (sem remontá-lo).
function _fixChessOnboardingTitle(modal) {
    var titleA    = modal.querySelector('._22PfY');
    var titleB    = modal.querySelector('.lzH6D');
    // Obtém o texto de qualquer uma das divs (ambas têm o mesmo conteúdo)
    var titleText = '';
    if (titleA) titleText = (titleA.textContent || '').replace(/\s+/g, ' ').trim();
    if (!titleText && titleB) titleText = (titleB.textContent || '').replace(/\s+/g, ' ').trim();
    if (!titleText) return;

    // Oculta ambas as versões fragmentadas do AT (cada letra é um <span>)
    if (titleA) titleA.setAttribute('aria-hidden', 'true');
    if (titleB) titleB.setAttribute('aria-hidden', 'true');

    // Cria ou atualiza o h2 sr-only para estrutura semântica correta
    var titleWrapper = modal.querySelector('._1NvHk');
    if (!titleWrapper) return;

    var h2 = modal.querySelector('#duofix-chess-title');
    if (!h2) {
        h2 = document.createElement('h2');
        h2.id        = 'duofix-chess-title';
        h2.className = 'duofix-sr-only';
        // Sem tabindex: o h2 é apenas estrutural; foco vai para o 1º elemento interativo
        titleWrapper.insertBefore(h2, titleWrapper.firstChild);
    }
    // Atualiza o texto se a etapa mudou (ex.: "Certo, podemos começar do básico!")
    if (h2.textContent !== titleText) h2.textContent = titleText;

    // aria-label no dialog: evita duplicar a leitura do título
    // (aria-labelledby causaria leitura dupla: anúncio do dialog + browse do h2)
    if (modal.getAttribute('aria-label') !== titleText) {
        modal.setAttribute('aria-label', titleText);
    }
    modal.removeAttribute('aria-labelledby');
}

// ─── _fixChessGroupLabels ─────────────────────────────────────────────────────
// Traduz os aria-labels técnicos dos radiogroups para português e marca cada
// elemento com data-duofix-chess-group, permitindo que _fixChessOnboardingSteps
// localize os grupos de forma estável após a renomeação.
//
// Chamado antes de _fixChessOnboardingSteps em toda execução (abertura + contentObs).
function _fixChessGroupLabels(modal) {
    // chess-proficiency → "Proficiência em xadrez"
    var prof = modal.querySelector('[aria-label="chess-proficiency"]');
    if (prof) {
        prof.setAttribute('aria-label', 'Proficiência em xadrez');
        prof.setAttribute('data-duofix-chess-group', 'proficiency');
    }
    // choose-path → "Escolha o caminho"
    var path = modal.querySelector('[aria-label="choose-path"]');
    if (path) {
        path.setAttribute('aria-label', 'Escolha o caminho');
        path.setAttribute('data-duofix-chess-group', 'choose-path');
    }
}

// ─── _fixChessOnboardingSteps ─────────────────────────────────────────────────
// Na etapa 2 ("Agora vamos achar o melhor lugar para começar!"), o React mantém
// o grupo de frequência no DOM junto com o grupo choose-path. O leitor de tela
// leria as opções da etapa 1 ("Nadinha de nada", "Gostaria de relembrar"…)
// mesmo estando na etapa 2.
//
// Requer que _fixChessGroupLabels tenha rodado antes: usa data-duofix-chess-group
// como seletor estável, já que aria-label foi renomeado pela função acima.
function _fixChessOnboardingSteps(modal) {
    var proficiencyGroup = modal.querySelector('[data-duofix-chess-group="proficiency"]');
    var choosePathGroup  = modal.querySelector('[data-duofix-chess-group="choose-path"]');
    if (!proficiencyGroup) return;

    // Não dependemos de nomes de classe CSS (mudam a cada build do Duolingo).
    // Em vez disso, verificamos se choose-path está VISIVELMENTE renderizado:
    //   – Em step 1b (radio selecionado, Continuar ainda não clicado), o React
    //     pré-carrega choose-path no DOM mas o mantém em display:none ou altura
    //     zero → getComputedStyle.display === 'none' / offsetHeight === 0.
    //   – Em step 2, choose-path passa a ser visível (display normal, altura > 0).
    // Aplicamos aria-hidden diretamente no radiogroup (não no pai), eliminando
    // qualquer dependência de classe do contêiner pai.
    var isStep2 = false;
    if (choosePathGroup) {
        var cs = window.getComputedStyle(choosePathGroup);
        isStep2 = cs.display !== 'none' && choosePathGroup.offsetHeight > 0;
    }

    if (isStep2) {
        // Etapa 2 confirmada: oculta o radiogroup de frequência do AT
        if (proficiencyGroup.getAttribute('aria-hidden') !== 'true') {
            proficiencyGroup.setAttribute('aria-hidden', 'true');
        }
    } else {
        // Etapa 1 ou 1b: mantém visível
        proficiencyGroup.removeAttribute('aria-hidden');
    }
}

// ─── fixChessOnboardingModal ──────────────────────────────────────────────────
// Corrige a modal de onboarding de xadrez (.H-DGD._3fFQQ.FohH5._3DNyD).
//
// Problemas:
//   1. Título aparece duas vezes (._22PfY e .lzH6D), fragmentado em <span>
//      por letra — lido como letras soltas e duplicado pelo leitor de tela.
//      O React atualiza o conteúdo in-place entre etapas; _fixChessOnboardingTitle
//      deve rodar a cada mudança de conteúdo, não só na abertura.
//   2. O contêiner não tem role="dialog" nem aria-modal="true".
//   3. O título não é h2 semântico.
//   4. <ul>.sEiMT._1os0D contém filhos diretos div[role="radio"].
//
// WCAG 1.3.1, 2.1.2, 4.1.2
function fixChessOnboardingModal(modal) {
    if (!modal) return;

    // ── Configuração única (role, aria-modal) ────────────────────────────────
    if (!modal.getAttribute('data-duofix-chess-modal')) {
        modal.setAttribute('data-duofix-chess-modal', 'true');
        if (!modal.getAttribute('role')) {
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
        }
    }

    // ── Título — idempotente, re-executa a cada chamada ──────────────────────
    _fixChessOnboardingTitle(modal);

    // ── <ul> com filhos div[role="radio"] — cobre novos uls em cada etapa ───
    modal.querySelectorAll('ul.sEiMT._1os0D:not([data-duofix-ul])').forEach(function(ul) {
        ul.setAttribute('role', 'none');
        ul.setAttribute('data-duofix-ul', 'true');
    });

    // ── Traduz rótulos dos radiogroups + oculta grupo da etapa anterior ──────
    _fixChessGroupLabels(modal);      // renomeia aria-labels p/ português
    _fixChessOnboardingSteps(modal);  // oculta proficiency na etapa 2
}

// ─── observeChessOnboardingModal ─────────────────────────────────────────────
// Observa a abertura da modal de onboarding de xadrez em #overlays:
// – Trata modais já presentes no DOM ao iniciar (modal pode já existir se a
//   página foi carregada com ele aberto ou o extension injetou depois do open)
// – Aplica fixChessOnboardingModal ao abrir
// – Observa mudanças internas (React re-renderiza conteúdo entre etapas)
//   e re-aplica a correção de título via MutationObserver + rAF debounce
// – Oculta todo o conteúdo de fundo com aria-hidden para restringir a
//   navegação virtual do NVDA (aria-modal="true" isoladamente é insuficiente
//   no NVDA em browse mode); restaura tudo ao fechar
// – Mantém foco preso dentro da modal (focus trap via Tab/Shift+Tab)
// – ESC ou botão fechar → foco retorna ao skip link
function observeChessOnboardingModal() {
    var overlays = document.getElementById('overlays');
    if (!overlays || overlays._duofixChessObserved) return;
    overlays._duofixChessObserved = true;

    // ── Handler extraído para reutilização (observer + modal já existente) ──
    function _activateModal(modal) {
        // Guarda: não ativar duas vezes o mesmo modal
        if (modal._duofixChessActive) return;
        modal._duofixChessActive = true;

        fixChessOnboardingModal(modal);

        // ── Oculta conteúdo de fundo do AT ──────────────────────────────────
        // Armazena APENAS os elementos que NÓS ocultamos, para restaurar
        // exatamente o mesmo conjunto no cleanup (sem afetar aria-hiddens
        // que já existiam antes da modal abrir).
        var bgHidden = [];
        Array.from(document.body.children).forEach(function(el) {
            if (el.id === 'overlays') return;
            if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
            if (el.getAttribute('aria-hidden') === 'true') return;
            el.setAttribute('aria-hidden', 'true');
            bgHidden.push(el);
        });
        // Irmãos dentro de #overlays que não contêm o modal
        Array.from(overlays.children).forEach(function(el) {
            if (el.contains(modal) || el === modal) return;
            if (el.getAttribute('data-focus-guard') === 'true') return;
            if (el.getAttribute('aria-hidden') === 'true') return;
            el.setAttribute('aria-hidden', 'true');
            bgHidden.push(el);
        });

        // ── Foco inicial no primeiro elemento interativo ─────────────────────
        // Não focamos o h2 para evitar ler o título duas vezes (já anunciado
        // pelo aria-label do dialog ao abrir); foco vai para a primeira opção.
        // Filtra elementos dentro de aria-hidden para robustez.
        setTimeout(function() {
            var candidates = Array.from(modal.querySelectorAll(
                '[role="radio"][tabindex="0"], button:not([disabled]), [tabindex="0"]'
            )).filter(function(el) {
                return !el.closest('[aria-hidden="true"]');
            });
            if (candidates.length) candidates[0].focus();
        }, 80);

        // ── Observa mudanças internas (etapas do onboarding) ─────────────────
        // React pode substituir filhos do modal sem remontá-lo.
        // rAF debounce: evita chamadas redundantes e loops (a própria
        // inserção do h2 dispara o observer, mas o segundo rAF não gera
        // mais mudanças no DOM).
        var _titlePending = false;
        var contentObs = new MutationObserver(function() {
            if (_titlePending) return;
            _titlePending = true;
            requestAnimationFrame(function() {
                _titlePending = false;

                // Captura o label ANTES de atualizar para detectar mudança de etapa
                var prevLabel = modal.getAttribute('aria-label') || '';

                _fixChessOnboardingTitle(modal);
                modal.querySelectorAll('ul.sEiMT._1os0D:not([data-duofix-ul])').forEach(function(ul) {
                    ul.setAttribute('role', 'none');
                    ul.setAttribute('data-duofix-ul', 'true');
                });
                // Renomeia rótulos p/ português e oculta proficiency na etapa 2
                _fixChessGroupLabels(modal);
                _fixChessOnboardingSteps(modal);

                // Move foco apenas ao ENTRAR na etapa 2:
                // _fixChessOnboardingSteps coloca aria-hidden="true" no radiogroup
                // marcado com data-duofix-chess-group="proficiency" quando
                // choose-path está visivelmente renderizado. Na transição step1a →
                // step1b (choose-path ainda display:none), proficiency NÃO é ocultado
                // e o browser mantém o foco no radio clicado pelo usuário.
                var newLabel = modal.getAttribute('aria-label') || '';
                if (newLabel && newLabel !== prevLabel) {
                    var profEl = modal.querySelector('[data-duofix-chess-group="proficiency"]');
                    var enteredStep2 = profEl &&
                                       profEl.getAttribute('aria-hidden') === 'true';
                    if (enteredStep2) {
                        var candidates = Array.from(modal.querySelectorAll(
                            '[role="radio"][tabindex="0"], button:not([disabled]), [tabindex="0"]'
                        )).filter(function(el) {
                            return !el.closest('[aria-hidden="true"]');
                        });
                        if (candidates.length) candidates[0].focus();
                    }
                }
            });
        });
        contentObs.observe(modal, { childList: true, subtree: true });

        // ── Focus trap (Tab / Shift+Tab) ─────────────────────────────────────
        function getFocusable() {
            return Array.from(modal.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), ' +
                'select:not([disabled]), textarea:not([disabled]), ' +
                '[tabindex="0"], [role="radio"][tabindex="0"]'
            )).filter(function(el) {
                return !el.closest('[aria-hidden="true"]');
            });
        }

        function trapFocus(e) {
            if (e.key !== 'Tab') return;
            var focusable = getFocusable();
            if (!focusable.length) return;
            var first = focusable[0];
            var last  = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault(); last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault(); first.focus();
            }
        }

        function returnFocusToSkip() {
            var skip = document.getElementById('duofix-skip');
            if (skip) skip.focus();
        }

        function cleanup() {
            document.removeEventListener('keydown', trapFocus, true);
            document.removeEventListener('keydown', handleEsc,  true);
            contentObs.disconnect();
            // Restaura aria-hidden apenas nos elementos que nós ocultamos
            bgHidden.forEach(function(el) { el.removeAttribute('aria-hidden'); });
            bgHidden = [];
        }

        function handleEsc(e) {
            if (e.key !== 'Escape') return;
            cleanup();
            var closeBtn = modal.querySelector('[data-test="close-button"]');
            if (closeBtn) closeBtn.click();
            setTimeout(returnFocusToSkip, 80);
        }

        document.addEventListener('keydown', trapFocus, true);
        document.addEventListener('keydown', handleEsc,  true);

        // Botão fechar
        var closeBtn = modal.querySelector('[data-test="close-button"]');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                cleanup();
                setTimeout(returnFocusToSkip, 80);
            }, { once: true });
        }

        // Limpa listeners e restaura fundo quando a modal sai do DOM
        new MutationObserver(function(muts, obs) {
            if (!document.contains(modal)) {
                cleanup();
                obs.disconnect();
            }
        }).observe(overlays, { childList: true, subtree: true });
    }

    // ── Trata modal já presente no DOM ao iniciar o observer ─────────────────
    // Caso frequente: a extensão injeta depois que o usuário já abriu o modal,
    // ou a página foi recarregada com o modal em estado persistido.
    var existingModal = overlays.querySelector('.H-DGD._3fFQQ.FohH5._3DNyD');
    if (existingModal) {
        _activateModal(existingModal);
    }

    // ── Observa abertura futura do modal ─────────────────────────────────────
    new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType !== 1) return;
                // Detecta o modal pelo conjunto de classes único
                var modal = (node.classList &&
                             node.classList.contains('_3DNyD') &&
                             node.classList.contains('FohH5'))
                    ? node
                    : (node.querySelector
                        ? node.querySelector('.H-DGD._3fFQQ.FohH5._3DNyD')
                        : null);
                if (!modal) return;
                _activateModal(modal);
            });
        });
    }).observe(overlays, { childList: true, subtree: true });
}

// =============================================================================
// MENU DE VIDAS (hearts-menu): acordeon acessível
// =============================================================================
//
// O menu de vidas na barra de navegação tem os seguintes problemas:
//   1. span.hCZR9 tem role="button" — deveria ser role="group" (contêiner)
//   2. span.xb7v_._1ceMn (contador "5") não tem semântica de acordeon
//   3. Label do contador não menciona "vidas" (anuncia apenas "5")
//   4. Botões internos têm labels quebradas em múltiplas linhas para o leitor
//      (ex.: "Recuperar vidas" / "350" em vez de "Recuperar vidas 350 cristais")
//   5. "Você está com todas as vidas!" não tem semântica de heading (h2)
//
// Solução (padrão análogo ao menu de ofensiva — observeStreakMenuA11y):
//   1. hCZR9 → role="group", tabindex="-1" (contêiner, não botão)
//   2. xb7v_._1ceMn → role="button", tabindex="0", aria-expanded, aria-label="N vidas"
//   3. Teclado: Enter/Space no contador → wrapper.click() aciona o React onClick
//   4. Quando o painel está aberto:
//      a. ._2u5pt → h2 sr-only (semântica de título)
//      b. Botão "Vidas ilimitadas" → aria-label="Vidas ilimitadas Testar grátis"
//      c. Botão "Recuperar vidas" → aria-label="Recuperar vidas 350 cristais"
//      d. Botão "Praticar pra ganhar vidas" → label em linha única
//      e. Imagens de coração → aria-hidden
//
// Estado expandido: detectado pelo z-index do ._3zpnU (z-index:0 = colapsado).
// =============================================================================

// ─── fixHeartsMenu ────────────────────────────────────────────────────────────
// Ponto de entrada: aplica semântica de acordeon ao menu de vidas na nav bar.
// Chamado pelo MutationObserver interno (observeHeartsMenu) a cada mudança.
function fixHeartsMenu() {
    var heartsMenu = document.querySelector('[data-test="hearts-menu"]');
    if (!heartsMenu) return;

    var wrapper = heartsMenu.querySelector('span.hCZR9');
    if (!wrapper) return;

    var countSpan = wrapper.querySelector('span.xb7v_._1ceMn');
    if (!countSpan) return;

    // 1. DESARMAR O WRAPPER — remover semântica de botão (o contêiner deve ser group)
    if (wrapper.getAttribute('role') !== 'group') wrapper.setAttribute('role', 'group');
    if (wrapper.getAttribute('tabindex') !== '-1') wrapper.setAttribute('tabindex', '-1');
    wrapper.removeAttribute('aria-haspopup');
    wrapper.removeAttribute('aria-expanded');
    wrapper.removeAttribute('aria-label');
    wrapper.setAttribute('data-duofix-hearts-menu', 'true');

    // 2. ARMAR O BOTÃO DE CONTADOR
    var countText = countSpan.textContent.trim();
    var baseLabel = countText ? countText + ' vidas' : 'Vidas';

    if (countSpan.getAttribute('role') !== 'button') countSpan.setAttribute('role', 'button');
    if (countSpan.getAttribute('tabindex') !== '0') countSpan.setAttribute('tabindex', '0');
    if (countSpan.getAttribute('aria-label') !== baseLabel) countSpan.setAttribute('aria-label', baseLabel);

    // 3. DETECTAR ESTADO EXPANDIDO pelo z-index inline do painel
    //    Colapsado: style="... z-index: 0;"  →  panel.style.zIndex === '0'
    //    Expandido: z-index é um valor positivo ou painel foi adicionado sem z-index
    var panel = wrapper.querySelector('._3zpnU');
    var isExpanded = panel ? (panel.style.zIndex !== '0') : false;
    var expandedStr = isExpanded ? 'true' : 'false';
    if (countSpan.getAttribute('aria-expanded') !== expandedStr) {
        countSpan.setAttribute('aria-expanded', expandedStr);
    }

    // 4. TECLADO: Enter/Space no contador → aciona o React onClick do wrapper
    if (!countSpan._duofixHeartsKeydown) {
        countSpan._duofixHeartsKeydown = true;
        countSpan.addEventListener('keydown', function(e) {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            e.stopPropagation();
            // Dispara click no wrapper — React event delegation captura e alterna o painel
            wrapper.click();
        });
    }

    // 5. CORREÇÕES INTERNAS DO PAINEL (somente quando aberto)
    if (isExpanded && panel) {
        _fixHeartsMenuPanel(panel);
    }
}

// ─── _fixHeartsMenuPanel ──────────────────────────────────────────────────────
// Corrige a semântica interna do painel de vidas quando está expandido.
// Guardas (data-duofix-hearts-*) garantem idempotência dentro de um ciclo;
// se React re-renderizar o painel, os elementos novos não têm as guardas e
// serão corrigidos na próxima execução de fixHeartsMenu().
function _fixHeartsMenuPanel(panel) {
    // ── "Você está com todas as vidas!" → h2 sr-only ─────────────────────────
    // WCAG 1.3.1: informação visual de status deve ter semântica de título
    var statusDiv = panel.querySelector('._2u5pt:not([data-duofix-hearts-h2])');
    if (statusDiv) {
        statusDiv.setAttribute('data-duofix-hearts-h2', 'true');
        statusDiv.setAttribute('aria-hidden', 'true');
        var h2 = document.createElement('h2');
        h2.className = 'duofix-sr-only';
        h2.textContent = statusDiv.textContent.trim();
        statusDiv.parentNode.insertBefore(h2, statusDiv);
    }

    // ── Botão "Vidas ilimitadas" → label em linha única ────────────────────
    // Seletor: ._2V6ug sem ._2wryV (botão primário de assinatura)
    // Problema: "Vidas ilimitadas" e "Testar grátis" ficam em <div> separados →
    //   o leitor anuncia as duas linhas como texto distinto.
    panel.querySelectorAll('button._2V6ug:not(._2wryV):not([data-duofix-hearts-btn])').forEach(function(btn) {
        btn.setAttribute('data-duofix-hearts-btn', 'true');
        var titleEl = btn.querySelector('._3Kmn9');
        var subtitleEl = btn.querySelector('._2vZsg');
        var titleText = titleEl ? titleEl.textContent.trim() : '';
        var subtitleText = subtitleEl ? subtitleEl.textContent.trim() : '';
        var label = subtitleText ? titleText + ' ' + subtitleText : titleText;
        if (label) btn.setAttribute('aria-label', label);
    });

    // ── Botões com ._2wryV → label em linha única + cristais ──────────────
    // Inclui "Recuperar vidas" (tem ._1xgBw com valor de cristais) e
    // "Praticar pra ganhar vidas" (sem valor de cristais).
    panel.querySelectorAll('button._2wryV._2V6ug:not([data-duofix-hearts-btn])').forEach(function(btn) {
        btn.setAttribute('data-duofix-hearts-btn', 'true');
        var titleEl = btn.querySelector('._3Kmn9');
        var valueEl = btn.querySelector('._1xgBw');  // valor numérico (ex.: "350")
        var titleText = titleEl ? titleEl.textContent.trim() : '';
        var valueText = valueEl ? valueEl.textContent.trim() : '';
        // "Recuperar vidas 350 cristais" ou "Praticar pra ganhar vidas" (sem cristais)
        var label = valueText ? titleText + ' ' + valueText + ' cristais' : titleText;
        if (label) btn.setAttribute('aria-label', label);
    });

    // ── Imagens de coração e de gema → decorativas ────────────────────────
    panel.querySelectorAll('img:not([data-duofix-hearts-img])').forEach(function(img) {
        img.setAttribute('aria-hidden', 'true');
        img.setAttribute('alt', '');
        img.setAttribute('data-duofix-hearts-img', 'true');
    });
}

// ─── observeHeartsMenu ────────────────────────────────────────────────────────
// Observa mudanças no [data-test="hearts-menu"] (abertura/fechamento do painel,
// atualização do contador) e re-executa fixHeartsMenu().
// Registra o observer em rootContainer com subtree para capturar:
//   • childList: painel adicionado/removido do DOM
//   • attributes/style: z-index do ._3zpnU muda quando o painel abre/fecha
function observeHeartsMenu() {
    var _heartsMenuDebounceTimer = null; // debounce do MutationObserver
    var observer = new MutationObserver(function(mutations) {
        var needsUpdate = false;

        for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];

            if (m.type === 'childList') {
                needsUpdate = true;
                break;
            }
            if (m.type === 'attributes') {
                // Reage apenas a mudanças de atributo dentro do hearts-menu
                if (m.target && m.target.closest && m.target.closest('[data-test="hearts-menu"]')) {
                    needsUpdate = true;
                    break;
                }
            }
        }

        if (needsUpdate) {
            clearTimeout(_heartsMenuDebounceTimer);
            _heartsMenuDebounceTimer = setTimeout(fixHeartsMenu, 50);
        }
    });

    var rootContainer = document.getElementById('root') || document.body;
    observer.observe(rootContainer, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class', 'role', 'tabindex', 'aria-expanded']
    });

    // Chamada inicial
    fixHeartsMenu();
}
