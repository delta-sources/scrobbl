import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { oauthStates } from "@/server/db/schema";
import { getEnv } from "@/server/env";

const STATE_TTL_MS = 10 * 60 * 1000;
const SCOPES = ["user-read-currently-playing", "user-read-private"];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/signin", getEnv().APP_URL));
  }

  const env = getEnv();
  const state = randomBytes(32).toString("base64url");
  await db.insert(oauthStates).values({
    state,
    userId: user.id,
    expiresAt: new Date(Date.now() + STATE_TTL_MS),
  });

  const params = new URLSearchParams({
    response_type: "code",
    client_id: env.SPOTIFY_CLIENT_ID,
    redirect_uri: env.SPOTIFY_REDIRECT_URI,
    state,
    scope: SCOPES.join(" "),
  });

  return NextResponse.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
}
