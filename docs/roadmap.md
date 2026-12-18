# Roadmap — Daily Level Up

Situação: ✅ feito · 🔜 próxima · ⏳ planejada · 💤 fora do escopo por enquanto

## Visão

Transformar o Daily Level Up num hábito diário: a pessoa abre o app todo dia porque **tem algo a
ganhar hoje**, **algo a perder se faltar** e **alguém junto**. Referências de mecânica: Duolingo
(meta diária, sequência, ligas), Habitica (personagem, vida, grupo contra chefão) e jogos com
missões diárias. Nome, textos e visual são do Daily Level Up.

O ciclo que todo módulo novo precisa reforçar:

**Gatilho** (lembrete no horário certo) → **Ação pequena** (uma tarefa, 2 minutos) →
**Recompensa variável** (XP, pontos, baú, conquista) → **Investimento** (sequência, nível,
personagem, liga) → volta ao gatilho no dia seguinte.

### Regras de desenho

- **Uma vitória por dia é fácil.** A meta diária mínima se cumpre em menos de 2 minutos.
- **Perder dói, mas tem saída.** Sequência quebrada pode ser recuperada uma vez, pagando pontos.
- **Nunca punir por notificação.** No máximo 1 lembrete por dia, no horário escolhido, e
  1 aviso de "sua sequência vai acabar" à noite. Tudo desligável.
- **O servidor é a fonte da verdade.** XP, pontos, sequência e prêmios são calculados no banco
  (funções `api.*`), nunca no navegador, para não dar para trapacear pelo console.
- **Medir antes de ajustar.** Toda mecânica nova registra eventos para medir retenção.

## Fases

### ✅ Protótipo (versão 0.1)
Login e cadastro (n8n), dashboard, tarefas avulsas e recorrentes, recompensas, conquistas,
sequência com escudo, calendário de consistência, perfil e guia inicial.

### 🔜 Fase 0 — Base profissional
- ✅ Código em módulos (`assets/js/{shared,services,pages,ui}`), funções repetidas unificadas,
  cliente da API único (`rpc()`), arquivos mortos removidos.
- ✅ Correções: sessão vencida (401) voltava para o login só na teoria; token sem validade;
  login que revelava quais e-mails têm conta; erros do n8n como HTTP 200.
- ✅ Testes unitários (`npm test`), Tailwind pelo npm, fluxos do n8n versionados e documentados.
- ⏳ **Banco versionado**: exportar o esquema atual (`pg_dump --schema-only`) para
  `database/migrations/001-base.sql` e, daqui em diante, uma migração numerada por entrega.
- ⏳ **Testes de integração** das funções do banco (PostgreSQL + PostgREST em Docker), como no
  Fintria Admin. Hoje as regras de XP, sequência e escudo não têm teste.
- ⏳ **Segurança do login**: limite de tentativas por e-mail e IP; "esqueci minha senha"
  (código por e-mail via n8n); confirmação de e-mail no cadastro.
- ⏳ **Sessão**: trocar o JWT no `localStorage` por cookie HttpOnly (reduz o estrago de um XSS)
  ou, no mínimo, uma Content-Security-Policy no Caddy.
- ⏳ **Erros em produção**: registrar falhas do front (endpoint `/rpc/log_client_error`) para
  ver o que quebra no aparelho das pessoas.

### ⏳ Fase 1 — Laço diário (o que traz a pessoa de volta amanhã)
- **Meta diária de XP** escolhida no guia inicial (Leve 20 · Regular 50 · Intensa 100), com
  anel de progresso no topo do app. Cumprir a meta é o que conta o dia na sequência.
- **Tela "Hoje"** como página inicial: meta do dia, tarefas de hoje, missões e sequência numa
  tela só. O dashboard atual vira "Estatísticas".
- **Missões diárias**: 3 por dia, sorteadas de um catálogo (ex.: "conclua 3 tarefas",
  "conclua uma tarefa antes das 9h", "cumpra a meta 2 vezes seguidas"), renovadas à meia-noite
  no fuso da pessoa. Cada uma rende XP e pontos.
- **Baú do dia**: aberto ao cumprir as 3 missões, com prêmio variável (pontos, escudo, item).
  O sorteio acontece no servidor.
- **Lembretes**: app instalável (PWA) com notificação no navegador (Web Push) no horário que a
  pessoa escolher, e e-mail pelo n8n para quem preferir. Aviso noturno se a sequência estiver
  em risco.
- **Fuso horário** salvo na conta: "hoje" e "meia-noite" precisam ser os da pessoa.

### ⏳ Fase 2 — Sequência que vale a pena proteger
- **Marcos** de 7, 30, 100 e 365 dias, com conquista, título e animação.
- **Recuperar sequência**: até 24 h depois de quebrar, uma vez por mês, pagando pontos.
- **Escudos** (já existem): mostrar na tela "Hoje" quantos há e quando um foi usado sozinho.
- **Calendário de consistência** com o mês inteiro e os dias salvos por escudo destacados.
- **Volta por cima**: quem passou 3 dias ou mais fora ganha uma missão de retorno com XP em
  dobro, em vez de só ver a sequência zerada.

### ⏳ Fase 3 — Personagem e economia
- **Duas moedas, papéis claros**: **pontos** para as recompensas da vida real (já existe) e
  **moedas** para a loja do jogo.
- **Loja**: escudo extra, XP em dobro por 15 minutos, recuperação de sequência, temas e molduras.
- **Personagem com vida** (estilo Habitica, opcional nas configurações): tarefas recorrentes não
  cumpridas tiram vida; vida zerada perde moedas, não o nível. Quem não quer pressão desliga.
- **Equipamentos e visual** do personagem liberados por nível e conquistas.
- **Títulos** (já existe `current_title_id`): escolher o título exibido no perfil.
- **Hábitos +/−**: além das tarefas, hábitos que se marcam várias vezes ao dia
  (+ beber água, − rede social), com XP ou perda de vida.

### ⏳ Fase 4 — Social e competição
- **Amigos**: adicionar por nome de usuário, ver nível e sequência, mandar "parabéns".
- **Ligas semanais** (Bronze → Prata → Ouro → Diamante): grupos de 30 pessoas com XP
  parecido; os 7 primeiros sobem, os 5 últimos descem. Fecha domingo à noite.
- **Times** (o menu já existe): grupo de até 10 pessoas com missão coletiva semanal e chefão
  que perde vida com as tarefas de todos. Quem não faz a sua parte atrasa o time.
- **Desafios** entre amigos: "quem completa mais tarefas em 7 dias".
- Privacidade: perfil privado por padrão; nada de tarefas ou recompensas visíveis a outros.

### ⏳ Fase 5 — Conteúdo vivo
- **Eventos sazonais** (Ano-novo, volta às aulas): missões, conquistas e itens por tempo limitado.
- **Resumo semanal** por e-mail (n8n): XP da semana, melhor dia, sequência e próxima meta.
- **Retrospectiva do ano** em dezembro, para compartilhar.
- **Novas conquistas** a cada mês, inclusive secretas.

### ⏳ Fase 6 — Medir e ajustar
- **Eventos** gravados no banco: abriu o app, cumpriu a meta, abriu o baú, recebeu e abriu
  lembrete, quebrou e recuperou sequência.
- **Painel de retenção**: D1, D7 e D30 por semana de cadastro; sequência média; % que cumpre
  a meta; efeito de cada lembrete.
- **Ajuste fino** das metas, prêmios e dificuldade das missões com base nos números.

### 💤 Fora do escopo por enquanto
- App nativo nas lojas (o PWA cobre instalação e notificação).
- Integrações com agenda, Notion ou Todoist.
- Planos pagos.
