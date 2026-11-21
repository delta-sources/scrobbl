import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createAuthPreHandler } from "../../client/auth.js";
import type { AppDependencies } from "../../client/app.js";
import { isAppError } from "../../util/errors.js";

const callbackSchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
});

const connectSchema = z.object({
  username: z.string().min(3).max(64).optional(),
});

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function registerSpotifyRoutes(app: FastifyInstance, deps: AppDependencies): void {
  const authenticate = createAuthPreHandler(deps.apiKeyService);

  app.get("/spotify/connect", async (request, reply) => {
    const query = connectSchema.parse(request.query);
    const username = query.username?.trim();

    if (!username) {
      return reply.type("text/html; charset=utf-8").send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect Spotify - Scrobbl</title></head>
<body style="font-family:system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;line-height:1.5">
  <h1>Connect Spotify to Scrobbl</h1>
  <p>Create a Scrobbl user and continue to Spotify authorization.</p>
  <form method="get" action="/spotify/connect">
    <label for="username">Username</label><br>
    <input id="username" name="username" minlength="3" maxlength="64" required style="padding:.5rem;width:100%;max-width:20rem">
    <p><button type="submit" style="padding:.6rem 1rem">Create user &amp; connect Spotify</button></p>
  </form>
</body></html>`);
    }

    try {
      const user = await deps.userService.createUser({ username });
      const apiKey = await deps.apiKeyService.createApiKey(user.id, "Default API key");
      const authorizationUrl = await deps.spotifyService.createAuthorizationUrl(user.id);
      const safeUsername = escapeHtml(user.username);
      const safeApiKey = escapeHtml(apiKey.apiKey);
      const safeAuthUrl = escapeHtml(authorizationUrl);

      reply.type("text/html; charset=utf-8").send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect Spotify - Scrobbl</title></head>
<body style="font-family:system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;line-height:1.5">
  <h1>Scrobbl user created</h1>
  <p>User <strong>${safeUsername}</strong> was created. Save this API key now; it is only shown once.</p>
  <p><label for="apiKey"><strong>API key</strong></label><br>
  <input id="apiKey" readonly value="${safeApiKey}" style="padding:.5rem;width:100%;font-family:monospace"></p>
  <p>Use it as <code>Authorization: Bearer &lt;api-key&gt;</code> for protected Scrobbl API endpoints.</p>
  <p><a href="${safeAuthUrl}" style="display:inline-block;padding:.7rem 1rem;background:#1db954;color:#000;text-decoration:none;border-radius:999px;font-weight:600">Continue to Spotify</a></p>
</body></html>`);
    } catch (error) {
      const message = isAppError(error) ? error.message : "Failed to create user";
      const statusCode = isAppError(error) ? error.statusCode : 500;
      return reply.status(statusCode).type("text/html; charset=utf-8").send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect Spotify - Scrobbl</title></head>
<body style="font-family:system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;line-height:1.5">
  <h1>Could not create user</h1>
  <p>${escapeHtml(message)}</p>
  <p><a href="/spotify/connect">Try again</a></p>
</body></html>`);
    }
  });

  app.get("/auth/spotify", { preHandler: authenticate }, async (request, reply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } });
    }
    const authorizationUrl = await deps.spotifyService.createAuthorizationUrl(user.id);
    return reply.send({ data: { authorizationUrl } });
  });

  app.get("/auth/spotify/callback", async (request, reply) => {
    const query = callbackSchema.parse(request.query);
    const result = await deps.spotifyService.handleCallback(query);
    return reply.send({ data: result });
  });

  app.get("/spotify/me", { preHandler: authenticate }, async (request, reply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } });
    }
    const profile = await deps.spotifyService.getSpotifyProfile(user.id);
    return reply.send({
      data: {
        spotifyUserId: profile.id,
        accountId: profile.accountId,
        displayName: profile.displayName,
      },
    });
  });

  app.get("/spotify/currently-playing", { preHandler: authenticate }, async (request, reply) => {
    const user = request.user;
    if (!user) {
      return reply.status(401).send({ error: { code: "UNAUTHORIZED", message: "Unauthorized" } });
    }
    const currentlyPlaying = await deps.spotifyService.getCurrentlyPlaying(user.id);
    return reply.send({ data: currentlyPlaying });
  });
}
