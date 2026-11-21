"use server";

import { z } from "zod";
import { getCurrentUser } from "../auth/session";
import { getEnv } from "../env";

const schema = z.object({
  method: z.enum(["GET", "POST", "PATCH", "PUT", "DELETE"]),
  path: z.string().min(1).max(2048),
  headers: z.string(),
  body: z.string(),
  apiKey: z.string().optional(),
});

export interface PlaygroundResult {
  ok: boolean;
  status?: number;
  durationMs?: number;
  body?: string;
  error?: string;
}

export async function sendPlaygroundRequest(_: PlaygroundResult, formData: FormData): Promise<PlaygroundResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = schema.safeParse({
    method: formData.get("method"),
    path: formData.get("path"),
    headers: formData.get("headers") ?? "",
    body: formData.get("body") ?? "",
    apiKey: formData.get("apiKey") ?? "",
  });
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const env = getEnv();
  let url: URL;
  try {
    const raw = parsed.data.path.startsWith("http") ? parsed.data.path : `${env.API_BASE_URL}${parsed.data.path.startsWith("/") ? "" : "/"}${parsed.data.path}`;
    url = new URL(raw);
    const base = new URL(env.API_BASE_URL);
    if (url.origin !== base.origin) {
      return { ok: false, error: "Only requests to the configured API base URL are allowed" };
    }
  } catch {
    return { ok: false, error: "Invalid URL" };
  }

  let customHeaders: Record<string, string> = {};
  if (parsed.data.headers.trim()) {
    try {
      const json = JSON.parse(parsed.data.headers) as unknown;
      if (!json || typeof json !== "object" || Array.isArray(json)) {
        return { ok: false, error: "Headers must be a JSON object" };
      }
      for (const [k, v] of Object.entries(json)) {
        if (typeof v === "string") customHeaders[k] = v;
      }
    } catch {
      return { ok: false, error: "Headers must be valid JSON" };
    }
  }

  const headers: Record<string, string> = { ...customHeaders };
  if (parsed.data.apiKey?.trim()) {
    headers["Authorization"] = `Bearer ${parsed.data.apiKey.trim()}`;
  }
  let body: string | undefined;
  if (["POST", "PATCH", "PUT", "DELETE"].includes(parsed.data.method) && parsed.data.body.trim()) {
    body = parsed.data.body;
    if (!headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json";
    }
  }

  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: parsed.data.method,
      headers,
      body,
      cache: "no-store",
    });
    const durationMs = Date.now() - start;
    const text = await res.text();
    let formatted = text;
    try {
      formatted = JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      // keep raw text
    }
    return { ok: true, status: res.status, durationMs, body: formatted };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Request failed", durationMs: Date.now() - start };
  }
}
