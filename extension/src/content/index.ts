import { getAdapter } from "../adapters";
import type { ContentMessage } from "../shared/types";

const adapter = getAdapter(location.href);

let lastKey = "";
let timer: number | undefined;

function send(msg: ContentMessage) {
  void chrome.runtime.sendMessage(msg).catch(() => undefined);
}

function tick() {
  if (!adapter) return;
  const state = adapter.getPlaybackState();
  if (!state?.metadata?.title || !state.metadata.artist) {
    if (lastKey) {
      lastKey = "";
      send({ type: "PLAYBACK_CLEARED" });
    }
    return;
  }
  const key = `${state.metadata.source}|${state.metadata.title}|${state.metadata.artist}|${state.isPlaying}|${Math.floor(state.progressMs / 5000)}`;
  if (key !== lastKey) {
    lastKey = key;
    send({ type: "PLAYBACK_UPDATE", payload: state });
  }
}

if (adapter) {
  tick();
  timer = window.setInterval(tick, 2000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  window.addEventListener("beforeunload", () => { if (timer) window.clearInterval(timer); });
}
