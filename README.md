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
- `src/app`: rotas (loja, `/admin`, `/conta`, `/api`)
- `components`: componentes de interface, por área
- `lib`: consultas, validações, autenticação e utilitários
- `db`: schema do Drizzle, seed e scripts
- `store`: estado do carrinho
