# Essência – Perfumes & Moda

Loja online (e-commerce) de perfumes e roupas.

## Stack
Next.js 16 · React 19 · Tailwind v4 · Drizzle ORM · Neon (Postgres) · Vercel Blob · Mercado Pago · Resend · Zustand

## Rodando localmente
1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha (veja abaixo)
3. `npm run db:migrate` e `npm run db:seed`
4. `npm run db:admin -- seu@email.com` (torna o usuário administrador)
5. `npm run dev` e abra http://localhost:3000

Sem `MERCADOPAGO_ACCESS_TOKEN` / `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY` o checkout usa o **pagamento simulado** (nada é cobrado), ótimo para desenvolver.

## Pagamento (Mercado Pago)
Integração pela **Orders API** (`POST /v1/orders`), a API atual do Mercado Pago (a Payments API `/v1/payments` virou legada).
- **Pix**: gera QR Code e código copia-e-cola; pedido fica `pending` até o pagamento.
- **Cartão**: dados tokenizados no navegador pelo Mercado Pago JS (não passam pelo nosso servidor). Apenas bandeira, 4 últimos dígitos e parcelas ficam salvos no pedido.
- **Boleto**: gera linha digitável e link do PDF, vencimento em 3 dias úteis.
- **Webhook**: cadastrado no painel do Mercado Pago (Integrações → Webhooks → evento **Order (Mercado Pago)**) apontando para `https://SEU-DOMINIO/api/webhooks/mercadopago?secret=...`. Ao receber o aviso, o site reconsulta a order no Mercado Pago (fonte da verdade), confere valor e `external_reference` e atualiza o pedido de forma idempotente.
- **Fallback manual**: no admin, o botão **Consultar pagamento** (detalhe do pedido) sincroniza o status direto com o Mercado Pago — útil se o webhook atrasar ou em testes locais (sem URL pública).
- Em produção (`next start` / Vercel) o pagamento simulado é bloqueado por padrão. Ele só é liberado com `ALLOW_SIMULATED_PAYMENTS=true`.

### Testando com credenciais de teste do Mercado Pago
Use as credenciais de *teste* do painel do MP e os [cartões de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-api/additional-content/your-integrations/test/cards) (ex.: `5031 4332 1540 6351`, CVV `123`, validade futura, CPF `12345678909`). O Pix/boleto de teste é aprovado pelo painel "Seu negócio → Pagamentos" da conta de teste.

## Notificações
Os eventos avisados são: **pedido recebido**, **pagamento aprovado**, **pedido enviado**, **pedido entregue** e **pedido cancelado** (inclui recusa, expiração e estorno do Mercado Pago).
- **Avisos no site (sempre)**: cada evento gera uma notificação na central do cliente (`/conta/notificacoes`), com contador no sino do cabeçalho e no menu da conta.
- **E-mails (Resend)**: o cliente recebe por e-mail conforme a preferência **Atualizações de pedidos** (Meus dados → Notificações). O e-mail de pedido recebido traz as instruções de Pix/boleto quando aplicável. Sem `RESEND_API_KEY` (ou com chave inválida), nada é enviado e o erro aparece no log do servidor.
- **WhatsApp do cliente (Meta Cloud API)**: mesmos eventos, também respeitando a preferência **Atualizações de pedidos**. Usa o template aprovado `atualizacao_pedido` (ou `WHATSAPP_CLIENT_TEMPLATE_NAME`) com três variáveis: `{{1}}` nome, `{{2}}` número do pedido, `{{3}}` mensagem. Só funciona com `WHATSAPP_PROVIDER=meta` e as credenciais da Meta; cada conversa iniciada pela empresa tem custo na Meta.
- **WhatsApp da dona**: novo pedido e pagamento aprovado são enviados para `WHATSAPP_OWNER_PHONE`. Não depende da preferência do cliente.
  - `WHATSAPP_PROVIDER=callmebot`: grátis e simples — a dona envia "I allow callmebot to send me messages" para `+34 644 51 95 23` e coloca a `apiKey` recebida em `CALLMEBOT_API_KEY`.
  - `WHATSAPP_PROVIDER=meta`: WhatsApp Cloud API oficial (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, template aprovado `novo_pedido` com variável `{{1}}`).

## Colocando no ar (Vercel)
1. **Repositório próprio**: crie um repositório seu (o remote atual aponta para o repo original) e suba o código.
2. **Banco (Neon)**: crie um projeto gratuito em neon.tech, copie as connection strings (pooled → `DATABASE_URL`, direta → `DATABASE_URL_UNPOOLED`) e rode `npm run db:migrate` e `npm run db:seed` localmente apontando para ele.
3. **Vercel**: importe o repositório, adicione as variáveis de ambiente abaixo (Production e Preview) e faça o deploy.
4. **Vercel Blob**: no projeto da Vercel, crie um Blob Store e copie o `BLOB_READ_WRITE_TOKEN`.
5. **Mercado Pago**: crie a aplicação, copie Access Token e Public Key para a Vercel. Em **Integrações → Webhooks** do painel, selecione o evento **Order (Mercado Pago)**, cadastre a URL `https://SEU-DOMINIO/api/webhooks/mercadopago?secret=SEGREDO` (Produção e Teste) e defina `MERCADOPAGO_WEBHOOK_SECRET` com o mesmo segredo e `NEXT_PUBLIC_APP_URL` com a URL pública.
6. **Resend**: verifique seu domínio no Resend, crie a API key e defina `EMAIL_FROM` com um remetente do domínio verificado.
7. **WhatsApp**: configure `WHATSAPP_OWNER_PHONE` + `WHATSAPP_PROVIDER` (veja acima).
8. **Admin**: crie sua conta pelo site e rode `npm run db:admin -- seu@email.com` (ou rode localmente apontando para o banco de produção).
9. Faça um pedido de teste com credenciais de teste do MP antes de trocar para as de produção.

### Variáveis de ambiente
| Variável | Obrigatória em produção | Para quê |
| --- | --- | --- |
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED` | sim | Neon (runtime / migrações) |
| `BLOB_READ_WRITE_TOKEN` | sim | upload de imagens no admin |
| `NEXT_PUBLIC_APP_URL` | sim | links dos e-mails e URL do webhook |
| `MERCADOPAGO_ACCESS_TOKEN` | sim | cobranças no Mercado Pago |
| `NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY` | sim | tokenização do cartão no navegador |
| `MERCADOPAGO_WEBHOOK_SECRET` | sim | valida o segredo na URL do webhook |
| `RESEND_API_KEY` / `EMAIL_FROM` | recomendado | e-mails transacionais ao cliente |
| `WHATSAPP_OWNER_PHONE` + provedor | recomendado | avisos de pedidos no WhatsApp da dona |
| `CALLMEBOT_API_KEY` | se `callmebot` | chave do CallMeBot para o WhatsApp da dona |
| `WHATSAPP_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` | se `meta` | WhatsApp Cloud API (dona e cliente) |
| `WHATSAPP_TEMPLATE_NAME` / `WHATSAPP_CLIENT_TEMPLATE_NAME` | não | templates da Meta (padrão `novo_pedido` / `atualizacao_pedido`) |
| `PAYMENT_PROVIDER` | não | força `mercadopago` ou `simulated` |
| `ALLOW_SIMULATED_PAYMENTS` | não | libera pagamento simulado em produção (evite) |

### Sobre Cloudflare
O projeto foi feito para a Vercel (Vercel Blob + Neon serverless). Para rodar no Cloudflare Workers seria preciso trocar o armazenamento de imagens por R2/S3 e usar o adaptador OpenNext, além de validar as partes de Node usadas no build. A Vercel é o caminho sem atrito; o Cloudflare Pages/Workers só compensa se você já tiver motivo forte para usá-lo.

## Estrutura
```
src/
  app/          rotas: loja, /admin, /conta, /favoritos, /checkout, /api
  components/   layout/ (cabeçalho, rodapé, menu mobile) · cart/ · product/
                catalog/ · home/ · account/ · admin/ · auth/ · contact/ · checkout/ · order/ · ui/
  lib/          queries/ (consultas ao banco) · auth/ · validators/
                checkout/ (pagamento, pedidos, client MP) · notifications/
                domain/ (regras e constantes) · hooks/ · storage/ · utils/
  db/           schema do Drizzle, seed e scripts
  store/        estado do carrinho (Zustand)
drizzle/        migrações geradas
```
O alias `@/` aponta para `src/`.
