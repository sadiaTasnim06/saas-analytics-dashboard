# SaaS Analytics Dashboard

This folder is the entire application. It does not depend on any other project in the parent repository.

## Scripts

```bash
npm run dev
npm run build
npm run lint
```

`npm run dev` starts the app at http://localhost:3000.

## Database

Postgres runs in Docker. The seed writes the same fictional Northstar history every time.

```bash
cp .env.example .env
npm run db:up
npm run db:migrate
npm run db:seed
```

Demo accounts, for when sign-in is added:

- `admin@northstar.dev`
- `analyst@northstar.dev`
- password: `northstar-demo`
