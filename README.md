# Scrobbl

A self-hostable, backend-only music listening tracker inspired by Last.fm. Phase 1 implements Spotify OAuth, currently playing polling, scrobble qualification, and PostgreSQL persistence.

## Stack

- TypeScript (strict) on Node.js
- PostgreSQL + Drizzle ORM
- Fastify
- Zod
- Vitest

## Setup

1. Install dependencies:

```sh
npm install
```

2. Create a PostgreSQL database and configure environment variables:

```sh
cp .env.example .env
```

Required variables:

- `DATABASE_URL`
- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REDIRECT_URI`
- `TOKEN_ENCRYPTION_KEY` (base64-encoded 32-byte key)
- `PORT`
- `LOG_LEVEL`

Generate an encryption key:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

3. Run migrations:

```sh
npm run db:migrate
```

4. Start the server:

```sh
npm run dev
```

## API

- `GET /health` - public health check.
- `POST /users` - Phase 1 bootstrap endpoint; creates a Scrobbl user and returns a one-time API key. The API key is not configured by environment variable; it is generated per user and only the hash is stored.
- `GET /spotify/connect` - browser convenience flow; shows a form, creates a new Scrobbl user, displays the one-time API key, and links to Spotify authorization. Public endpoint intended for self-hosted bootstrap.
- `GET /auth/spotify` - protected; requires Scrobbl API key. Returns a Spotify authorization URL with a cryptographic `state` tied to the authenticated user.
- `GET /auth/spotify/callback` - public Spotify redirect target; does **not** use Scrobbl API key auth because it is called by Spotify. Security is enforced by one-time, expiring, user-bound OAuth `state` validation.
- `GET /spotify/me` - protected; returns connected Spotify profile identity.
- `GET /spotify/currently-playing` - protected; returns current playback snapshot.
- `GET /scrobbles` - protected; returns scrobble history (`limit`, `before`).

## Authentication

- Protected Scrobbl endpoints require `Authorization: Bearer <api-key>`.
- Obtain an API key by creating a user:

```sh
curl -X POST http://localhost:3000/users \
  -H 'content-type: application/json' \
  -d '{"username":"alice"}'
```

- Use the returned `data.apiKey` as the Bearer token for protected endpoints:

```sh
curl http://localhost:3000/auth/spotify \
  -H 'Authorization: Bearer <api-key>'
```

- `/health` remains public.
- `/auth/spotify/callback` remains public for Spotify redirects, but is protected by secure OAuth `state` validation and rejects missing/invalid/expired/reused state.

## Testing

```sh
npm run typecheck
npm run lint
npm run test:unit
DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/scrobbl_test npm run test:integration
```

## Spotify limitations

- Spotify Development Mode apps require a Premium owner and are limited to 5 authorized users.
- Refresh tokens have a 6-month lifetime in development mode; expired/revoked tokens require reauthorization.
- Currently playing data is polling-based; short plays, seeks, offline listens, and exact transitions can be missed.
- A 204/null/episode/ad response is treated as unavailable track playback, not permanent stop.
- Scrobble qualification uses Last.fm reference rules (track longer than 30s; listened for at least half duration or 4 minutes, whichever is earlier). Listened time is estimated from polling progress deltas.
