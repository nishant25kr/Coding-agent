# Agent worker

The worker is an Express service that receives project prompts from the
orchestrator and runs the project's preview in an E2B sandbox. It listens on
port `8080`.

## Requirements

- Bun (the repository uses Bun `1.3.14`)
- Docker, for the local PostgreSQL service
- A configured `DATABASE_URL` and a migrated database
- An E2B API key and a project with an active sandbox

`GEMINI_API_KEY` is also read by the agent module. The Gemini interaction and
tool-execution loop are currently commented out, so prompts are not yet used to
generate or modify project files.

## Setup

Run these commands from the repository root:

```sh
bun install
bun run db:up
bun run db:generate
bun run db:migrate
```

Set the environment variables required by the worker and its dependencies:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection used by the shared Prisma client |
| `E2B_API_KEY` | Credentials for creating or connecting to E2B sandboxes |
| `GEMINI_API_KEY` | Gemini client configuration (generation is currently disabled) |

Start just the worker from the repository root:

```sh
cd agent-runner/worker
bun run index.ts
```

To run the full application stack in development, use `bun run dev` from the
repository root instead.

## API

### `POST /message/push`

Starts a worker agent for a project. If an agent for that project is already
active in this process, the prompt is appended to its in-memory message list.

Request body:

```json
{
  "projectId": "project-id",
  "prompt": "Describe the React interface to build"
}
```

`projectId` must refer to a project in the database. On a new agent, the worker
loads that project's messages and appends `prompt` when provided. Once the
agent loop completes, the response includes the preview URL:

```json
{
  "message": "Agent loop started",
  "url": "https://<sandbox-host>"
}
```

Errors that escape the handler respond with status `409` and an error message.
When an agent is already active, the handler currently appends the prompt
without sending a response.

## Current behavior and limitations

The agent creates a local workspace at
`agent-runner/worker/projects/<projectId>`. At present, its Gemini request and
tool handling are disabled; the loop waits briefly and then attempts to:

1. Connect to the project's active E2B sandbox.
2. Copy the local workspace files to `/home/user/app` in the sandbox. `.env`
   files and common generated directories such as `node_modules` and `dist`
   are excluded.
3. Run `npm i` and start the project with `npm start`.
4. Return the sandbox preview URL for port `3000`.

The workspace is not populated by the disabled generation loop, so this
process does not currently build an app from the submitted prompt. The project
must already have a compatible `package.json` and start script for the preview
steps to succeed.
