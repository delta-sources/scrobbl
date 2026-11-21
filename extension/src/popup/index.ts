import type { ExtensionStatus } from "../shared/types";

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element ${id}`);
  return el;
}

function labelSource(source: string | undefined): string {
  if (source === "youtube_music") return "YouTube Music";
  if (source === "soundcloud") return "SoundCloud";
  return source ?? "—";
}

async function refresh() {
  const status = (await chrome.runtime.sendMessage({ type: "GET_STATUS" })) as ExtensionStatus;
  const conn = $("conn");
  conn.textContent = status.connected ? "Connected" : (status.hasApiKey ? "Key saved" : "Disconnected");
  conn.className = `badge ${status.connected ? "ok" : ""}`;
  $("track").textContent = status.currentTrack?.title ?? "Nothing playing";
  $("artist").textContent = status.currentTrack?.artist ?? "Start music on YouTube Music or SoundCloud";
  $("source").textContent = labelSource(status.currentTrack?.source);
  $("state").textContent = status.scrobbleState;
  $("error").textContent = status.lastError ?? "None";
}

$("refresh").addEventListener("click", () => { void refresh(); });
$("open-options").addEventListener("click", () => { void chrome.runtime.openOptionsPage(); });

void refresh();
