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

No primeiro acesso, antes do guia inicial:

- **Nome e aparência** básica (pele, cabelo, cor do cabelo, túnica de iniciante).
- **Foco inicial**: a pessoa escolhe 1 ou 2 áreas da vida que quer melhorar (ver atributos).
  O foco dá +10% de XP no atributo escolhido nas primeiras 4 semanas e define as primeiras
  missões sugeridas. Pode ser trocado depois, mas o prazo das 4 semanas conta da criação.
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

**Estilo da arte: pixel art 64×64** (decidido em dez/2026), montado no navegador a partir de
camadas e paletas, sem imagem pronta. A prova está em
[`prototipos/personagem-pixel.html`](prototipos/personagem-pixel.html) (abrir no navegador):
2 roupas, 3 tons de pele, moldura de patente, animação parado e um elmo no encaixe da
cabeça (esconde o cabelo; preto, ferro e dourado são o mesmo desenho com paletas diferentes).

### Como o boneco é montado

- **Uma grade só** de 64×64 para todas as peças, com o personagem sempre na mesma pose e posição.
  Cada peça ocupa só a sua área; o resto é transparente.
- **Um corpo base só.** Cada formato de corpo novo obriga a redesenhar todos os equipamentos
  para ele; com um corpo, cada item é desenhado uma vez. A variação vem de pele, cabelo,
  rosto e roupa.
- **Paleta de 3 tons por material** (escuro, base, claro), luz vinda de cima à esquerda e
  contorno escuro de 1 pixel aplicado na silhueta já montada. Assim, peças desenhadas em épocas
  diferentes continuam com a mesma cara.
- **Cor por paleta, não por desenho**: a mesma peça com outra paleta vira outra variante
  (pele clara, média e escura; elmo de ferro, preto ou dourado).
- **Respiração**: as peças do tronco para cima descem 1 pixel na animação parado; pernas e
  botas ficam fixas. Todo item declara a qual das duas partes pertence.
- **Dois enquadramentos** da mesma montagem: corpo inteiro (perfil, "antes × hoje") e busto
  (topo do app, listas, times).

### Equipamentos aparecem no boneco

Todo item equipável **aparece no personagem**, em todas as telas onde ele é exibido. Equipar um
elmo preto mostra o elmo preto no topo do app, no perfil, no "antes × hoje" e, mais tarde, para
o time. Para isso, o boneco é dividido em **encaixes** (slots), cada um com o seu lugar fixo na
ordem das camadas:

| Ordem (de trás para frente) | Camada | Encaixe de equipamento |
|---|---|---|
| 1 | aura de trás | **Aura** (parte de trás) |
| 2 | capa de trás | **Capa** (parte de trás) |
| 3 | pernas | **Pernas** (calça, grevas) |
| 4 | pés | **Botas** |
| 5 | tronco base (camisa, túnica) | roupa do visual |
| 6 | tronco | **Peitoral / armadura** |
| 7 | cintura | **Cinto** |
| 8 | braços | **Braçadeiras** |
| 9 | mãos | **Luvas** |
| 10 | ombros | **Ombreiras** |
| 11 | pescoço e cabeça | pele, rosto |
| 12 | cabelo | visual |
| 13 | cabeça | **Elmo / chapéu / capuz** |
| 14 | capa da frente (gola, broche) | **Capa** (parte da frente) |
| 15 | mão principal | **Arma ou ferramenta** |
| 16 | mão secundária | **Escudo, livro, tocha** |
| 17 | aura da frente | **Aura** (partículas na frente) |

Regras de cada item:

- **Peças em duas partes**: capa e aura têm uma parte atrás do corpo e outra na frente. O item
  traz as duas, e cada uma vai para a sua camada.
- **O que o item esconde**: o elmo fechado esconde o cabelo inteiro; o capuz esconde o topo do
  cabelo e deixa a franja; a armadura pesada esconde a roupa do tronco. O item declara as
  camadas que oculta (por inteiro ou só numa área), e o boneco não as desenha.
- **Uma peça por encaixe.** Itens que ocupam dois encaixes (armadura completa) declaram ambos.
- **Variantes por paleta**: "elmo preto", "elmo de ferro" e "elmo dourado" são o mesmo desenho
  com paletas diferentes. Raridades mais altas podem somar um efeito (brilho, partícula).
- **Visual × equipado** (decisão para a 1.4): a pessoa pode querer usar o elmo pelo bônus e
  mostrar outro pelo visual. O modelo de dados já guarda os dois separados.

Cadastro de cada item (no banco):

| Campo | Exemplo |
|---|---|
| encaixe | `cabeca` |
| desenho | `elmo-cavaleiro` (a peça em pixels, guardada no código do front) |
| paleta | `preto` |
| oculta | `["cabelo"]` |
| parte | `superior` (respira) ou `inferior` |
| raridade | comum, rara, épica, lendária |
| como obter | loja, conquista, baú, marco de atributo |

O **retrato do dia 1** e os **retratos do mês** guardam também os itens equipados naquele
momento, para o "antes × hoje" mostrar o personagem exatamente como ele era.

## 4. Pontos de habilidade e árvore

**Como ganhar pontos de habilidade (PH)**:

- 1 PH a cada nível geral (contas que já existiam contam o nível que tinham na 1.3).
- 1 PH a cada 5 níveis de um atributo.
- 1 PH nos marcos de sequência (7, 30, 100, 365).
- Algumas conquistas dão 1 PH.

**A árvore** tem um ramo por atributo, com 12 nós cada (60 no total). O ramo começa no
marcante I, passa por um nó pequeno e se divide em 2 caminhos: o A leva aos marcantes II e III
(tabela abaixo) e o B a 2 marcantes novos (IV e V). Entre os marcantes há nós pequenos (+1% de
XP do atributo, +2% de ouro da expedição, +1 h no teto da expedição, +3% de ouro das missões ou
do baú, 5% de desconto para recuperar a sequência). Cada nó exige o anterior e um nível mínimo
**naquele atributo** (de 1 a 20). Assim, só se aprofunda no ramo quem treina o hábito de verdade,
e é impossível montar a árvore toda treinando uma coisa só.

| Ramo | Marcante IV (atributo 8+) | Marcante V (atributo 20+) |
|---|---|---|
| Vigor | +5% de XP de Vigor | +5% de XP em todos os atributos |
| Intelecto | +10% de ouro do baú | +10% de XP de Intelecto |
| Espírito | +10% de ouro das missões | a 1ª tarefa do dia vale +50% de XP de atributo |
| Carisma | +10% de ouro das missões | +10% de ouro da expedição |
| Disciplina | +10% de XP de Disciplina | +5% de XP em todos os atributos |

**Tetos por tipo de bônus**: XP de um atributo +25%; XP de todos +10%; 1ª tarefa do dia +150%;
ouro da expedição, das missões e do baú +30% cada; teto da expedição +12 h (24 h no total);
desconto da recuperação 50%.

| Ramo | Camada 1 (atributo 1+) | Camada 2 (atributo 5+) | Camada 3 (atributo 15+) |
|---|---|---|---|
| Vigor | +5% XP em tarefas de Vigor | +1 escudo máximo (4) | ganha 1 escudo a cada 30 dias de sequência |
| Intelecto | +5% XP em tarefas de Intelecto | missões diárias mostram 1 opção extra para trocar | +10% de XP do baú |
| Espírito | +5% XP em tarefas de Espírito | recuperar sequência custa 30% menos | a primeira tarefa do dia vale XP em dobro |
| Carisma | +5% XP em tarefas de Carisma | +10% de ouro da expedição | bônus de time (Fase de Times) +5% |
| Disciplina | +5% XP em tarefas de Disciplina | +4 h no teto da expedição | +8 h no teto da expedição |

- Bônus **permanentes** e **pequenos**: nenhum nó passa de +10%, e bônus do mesmo tipo
  somam, não multiplicam. Isso evita que o jogo fique fácil demais no nível 50.
- Os bônus de XP valem para o **XP do atributo**; o XP geral e o nível continuam só pelo peso
  das tarefas. Os nós de Intelecto 2 e 3 e Carisma 3 ficam travados até existir a mecânica
  (trocar missão, baú com XP, Times).
- **Refazer a árvore** devolve todos os PH e custa 300 de ouro. **Recuperar a sequência** custa
  300 de ouro (210 com Espírito 2), só no dia seguinte à quebra e 1 vez por mês.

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
| **XP** | tarefas | nível geral e nível dos atributos |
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

**Meta diária** (escolhida na criação do personagem, pode mudar na tela Hoje): Leve 10 XP ·
Regular 25 XP · Intensa 50 XP, os mesmos valores das tarefas simples, moderadas e complexas.
A Leve se cumpre com uma tarefa simples. Quem nunca escolheu fica na Leve.

**Missões diárias**: 3 por dia, sorteadas de um catálogo e renovadas à meia-noite no fuso da
pessoa. Pelo menos uma sempre ligada ao atributo mais fraco (incentiva equilíbrio).
Exemplos: "conclua 3 tarefas", "conclua uma tarefa de Espírito", "cumpra a meta antes das 12h".
As missões dão **só ouro**: o XP vem só das tarefas reais.

## 8. A história da evolução

- **Diário do herói**: linha do tempo gerada sozinha com os marcos (subiu de patente, atributo
  chegou a 25, sequência de 100 dias, primeira recompensa resgatada).
- **Antes × hoje**: tela com o retrato do dia 1 ao lado do personagem atual, radar sobreposto e
  números (tarefas cumpridas, dias ativos, maior sequência).
- **Retrato do mês**: no dia 1 de cada mês o sistema guarda a ficha; dá para navegar mês a mês.
- **Aniversário da conta** e **retrospectiva do ano**: resumo para compartilhar.

Feito na versão 1.5 (tela Jornada, migração 010), com a **volta por cima**: depois de 3 dias
ou mais fora, o dia da volta dá XP de atributo em dobro e missões com ouro em dobro. O
aniversário da conta e o botão de compartilhar ficam para depois.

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
| Quem desenha as peças | o próprio time, em código, seguindo a prova; pacote inicial com cerca de 60 peças (cortes de cabelo, rostos, roupas e um conjunto de equipamentos por encaixe). Arte profissional pode substituir depois sem mudar o sistema de camadas |
| Equipamentos dão bônus ou só visual? | começar só visual (1.4); bônus, se vierem, pequenos e na mesma escala da árvore |
| Expedição dá XP? | não: só ouro e materiais, para o personagem crescer só com hábitos reais |
| Modo desafio (perde vida) | deixar para depois da versão com personagem, e opcional |
| Nomes dos atributos | os 5 acima; trocar o nome é barato, trocar a quantidade depois é caro |
