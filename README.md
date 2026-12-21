# Coding Agent

A monorepo for an AI-assisted React app builder. It contains a React web
frontend, an Express API, an agent orchestrator and worker, and a shared Prisma
database package.

> **Development status:** The Gemini request and tool-execution loop in the
> worker is currently disabled. As a result, prompts are not yet used to
> generate or edit an app. See the [worker README](agent-runner/worker/README.md)
> for its current behavior and limitations.

## Repository layout

| Path | Description |
| --- | --- |
| `frontend/` | React and TypeScript app, built with Vite and Tailwind CSS |
| `backend/` | Express API and application routes |
| `agent-runner/orchestrator/` | Routes project messages to worker nodes |
| `agent-runner/worker/` | Receives project messages and starts app previews in E2B |
| `packages/database/` | Shared Prisma schema and database client |

The intended request flow is **frontend → backend → orchestrator → worker →
E2B sandbox**. The local development launcher starts the frontend, backend,
orchestrator, worker, and PostgreSQL service.

## Requirements

- [Bun](https://bun.sh/) `1.3.14`
- Docker with Docker Compose
- An E2B API key to create sandboxes and run previews

## Getting started

From the repository root:

1. Install workspace dependencies:

   ```sh
   bun install
   ```

2. Configure environment variables. Copy the example file and add your E2B
   credentials:

   ```sh
   cp .env.example .env
   ```

   Set `E2B_API_KEY` in `.env`. The example file provides local PostgreSQL
   connection settings for `DATABASE_URL`.

3. Start PostgreSQL and initialize the Prisma client and schema:

   ```sh
   bun run db:up
   bun run db:generate
   bun run db:migrate
   ```

4. Start the development services:

   ```sh
   bun run dev
   ```

The frontend is served by Vite (normally at `http://localhost:5173`), the
backend listens on port `3000`, the orchestrator on `3001`, and the worker on
`8080`. The orchestrator currently routes workers to the hard-coded address
`192.168.1.2:8080`; local requests that go through the orchestrator require a
worker reachable at that address.

## Environment variables

| Variable | Used by | Description |
| --- | --- | --- |
| `DATABASE_URL` | Database, backend, orchestrator, worker | PostgreSQL connection string |
| `E2B_API_KEY` | Backend / E2B | Required when creating a sandbox |
| `E2B_TEMPLATE_ID` | Backend | E2B template ID; defaults to `my-template1-dev` |
| `ORCHESTRATOR_URL` | Backend | Orchestrator base URL; defaults to `http://localhost:3001` |
| `VITE_API_URL` | Frontend | Backend API base URL; defaults to `http://localhost:3000/api/v1` |
| `VITE_GOOGLE_CLIENT_ID` | Frontend | Google OAuth client ID for the frontend |
| `GEMINI_API_KEY` | Worker | Gemini client configuration; generation is currently disabled |

Do not commit `.env` or other credentials. `.env.example` is safe to use as a
starting point for local configuration.

## Useful commands

Run from the repository root:

| Command | Description |
| --- | --- |
| `bun run dev` | Start the local application stack |
| `bun run db:up` | Start the PostgreSQL Docker service |
| `bun run db:down` | Stop the database service |
| `bun run db:generate` | Generate the Prisma client |
| `bun run db:migrate` | Apply development database migrations |
| `bun run db:studio` | Open Prisma Studio |

Frontend checks can be run separately:

```sh
cd frontend
bun run lint
bun run build
```

For worker-specific setup and endpoint details, see
[agent-runner/worker/README.md](agent-runner/worker/README.md).