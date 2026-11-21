import { createHash } from "node:crypto";

export function buildApiSignature(params: Record<string, string>, sharedSecret: string): string {
  const keys = Object.keys(params)
    .filter((k) => k !== "format" && k !== "callback" && k !== "api_sig")
    .sort();
  let base = "";
  for (const key of keys) {
    base += key + (params[key] ?? "");
  }
  base += sharedSecret;
  return createHash("md5").update(base, "utf8").digest("hex");
}

export function verifyApiSignature(params: Record<string, string>, sharedSecret: string): boolean {
  const sig = params["api_sig"];
  if (!sig) return false;
  return buildApiSignature(params, sharedSecret) === sig.toLowerCase();
}
