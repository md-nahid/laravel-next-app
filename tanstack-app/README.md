# TanStack Start chat frontend

This frontend uses TanStack Start and connects directly to the Laravel API in
[`../example-app`](../example-app). It supports Fortify registration/login,
Sanctum cookie sessions, user lookup, private one-to-one chat, message history,
blocking, conversation deletion, and Laravel Reverb updates.

## Run locally

Start Laravel, PostgreSQL, the queue worker, and Reverb from `example-app/`:

```bash
docker compose up -d
```

The app uses `http://localhost:3000`, the same port as `chat-app`; run one
frontend dev server at a time. Vite is configured to fail instead of silently
switching to another port if 3000 is occupied. Laravel's default CORS and
Sanctum settings already allow this origin. `SESSION_DOMAIN=localhost` keeps
local cookies shared between the frontend and API.

Install and configure the frontend:

```bash
cd tanstack-app
bun install
cp .env.example .env.local
bun run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and
start a conversation. Laravel's default API origin and Reverb settings are in
`.env.example`; change them if your backend uses different ports or hosts.

## Environment

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000` | Laravel origin, without `/api` |
| `VITE_REVERB_APP_KEY` | `local` | Public Reverb app key |
| `VITE_REVERB_HOST` | `localhost` | Browser-visible Reverb host |
| `VITE_REVERB_PORT` | `8080` | Browser-visible Reverb port |
| `VITE_REVERB_SCHEME` | `http` | `http` locally, `https` in production |

The browser sends Laravel session cookies with API requests and refreshes the
Sanctum CSRF cookie before each state-changing request. Configure CORS,
`SANCTUM_STATEFUL_DOMAINS`, and secure cookie settings for your deployed
frontend and API origins.

## Checks

```bash
bun run typecheck
bun run lint
bun run build
```
