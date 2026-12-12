# Essência – Perfumes & Moda

Loja online (e-commerce) de perfumes e roupas.

## Stack
Next.js 16 · React 19 · Tailwind v4 · Drizzle ORM · Neon (Postgres) · Vercel Blob · Zustand

## Rodando localmente
1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha
3. `npm run db:migrate` e `npm run db:seed`
4. `npm run db:admin -- seu@email.com` (torna o usuário administrador)
5. `npm run dev` e abra http://localhost:3000

## Estrutura
```
src/
  app/          rotas: loja, /admin, /conta, /favoritos, /api
  components/   layout/ (cabeçalho, rodapé, menu mobile) · cart/ · product/
                catalog/ · home/ · account/ · admin/ · auth/ · contact/ · ui/
  lib/          queries/ (consultas ao banco) · auth/ · validators/
                domain/ (regras e constantes) · hooks/ · storage/ · utils/
  db/           schema do Drizzle, seed e scripts
  store/        estado do carrinho (Zustand)
drizzle/        migrações geradas
```
O alias `@/` aponta para `src/`.
