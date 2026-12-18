# Integração com o n8n

O n8n atende o **login** e o **cadastro**. Todo o resto do app fala direto com o banco pelo
PostgREST (`/rpc/*`), usando o JWT que o login gera.

| Arquivo | Endpoint | O que faz |
|---|---|---|
| [`n8n/auth-login.json`](../n8n/auth-login.json) | `POST /auth/login` | confere e-mail e senha, gera o JWT de 30 dias e registra o último acesso |
| [`n8n/auth-register.json`](../n8n/auth-register.json) | `POST /auth/register` | valida os dados, confere se e-mail e nome de usuário estão livres e cria a conta |

Os arquivos **não têm credenciais, senhas nem dados de teste** (`pinData`): o repositório é
público. As credenciais ficam só no n8n. O teste `tests/unit/n8n-flows.test.mjs` confere isso
a cada push.

## 1. Pré-requisitos no n8n 🔐

**Módulo bcrypt nos nós de código.** Os dois fluxos usam `require("bcrypt")`. Na instância
(variáveis de ambiente do container do n8n):

```
NODE_FUNCTION_ALLOW_EXTERNAL=bcrypt
```

**Credenciais** (Credentials › Add credential):

| Tipo | Nome sugerido | O que preencher | Usada em |
|---|---|---|---|
| Postgres | `Postgres - DLU` | host, banco, usuário e senha do banco do Daily Level Up | Buscar usuário, Registrar acesso, Verificar duplicidade, Criar usuário |
| JWT Auth | `JWT Auth account - DLU` | algoritmo **HS256** e o **mesmo segredo** do `PGRST_JWT_SECRET` do PostgREST | Gerar JWT |

Se o segredo do JWT for diferente do PostgREST, o login funciona mas todas as telas respondem 401.

## 2. Pré-requisitos no banco

O fluxo de cadastro confere duplicidade antes de inserir, mas dois cadastros iguais ao mesmo
tempo passam pela conferência. Quem barra o segundo é o **índice único** do banco; sem ele,
entram duas contas com o mesmo e-mail:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (LOWER(BTRIM(email)));
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (LOWER(BTRIM(username)));
```

## 3. Importar os fluxos

1. **Desative** o fluxo antigo (**🔒Auth - Login**): dois fluxos ativos não podem usar o mesmo
   caminho de webhook. Não apague ainda; ele é o plano de volta.
2. Crie um fluxo novo, menu **⋯ › Import from File** e escolha `n8n/auth-login.json`.
3. Em cada nó com credencial (Postgres e JWT), escolha a credencial do passo 1.
4. Salve e **ative**. O endereço continua `https://api.fintria.com.br/auth/login`.
5. Teste o login pelo app. Deu certo: apague o fluxo antigo. Deu errado: desative o novo e
   reative o antigo.
6. Repita com `n8n/auth-register.json` no lugar do **🔒Auth - Register**.

## 4. Contrato

### `POST /auth/login`

Entrada: `{ "email": "ana@email.com", "password": "********" }`

| Situação | HTTP | Corpo |
|---|---|---|
| Certo | 200 | `{ success: true, message, token, user: { user_id, username, email, current_level, current_xp } }` |
| Faltou e-mail ou senha | 400 | `{ success: false, message }` |
| E-mail não cadastrado **ou** senha errada | 401 | `{ success: false, message: "E-mail ou senha incorretos." }` |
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

- **Limite de tentativas**: o login ainda não limita tentativas por e-mail ou IP. Está no
  roadmap (Fase 0); até lá, vale limitar no Caddy (`rate_limit`) a rota `/auth/login`.
- **Senha do usuário nos logs**: as execuções do n8n guardam a entrada do webhook, com a senha.
  Em **Settings** de cada fluxo, deixe **Save successful production executions** desligado.
