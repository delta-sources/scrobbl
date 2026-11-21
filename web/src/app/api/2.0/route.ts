import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { apiRequestLogs } from "@/server/db/schema";
import { ApiCompatError } from "@/server/dev-api/errors";
import { parseApiParams } from "@/server/dev-api/params";
import { apiErrorResponse, apiResponse } from "@/server/dev-api/response";
import { authGetMobileSession, authGetSession, authGetToken } from "@/server/dev-api/methods/auth";
import { trackGetInfo, trackLove, trackScrobble, trackSearch, trackUnlove, trackUpdateNowPlaying } from "@/server/dev-api/methods/track";
import { userGetInfo, userGetLovedTracks, userGetRecentTracks, userGetTopAlbums, userGetTopArtists, userGetTopTracks } from "@/server/dev-api/methods/user";
import { artistGetInfo, artistSearch } from "@/server/dev-api/methods/artist";
import { albumGetInfo, albumSearch } from "@/server/dev-api/methods/album";
import { chartGetTopArtists, chartGetTopTracks } from "@/server/dev-api/methods/chart";

type Handler = (params: Record<string, string>) => Promise<Record<string, unknown>>;

const METHODS: Record<string, { handler: Handler; http?: "GET" | "POST" | "ANY" }> = {
  "auth.gettoken": { handler: authGetToken, http: "GET" },
  "auth.getsession": { handler: authGetSession, http: "GET" },
  "auth.getmobilesession": { handler: authGetMobileSession, http: "POST" },
  "track.updatenowplaying": { handler: trackUpdateNowPlaying, http: "POST" },
  "track.scrobble": { handler: trackScrobble, http: "POST" },
  "track.love": { handler: trackLove, http: "POST" },
  "track.unlove": { handler: trackUnlove, http: "POST" },
  "track.getinfo": { handler: trackGetInfo, http: "GET" },
  "track.search": { handler: trackSearch, http: "GET" },
  "user.getinfo": { handler: userGetInfo, http: "GET" },
  "user.getrecenttracks": { handler: userGetRecentTracks, http: "GET" },
  "user.gettoptracks": { handler: userGetTopTracks, http: "GET" },
  "user.gettopartists": { handler: userGetTopArtists, http: "GET" },
  "user.gettopalbums": { handler: userGetTopAlbums, http: "GET" },
  "user.getlovedtracks": { handler: userGetLovedTracks, http: "GET" },
  "artist.getinfo": { handler: artistGetInfo, http: "GET" },
  "artist.search": { handler: artistSearch, http: "GET" },
  "album.getinfo": { handler: albumGetInfo, http: "GET" },
  "album.search": { handler: albumSearch, http: "GET" },
  "chart.gettoptracks": { handler: chartGetTopTracks, http: "GET" },
  "chart.gettopartists": { handler: chartGetTopArtists, http: "GET" },
};

async function handle(request: Request): Promise<NextResponse> {
  const start = Date.now();
  const params = await parseApiParams(request);
  const format = params["format"] ?? "json";
  const methodName = (params["method"] ?? "").toLowerCase();

  let status = 200;
  let errorCode: number | null = null;

  try {
    if (!methodName) throw new ApiCompatError(6, "Invalid parameters - Your request is missing a required parameter: method");
    const entry = METHODS[methodName];
    if (!entry) {
      const pkg = methodName.split(".")[0];
      const knownPkgs = new Set(["auth", "track", "user", "artist", "album", "chart"]);
      throw new ApiCompatError(knownPkgs.has(pkg) ? 3 : 2);
    }
    const result = await entry.handler(params);
    const response = apiResponse(result, format);
    status = response.status;
    void db.insert(apiRequestLogs).values({
      apiKey: params["api_key"] ?? null,
      method: methodName,
      status,
      errorCode: null,
      durationMs: Date.now() - start,
    }).catch(() => undefined);
    return response;
  } catch (error) {
    const response = apiErrorResponse(error, format);
    status = response.status;
    if (error instanceof ApiCompatError) errorCode = error.code;
    void db.insert(apiRequestLogs).values({
      apiKey: params["api_key"] ?? null,
      method: methodName || null,
      status,
      errorCode,
      durationMs: Date.now() - start,
    }).catch(() => undefined);
    return response;
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
