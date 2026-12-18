# Migração da loja Mahalo para fora do Manus

Este branch (`migracao-railway`) prepara a loja para rodar no Railway com MySQL.
A loja no Manus continua igual até a troca do domínio.

## O que mudou no código

- **Imagens:** `server/storage.ts` grava num bucket compatível com S3 (bucket do Railway).
  O site guarda `/storage/<chave>` e a rota `/storage/*` redireciona para um link assinado.
- **Aviso de pedido pago:** `server/_core/notification.ts` envia e-mail pela Resend
  quando `RESEND_API_KEY`, `OWNER_EMAIL` e `NOTIFY_FROM_EMAIL` existem. Sem elas, só registra no log.
- **Manus:** saíram o login OAuth do Manus (já não era usado), o runtime do Manus no Vite
  e a pasta `.manus/` (registros de consultas com dados de clientes).
- **Webhook do PagBank:** o endereço usa `PUBLIC_APP_URL` (padrão `https://www.mahalopersonalizado.com.br`).
- **Script novo:** `scripts/migrar-imagens.mjs` copia as imagens do Manus para o bucket e troca os endereços no banco.

## Variáveis no serviço da loja (Railway)

| Variável | De onde vem |
| --- | --- |
| `DATABASE_URL` | referência ao MySQL do Railway (`${{MySQL.MYSQL_URL}}`) |
| `JWT_SECRET` | o mesmo do Manus, para quem está logado continuar logado (ou um novo) |
| `PAGBANK_API_TOKEN` | painel do PagBank (a dona coloca direto no Railway) |
| `PAGBANK_ENVIRONMENT` | `production` |
| `PUBLIC_APP_URL` | endereço da loja, ex. `https://www.mahalopersonalizado.com.br` |
| `BUCKET`, `ENDPOINT`, `REGION`, `ACCESS_KEY_ID`, `SECRET_ACCESS_KEY` | "Add to Service" no bucket do Railway |
| `RESEND_API_KEY`, `OWNER_EMAIL`, `NOTIFY_FROM_EMAIL` | opcional, para o aviso de pedido pago |
| `NODE_ENV` | `production` |

## Passo a passo

1. Exportar o banco da loja no Manus (arquivo `.sql`).
2. No Railway: criar MySQL, bucket e o serviço da loja ligado a este repositório e branch.
3. Importar o `.sql` no MySQL do Railway (`mysql ... < dump.sql`).
4. Rodar `node scripts/migrar-imagens.mjs` (conferir) e depois `--aplicar`.
5. Testar no endereço `*.up.railway.app`: vitrine, login, carrinho, painel admin, upload de imagem.
6. Testar um pagamento PIX pequeno (o webhook só chega depois da troca do domínio,
   ou com `PUBLIC_APP_URL` apontando para o endereço do Railway durante o teste).
7. Trocar o domínio para o Railway, conferir e só então desligar a loja no Manus.
