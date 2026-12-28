# Conector MCP do Daily Level Up

Servidor [MCP](https://modelcontextprotocol.io) que deixa o Claude, inclusive o Claude Duet,
ler o seu dia e mexer nas suas tarefas do DLU. É um **conector personalizado remoto**:
fica na VPS, atrás do HTTPS, e cada pessoa cadastra no próprio Claude com a própria chave.

## Ferramentas

| Ferramenta | O que faz |
|---|---|
| `resumo_do_dia` | Nível, XP, pontos, sequência e as tarefas que vencem hoje ou estão atrasadas |
| `listar_tarefas` | Tarefas avulsas: pendentes, atrasadas, concluídas ou todas |
| `criar_tarefa` | Cria tarefa avulsa (título, prazo no horário de Brasília, dificuldade, área) |
| `concluir_tarefa` | Conclui uma tarefa e devolve XP, pontos e o que subiu de nível |
| `listar_recorrentes` | Tarefas recorrentes |
| `ver_personagem` | Patente, foco e nível de cada atributo |

Editar e excluir ficaram de fora de propósito: o app continua sendo o lugar para isso.

## Como a segurança funciona

- A pessoa gera uma chave em **Perfil › Conta › Conectar ao Claude**. O banco guarda só o hash
  (migração `004_conector_claude.sql`). A chave aparece uma vez.
- A cada chamada, o servidor troca a chave pelo `user_id` (função `api.connector_resolve`, que só
  responde a um JWT com `"purpose": "connector"`) e chama a **mesma API do app** com um JWT da
  própria pessoa que vale 5 minutos. Nunca usa acesso de administrador; as regras do banco valem
  igual ao app.
- Revogar a chave no Perfil corta o acesso em até 1 minuto (cache do servidor).
- Até 5 chaves ativas por pessoa.

## Variáveis

| Variável | Valor |
|---|---|
| `DLU_JWT_SECRET` | O mesmo segredo do JWT do PostgREST (e da credencial JWT do n8n). **Nunca no repositório.** |
| `DLU_API_URL` | Endereço da API, por exemplo `https://api.fintria.com.br` |
| `PORT` | Porta interna, padrão `3333` |

## Subir na VPS

Na VPS de hoje, o proxy é o Caddy, rodando em contêiner. Por isso o conector entra na mesma rede
Docker do PostgREST e do Caddy e não publica porta nenhuma.

1. Rode a migração `004_conector_claude.sql` (os 3 comandos de sempre, em `docs/n8n.md`).
2. Guarde as variáveis num arquivo que só o root lê, por exemplo `/opt/dlu-mcp/.env`:
   `DLU_API_URL=http://postgrest:3000` (a rede interna, sem passar pela internet) e
   `DLU_JWT_SECRET=` com o mesmo segredo do contêiner do PostgREST. Copie direto do contêiner,
   sem colar na tela nem deixar no histórico do shell.
3. Gere a imagem direto do GitHub e suba o contêiner na rede do PostgREST:

```bash
docker build -t dlu-mcp https://github.com/WellingtonWDS/DailyLevelUp.git#master:mcp
```

```bash
docker run -d --name dlu-mcp --restart unless-stopped --network REDE_DO_POSTGREST --env-file /opt/dlu-mcp/.env dlu-mcp
```

4. No Caddyfile, antes da rota geral do DLU (guarde uma cópia do arquivo antes):

```
handle /mcp {
    reverse_proxy dlu-mcp:3333
}
```

   Depois recarregue o Caddy. Precisa ser HTTPS na porta 443: o Claude não aceita outra porta.
5. Teste: `curl https://api.fintria.com.br/mcp -X POST` deve responder **401** (sem chave). Uma
   chave inventada no formato certo também dá 401, sem erro no log: isso mostra que o segredo e
   a migração 004 estão certos.

**Para atualizar** depois de uma mudança no conector:

```bash
docker build -t dlu-mcp https://github.com/WellingtonWDS/DailyLevelUp.git#master:mcp
```

```bash
docker rm -f dlu-mcp
```

```bash
docker run -d --name dlu-mcp --restart unless-stopped --network REDE_DO_POSTGREST --env-file /opt/dlu-mcp/.env dlu-mcp
```

Se o conector ficar em outro endereço, troque `MCP_URL` em `assets/js/config.js` (é o que o
Perfil mostra para a pessoa copiar).

## Notificações no celular

O mesmo contêiner envia os lembretes do app instalado (migração `009_notificacoes.sql`):
a cada 5 minutos pergunta ao banco o que mandar (`api.push_due`, que só responde a um JWT com
`"purpose": "push"`) e entrega pelo Web Push. Sem as chaves abaixo, o envio fica desligado e o
conector funciona igual.

| Variável | O que é |
|---|---|
| `VAPID_PUBLIC_KEY` | Chave pública VAPID; a mesma vai para o banco com `game.configure_push` |
| `VAPID_PRIVATE_KEY` | Chave privada VAPID. **Nunca no repositório.** |
| `VAPID_SUBJECT` | Opcional: contato do remetente (`mailto:` ou `https://`); padrão, o endereço do app |

Para gerar o par uma vez: `docker run --rm node:22-alpine npx -y web-push generate-vapid-keys`.
Ponha as duas no arquivo de variáveis do contêiner, rode
`SELECT game.configure_push('<chave pública>');` no banco e recrie o contêiner.

## Cadastrar no Claude

Em claude.ai › Personalizar › Conectores › Adicionar conector personalizado:

- **URL:** `https://api.fintria.com.br/mcp`
- **Forma de entrar:** API key, enviada como `Authorization: Bearer`
- **Chave:** a gerada no Perfil › Conta

O Claude Duet usa os conectores da conta, então ele passa a enxergar o DLU também.

## Desenvolvimento

```bash
cd mcp && npm install && npm test
```

Os testes sobem o servidor com a API simulada e usam o cliente MCP oficial.
