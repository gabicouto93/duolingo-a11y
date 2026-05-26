# Duolingo A11y

**Extensão de acessibilidade para o Duolingo — compatível com leitores de telas.**

---

## A história por trás

Querer aprender um idioma deveria ser o suficiente.

Para quem usa leitor de tela, porém, abrir o Duolingo significa encontrar botões sem nome, exercícios impossíveis de responder com o teclado, foco que se perde ao mudar de tela, textos lidos fora de ordem e contadores animados que o leitor de tela simplesmente ignora. A barreira não é o idioma — é a interface.

Esta extensão nasceu de um desejo muito concreto: **conseguir usar o Duolingo**. Não existe retorno financeiro envolvido, nem parceria com a empresa. É um projeto pessoal, feito no tempo livre, movido pela vontade de aprender um novo idioma e pela crença de que uma ferramenta de aprendizado deve ser acessível a qualquer pessoa — independentemente de como ela interage com a tela.

Há também uma segunda camada de motivação: **aprender React na prática**. Entender como um framework moderno constrói e reconstrói interfaces dinamicamente — e descobrir como interagir com ele a partir de fora, sem acesso ao código-fonte — foi um desafio técnico genuíno. Anos de experiência em desenvolvimento acessível e no uso cotidiano de tecnologias assistivas foram essenciais aqui: saber *o que* o leitor de tela precisa ouvir é tão importante quanto saber *como* injetar essa informação no DOM.

---

## O que esta extensão faz

O Duolingo é construído com React e atualiza o HTML da página dinamicamente, sem recarregá-la. Isso cria dezenas de problemas de acessibilidade: elementos sem nome, hierarquia de títulos quebrada, foco que desaparece, live regions ausentes, canvas inacessíveis e muito mais.

Esta extensão injeta correções diretamente no HTML da página em tempo real, usando `MutationObserver` para reaplicar os ajustes sempre que o React modifica o DOM. Nenhum dado do usuário é coletado ou enviado — tudo acontece localmente, no próprio navegador.

### Compatibilidade

| Leitor de tela | Suporte |
|---|---|
| NVDA (Windows) | ✅ Testado — foco principal de desenvolvimento |
| JAWS (Windows) | 🔷 Não testado — deve ser compatível, pois segue os padrões ARIA |
| VoiceOver (macOS / iOS) | 🔷 Não testado — deve ser compatível, pois segue os padrões ARIA |

---

## O que foi implementado

### Global — todas as páginas

- Correção do idioma da página de `lang="pt"` para `lang="pt-BR"`, garantindo a voz de síntese correta
- Link "Pular para o conteúdo principal" (skip navigation) para navegação rápida por teclado
- Regiões ativas (`aria-live`) para anúncio automático de mudanças de conteúdo
- Permissão de zoom habilitada (remove a restrição `user-scalable=no`)
- Imagens decorativas silenciadas (`alt=""` + `aria-hidden="true"`)
- Botões com apenas ícone recebem `aria-label` descritivo
- Textos da interface em inglês traduzidos para português
- Landmarks ARIA (`main`, `nav`) adicionados em todas as páginas
- Hierarquia de títulos (h1 → h2 → h3) corrigida
- Barras de progresso com nome, valor atual e máximo acessíveis
- Correções de contraste em elementos da interface

### Lição — exercícios e desafios

- Atalho `Ctrl+Enter` para avançar/verificar na lição sem usar o mouse
- Contador de vidas lido corretamente, incluindo modo Super (vidas ilimitadas)
- Banco de palavras (word bank) com opções e botões "Remover" acessíveis
- Desafios de completar por toque, ordenar palavras e preencher lacunas
- Desafio de fala (microfone) com estado e instruções acessíveis
- Desafio de ouvir e falar, ouvir e combinar, correspondência (match)
- Feedback de resposta (correto/incorreto) anunciado via live region
- Dicas de tradução (*hint tokens*) com papel semântico correto

### Página inicial

- Logo "Duolingo" promovido a `<h1>` semântico
- Hierarquia da trilha de lições: seção (h2) → unidade (h3) → popup (h4)
- Botões da trilha com rótulos descritivos: tipo de atividade, progresso e estado
- Popup de expansão de unidade convertido em acordion acessível (`aria-expanded`)
- Ordem de leitura ajustada para o NVDA: trilha antes da coluna lateral
- Tela "Praticar" com estrutura e rótulos acessíveis

### Ofensiva (streak)

- Contador de dias animado por CSS lido corretamente pelo leitor de tela
- Menu de ofensiva na barra de navegação como acordion acessível, com barra semanal (cada dia com estado "concluído / não concluído") e botões internos com rótulos em português
- Painel lateral, modal e slide de ofensiva com estrutura semântica
- Painel de seleção de nova meta: opções lidas como par coeso ("175 dias de ofensiva, Ganhe 125 cristais") em vez de duas linhas separadas
- Modal "Comece uma nova ofensiva dos amigos!" com foco e rótulos corrigidos

### Slides de conclusão de sessão

Sessão completa, resultado de teste de unidade, ofensiva, ofensivas dos amigos, liga, missão diária, recompensa de missão, poção de XP, distintivo mensal e conquista lendária — todos com estrutura semântica e anúncios corretos.

### Histórias interativas (Stories)

- Apenas a cena ativa é exposta ao leitor de tela — cenas anteriores são ocultadas
- MutationObserver + heartbeat mantêm as correções sincronizadas com o React

### Páginas específicas

- **Ligas / Ranking:** ordem de leitura e contraste
- **Loja, Missões, Perfil, Personagens:** estrutura e rótulos acessíveis
- **Guia gramatical:** títulos, acordions, ordem de leitura e contraste
- **Seções e detalhes de seção:** breadcrumb, nível CEFR, gramática e contraste
- **Seleção de curso, Configurações, Amigos:** acessibilidade específica de cada tela

### Modais e amigos

Segue/seguidores, sugestões de amigos, convidar amigos, procurar amigos, reportar usuário, atualização de curso, revisão de lição, modo Lendário, remoção de curso, todos os idiomas e saída da lição — todos com foco gerenciado e rótulos corretos.

---

## Arquitetura

A extensão é composta por módulos JavaScript independentes, carregados como *content scripts* pelo navegador:

| Arquivo | Responsabilidade |
|---|---|
| `modules/core.js` | Utilitários compartilhados (geração de IDs, debounce, agendamento) |
| `modules/global.js` | Correções globais presentes em todas as páginas |
| `modules/main.js` | Ponto de entrada — orquestra todos os módulos |
| `modules/lesson.js` | Exercícios e desafios durante a lição |
| `modules/home.js` | Página inicial e trilha de aprendizado |
| `modules/streaks.js` | Painel, modal e slides de ofensiva |
| `modules/slides.js` | Slides de conclusão de sessão |
| `modules/stories.js` | Histórias interativas |
| `modules/chess.js` | Desafio de xadrez (canvas → botões semânticos) |
| `modules/leagues.js` | Página de ligas/ranking |
| `modules/guidebook.js` | Guia gramatical |
| `modules/profile.js` | Página de perfil |
| `modules/quests.js` | Página de missões |
| `modules/shop.js` | Loja |
| `modules/characters.js` | Página de personagens |
| `modules/sections.js` | Listagem de seções |
| `modules/section-details.js` | Detalhes de seção |
| `modules/choose-course.js` | Seleção de curso |
| `modules/practice.js` | Tela de prática |

---

## Instalação

Esta extensão ainda não está publicada na Chrome Web Store. Para instalá-la manualmente:

1. Faça o download ou clone este repositório
2. Abra o Chrome e acesse `chrome://extensions`
3. Ative o **Modo do desenvolvedor** (canto superior direito)
4. Clique em **Carregar sem compactação** e selecione a pasta do projeto
5. Acesse o [Duolingo](https://www.duolingo.com) — a extensão estará ativa automaticamente

> A extensão funciona apenas no Chrome e em navegadores baseados em Chromium (Edge, Brave etc.).

---

## Problemas conhecidos

- **Accordion de áudio em lições:** ao expandir dois accordions em sequência e voltar ao primeiro, o áudio pode parar de funcionar. Comportamento causado pelo próprio Duolingo.
- **Ordem de leitura na home:** ao carregar a página, a coluna lateral direita pode não aparecer de imediato — é necessário rolar a tela.
- **Comportamento de foco na home:** o foco pode ir para a atividade não concluída, depois para a seção e voltar para atividade não concluída — padrão do Duolingo, não controlável pela extensão.
- **Perda de foco em transições:** ao abrir/fechar modais, mudar de página ou iniciar lições, o foco pode se perder devido à reconstrução do DOM pelo React.
- **Avatar:** as descrições de roupa e cor ainda estão genéricas e estão sendo refinadas.

---

## Em desenvolvimento

- Melhorias no comportamento de foco em transições de página
- Revisão completa das descrições acessíveis do avatar
- Aprimoramento do desafio de xadrez: modos de jogo adicionais e anúncios de estado do tabuleiro

---

## Uma esperança

O Duolingo tem o potencial de ser uma das ferramentas de aprendizado mais democráticas do mundo. Chegar até aqui — corrigindo problema por problema, tela por tela — deixa claro o quanto ainda precisa evoluir em acessibilidade.

**Espero que um dia esta extensão não seja mais necessária.** Que a própria equipe do Duolingo incorpore essas correções ao produto, torne a plataforma verdadeiramente acessível e torne este projeto obsoleto.

Até lá, esta extensão existe para que aprender um idioma seja possível.

---

## Licença

Projeto de código aberto, sem fins lucrativos.