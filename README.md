# DeskOps Starter

Base inicial para um sistema de Help Desk / Service Desk focado em TI, Infraestrutura e DevOps.

## Stack

- Backend: NestJS + Prisma
- Frontend: React + Vite + TypeScript
- Banco: PostgreSQL
- Deploy local: Docker Compose

## Como subir com Docker

```bash
docker compose up --build
```

Depois rode o seed para criar dados iniciais:

```bash
docker compose exec backend npx prisma db seed
```

Acesse:

- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Healthcheck: http://localhost:3001/health

## Login inicial

```text
E-mail: admin@deskops.local
Senha: admin123
```

## Endpoints principais

```text
POST /auth/login
GET  /users
POST /users
GET  /tickets
POST /tickets
GET  /tickets/:id
PATCH /tickets/:id/status
POST /tickets/:id/comments
GET  /dashboard/summary
```

## Desenvolvimento local sem Docker

### Banco

Suba um PostgreSQL local ou use o serviço do Docker:

```bash
docker compose up postgres
```

### Backend

```bash
cd backend
cp ../.env.example .env
npm install
npx prisma db push
npm run seed
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
