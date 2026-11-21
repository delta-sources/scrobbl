import { isQualified, trackKey } from "../shared/scrobble";
import { clearSettings, DEFAULT_SETTINGS, getSettings, getStatus, saveSettings, setStatus } from "../shared/storage";
import type { ContentMessage, PlaybackState, RuntimeMessage, ScrobbleSettings } from "../shared/types";

interface Tracker {
  key: string;
  source: string;
  title: string;
  artist: string;
  album: string;
  albumArtist?: string;
  durationMs: number;
  artworkUrl?: string | null;
  trackUrl?: string;
  providerTrackId?: string;
  startedAt: number;
  listenedMs: number;
  lastProgressMs: number;
  lastSeenAt: number;
  isPlaying: boolean;
  qualified: boolean;
  submitted: boolean;
}

let tracker: Tracker | null = null;

async function loadTracker(): Promise<void> {
  const res = await chrome.storage.session.get("tracker");
  tracker = (res["tracker"] as Tracker | undefined) ?? null;
}

async function persistTracker(): Promise<void> {
  if (tracker) await chrome.storage.session.set({ tracker });
  else await chrome.storage.session.remove("tracker");
}

async function submitScrobble(t: Tracker, settings: ScrobbleSettings): Promise<void> {
  const url = new URL("/scrobbles", settings.apiBaseUrl).toString();
  const body = {
    source: t.source,
    provider: t.source,
    track: {
      name: t.title,
      artists: [t.artist],
      albumName: t.album || t.title,
      albumArtist: t.albumArtist ?? t.artist,
      durationMs: t.durationMs,
      artworkUrl: t.artworkUrl ?? null,
      ...(t.providerTrackId ? { providerTrackId: t.providerTrackId } : {}),
    },
    playedAt: new Date(t.startedAt).toISOString(),
    listenedMs: Math.floor(t.listenedMs),
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${settings.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Scrobble failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

async function handlePlayback(state: PlaybackState): Promise<void> {
  await loadTracker();
  const settings = await getSettings();
  const meta = state.metadata;
  if (!meta || !meta.title || !meta.artist || !meta.durationMs) {
    await setStatus({ currentTrack: null, isPlaying: false, scrobbleState: "idle" });
    return;
  }

  const key = trackKey(meta.source, meta.title, meta.artist);
  const now = Date.now();

  if (!tracker || tracker.key !== key) {
    tracker = {
      key,
      source: meta.source,
      title: meta.title,
      artist: meta.artist,
      album: meta.album || meta.title,
      albumArtist: meta.albumArtist ?? meta.artist,
      durationMs: meta.durationMs,
      artworkUrl: meta.artworkUrl ?? null,
      trackUrl: meta.trackUrl,
      providerTrackId: meta.providerTrackId,
      startedAt: now - Math.max(0, state.progressMs),
      listenedMs: 0,
      lastProgressMs: state.progressMs,
      lastSeenAt: now,
      isPlaying: state.isPlaying,
      qualified: false,
      submitted: false,
    };
  } else {
    const delta = state.progressMs - tracker.lastProgressMs;
    if (tracker.isPlaying && delta > 0 && delta <= 30000) {
      tracker.listenedMs += delta;
    } else if (delta < -10000) {
      // seek/restart: reset accumulation window but keep track identity
      tracker.listenedMs = 0;
      tracker.startedAt = now - Math.max(0, state.progressMs);
      tracker.qualified = false;
      tracker.submitted = false;
    }
    tracker.lastProgressMs = state.progressMs;
    tracker.lastSeenAt = now;
    tracker.isPlaying = state.isPlaying;
    tracker.artworkUrl = meta.artworkUrl ?? tracker.artworkUrl ?? null;
  }

  let scrobbleState: "idle" | "tracking" | "qualified" | "submitted" | "error" = tracker.submitted ? "submitted" : "tracking";
  let lastError: string | undefined;
  let justSubmitted = false;

  if (!tracker.submitted && isQualified(tracker.durationMs, tracker.listenedMs)) {
    tracker.qualified = true;
    scrobbleState = "qualified";
    if (settings.apiKey && settings.apiBaseUrl) {
      try {
        await submitScrobble(tracker, settings);
        tracker.submitted = true;
        scrobbleState = "submitted";
        justSubmitted = true;
      } catch (error) {
        scrobbleState = "error";
        lastError = error instanceof Error ? error.message : String(error);
      }
    } else {
      scrobbleState = "error";
      lastError = "Add your Scrobbl API key in extension settings to submit scrobbles.";
    }
  }

  await persistTracker();
  const statusPatch: Partial<ExtensionStatus> = {
    hasApiKey: Boolean(settings.apiKey),
    apiBaseUrl: settings.apiBaseUrl || DEFAULT_SETTINGS.apiBaseUrl,
    currentTrack: meta,
    isPlaying: state.isPlaying,
    progressMs: state.progressMs,
    scrobbleState,
    lastError,
  };
  if (justSubmitted) statusPatch.lastScrobbledAt = new Date().toISOString();
  await setStatus(statusPatch);
}

async function testConnection(): Promise<{ ok: boolean; message: string }> {
  const settings = await getSettings();
  if (!settings.apiKey || !settings.apiBaseUrl) return { ok: false, message: "Missing API base URL or API key" };
  try {
    const res = await fetch(new URL("/health", settings.apiBaseUrl).toString());
    if (!res.ok) throw new Error(`Health check failed (${res.status})`);
    const scrobbleRes = await fetch(new URL("/scrobbles?limit=1", settings.apiBaseUrl).toString(), {
      headers: { Authorization: `Bearer ${settings.apiKey}` },
    });
    if (!scrobbleRes.ok) {
      const text = await scrobbleRes.text();
      throw new Error(`API key check failed (${scrobbleRes.status}): ${text.slice(0, 120)}`);
    }
    await setStatus({ connected: true, hasApiKey: true, apiBaseUrl: settings.apiBaseUrl, lastError: undefined });
    return { ok: true, message: "Connected to Scrobbl API" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setStatus({ connected: false, lastError: message });
    return { ok: false, message };
  }
}

chrome.runtime.onMessage.addListener((msg: ContentMessage | RuntimeMessage, _sender, sendResponse) => {
  void (async () => {
    if (msg.type === "PLAYBACK_UPDATE") {
      await handlePlayback(msg.payload);
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "PLAYBACK_CLEARED") {
      await setStatus({ currentTrack: null, isPlaying: false, scrobbleState: "idle" });
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "GET_STATUS") {
      sendResponse(await getStatus());
      return;
    }
    if (msg.type === "SAVE_SETTINGS") {
      await saveSettings(msg.payload);
      await setStatus({ hasApiKey: Boolean(msg.payload.apiKey), apiBaseUrl: msg.payload.apiBaseUrl, connected: false });
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "CLEAR_SETTINGS") {
      await clearSettings();
      tracker = null;
      await persistTracker();
      await setStatus({ connected: false, hasApiKey: false, currentTrack: null, isPlaying: false, scrobbleState: "idle", lastError: undefined });
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "TEST_CONNECTION") {
      sendResponse(await testConnection());
      return;
    }
    sendResponse({ ok: false });
  })();
  return true;
});

chrome.runtime.onInstalled.addListener(() => {
  void setStatus({ scrobbleState: "idle" });
});
