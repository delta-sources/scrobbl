# Scrobbl Discord bot

Slash commands that call the Scrobbl Last.fm-compatible API and post branded embeds with **View Profile** and **Try Scrobbl** link buttons.

## Commands

| Command | Description |
|---|---|
| `/now-playing user:` | Current track, or last played if nothing is live |
| `/top-tracks user: [period]` | Top tracks (default last 7 days) |
| `/profile user:` | Playcount + last/now playing |

## Setup

1. [Discord Developer Portal](https://discord.com/developers/applications) → New Application → Bot → copy **token** and **application ID** (client ID).
2. OAuth2 → URL Generator: scopes `bot` + `applications.commands`, permission **Send Messages** → invite the bot.
3. Scrobbl dashboard → **Developer** → create an app → copy the **API key**.
4. Configure env:

```sh
cp .env.example .env
# DISCORD_TOKEN, DISCORD_CLIENT_ID, SCROBBL_WEB_URL, SCROBBL_API_URL, SCROBBL_API_KEY
```

5. Install and register commands:

```sh
npm install
npm run register
npm run dev
```

`SCROBBL_API_URL` should point at the host that serves `/api/2.0` (backend or the web app’s proxy). `SCROBBL_WEB_URL` is used for profile links (`/u/{username}`).
