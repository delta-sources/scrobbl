import type { ExtensionStatus, ScrobbleSettings } from "./types";

const SETTINGS_KEY = "scrobbl_settings";
const STATUS_KEY = "scrobbl_status";

export const DEFAULT_SETTINGS: ScrobbleSettings = {
  apiBaseUrl: "http://localhost:3005",
  apiKey: "",
};

export const DEFAULT_STATUS: ExtensionStatus = {
  connected: false,
  apiBaseUrl: DEFAULT_SETTINGS.apiBaseUrl,
  hasApiKey: false,
  currentTrack: null,
  isPlaying: false,
  progressMs: 0,
  scrobbleState: "idle",
};

export async function getSettings(): Promise<ScrobbleSettings> {
  const res = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(res[SETTINGS_KEY] as Partial<ScrobbleSettings> | undefined) };
}

export async function saveSettings(settings: ScrobbleSettings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

export async function clearSettings(): Promise<void> {
  await chrome.storage.local.remove(SETTINGS_KEY);
}

export async function getStatus(): Promise<ExtensionStatus> {
  const res = await chrome.storage.local.get(STATUS_KEY);
  return { ...DEFAULT_STATUS, ...(res[STATUS_KEY] as Partial<ExtensionStatus> | undefined) };
}

export async function setStatus(patch: Partial<ExtensionStatus>): Promise<ExtensionStatus> {
  const current = await getStatus();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ [STATUS_KEY]: next });
  return next;
}
