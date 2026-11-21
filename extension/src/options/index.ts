import type { ExtensionStatus, ScrobbleSettings } from "../shared/types";
import { DEFAULT_SETTINGS, getSettings } from "../shared/storage";

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing ${id}`);
  return el;
}

function msg(text: string, kind: "ok" | "err" | "" = "") {
  const el = $("msg");
  el.textContent = text;
  el.className = `msg ${kind}`;
}

async function load() {
  const settings = await getSettings();
  ($("apiBaseUrl") as HTMLInputElement).value = settings.apiBaseUrl || DEFAULT_SETTINGS.apiBaseUrl;
  ($("apiKey") as HTMLInputElement).value = settings.apiKey;
  const status = (await chrome.runtime.sendMessage({ type: "GET_STATUS" })) as ExtensionStatus;
  msg(status.connected ? "Connected" : (status.hasApiKey ? "API key saved (not tested)" : "Not connected"), status.connected ? "ok" : "");
}

$("save").addEventListener("click", () => {
  void (async () => {
    const payload: ScrobbleSettings = {
      apiBaseUrl: ($("apiBaseUrl") as HTMLInputElement).value.trim().replace(/\/$/, "") || DEFAULT_SETTINGS.apiBaseUrl,
      apiKey: ($("apiKey") as HTMLInputElement).value.trim(),
    };
    await chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", payload });
    msg("Settings saved", "ok");
  })();
});

$("test").addEventListener("click", () => {
  void (async () => {
    msg("Testing connection...");
    const res = await chrome.runtime.sendMessage({ type: "TEST_CONNECTION" }) as { ok: boolean; message: string };
    msg(res.message, res.ok ? "ok" : "err");
  })();
});

$("clear").addEventListener("click", () => {
  void (async () => {
    await chrome.runtime.sendMessage({ type: "CLEAR_SETTINGS" });
    ($("apiKey") as HTMLInputElement).value = "";
    msg("Disconnected and API key removed", "ok");
  })();
});

void load();
