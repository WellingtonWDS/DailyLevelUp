# Integração com o n8n

O n8n atende o **login**, o **cadastro** e a **troca de senha esquecida**. Todo o resto do app fala direto com o banco pelo
PostgREST (`/rpc/*`), usando o JWT que o login gera.

| Arquivo | Endpoint | O que faz |
|---|---|---|
| [`n8n/auth-login.json`](../n8n/auth-login.json) | `POST /auth/login` | confere e-mail e senha, bloqueia depois de muitos erros, gera o JWT de 30 dias e registra o último acesso |
| [`n8n/auth-register.json`](../n8n/auth-register.json) | `POST /auth/register` | valida os dados, confere se e-mail e nome de usuário estão livres e cria a conta |
| [`n8n/auth-forgot-password.json`](../n8n/auth-forgot-password.json) | `POST /auth/forgot-password` | sorteia um código de 6 números, guarda só o hash e manda o código por e-mail |
| [`n8n/auth-reset-password.json`](../n8n/auth-reset-password.json) | `POST /auth/reset-password` | confere o código e troca a senha |

Os arquivos **não têm credenciais, senhas nem dados de teste** (`pinData`): o repositório é
público. As credenciais ficam só no n8n. O teste `tests/unit/n8n-flows.test.mjs` confere isso
a cada push.

## 1. Pré-requisitos no n8n 🔐

**Módulos nos nós de código.** Os fluxos usam `require("bcrypt")` (senha) e `require("crypto")`
(código de troca de senha). Na instância (variáveis de ambiente do container do n8n):

```
NODE_FUNCTION_ALLOW_EXTERNAL=bcrypt
NODE_FUNCTION_ALLOW_BUILTIN=crypto
```

**Credenciais** (Credentials › Add credential):

| Tipo | Nome sugerido | O que preencher | Usada em |
|---|---|---|---|
| Postgres | `Postgres - DLU` | host, banco, usuário e senha do banco do Daily Level Up | todos os nós Postgres dos quatro fluxos |
| JWT Auth | `JWT Auth account - DLU` | algoritmo **HS256** e o **mesmo segredo** do `PGRST_JWT_SECRET` do PostgREST | Gerar JWT |
| SMTP | `SMTP - DLU` | servidor, porta, usuário e senha da conta que envia e-mails | Enviar e-mail (esqueci minha senha) |

No nó **Enviar e-mail**, troque o remetente `nao-responda@seu-dominio.com.br` por um endereço
que o servidor SMTP aceite enviar.

Se o segredo do JWT for diferente do PostgREST, o login funciona mas todas as telas respondem 401.

## 2. Pré-requisitos no banco

Rode a migração [`002_login_seguro.sql`](../database/migrations/002_login_seguro.sql) **antes**
de importar os fluxos novos. Ela pode rodar mais de uma vez e não apaga nada:

| O que cria | Para quê |
|---|---|
| `auth_login_attempts` | cada login com senha errada (e-mail, IP, horário); some sozinha depois de 1 dia |
| `password_reset_codes` | hash do código, tentativas, validade e quando foi usado |
| índices únicos em `LOWER(BTRIM(email))` e `LOWER(BTRIM(username))` | login, cadastro e troca de senha não diferenciam maiúsculas; o índice barra "Ana@x.com" e "ana@x.com" como duas contas, inclusive em dois cadastros ao mesmo tempo |

Se o banco já tiver e-mails ou nomes repetidos ignorando maiúsculas, o índice daquele campo não é
criado e aparece um aviso (`NOTICE`) com a consulta para encontrá-los; o resto é aplicado.

Na VPS, três comandos (baixar do GitHub, copiar para o container do PostgreSQL e executar). O
banco do Daily Level Up é o `DLU`, no container `postgres_apps`:

```bash
curl -fsSL https://raw.githubusercontent.com/WellingtonWDS/DailyLevelUp/master/database/migrations/002_login_seguro.sql -o /tmp/002_login_seguro.sql
```

```bash
docker cp /tmp/002_login_seguro.sql postgres_apps:/tmp/002_login_seguro.sql
```

```bash
docker exec postgres_apps psql -U postgres -d DLU -v ON_ERROR_STOP=1 -f /tmp/002_login_seguro.sql
```

Nas próximas migrações, troque só o nome do arquivo. Aplique na ordem e uma vez cada.
A `001_base.sql` é o retrato do banco atual: **não** rode na VPS.

Se a credencial Postgres do n8n usa outro usuário que não o `postgres`, dê acesso a ele nas
tabelas novas (`GRANT SELECT, INSERT, UPDATE, DELETE ON auth_login_attempts, password_reset_codes TO ...`
e `GRANT USAGE ON SEQUENCE auth_login_attempts_id_seq, password_reset_codes_id_seq TO ...`).

## 3. Importar os fluxos

1. **Desative** o fluxo antigo (**🔒Auth - Login**): dois fluxos ativos não podem usar o mesmo
   caminho de webhook. Não apague ainda; ele é o plano de volta.
2. Crie um fluxo novo, menu **⋯ › Import from File** e escolha `n8n/auth-login.json`.
3. Em cada nó com credencial (Postgres, JWT e SMTP), escolha a credencial do passo 1. **Confira
   nó a nó**: na importação o n8n preenche sozinho a primeira credencial do tipo que encontrar,
   que pode ser a de outro projeto. Sintomas: `relation "..." does not exist` (Postgres de outro
   banco) ou login que entra no painel e volta para a tela de login segundos depois (JWT com
   outro segredo; o PostgREST responde 401).
4. Salve e **ative**. O endereço continua `https://api.fintria.com.br/auth/login`.
5. Teste o login pelo app. Deu certo: apague o fluxo antigo. Deu errado: desative o novo e
   reative o antigo.
6. Repita com `n8n/auth-register.json` no lugar do **🔒Auth - Register**.
7. Importe `n8n/auth-forgot-password.json` e `n8n/auth-reset-password.json` (fluxos novos, sem
   antigo para desativar), escolha as credenciais e ative. Teste pedindo um código para o seu
   e-mail na tela de login (**Esqueci minha senha**).

## 4. Contrato

### `POST /auth/login`

Entrada: `{ "email": "ana@email.com", "password": "********" }`

| Situação | HTTP | Corpo |
|---|---|---|
| Certo | 200 | `{ success: true, message, token, user: { user_id, username, email, current_level, current_xp } }` |
| Faltou e-mail ou senha | 400 | `{ success: false, message }` |
| E-mail não cadastrado **ou** senha errada | 401 | `{ success: false, message: "E-mail ou senha incorretos." }` |
| 5 erros no mesmo e-mail **ou** 20 no mesmo IP nos últimos 15 minutos | 429 | `{ success: false, message }` pedindo para aguardar ou trocar a senha |
| Falha ao gerar o token | 500 | `{ success: false, message }` |

O JWT leva `sub` (user_id), `role: "dlu_authenticated"`, `username`, `email`, `iat` e `exp`
(30 dias). O app lê o `exp` para mandar a pessoa ao login quando a sessão vence.

### `POST /auth/register`

Entrada: `{ "username": "ana", "email": "ana@email.com", "password": "********" }`

| Situação | HTTP | Corpo |
|---|---|---|
| Conta criada | 201 | `{ success: true, message, user: { user_id, username, email } }` |
| Dados inválidos | 400 | `{ success: false, message }` (nome com 3 a 30 caracteres, e-mail válido, senha de 8 a 72) |
| E-mail ou nome já usados | 409 | `{ success: false, message }` dizendo qual dos dois |

O cadastro não devolve token: a pessoa entra pela tela de login, já com o e-mail preenchido.

O bloqueio acaba sozinho quando os erros saem da janela de 15 minutos. Acertar a senha ou trocar
a senha zera os erros daquele e-mail. O IP vem do cabeçalho `X-Forwarded-For` que o Caddy
preenche.

### `POST /auth/forgot-password`

Entrada: `{ "email": "ana@email.com" }`

| Situação | HTTP | Corpo |
|---|---|---|
| E-mail válido, **com ou sem conta** | 200 | `{ success: true, message: "Se o e-mail estiver cadastrado, ..." }` |
| E-mail inválido | 400 | `{ success: false, message }` |

A resposta é igual para quem tem e para quem não tem conta. O código vale **15 minutos**; cada
pedido novo invalida o anterior; no máximo **3 pedidos por hora** para a mesma conta (os
seguintes recebem a mesma resposta, mas nenhum e-mail).

### `POST /auth/reset-password`

Entrada: `{ "email": "ana@email.com", "code": "123456", "password": "********" }`

| Situação | HTTP | Corpo |
|---|---|---|
| Código certo | 200 | `{ success: true, message: "Senha alterada. ..." }` |
| Código errado, vencido, já usado ou com 5 erros | 400 | `{ success: false, message: "Código inválido ou vencido. ..." }` |
| Dados inválidos | 400 | `{ success: false, message }` (código com 6 números, senha de 8 a 72) |

### Testar com curl

```bash
curl -s -X POST https://api.fintria.com.br/auth/login -H "Content-Type: application/json" -d '{"email":"teste@email.com","password":"senha-de-teste"}'
```

## 5. O que mudou em relação ao protótipo

| Problema no protótipo | Correção |
|---|---|
| O JWT gerado pelo nó **JWT** não tinha `exp`: o token **nunca vencia** | `exp` de 30 dias e `iat` |
| Login dizia "Nenhum usuário foi encontrado com este e-mail": qualquer um descobria quais e-mails têm conta | uma só mensagem ("E-mail ou senha incorretos.") e o bcrypt roda mesmo quando o e-mail não existe, para o tempo de resposta não denunciar |
| Erros de login respondiam **HTTP 200** | 400, 401 e 500 conforme o caso |
| Validação com `throw new Error(...)`: o n8n devolvia erro 500 genérico, sem a mensagem | a validação devolve a mensagem, respondida com 400 |
| Resposta do login montada como texto (`"{{ ... }}"`): um nome com aspas quebrava o JSON, e nível e XP saíam como texto | resposta montada como objeto, com nível e XP numéricos |
| Nó **If** depois do JWT com condição vazia (sempre verdadeira): falha no JWT nunca chegava à resposta de erro | removido; o nó JWT usa a saída de erro |
| Parâmetros SQL como texto separado por vírgula: uma vírgula no nome de usuário deslocava os valores | parâmetros em array |
| Cadastro respondia `token: undefined`, mais quatro nós soltos (consulta antiga, If sem ligação e o "Generate JWT" com `jsonwebtoken`) | resposta só com o usuário criado; nós soltos removidos |
| Cadastro sem tratamento de erro no `INSERT` (cadastros simultâneos) | saída de erro respondendo 409 |
| `pinData` com e-mail, senha de teste e IP de quem testou | removido dos arquivos |

## 6. Cuidados

- **Bloqueio de conta alheia**: quem sabe o e-mail de alguém consegue bloquear o login dessa
  pessoa por 15 minutos errando a senha 5 vezes. É o preço do limite por e-mail; a pessoa ainda
  entra trocando a senha pelo código.
- **Pedidos de código**: o limite é por conta (3 por hora), não por IP. Se aparecer abuso,
  limite `/auth/forgot-password` no Caddy (`rate_limit`).
- **Sessões abertas**: trocar a senha não derruba quem já está logado em outro aparelho; o
  token continua valendo até vencer (30 dias). A coluna `users.session_version` já existe e pode
  servir para isso no futuro (o token levaria a versão e as funções do banco a confeririam).
- **E-mail que falhou**: se o SMTP falhar, a tela mostra a mesma mensagem e o código não chega.
  O erro aparece nas execuções do fluxo **Auth - Forgot Password**.
- **Senha do usuário nos logs**: as execuções do n8n guardam a entrada do webhook, com a senha.
  Em **Settings** de cada fluxo, deixe **Save successful production executions** desligado.
  Vale também para a troca de senha: a execução guarda o código e a senha nova.
