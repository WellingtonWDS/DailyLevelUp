# Daily Level Up

Aplicativo de produtividade gamificada: cada tarefa concluída rende **XP** (que sobe o nível) e
**pontos** (trocados por recompensas que a própria pessoa define). A **sequência de dias**
(streak), os **escudos** que protegem a sequência e as **conquistas** fazem a pessoa voltar todo dia.

Endereços: **api.fintria.com.br** (banco via PostgREST em `/rpc/*` e login/cadastro via n8n em `/auth/*`).

## O que já funciona

- **Entrar e criar conta** (fluxos do n8n, senha com bcrypt, sessão JWT de 30 dias), com
  bloqueio depois de muitas senhas erradas e **esqueci minha senha** (código por e-mail).
- **Sair** pede confirmação.
- **Dashboard**: nível, XP até o próximo nível, pontos, sequência atual e resumo do dia.
- **Tarefas avulsas**: criar, editar, concluir e excluir. Concluir devolve o XP e os pontos ganhos.
- **Tarefas recorrentes**: diária, semanal (dias escolhidos), mensal, anual e personalizada; pausar, reativar e excluir.
- **Recompensas**: criar, resgatar com pontos, ocultar as predefinidas e restaurá-las.
- **Conquistas**: progresso, resgate e selo de "há conquista para resgatar" no menu.
- **Sequência e escudo**: dias qualificados, recorde, escudos disponíveis e calendário de consistência.
- **Perfil**: visão geral, progressão, conquistas e conta.
- **Guia inicial**: tour de 10 etapas no primeiro acesso, passando por todas as telas (pode ser refeito em Ajuda).
- **Ajuda**: o "Manual da Guilda", com as regras do jogo.

O que vem pela frente está em [`docs/roadmap.md`](docs/roadmap.md), e as regras do personagem em [`docs/personagem.md`](docs/personagem.md).

## Como rodar

Requisitos: **Node 22** ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre o app em `http://localhost:5500` (servidor estático, sem cache). O app chama a API de
produção definida em `assets/js/config.js`.

Para mexer no visual, deixe o Tailwind recompilando em outro terminal:

```bash
npm run css:watch
```

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor estático na porta 5500 |
| `npm run css` | gera `assets/css/tailwind.css` minificado (vai para o Git) |
| `npm run css:watch` | recompila o CSS a cada alteração |
| `npm test` | testes unitários (`node --test`) |
| `npm run check` | testes + CSS; rode antes de subir |

## Estrutura

```
index.html                 tela de entrada (login e cadastro)
dashboard.html             app (SPA com rotas por #hash)
assets/
  css/                     input.css (fonte) e tailwind.css (gerado)
  js/
    app.js                 registra as rotas e inicia o app
    router.js              roteador por #hash
    config.js              endereço da API, chaves do localStorage, rotas
    api.js                 cliente HTTP: api(), post(), rpc()
    auth.js                sessão: token, usuário, expiração do JWT
    shared/                utilidades sem regra de negócio (format, normalize, dom)
    services/              uma função por chamada da API; valida e normaliza a resposta
    pages/                 controla cada tela (eventos, estado, chamadas aos services)
    ui/                    monta o HTML de cada tela e componentes (toast, modal, ícones)
    onboarding/            guia inicial (passos, configuração e controle)
    character/             personagem: pixel art em camadas, atributos, criação e cartão do perfil
mcp/                       conector MCP para o Claude e o Claude Duet (servidor à parte, ver mcp/README.md)
n8n/                       fluxos de login, cadastro e troca de senha, prontos para importar
database/migrations/       mudanças no banco, numeradas e na ordem de aplicar (001 = estrutura atual)
database/configuracao.sql  níveis, pesos, conquistas e demais dados do jogo (para o banco de teste)
docs/                      roadmap e integração com o n8n
tests/
  helpers/browser.mjs      localStorage, window e fetch simulados para rodar no Node
  unit/                    testes unitários
```

### Camadas

`pages` → `services` → `api.js` → API. As telas nunca chamam `fetch` direto: usam um service,
que devolve sempre `{ success, status, data }` e nunca lança erro (falha de rede e tempo
esgotado também viram resposta). A interface só olha `success` e mostra `data.message`.

### Convenções

- Interface, mensagens, comentários e documentação em português do Brasil.
- Sem framework: módulos ES nativos, carregados direto pelo navegador (sem etapa de build de JS).
- Texto vindo do usuário ou da API entra no HTML **sempre** por `escapeHtml()` (`shared/format.js`).
- Toda função do banco é chamada por `rpc("nome", { p_parametro })`, que faz `POST /rpc/nome`.
- Função auxiliar que serve a mais de uma tela vai para `shared/`; nada de copiar e colar.
- Lógica nova com regra (cálculo, validação, conversão) leva teste em `tests/unit/`.

## API

| Endpoint | Origem | Uso |
|---|---|---|
| `POST /auth/login` | n8n | e-mail e senha → `{ token, user }` |
| `POST /auth/register` | n8n | nome de usuário, e-mail e senha → conta criada |
| `POST /auth/forgot-password` | n8n | e-mail → código de 6 números por e-mail |
| `POST /auth/reset-password` | n8n | e-mail, código e senha nova → senha trocada |
| `POST /rpc/dashboard` | PostgREST | dados do painel |
| `POST /rpc/streak_summary` · `consistency_calendar` | PostgREST | sequência, escudos e calendário |
| `POST /rpc/tasks` · `create_task` · `update_task` · `complete_task` · `delete_task` | PostgREST | tarefas avulsas |
| `POST /rpc/recurrent_tasks` · `create_` · `update_` · `toggle_` · `delete_recurrent_task` | PostgREST | tarefas recorrentes |
| `POST /rpc/rewards` · `hidden_rewards` · `create_` · `update_` · `delete_` · `hide_` · `restore_` · `redeem_reward` | PostgREST | recompensas |
| `POST /rpc/achievements` · `claim_achievement` | PostgREST | conquistas |
| `POST /rpc/onboarding_status` · `update_onboarding_progress` · `restart_onboarding` | PostgREST | guia inicial |

O JWT leva `role: "dlu_authenticated"` (papel do PostgREST) e `sub` com o `user_id`; as funções
do banco identificam a pessoa pelo `sub`. Detalhes dos fluxos em [`docs/n8n.md`](docs/n8n.md).

## Testes

```bash
npm test            # unitários
npm run test:e2e    # no navegador (Chromium via Playwright), com a API simulada
npm run test:db     # funções do banco num PostgreSQL de teste (precisa do psql e de um servidor)
npm run check       # os dois e o CSS
```

Os **unitários** cobrem o cliente HTTP (token, 401, rede fora, tempo esgotado), a sessão (JWT
vencido, dados corrompidos), os services (validação de id, parâmetros enviados, formato da
resposta), as funções de `shared/`, as etapas do guia e os fluxos do n8n (ligações, código que
compila, validações executadas, nada sensível nos arquivos).

Os de **navegador** abrem o app de verdade com a API simulada: login, sessão vencida, esqueci
minha senha, logout, criar e concluir tarefa, resgatar recompensa, o guia completo, celular e
desktop sem rolagem lateral, e as telas com a API lenta, fora do ar e sem dados.

Os do **banco** criam o banco `dlu_test` do zero (estrutura, configuração e migrações) e chamam
as funções como o app chama: XP, pontos e nível por tarefa, limite diário de XP, sequência,
escudo cobrindo o dia perdido, bônus de sequência, resgate de recompensa e as consultas do login
seguro. A conexão vem das variáveis do psql (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`); nunca
aponte para o banco da VPS (o teste apaga e recria o `dlu_test`).

Tudo roda no GitHub Actions a cada push (o do banco num PostgreSQL 17, como o da VPS).
