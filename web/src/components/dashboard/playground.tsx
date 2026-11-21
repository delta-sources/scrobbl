"use client";

import { useActionState, useState } from "react";
import { Check, Copy, Play } from "reicon-react";
import { sendPlaygroundRequest, type PlaygroundResult } from "@/server/actions/playground";

interface KeyRef { id: string; name: string; keyPrefix: string; revokedAt: string | null }

const ENDPOINTS = [
  { label: "GET /health", method: "GET", path: "/health", body: "" },
  { label: "GET /auth/spotify", method: "GET", path: "/auth/spotify", body: "" },
  { label: "GET /spotify/me", method: "GET", path: "/spotify/me", body: "" },
  { label: "GET /spotify/currently-playing", method: "GET", path: "/spotify/currently-playing", body: "" },
  { label: "GET /scrobbles", method: "GET", path: "/scrobbles?limit=20", body: "" },
] as const;

const initial: PlaygroundResult = { ok: false };

export function Playground({ apiKeys }: { apiKeys: KeyRef[] }) {
  const [result, action, pending] = useActionState(sendPlaygroundRequest, initial);
  const [endpoint, setEndpoint] = useState<string>(ENDPOINTS[0].label);
  const [method, setMethod] = useState<string>(ENDPOINTS[0].method);
  const [path, setPath] = useState<string>(ENDPOINTS[0].path);
  const [headers, setHeaders] = useState<string>("{}");
  const [body, setBody] = useState<string>("");
  const [apiKey, setApiKey] = useState<string>("");
  const [copied, setCopied] = useState(false);

  function applyEndpoint(value: string) {
    setEndpoint(value);
    const ep = ENDPOINTS.find((e) => e.label === value);
    if (!ep) return;
    setMethod(ep.method);
    setPath(ep.path);
    setBody(ep.body);
  }

  async function copyResponse() {
    if (!result.body) return;
    try {
      await navigator.clipboard.writeText(result.body);
    } catch {
      const el = document.createElement("textarea");
      el.value = result.body;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="mb-4 shrink-0">
        <h1 className="text-xl font-bold text-gray-900">Personal API Playground</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Test your personal Scrobbl API with a <span className="font-medium text-gray-700">Personal API key</span> (Bearer token). For the developer <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code> API, use the <a href="/api/playground" className="text-[#2A7A5D] hover:underline">Developer API Playground</a>.
        </p>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-[22px] p-5 border border-gray-100 shadow-sm flex flex-col min-h-0">
          <form action={action} className="flex flex-col min-h-0 flex-1">
            <div className="space-y-3 flex-1 flex flex-col min-h-0">
              <h2 className="text-sm font-semibold text-gray-800">Request</h2>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Endpoint</label>
                <select
                  value={endpoint}
                  onChange={(e) => applyEndpoint(e.target.value)}
                  className="select select-sm w-full bg-[#111318] text-white border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2A7A5D]"
                >
                  {ENDPOINTS.map((ep) => <option key={ep.label} value={ep.label}>{ep.label}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-4">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Method</label>
                  <select name="method" value={method} onChange={(e) => setMethod(e.target.value)} className="select select-sm w-full bg-[#111318] text-white border-none rounded-xl">
                    {["GET", "POST", "PATCH", "PUT", "DELETE"].map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="col-span-8">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Path</label>
                  <input name="path" value={path} onChange={(e) => setPath(e.target.value)} className="input input-sm w-full bg-[#111318] text-white border-none rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">API key (Bearer)</label>
                <input
                  name="apiKey"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="scb_..."
                  className="input input-sm w-full bg-[#111318] text-white placeholder-gray-500 border-none rounded-xl font-mono"
                />
                <p className="text-[11px] text-gray-400 mt-1 truncate">
                  {apiKeys.length > 0
                    ? `Available key references: ${apiKeys.map((k) => `${k.name} (${k.keyPrefix}...)${k.revokedAt ? " [revoked]" : ""}`).join(", ")}`
                    : "No API keys found. Create one in API Keys."}
                </p>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-2 gap-3">
                <div className="flex flex-col min-h-0">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Headers (JSON)</label>
                  <textarea
                    name="headers"
                    value={headers}
                    onChange={(e) => setHeaders(e.target.value)}
                    className="flex-1 min-h-[72px] w-full bg-[#111318] text-emerald-300 font-mono text-xs rounded-xl p-3 resize-none focus:outline-none"
                  />
                </div>
                <div className="flex flex-col min-h-0">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Body (JSON)</label>
                  <textarea
                    name="body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder='{"artist": "..."}'
                    className="flex-1 min-h-[72px] w-full bg-[#111318] text-emerald-300 placeholder-gray-600 font-mono text-xs rounded-xl p-3 resize-none focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-gray-100 flex justify-end shrink-0">
              <button type="submit" disabled={pending} className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-5 gap-2">
                <Play weight="Filled" className="w-3.5 h-3.5" />
                {pending ? "Sending..." : "Send Request"}
              </button>
            </div>
          </form>
        </section>

        <section className="bg-white rounded-[22px] p-5 border border-gray-100 shadow-sm flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <div>
              <h2 className="text-sm font-semibold text-gray-800">Response</h2>
              {result.status !== undefined ? (
                <div className="flex gap-3 text-[11px] text-gray-400 mt-0.5">
                  <span>Status: <span className={result.status < 400 ? "text-[#2A7A5D] font-medium" : "text-red-500 font-medium"}>{result.status}</span></span>
                  {result.durationMs !== undefined ? <span>Duration: <span className="text-gray-600">{result.durationMs}ms</span></span> : null}
                </div>
              ) : null}
            </div>
            <button type="button" onClick={() => void copyResponse()} className="btn btn-ghost btn-xs text-gray-500 gap-1.5">
              {copied ? <Check weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" /> : <Copy weight="Filled" className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {result.error ? <div className="alert alert-error text-xs py-2 mb-3"><span>{result.error}</span></div> : null}
          <pre className="flex-1 min-h-0 w-full bg-[#111318] text-gray-300 font-mono text-xs rounded-2xl p-4 overflow-auto whitespace-pre-wrap break-words">
            {result.body ?? <span className="text-gray-500">Send a request to see the response</span>}
          </pre>
        </section>
      </div>
    </div>
  );
}
