"use client";

import { useActionState } from "react";
import { Copy, Key } from "reicon-react";
import { toast } from "sonner";
import { createApiKeyAction, revokeApiKeyAction, type CreateApiKeyState } from "@/server/actions/api-keys";
import { StatusBadge } from "@/components/ui/status-badge";

interface KeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
}

const initialState: CreateApiKeyState = {};

export function ApiKeysManager({ keys }: { keys: KeyItem[] }) {
  const [state, action, pending] = useActionState(createApiKeyAction, initialState);
  const activeCount = keys.filter((k) => !k.revokedAt).length;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    toast.success("Copied to clipboard");
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">API Keys</h1>
        <p className="text-sm text-gray-500 mt-1">Scrobbl has two kinds of keys for two different APIs. Use the one that matches what you’re building.</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2A7A5D]">Personal API key</div>
          <p className="text-sm text-gray-600 mt-2">For your own scripts/integrations. Send as <code className="font-mono bg-[#F7F8FA] px-1 rounded">Authorization: Bearer &lt;key&gt;</code> to the Scrobbl API. Test it in <a href="/dashboard/playground" className="text-[#2A7A5D] hover:underline">Dashboard Playground</a>.</p>
        </div>
        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2A7A5D]">Developer application</div>
          <p className="text-sm text-gray-600 mt-2">For apps other people can use. Gives an <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_key</code> + <code className="font-mono bg-[#F7F8FA] px-1 rounded">shared secret</code> for the <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code> developer API. See <a href="/api" className="text-[#2A7A5D] hover:underline">API Docs</a>.</p>
        </div>
      </div>

      <div className="shrink-0 bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm">
        <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2"><Key weight="Filled" className="w-4 h-4 text-[#2A7A5D]" />Create API Key</h2>
        <form action={action} className="flex flex-col sm:flex-row gap-3 sm:items-end mt-3">
          <div className="form-control flex-1">
            <label className="label py-1" htmlFor="name"><span className="label-text text-gray-600">Key name</span></label>
            <input id="name" name="name" placeholder="My integration" maxLength={80} required className="input input-bordered w-full bg-[#F7F8FA] border-gray-200 rounded-xl focus:border-[#2A7A5D] focus:outline-none" />
          </div>
          <button type="submit" disabled={pending} className="btn bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-6">
            {pending ? "Creating..." : "Create key"}
          </button>
        </form>
        {state.error ? <div className="alert alert-error text-sm mt-3 py-2"><span>{state.error}</span></div> : null}
        {state.apiKey ? (
          <div className="mt-4 bg-[#93C4B1]/20 border border-[#93C4B1]/40 rounded-2xl p-3.5 space-y-2">
            <p className="text-sm font-medium text-gray-800">New API key</p>
            <div className="flex gap-2">
              <input readOnly value={state.apiKey} className="input input-bordered w-full font-mono text-xs bg-white rounded-xl" />
              <button type="button" className="btn btn-outline rounded-full" onClick={() => void copy(state.apiKey!)}><Copy weight="Filled" className="w-4 h-4" />Copy</button>
            </div>
            <p className="text-xs text-gray-600">Save this key now — it won&apos;t be shown again</p>
          </div>
        ) : null}
      </div>

      <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-800">Personal API keys</h2>
          <span className="bg-[#93C4B1]/25 text-[#2A7A5D] border border-[#93C4B1]/40 px-3 py-1 rounded-full text-xs font-semibold">{activeCount} active</span>
        </div>
        {keys.length === 0 ? (
          <p className="text-sm text-gray-500">No API keys yet.</p>
        ) : (
          <div className="space-y-3">
            {keys.map((key) => (
              <div key={key.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-800 flex items-center gap-2 flex-wrap">
                    {key.name}
                    {key.revokedAt ? <span className="badge badge-ghost badge-sm">Revoked</span> : <StatusBadge label="Active" />}
                  </div>
                  <div className="text-xs text-gray-500 mt-1 font-mono">{key.keyPrefix}...</div>
                  <div className="text-xs text-gray-400 mt-1">
                    Created {new Date(key.createdAt).toLocaleString()}
                    {key.lastUsedAt ? ` · Last used ${new Date(key.lastUsedAt).toLocaleString()}` : ""}
                  </div>
                </div>
                {!key.revokedAt ? (
                  <form action={revokeApiKeyAction}>
                    <input type="hidden" name="id" value={key.id} />
                    <button type="submit" className="bg-white border border-gray-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 rounded-full px-4 py-1.5 text-xs font-medium transition">Revoke</button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
