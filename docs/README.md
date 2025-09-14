# Base Backend Template (Hono + Bun)

A minimal, production-ready backend starter with great DX. Consolidated documentation.

## Overview

- Runtime: Bun
- Framework: Hono
- Language: TypeScript
- Goals: fast start, clear conventions, easy deployment, extensible domains

## Getting Started

### Prerequisites
- Install Bun (see `https://bun.sh`)

### Install & Run
```
bun install
bun run --hot src/index.ts
```
Open `http://localhost:3000`.

## Architecture

```
src/
  index.ts        # App entry (Hono instance)
```
- Minimal core, easy to extend
- Stateless HTTP handlers
- Add domains under `src/` (e.g., `src/domains/users`)
- Use middleware for cross-cutting concerns (auth, logging)

## API Conventions

- Versioning: prefix APIs with `/api/v1`
- Success response:
```
{
  "success": true,
  "data": {}
}
```
- Error response:
```
{
  "success": false,
  "error": { "code": "STRING_CODE", "message": "Human readable message", "details": {} }
}
```
- Pagination: `?page=1&limit=20` with response meta `{ page, limit, total, totalPages }`

## Authentication 

- Lucia for session-based auth
- OAuth providers (Google, GitHub) via Lucia adapters
- API keys for programmatic access
- Add `src/middleware/auth.ts` to protect routes and attach `user` to context

## Database & Migrations

- Recommended: Drizzle ORM + PostgreSQL
- Suggested layout:
```
src/config/database.ts
src/shared/database/
```
- Migrations: `drizzle-kit` with artifacts in `/drizzle`
- Seeding: `src/scripts/seed.ts`

## Development & Deployment

- Local dev:
```
bun install
bun run --hot src/index.ts
```
- Env vars: add `.env` and load via your preferred loader
- Lint/testing: add ESLint/Vitest as needed
- Deploy: Vercel (Hono + Bun) or Docker (Bun base image)

## Roadmap

- Database layer with Drizzle + Postgres
- Auth service, middleware and session management
- Standard error handler and structured logging
- File uploads (S3) and signed URLs
- Health checks and `/api/v1` scaffold
- Background jobs and queues (Redis/BullMQ)
- Webhooks and notifications module
- OpenAPI generation and SDK publishing
