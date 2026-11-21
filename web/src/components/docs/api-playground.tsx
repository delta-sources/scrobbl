"use client";

import { useMemo, useState } from "react";
import { METHOD_DOCS, type MethodDoc } from "@/lib/api-docs";

const PLAYGROUND_METHOD_IDS = ["auth.getToken", "auth.getSession", "track.updateNowPlaying", "track.scrobble", "user.getInfo", "user.getRecentTracks"];

const EXAMPLES: Record<string, Record<string, string>> = {
  "auth.getToken": { api_key: "YOUR_API_KEY" },
  "auth.getSession": { api_key: "YOUR_API_KEY", token: "TOKEN_FROM_AUTH_GETTOKEN" },
  "track.updateNowPlaying": { artist: "Ken Carson", track: "DIS 1 GOT IT", album: "More Chaos", duration: "180", sk: "YOUR_SESSION_KEY", api_key: "YOUR_API_KEY" },
  "track.scrobble": { "artist[0]": "Ken Carson", "track[0]": "DIS 1 GOT IT", "timestamp[0]": String(Math.floor(Date.now() / 1000) - 120), "album[0]": "More Chaos", sk: "YOUR_SESSION_KEY", api_key: "YOUR_API_KEY" },
  "user.getInfo": { user: "your_username", api_key: "YOUR_API_KEY" },
  "user.getRecentTracks": { user: "your_username", limit: "10", page: "1", api_key: "YOUR_API_KEY" },
};

function md5cycle(x: number[], k: number[]) {
  let [a, b, c, d] = x;
  const ff = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => { a = (a + ((b & c) | (~b & d)) + x + t) | 0; return (((a << s) | (a >>> (32 - s))) + b) | 0; };
  const gg = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => { a = (a + ((b & d) | (c & ~d)) + x + t) | 0; return (((a << s) | (a >>> (32 - s))) + b) | 0; };
  const hh = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => { a = (a + (b ^ c ^ d) + x + t) | 0; return (((a << s) | (a >>> (32 - s))) + b) | 0; };
  const ii = (a: number, b: number, c: number, d: number, x: number, s: number, t: number) => { a = (a + (c ^ (b | ~d)) + x + t) | 0; return (((a << s) | (a >>> (32 - s))) + b) | 0; };
  a=ff(a,b,c,d,k[0],7,-680876936); d=ff(d,a,b,c,k[1],12,-389564586); c=ff(c,d,a,b,k[2],17,606105819); b=ff(b,c,d,a,k[3],22,-1044525330);
  a=ff(a,b,c,d,k[4],7,-176418897); d=ff(d,a,b,c,k[5],12,1200080426); c=ff(c,d,a,b,k[6],17,-1473231341); b=ff(b,c,d,a,k[7],22,-45705983);
  a=ff(a,b,c,d,k[8],7,1770035416); d=ff(d,a,b,c,k[9],12,-1958414417); c=ff(c,d,a,b,k[10],17,-42063); b=ff(b,c,d,a,k[11],22,-1990404162);
  a=ff(a,b,c,d,k[12],7,1804603682); d=ff(d,a,b,c,k[13],12,-40341101); c=ff(c,d,a,b,k[14],17,-1502002290); b=ff(b,c,d,a,k[15],22,1236535329);
  a=gg(a,b,c,d,k[1],5,-165796510); d=gg(d,a,b,c,k[6],9,-1069501632); c=gg(c,d,a,b,k[11],14,643717713); b=gg(b,c,d,a,k[0],20,-373897302);
  a=gg(a,b,c,d,k[5],5,-701558691); d=gg(d,a,b,c,k[10],9,38016083); c=gg(c,d,a,b,k[15],14,-660478335); b=gg(b,c,d,a,k[4],20,-405537848);
  a=gg(a,b,c,d,k[9],5,568446438); d=gg(d,a,b,c,k[14],9,-1019803690); c=gg(c,d,a,b,k[3],14,-187363961); b=gg(b,c,d,a,k[8],20,1163531501);
  a=gg(a,b,c,d,k[13],5,-1444681467); d=gg(d,a,b,c,k[2],9,-51403784); c=gg(c,d,a,b,k[7],14,1735328473); b=gg(b,c,d,a,k[12],20,-1926607734);
  a=hh(a,b,c,d,k[5],4,-378558); d=hh(d,a,b,c,k[8],11,-2022574463); c=hh(c,d,a,b,k[11],16,1839030562); b=hh(b,c,d,a,k[14],23,-35309556);
  a=hh(a,b,c,d,k[1],4,-1530992060); d=hh(d,a,b,c,k[4],11,1272893353); c=hh(c,d,a,b,k[7],16,-155497632); b=hh(b,c,d,a,k[10],23,-1094730640);
  a=hh(a,b,c,d,k[13],4,681279174); d=hh(d,a,b,c,k[0],11,-358537222); c=hh(c,d,a,b,k[3],16,-722521979); b=hh(b,c,d,a,k[6],23,76029189);
  a=hh(a,b,c,d,k[9],4,-640364487); d=hh(d,a,b,c,k[12],11,-421815835); c=hh(c,d,a,b,k[15],16,530742520); b=hh(b,c,d,a,k[2],23,-995338651);
  a=ii(a,b,c,d,k[0],6,-198630844); d=ii(d,a,b,c,k[7],10,1126891415); c=ii(c,d,a,b,k[14],15,-1416354905); b=ii(b,c,d,a,k[5],21,-57434055);
  a=ii(a,b,c,d,k[12],6,1700485571); d=ii(d,a,b,c,k[3],10,-1894986606); c=ii(c,d,a,b,k[10],15,-1051523); b=ii(b,c,d,a,k[1],21,-2054922799);
  a=ii(a,b,c,d,k[8],6,1873313359); d=ii(d,a,b,c,k[15],10,-30611744); c=ii(c,d,a,b,k[6],15,-1560198380); b=ii(b,c,d,a,k[13],21,1309151649);
  a=ii(a,b,c,d,k[4],6,-145523070); d=ii(d,a,b,c,k[11],10,-1120210379); c=ii(c,d,a,b,k[2],15,718787259); b=ii(b,c,d,a,k[9],21,-343485551);
  x[0]=(a+x[0])|0; x[1]=(b+x[1])|0; x[2]=(c+x[2])|0; x[3]=(d+x[3])|0;
}
function md5blk(s: string) { const md5blks: number[] = []; for (let i = 0; i < 64; i += 4) md5blks[i >> 2] = s.charCodeAt(i) + (s.charCodeAt(i + 1) << 8) + (s.charCodeAt(i + 2) << 16) + (s.charCodeAt(i + 3) << 24); return md5blks; }
function md51(s: string) {
  const n = s.length; let state = [1732584193, -271733879, -1732584194, 271733878]; let i: number;
  for (i = 64; i <= n; i += 64) md5cycle(state, md5blk(s.substring(i - 64, i)));
  const tail = new Array(16).fill(0); const rem = s.substring(i - 64);
  for (let j = 0; j < rem.length; j++) tail[j >> 2] |= rem.charCodeAt(j) << ((j % 4) << 3);
  tail[rem.length >> 2] |= 0x80 << ((rem.length % 4) << 3);
  if (rem.length > 55) { md5cycle(state, tail); tail.fill(0); }
  tail[14] = n * 8; md5cycle(state, tail); return state;
}
function rhex(n: number) { const hex = "0123456789abcdef"; let s = ""; for (let j = 0; j < 4; j++) s += hex.charAt((n >> (j * 8 + 4)) & 0x0f) + hex.charAt((n >> (j * 8)) & 0x0f); return s; }
function md5(s: string) { return md51(unescape(encodeURIComponent(s))).map(rhex).join(""); }
function buildSig(params: Record<string, string>, secret: string) {
  const keys = Object.keys(params).filter((k) => k !== "format" && k !== "callback" && k !== "api_sig").sort();
  let base = ""; for (const k of keys) base += k + (params[k] ?? "");
  return md5(base + secret);
}

export function ApiPlayground({ initialMethodId }: { initialMethodId?: string }) {
  const methods = useMemo(() => {
    const curated = METHOD_DOCS.filter((m) => PLAYGROUND_METHOD_IDS.includes(m.id));
    if (initialMethodId && !curated.some((m) => m.id === initialMethodId)) {
      const extra = METHOD_DOCS.find((m) => m.id === initialMethodId);
      if (extra) return [extra, ...curated];
    }
    return curated;
  }, [initialMethodId]);
  const initial = methods.find((m) => m.id === initialMethodId) ?? methods[0];
  const [methodId, setMethodId] = useState(initial.id);
  const method = useMemo<MethodDoc>(() => methods.find((m) => m.id === methodId) ?? methods[0], [methods, methodId]);
  const [format, setFormat] = useState<"json" | "xml">("json");
  const [secret, setSecret] = useState("");
  const [values, setValues] = useState<Record<string, string>>(() => {
    const ex = EXAMPLES[initial.id] ?? {};
    const v: Record<string, string> = {};
    for (const p of initial.params) v[p.name] = ex[p.name] ?? "";
    return v;
  });
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  function setMethodValues(m: MethodDoc, seed?: Record<string, string>) {
    const ex = seed ?? EXAMPLES[m.id] ?? {};
    const v: Record<string, string> = {};
    for (const p of m.params) v[p.name] = ex[p.name] ?? "";
    setValues(v);
  }

  function onMethodChange(id: string) {
    setMethodId(id);
    const m = methods.find((x) => x.id === id) ?? methods[0];
    setMethodValues(m);
    setResponse("");
    setStatus(null);
  }

  function fillExample() {
    setMethodValues(method, EXAMPLES[method.id] ?? {});
    setResponse("");
    setStatus(null);
  }

  async function send() {
    setLoading(true);
    setResponse("");
    setStatus(null);
    try {
      const params: Record<string, string> = { method: method.id, format };
      for (const p of method.params) {
        const val = values[p.name];
        if (val !== undefined && val !== "") params[p.name] = val;
      }
      if (secret && method.auth !== "api_key") params["api_sig"] = buildSig(params, secret);

      const qs = new URLSearchParams(params);
      let res: Response;
      if (method.http === "POST") {
        res = await fetch("/api/2.0", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: qs.toString() });
      } else {
        res = await fetch(`/api/2.0?${qs.toString()}`);
      }
      setStatus(res.status);
      const text = await res.text();
      if (format === "json") {
        try { setResponse(JSON.stringify(JSON.parse(text), null, 2)); } catch { setResponse(text); }
      } else {
        setResponse(text);
      }
    } catch (e) {
      setResponse(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const activeParams = { method: method.id, format, ...Object.fromEntries(Object.entries(values).filter(([, v]) => v !== "")) };
  const computedSig = secret && method.auth !== "api_key" ? buildSig(activeParams, secret) : "";
  const previewParams = { ...activeParams, ...(computedSig ? { api_sig: computedSig } : {}) };

  return (
    <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start gap-3 justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Interactive playground</h2>
          <p className="text-sm text-gray-500 mt-1">Test core developer API methods against <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code>.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={fillExample} className="rounded-full border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">Fill example</button>
          <select value={format} onChange={(e) => setFormat(e.target.value as "json" | "xml")} className="bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2 text-sm">
            <option value="json">JSON</option>
            <option value="xml">XML</option>
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Method</label>
          <select value={methodId} onChange={(e) => onMethodChange(e.target.value)} className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2.5 text-sm">
            {methods.map((m) => <option key={m.id} value={m.id}>{m.id} ({m.http})</option>)}
          </select>
          <p className="text-[11px] text-gray-400 mt-1">{method.description}</p>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Shared secret <span className="text-gray-400 font-normal">(optional, auto-generates api_sig)</span></label>
          <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Paste app shared secret for signed methods" className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2.5 text-sm" />
          <p className="text-[11px] text-gray-400 mt-1">Auth: {method.auth}. {method.auth !== "api_key" ? "Signed methods need api_sig; session methods also need sk." : "This method only needs an api_key."}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {method.params.map((p) => {
          const isSig = p.name === "api_sig";
          const val = isSig && computedSig ? computedSig : (values[p.name] ?? "");
          return (
            <div key={p.name} className={isSig ? "sm:col-span-2" : ""}>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {p.name} {p.required ? <span className="text-red-400">*</span> : <span className="text-gray-400 font-normal">(optional)</span>}
              </label>
              <input
                value={val}
                onChange={(e) => setValues((v) => ({ ...v, [p.name]: e.target.value }))}
                placeholder={p.description}
                readOnly={isSig && !!computedSig}
                className={`w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-[#2A7A5D] ${isSig && computedSig ? "text-[#2A7A5D]" : ""}`}
              />
              <p className="text-[11px] text-gray-400 mt-1">{p.description}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void send()} disabled={loading} className="btn bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-6">
          {loading ? "Sending..." : `Send ${method.http} request`}
        </button>
        <span className="text-xs text-gray-400">{method.http} /api/2.0</span>
        {status !== null ? <span className={`text-xs font-medium ${status >= 200 && status < 300 ? "text-[#2A7A5D]" : "text-red-500"}`}>Status {status}</span> : null}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Request preview</label>
          <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto min-h-[160px] whitespace-pre-wrap break-words"><code>{JSON.stringify(previewParams, null, 2)}</code></pre>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Response</label>
          <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto min-h-[160px] whitespace-pre-wrap break-words"><code>{response || "Response will appear here."}</code></pre>
        </div>
      </div>
    </div>
  );
}
