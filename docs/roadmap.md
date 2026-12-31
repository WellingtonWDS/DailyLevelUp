# Roadmap — Daily Level Up

Situação: ✅ feito · 🔜 em andamento ou próxima · ⏳ planejada · 💤 fora do escopo por enquanto

As regras do personagem (atributos, árvore, expedição, moedas) estão em
[`personagem.md`](personagem.md). Este arquivo diz **o que entra e em que ordem**.

## Visão

O Daily Level Up é um **personagem online que evolui com os hábitos reais** da pessoa. Cada
tarefa cumprida treina um atributo; o personagem muda de aparência, ganha pontos de habilidade
e bônus permanentes; e dá para comparar a versão do primeiro dia com a de hoje.

A pessoa volta todo dia porque:

| Motivo | Mecânica |
|---|---|
| **Tem algo a ganhar hoje** | meta diária, missões diárias, baú, expedição para coletar |
| **Tem algo a perder se faltar** | sequência, multiplicador da expedição, missão que vence à meia-noite |
| **Vê que está mudando** | atributos, aparência por marcos, radar "dia 1 × hoje", diário do herói |
| **Tem alguém junto** (depois) | times, chefão coletivo, amigos, ligas |

Regras que valem para tudo:

- **O personagem só cresce com hábito real.** Expedição, loja e baú dão ouro e visual, nunca XP.
- **Gentil por padrão.** Faltar custa a sequência (com escudo e recuperação), nunca nível ou itens.
- **O servidor decide.** XP, ouro, sorteios e prêmios são calculados no banco, não no navegador.
- **No máximo 2 notificações por dia**, todas desligáveis.
- **Cada versão é medida** (Fase de métricas) antes de a próxima ser ajustada.

---

## Versão 1.0 — Consolidação e lançamento 🔜

Objetivo: uma aplicação estável, funcional e compreensível para quem acabou de criar a conta.

### Experiência do usuário

| Item | Situação |
|---|---|
| Cadastro e login | ✅ |
| Erros de cadastro com nome de usuário e e-mail duplicados | ✅ no fluxo do n8n em `n8n/`; 🔜 falta importar na instância (`docs/n8n.md`) |
| Dashboard com indicadores de progresso | ✅ |
| Navegação SPA | ✅ |
| Perfil em abas (Visão geral, Conquistas, Conta) | ✅ |
| Logout com confirmação | ✅ |
| Conquistas e aviso de desbloqueio | ✅ |
| Sequência (streak) e escudos | ✅ |
| Tutorial com progresso salvo | ✅ |
| Guia inicial completo | ✅ 10 etapas: Dashboard, Tarefas, Recorrentes, Recompensas e Perfil (versão 2 do guia; quem estava no meio do guia antigo pode precisar refazê-lo em Ajuda) |
| Manual da Guilda (Ajuda) | ✅ |
| Revisão de UX, responsividade e consistência visual | ✅ celular e desktop sem rolagem lateral, percentuais no padrão brasileiro, botão flutuante sem cobrir o último card |
| Estados de carregamento, vazio e erro em todas as telas | ✅ conferidos por teste no navegador (API lenta, fora do ar e sem dados) |
| Testes de regressão dos fluxos principais | ✅ 47 unitários, 12 no navegador (Playwright) e 12 no banco, no GitHub Actions |

### Base técnica

| Item | Situação |
|---|---|
| Código em módulos, funções repetidas unificadas, cliente da API único | ✅ |
| Sessão vencida volta ao login; token com validade de 30 dias | ✅ |
| Login sem revelar quais e-mails têm conta | ✅ |
| Testes no GitHub Actions a cada push | ✅ |
| **Banco versionado**: estrutura atual em `database/migrations/001_base.sql`; daqui em diante, uma migração numerada por entrega, aplicada na VPS com os três comandos de `docs/n8n.md` | ✅ (falta exportar também as permissões, `GRANT`, que não vieram na exportação) |
| Testes das funções do banco, começando por XP, sequência e escudo | ✅ 12 testes em `tests/db` (PostgreSQL 17 no GitHub Actions) |
| Limite de tentativas de login (por e-mail e IP) | ✅ no fluxo e na migração `002_login_seguro.sql` (aplicada em 18/12/2026) |
| "Esqueci minha senha" (código por e-mail via n8n) | ✅ tela, fluxos e migração (aplicada); 🔜 criar a credencial SMTP e importar (`docs/n8n.md`) |
| "Hoje" e "meia-noite" no horário de Brasília | ✅ o banco da VPS usa `America/Sao_Paulo`, e as funções usam o dia do banco |
| Fuso horário por conta (para quem mora fora de Brasília) | ⏳ só quando houver usuários em outro fuso. A coluna `users.timezone` já existe, mas as funções ainda não a usam |

---

## Versão 1.1 — O personagem ✅

O coração da proposta: a pessoa passa a ter um personagem que reflete os hábitos.
Regras em [`personagem.md`](personagem.md); banco na migração `003_personagem.sql`.

- **Criação do personagem** ✅ no primeiro acesso, antes do guia inicial: nome, aparência
  (pele, cabelo, cor do cabelo, túnica) e 1 ou 2 áreas de foco (+10% de XP nelas por 4 semanas).
  Editável no Perfil.
- **Retrato do dia 1** ✅ guardado na criação; editar o personagem não muda o retrato.
- **Área nas tarefas** ✅ (Vigor, Intelecto, Espírito, Carisma, Disciplina), avulsas e
  recorrentes; a tarefa gerada herda a área da recorrente; sem área conta como Disciplina.
- **XP por atributo** ✅ igual ao XP geral da tarefa, com curva própria (20 × n^1,2 por nível);
  o aviso de conclusão mostra o ganho e quando o atributo sobe de nível.
- **Radar de atributos** ✅ com o dia 1 sobreposto, e barras de cada atributo, no Perfil ›
  Visão geral.
- **Patentes** ✅ pelo nível geral: Novato → Aprendiz (5) → Aventureiro (10) → Veterano (20) →
  Mestre (35) → Lenda (50), com a moldura mudando de material.
- **Personagem em pixel art 64×64** ✅ montado em camadas no navegador: busto no cabeçalho e
  corpo inteiro no perfil, respirando e piscando.
- **Sistema de encaixes pronto** ✅ (17 camadas; capa e aura com parte de trás e da frente; item
  pode esconder camadas, como o elmo esconde o cabelo): a 1.4 só cadastra equipamentos.
- **Compatível com o banco antigo** ✅: sem a migração 003, o app segue igual, sem personagem.
- Testes: 11 no banco, 8 unitários do desenho e 4 no navegador.

## Conector do Claude ✅

- **Conector MCP** (`mcp/`) para o Claude e o Claude Duet: resumo do dia, listar, criar e
  concluir tarefas, recorrentes e personagem. Chave por pessoa, gerada e revogada no Perfil ›
  Conta (migração `004_conector_claude.sql`); chama a API como a própria pessoa.

## Versão 1.2 — Laço diário ✅

O que faz a pessoa abrir o app amanhã. Banco na migração `005_laco_diario.sql`.

- **Meta diária** ✅ Leve 10 · Regular 25 · Intensa 50 XP (iguais aos pesos das tarefas),
  escolhida na criação do personagem e na tela Hoje. A sequência passa a contar só com a meta
  cumprida; contas antigas começam na Leve, que equivale à regra anterior (uma tarefa no prazo).
- **Tela "Hoje"** ✅ como página inicial: personagem, meta, missões com o baú, expedição e as
  tarefas de hoje e atrasadas, com "Concluir" direto. O dashboard virou "Estatísticas".
- **Missões diárias** ✅ 3 por dia, a 1ª sempre no atributo mais fraco, as outras de tipos
  diferentes; dão **só ouro** (o XP continua vindo só das tarefas); renovam à meia-noite.
  Dá para **trocar** a 2ª ou a 3ª uma vez por dia (016), sem trazer missão que já estaria cumprida.
- **Baú do dia** ✅ com as 3 missões: ouro (30 a 60) ou 1 escudo; sorteio no banco. Desde a 1.4
  pode sair um item do arsenal, e a tela avisa qual (016).
- **Expedição** ✅ ouro por hora = 5 × (1 + 0,02 × nível) × consistência (0,5 · 1,0 · 1,2 · 1,4),
  teto de 12 h, coleta na tela Hoje.
- **Ouro** ✅ como segunda moeda (os pontos continuam só para recompensas da vida real). A loja
  do jogo vem na 1.4.
- **Conector do Claude** ✅ o `resumo_do_dia` inclui meta, missões, baú, ouro e expedição.
- **App instalável** ✅ PWA (manifesto, ícones, service worker com reserva sem internet e botão
  "📲 Instalar" no HUD quando o navegador oferece).
- **Lembretes** ✅ notificação no horário escolhido (6 h a 20 h) se a meta não foi cumprida e
  aviso às 21 h se a sequência está em risco, no máximo um de cada por dia; ativados em
  Perfil › Conta. Banco na migração `009_notificacoes.sql`; envio pelo conector (`mcp/push.mjs`).
  E-mail pelo n8n ⏳. Widget na tela inicial precisa de app nativo: fora do escopo por enquanto.
- Testes: 10 no banco e 5 no navegador.

## Versão 1.3 — Árvore de habilidades ✅

Banco na migração `006_arvore_habilidades.sql`; tela "Habilidades" aberta pelo cartão do
personagem na tela Hoje.

- **Pontos de habilidade** ✅ 1 por nível geral (contas antigas contam o nível atual), 1 a cada
  5 níveis de atributo, 1 por marco de sequência e 1 por conquista épica ou lendária (016).
- **Árvore com 5 ramos de 12 nós** ✅ (60 no total, migração `007_arvore_ampliada.sql`): cada
  ramo começa num nó marcante, passa por um pequeno e se divide em 2 caminhos (A: marcantes II e
  III; B: marcantes IV e V). Cada nó exige o anterior e um nível no atributo (de 1 a 20). Os nós
  que esperavam mecânica já valem: bônus de time (011), +1 troca de missão e +10% de chance de
  item no baú (016; o baú não dá XP, então o nó mudou).
- **Tela desenhada** ✅ personagem no centro, ramos que acendem, zoom e arrastar, descrição no
  balão ao passar o mouse e painel de apoio com o nó escolhido e a soma dos bônus.
- **Bônus** ✅ valem para o XP dos atributos, a expedição, as missões, o baú, a recuperação e
  os escudos; somam por tipo, com teto em cada tipo. O XP geral e o nível continuam só pelo peso
  das tarefas.
- **Refazer a árvore** ✅ por 300 de ouro.
- **Marcos de sequência** ✅ 7, 30, 100 e 365 dias dão 1 PH (pelo recorde) e um contorno no
  retrato da tela Hoje enquanto a sequência atual passa do marco. Cada marco tem a sua conquista
  (liberam desde a 015).
- **Recuperar sequência** ✅ só no dia seguinte à quebra, 1 vez por mês, por 300 de ouro
  (210 com o ramo Espírito).
- Testes: 9 no banco e 3 no navegador.

## Visual de jogo ✅

- **Tema** paleta noite roxa, painéis com borda e sombra dura, e botões "de apertar".
- **HUD fixo** em todas as telas: nível, barra de XP, sequência, ouro, pontos e botão de som;
  os números contam até o valor novo e pulam quando mudam.
- **Efeitos de recompensa** (`ui/juice.ui.js`): "+XP" subindo do ponto do clique, partículas na
  cor do atributo, moedas voando até o ouro do HUD, combo para tarefas seguidas (até 3 min uma
  da outra), tela cheia de subir de nível e sons sintetizados. Respeitam "reduzir movimento" do
  sistema; o som pode ser desligado no HUD.

## Versão 1.4 — Arsenal: loja e equipamentos ✅

Banco na migração `014_arsenal.sql`; tela Arsenal; desenhos em `assets/js/character/equipment.js`.

- **34 equipamentos em 6 espaços** (elmo, peitoral, capa, arma, escudo, aura) que **aparecem no
  personagem em todas as telas**, inclusive nos retratos da Jornada e para amigos e time.
- **Como se ganha**: loja (ouro), patente (Aprendiz, Aventureiro, Veterano, Mestre, Lenda), nível
  10 de cada atributo (as auras), chance de 15% no baú do dia e um item exclusivo de cada chefão
  derrotado com o time. Todo item ganho entra no Diário do herói.
- **Pequeno bônus**: a maioria dá +2 a +5% de XP num atributo ou de ouro (baú, missões,
  expedição). Itens equipados somam até +10% por efeito, além do teto da árvore. O XP principal,
  que conta para liga e desafios, não muda.
- **Tela Arsenal**: abas por espaço, prévia do item no personagem antes de comprar ou equipar,
  itens novos marcados.

## Versão 1.6 — Conquistas e recompensas ligadas à progressão ✅

Banco na migração `015_conquistas.sql`.

- **Todas as conquistas liberam**: cada tipo de requisito tem uma conta no banco
  (`game.achievement_progress`), e abrir a tela de conquistas libera o que já foi cumprido.
  As que dependiam de "CUSTOM" passaram a ter tipo próprio. "Velocista" (tarefa em menos de
  1 minuto) saiu, porque premiava o que o anti-trapaça corta.
- **Conquistas novas**: 4 por atributo (níveis 5, 10, 20 e 30), árvore, arsenal, desafios e liga.
- **Secretas**: aparecem como "???" com uma dica até serem liberadas.
- **Títulos**: conquistas grandes dão um título, que a pessoa escolhe e aparece sob o nome do
  personagem (Hoje, Perfil, amigos e time).
- **Itens exclusivos**: Fênix, Persistente, Caçador de Chefões e Duelista dão uma peça do arsenal.
- **Recompensas da vida real** podem exigir nível de atributo ("massagem" em Vigor 15): o card
  mostra o cadeado e o nível atual, e o banco recusa o resgate antes da hora.

## Versão 1.5 — A história da evolução ✅

Banco na migração `010_jornada.sql`; tela nova **Jornada** (no celular, no lugar de Times).

- **Antes × hoje**: retrato do dia 1 ao lado do personagem atual, radar sobreposto e números
  (tarefas, dias com atividade, maior sequência, conquistas).
- **Diário do herói**: linha do tempo automática dos marcos (níveis, patentes, atributo de 5 em
  5 níveis, sequências de 7/14/30/60/100/180/365 dias, conquistas, habilidades notáveis,
  recompensas, recuperações e voltas). O passado com data guardada entra na migração.
- **Retrato do mês**: guardado no primeiro acesso de cada mês, navegável mês a mês.
- **Volta por cima**: no primeiro dia depois de 3 dias ou mais fora, o XP de atributo vale em
  dobro e as missões do dia pagam o dobro de ouro. O XP geral e o nível seguem só pelo peso.
- **Resumo semanal** por notificação no celular, domingo a partir das 18 h (desligável em
  Perfil › Conta), e **retrospectiva do ano** na Jornada.

## Versão 2.0 — Times e amigos ✅

Banco na migração `011_social.sql`; a tela Times deixou de ser "em construção".

- **Anti-trapaça**: tarefa avulsa criada e concluída em menos de 5 minutos dá metade do XP e não
  conta para o time; cada atributo ganha no máximo 150 XP por dia.
- **Times** de até 10 pessoas, com entrada por **código de convite** de 6 letras (o líder troca o
  código e tira gente). Toda semana há um **chefão** (o XP das tarefas é o dano) e uma
  **missão coletiva** (5 tarefas por pessoa). Derrotar o chefão dá 60 de ouro e a missão dá 30 a
  quem ajudou. O nó "Carisma 3" da árvore passou a valer: +5% de dano no chefão.
- **Amigos** por nome de usuário (pedido e aceite) e **parabéns** uma vez por dia.
- **Privacidade**: amigos e colegas de time veem personagem, patente, nível, sequência e
  conquistas; quem não é nem um nem outro não vê nada. Tarefas e recompensas nunca aparecem.

## Versão 2.1 — Desafios, ligas e chefões desenhados ✅

Banco na migração `012_desafios_ligas.sql`; tudo na tela Times.

- **Desafios** entre amigos: quem concluir mais tarefas em 7 dias, com aposta de 0 a 100 de ouro
  que os dois cobrem. O vencedor leva tudo e o empate devolve; convite sem resposta em 3 dias
  devolve a aposta. Tarefa relâmpago não conta. O resultado entra no Diário do herói.
- **Ligas semanais** opcionais (Bronze → Prata → Ouro → Diamante): grupos de até 30 da mesma
  divisão disputam o XP da semana. Os 20% de cima sobem, os 20% de baixo descem (só em grupos de
  5 ou mais) e o pódio ganha 30, 20 e 10 de ouro. Desconhecidos veem só o nome do personagem, a
  patente e o XP da semana.
- **Chefões em pixel art** de 128×128 (o dobro do personagem em cada lado), com sombreamento de
  volume: Dragão da Procrastinação, Hidra das Distrações, Golem da Preguiça, Kraken do Celular,
  Lich do Amanhã Eu Faço e Quimera do Cansaço. Ficam cinza quando derrotados.
- Para depois: separar os grupos da liga por faixa de XP quando houver muita gente.

## Versão 2.2 — Rankings ✅

Banco na migração `013_rankings.sql`; card na tela Times.

- Dez rankings: XP da semana, XP do mês, nível, sequência atual, maior sequência e um por atributo.
- Duas abas: **Amigos e time** (você, amigos aceitos e colegas de time) e **Geral** (só quem
  entrou na liga, que já aceitou aparecer para desconhecidos). Cada linha mostra só o nome do
  personagem, a patente e o número; mostra o top 50 e a sua posição se você estiver fora dele.
- Sem ouro: chegar ao top 3 (em grupo de 3 ou mais) entra uma vez no Diário do herói.
- Para depois: com muita gente na liga, guardar o ranking geral calculado em vez de calcular a cada abertura.

## Desempenho ✅

Banco na migração `017_desempenho.sql`.

- **Banco**: os 100 níveis de atributo ficam numa tabela fixa (mesmos valores); a árvore caiu de
  ~190 ms para ~9 ms, e conquistas, jornada, arsenal e personagem ficaram de 2 a 20 vezes mais
  rápidos. A checagem de conquistas só conta os tipos que ainda têm conquista travada.
- **Carregamento**: cada página só é baixada quando aberta, e as outras vêm em segundo plano depois
  da primeira tela. Os módulos da abertura são pré-carregados de uma vez (`npm run preload`, que
  o CI confere), em vez de serem descobertos em 10 níveis de cascata.
- **API**: leituras iguais feitas ao mesmo tempo ou com até 2 s de diferença usam a mesma resposta,
  e qualquer gravação apaga essa memória (a tela Hoje fazia 15 chamadas, agora faz 10).
- **Fluidez**: o personagem animado monta cada um dos 4 quadros uma vez e só redesenha quando o
  quadro muda (antes refazia o desenho 20 vezes por segundo), e para com a aba em segundo plano.
  Desenhos repetidos (miniaturas do arsenal, listas) são reaproveitados.

## Navegação e interface ✅

- Menu lateral em grupos (dia a dia, Herói, Social), com **Habilidades**, que antes só abria pelo
  atalho da tela Hoje, e um selo com os PH livres. Jornada ganhou ícone próprio (era o de Tarefas).
- Celular: a barra tem Hoje, Tarefas, Recompensas, Perfil e **Mais**, que abre Habilidades, Arsenal,
  Times, Jornada, Estatísticas, Ajuda e Sair (antes Ajuda não tinha caminho no celular, e Times,
  Arsenal e Estatísticas só pelos atalhos da tela Hoje).
- Estatísticas mostra o XP do nível como a barra do topo; o selo de conquistas do Perfil no celular
  fica no ícone (aparecia no canto da barra); "Penalidade -0" virou "Nenhuma"; sem "Sem descrição."
  nas recompensas; no celular, Recompensas mostra só pontos e disponíveis no topo e o herói do
  Arsenal é menor, para a loja aparecer na primeira tela.

## Formulários, Perfil e Ajuda ✅

- **Perfil**: saiu a aba Progressão, que era só um aviso de "em desenvolvimento" (atributos ficam
  na Visão geral e a árvore tem tela própria); a aba Conta mostra o nome de usuário e o e-mail no
  lugar de "Em breve".
- **Formulários**: recompensa sem o campo "Tipo" (não aparecia em lugar nenhum), com descrição e
  categoria marcadas como opcionais; tarefa com as 3 dificuldades lado a lado no celular (a janela
  cabe na tela); recorrente com descrição opcional; editor de personagem com o botão de salvar
  sempre visível.
- **Ajuda** reescrita: 12 seções que cobrem tudo o que o jogo tem hoje (tela Hoje, personagem,
  XP e moedas, meta, missões e expedição, sequência, habilidades, Arsenal, Jornada, conquistas,
  recompensas, times e amigos, app e conta). A regra antiga da sequência ("uma tarefa no prazo")
  foi corrigida para "meta do dia cumprida".

## Contínuo — Medir e ajustar ⏳

Começa junto com a 1.2 e acompanha todas as versões.

- **Eventos** gravados no banco: abriu o app, cumpriu a meta, coletou a expedição, abriu o baú,
  recebeu e abriu lembrete, quebrou e recuperou a sequência, gastou PH.
- **Painel de retenção**: D1, D7 e D30 por semana de cadastro; % que cumpre a meta; sequência
  média; quantas coletas de expedição por dia.
- **Calibrar os números** de `personagem.md` (curva dos atributos, rendimento da expedição,
  preços da loja) com esses dados.
- **Modo desafio** opcional (perda de vida estilo Habitica) se os dados mostrarem público para isso.

---

## 💤 Fora do escopo por enquanto

- **Itens de outra discussão de arquitetura**: suporte a várias empresas, usuários
  organizacionais com permissões e isolamento de dados, histórico de escalas e versões,
  simulação e comparação de cenários. Vieram de outro projeto e não têm uso no Daily Level Up
  hoje. A base técnica (PostgreSQL, PostgREST, Caddy, JWT, RPCs, front em JavaScript puro) segue
  a mesma.
- Uma versão para empresas (equipes usando o app como programa de bem-estar) pode ser
  reavaliada depois da 2.0, se houver demanda.
- App nativo nas lojas (o PWA cobre instalação e notificação).
- Integrações com agenda, Notion ou Todoist.
- Planos pagos.
