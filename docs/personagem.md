# Personagem e progressão — desenho do jogo

Este documento descreve **as regras** do personagem: o que ele é, como evolui e por que a pessoa
volta todo dia. A **ordem** de construção está em [`roadmap.md`](roadmap.md). Os números são
pontos de partida, para calibrar com dados de uso (Fase de métricas do roadmap).

## A ideia central

O personagem é o **reflexo dos hábitos**. Cada tarefa cumprida na vida real treina um atributo
do personagem, e a aparência dele muda com isso. A pessoa deve conseguir olhar e dizer:
"esse era eu no primeiro dia; esse sou eu hoje".

Três perguntas guiam cada mecânica:

1. **Mostra a evolução?** Todo ganho precisa aparecer no personagem, não só num número.
2. **Dá motivo para voltar amanhã?** Algo acumula, renova ou vence de um dia para o outro.
3. **Recompensa o hábito real, não o clique?** Nenhuma mecânica pode render mais do que cumprir
   as próprias tarefas.

## 1. Criação do personagem

No guia inicial, depois do cadastro:

- **Nome e aparência** básica (corpo, pele, cabelo, roupa simples de iniciante).
- **Foco inicial**: a pessoa escolhe 1 ou 2 áreas da vida que quer melhorar (ver atributos).
  O foco dá +10% de XP no atributo escolhido nas primeiras 4 semanas e define as primeiras
  missões sugeridas. Pode ser trocado depois.
- **Retrato do dia 1**: o sistema guarda a ficha do personagem no momento da criação
  (aparência, atributos, nível). É a base de toda comparação "antes × hoje".

Sem classes fixas: o "tipo" do personagem surge dos atributos que a pessoa treina
(quem treina muito Força vira um guerreiro naturalmente). Isso evita escolher errado no início
e reforça a ideia de que o personagem é construído pelos hábitos.

## 2. Atributos

Cada tarefa (avulsa ou recorrente) ganha uma **área**. A área define qual atributo recebe XP.

| Atributo | Área da vida | Exemplos de tarefa |
|---|---|---|
| **Vigor** | corpo e saúde | treinar, caminhar, dormir 8 h, beber água |
| **Intelecto** | estudo e trabalho | estudar 30 min, ler, curso, projeto |
| **Espírito** | mente e bem-estar | meditar, diário, terapia, hobby |
| **Carisma** | relações | ligar para alguém, encontro, ajudar alguém |
| **Disciplina** | rotina e organização | arrumar a casa, finanças, planejar a semana |

- A tarefa sem área conta para **Disciplina**.
- Cada atributo tem **nível próprio** (1 a 100). XP para subir do nível *n*: `20 × n^1,2`.
  Para quem ganha cerca de 40 XP por dia num atributo (2 ou 3 tarefas dele), o ritmo fica:

  | Nível do atributo | XP acumulado | Tempo aproximado |
  |---|---|---|
  | 5 | 246 | 1 semana |
  | 10 | 1.284 | 1 mês |
  | 15 | 3.260 | 3 meses |
  | 25 | 10.343 | 9 meses |
  | 50 | 48.608 | 3 anos |
- O **nível geral** continua existindo (a soma do XP de tudo) e é o que libera conteúdo.
- O XP da tarefa segue o **peso** que já existe (fácil, médio, difícil...). O XP do atributo é
  igual ao XP geral da tarefa.

**Na tela**: um gráfico de radar com os 5 atributos, desenhado por cima do radar do dia 1
(em cinza). A área que cresceu é a evolução visível.

## 3. Aparência que evolui

O visual do personagem muda em **marcos**, não a cada ponto, para que cada mudança seja um evento:

| Marco | Muda |
|---|---|
| Nível geral 5, 10, 20, 35, 50 | **Patente**: Aprendiz → Aventureiro → Veterano → Mestre → Lenda (moldura, aura e título) |
| Atributo nível 10, 25, 50 | detalhe ligado ao atributo (Vigor: postura e armadura; Intelecto: livro e capuz; Espírito: brilho; Carisma: capa e estandarte; Disciplina: insígnias) |
| Sequência de 7, 30, 100, 365 dias | chama ao redor do personagem, mais forte a cada marco |
| Conquistas raras | itens cosméticos exclusivos |

**Estilo da arte: ilustração vetorial** (decidido em dez/2026), em **camadas de SVG** montadas
no navegador. Não exige artista para cada combinação, carrega rápido, fica nítido em qualquer
tela e cada peça nova é um arquivo.

Regras para as peças combinarem entre si:

- **Uma prancheta só** para todas as camadas (ex.: `viewBox="0 0 512 512"`), com o personagem
  sempre na mesma pose e posição; cada peça ocupa só a sua área e o resto fica transparente.
- **Ordem fixa das camadas**, de trás para frente: efeito de fundo (aura, chama da sequência) →
  capa → corpo → roupa → cabelo → acessório de cabeça → item na mão → efeito da frente.
- **Cores por variável**: pele, cabelo e roupa usam `currentColor` ou classes (`.cor-pele`,
  `.cor-cabelo`, `.cor-roupa`). Uma peça desenhada uma vez serve para todas as cores, o que
  multiplica as combinações sem multiplicar arquivos.
- **Traço e sombra padronizados**: mesma espessura de contorno e uma única direção de luz em
  todas as peças, definidas num guia de estilo antes de encomendar o pacote.
- **Arquivos leves**: SVG otimizado (SVGO), sem imagens embutidas nem fontes; alvo de até 15 KB
  por peça.
- **Duas versões de enquadramento**: corpo inteiro (perfil e "antes × hoje") e busto (topo do
  app e listas), recortando a mesma montagem pelo `viewBox`.

A arte das peças é a maior dependência externa do projeto (ver "Decisões em aberto").

## 4. Pontos de habilidade e árvore

**Como ganhar pontos de habilidade (PH)**:

- 1 PH a cada nível geral.
- 1 PH a cada 5 níveis de um atributo.
- 1 PH nos marcos de sequência (7, 30, 100, 365).
- Algumas conquistas dão 1 PH.

**A árvore** tem um ramo por atributo. Cada ramo tem 3 camadas; a camada seguinte exige nível
mínimo **naquele atributo** (5 e 15). Assim, só se aprofunda no ramo quem treina o hábito de
verdade, e é impossível montar a árvore toda treinando uma coisa só.

| Ramo | Camada 1 (atributo 1+) | Camada 2 (atributo 5+) | Camada 3 (atributo 15+) |
|---|---|---|---|
| Vigor | +5% XP em tarefas de Vigor | +1 escudo máximo (4) | ganha 1 escudo a cada 30 dias de sequência |
| Intelecto | +5% XP em tarefas de Intelecto | missões diárias mostram 1 opção extra para trocar | +10% de XP do baú |
| Espírito | +5% XP em tarefas de Espírito | recuperar sequência custa 30% menos | a primeira tarefa do dia vale XP em dobro |
| Carisma | +5% XP em tarefas de Carisma | +10% de ouro da expedição | bônus de time (Fase de Times) +5% |
| Disciplina | +5% XP em tarefas de Disciplina | expedição acumula até 16 h (em vez de 12) | expedição acumula até 24 h |

- Bônus **permanentes** e **pequenos**: nenhum nó passa de +10%, e bônus do mesmo tipo
  somam, não multiplicam. Isso evita que o jogo fique fácil demais no nível 50.
- **Refazer a árvore** devolve todos os PH e custa ouro (barato na primeira vez).

## 5. Expedição (recompensa enquanto a pessoa está fora)

O personagem sai em **expedição** sozinho e junta ouro e materiais enquanto a pessoa vive a vida.

- **Rendimento**: `ouro por hora = 5 × (1 + 0,02 × nível geral) × consistência`
- **Consistência** (aqui o hábito real manda):

  | Situação | Multiplicador |
  |---|---|
  | não cumpriu a meta ontem | 0,5 |
  | cumpriu a meta ontem | 1,0 |
  | sequência de 7 dias ou mais | 1,2 |
  | sequência de 30 dias ou mais | 1,4 |

- **Teto de 12 horas**: passado isso, para de acumular. É o motivo de abrir o app duas vezes
  por dia (manhã e noite), sem exigir mais que isso. A árvore de Disciplina aumenta o teto.
- **Coletar** é um toque na tela "Hoje", com animação do personagem voltando.
- A expedição **não dá XP** nem pontos de habilidade: o crescimento do personagem vem só dos
  hábitos reais. Ela dá **ouro** (loja do jogo) e, raramente, **materiais** cosméticos.
- Tudo é calculado no servidor pelo horário da última coleta; o navegador só mostra.

## 6. Moedas e recursos

| Recurso | Como ganha | Para que serve |
|---|---|---|
| **XP** | tarefas e missões | nível geral e nível dos atributos |
| **Pontos** (já existe) | tarefas | recompensas da **vida real** que a pessoa cadastra |
| **Ouro** | expedição, missões, baú | loja do jogo: visual, escudo extra, recuperar sequência, refazer a árvore |
| **Pontos de habilidade** | níveis, marcos, conquistas | árvore de habilidades |
| **Escudos** (já existe, até 3) | conquistas (já existe), baú, loja, ramo Vigor | protegem a sequência num dia sem atividade |

Pontos e ouro ficam separados de propósito: as recompensas reais ("um café especial") não
podem ser compradas com ouro da expedição, só com esforço real.

## 7. O dia típico (laço diário)

1. **Manhã**: lembrete no horário escolhido → abre o app → coleta a expedição → vê a meta do
   dia e as 3 missões.
2. **Durante o dia**: cumpre tarefas → XP no atributo, barra da meta enche.
3. **Meta cumprida**: o dia conta na sequência; se as 3 missões fecharem, abre o **baú**.
4. **Noite**: se a meta ainda não foi cumprida, um único aviso ("sua sequência de 12 dias está
   em risco"). Coleta a expedição de novo.

**Meta diária** (escolhida no guia inicial, pode mudar): Leve 20 XP · Regular 50 XP ·
Intensa 100 XP. A Leve se cumpre com uma tarefa fácil, em menos de 2 minutos.

**Missões diárias**: 3 por dia, sorteadas de um catálogo e renovadas à meia-noite no fuso da
pessoa. Pelo menos uma sempre ligada ao atributo mais fraco (incentiva equilíbrio).
Exemplos: "conclua 3 tarefas", "conclua uma tarefa de Espírito", "cumpra a meta antes das 12h".

## 8. A história da evolução

- **Diário do herói**: linha do tempo gerada sozinha com os marcos (subiu de patente, atributo
  chegou a 25, sequência de 100 dias, primeira recompensa resgatada).
- **Antes × hoje**: tela com o retrato do dia 1 ao lado do personagem atual, radar sobreposto e
  números (tarefas cumpridas, dias ativos, maior sequência).
- **Retrato do mês**: no dia 1 de cada mês o sistema guarda a ficha; dá para navegar mês a mês.
- **Aniversário da conta** e **retrospectiva do ano**: resumo para compartilhar.

## 9. Cuidados

- **Gentil por padrão.** Faltar um dia custa a sequência (com escudo e recuperação como saída),
  nunca nível, atributo ou itens. Um "modo desafio" opcional pode trazer perda de vida estilo
  Habitica para quem quiser pressão.
- **Trapaça.** As tarefas são declaradas pela própria pessoa, então trapacear só engana a si
  mesma, **até existir comparação com outras pessoas** (ligas, times). Antes da fase social:
  limite diário de XP por atributo (já existe um `daily_xp_cap` nas conquistas), XP menor para
  tarefas criadas e concluídas em menos de 5 minutos, e tarefas recorrentes como principal fonte.
- **Servidor decide.** XP, ouro, expedição, sorteio de missão e baú são calculados no banco.
- **Notificação com limite**: no máximo 2 por dia, todas desligáveis.

## 10. Decisões em aberto

| Decisão | Recomendação |
|---|---|
| Quem desenha as peças | ilustrador vetorial com o guia de estilo acima; pacote inicial com cerca de 60 peças (5 corpos, 10 roupas, 15 acessórios, efeitos de patente e sequência). Para começar antes, dá para usar arte vetorial licenciada que siga as mesmas regras e trocar depois |
| Expedição dá XP? | não: só ouro e materiais, para o personagem crescer só com hábitos reais |
| Modo desafio (perde vida) | deixar para depois da versão com personagem, e opcional |
| Nomes dos atributos | os 5 acima; trocar o nome é barato, trocar a quantidade depois é caro |
