"use client";

import { useActionState, useState } from "react";
import { Copy, Eye, EyeOff, Key, Refresh } from "reicon-react";
import { toast } from "sonner";
import { createDeveloperAppAction, regenerateApiKeyAction, regenerateSecretAction, updateDeveloperAppAction, type DeveloperState } from "@/server/actions/developer";

interface AppItem {
  id: string;
  name: string;
  description: string | null;
  callbackUrl: string | null;
  apiKey: string;
  sharedSecret: string;
  suspended: boolean;
  createdAt: string;
  requestCount: number;
}

const initial: DeveloperState = {};

export function DeveloperAppsManager({ apps }: { apps: AppItem[] }) {
  const [state, action, pending] = useActionState(createDeveloperAppAction, initial);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<Record<string, boolean>>({});

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch {
      const el = document.createElement("textarea"); el.value = text; el.style.position = "fixed"; el.style.opacity = "0";
      document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el);
    }
    toast.success("Copied");
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2"><Key weight="Filled" className="w-4 h-4 text-[#2A7A5D]" />Developer applications</h2>
        <p className="text-sm text-gray-500 mt-1">Create applications for the Scrobbl developer API. Each app gets an API key and shared secret for signed requests. <a href="/api" className="text-[#2A7A5D] hover:underline">View API docs</a></p>
      </div>

      <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Create application</h3>
        <form action={action} className="grid sm:grid-cols-2 gap-3 mt-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-1" htmlFor="app-name">App name</label>
            <input id="app-name" name="name" required maxLength={80} placeholder="My Scrobbler" className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2A7A5D]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1" htmlFor="app-callback">Callback URL (optional)</label>
            <input id="app-callback" name="callbackUrl" placeholder="https://example.com/callback" className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2A7A5D]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1" htmlFor="app-desc">Description (optional)</label>
            <input id="app-desc" name="description" maxLength={500} placeholder="What does this app do?" className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#2A7A5D]" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={pending} className="btn bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-6">{pending ? "Creating..." : "Create app"}</button>
          </div>
        </form>
        {state.error ? <div className="alert alert-error text-sm mt-3 py-2"><span>{state.error}</span></div> : null}
        {state.apiKey ? (
          <div className="mt-4 bg-[#93C4B1]/20 border border-[#93C4B1]/40 rounded-2xl p-4 space-y-2">
            <p className="text-sm font-medium text-gray-800">Application created — save these credentials</p>
            <div className="text-xs"><span className="text-gray-500">API Key:</span> <code className="font-mono break-all">{state.apiKey}</code> <button type="button" onClick={() => void copy(state.apiKey!)} className="ml-1 text-[#2A7A5D]">Copy</button></div>
            <div className="text-xs"><span className="text-gray-500">Shared Secret:</span> <code className="font-mono break-all">{state.sharedSecret}</code> <button type="button" onClick={() => void copy(state.sharedSecret!)} className="ml-1 text-[#2A7A5D]">Copy</button></div>
          </div>
        ) : null}
      </div>

      <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-sm space-y-4">
        <h3 className="text-sm font-semibold text-gray-800">Your applications</h3>
        {apps.length === 0 ? <p className="text-sm text-gray-500">No applications yet.</p> : apps.map((app) => {
          const show = revealed[app.id];
          const isEditing = editing[app.id];
          return (
            <div key={app.id} className="bg-[#F7F8FA] rounded-2xl p-4 border border-gray-100 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-gray-800 flex items-center gap-2">{app.name} {app.suspended ? <span className="badge badge-error badge-sm">Suspended</span> : <span className="bg-[#93C4B1]/25 text-[#2A7A5D] border border-[#93C4B1]/40 px-2 py-0.5 rounded-full text-[11px] font-semibold">Active</span>}</div>
                  {app.description ? <p className="text-xs text-gray-500 mt-0.5">{app.description}</p> : null}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-[11px] text-gray-400 text-right">{app.requestCount} requests</div>
                  <button type="button" onClick={() => setEditing((e) => ({ ...e, [app.id]: !e[app.id] }))} className="text-xs text-[#2A7A5D] hover:underline">{isEditing ? "Cancel" : "Edit"}</button>
                </div>
              </div>

              {isEditing ? (
                <form action={async (fd) => { await updateDeveloperAppAction(fd); setEditing((e) => ({ ...e, [app.id]: false })); toast.success("Application updated"); }} className="grid sm:grid-cols-2 gap-3 bg-white rounded-xl p-3 border border-gray-100">
                  <input type="hidden" name="id" value={app.id} />
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">App name</label>
                    <input name="name" defaultValue={app.name} required maxLength={80} className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#2A7A5D]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Callback URL</label>
                    <input name="callbackUrl" defaultValue={app.callbackUrl ?? ""} placeholder="https://example.com/callback" className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#2A7A5D]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                    <input name="description" defaultValue={app.description ?? ""} maxLength={500} className="w-full bg-[#F7F8FA] border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#2A7A5D]" />
                  </div>
                  <div className="sm:col-span-2">
                    <button type="submit" className="btn btn-sm bg-[#2A7A5D] hover:bg-[#23664E] text-white border-none rounded-full px-4">Save changes</button>
                  </div>
                </form>
              ) : null}

              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                <div className="bg-white rounded-xl p-3 border border-gray-100">
                  <div className="text-gray-400 mb-1">API Key</div>
                  <div className="font-mono break-all text-gray-700 flex items-center gap-2">{app.apiKey} <button type="button" onClick={() => void copy(app.apiKey)}><Copy weight="Filled" className="w-3.5 h-3.5 text-gray-400" /></button></div>
                </div>
                <div className="bg-white rounded-xl p-3 border border-gray-100">
                  <div className="text-gray-400 mb-1">Shared Secret</div>
                  <div className="font-mono break-all text-gray-700 flex items-center gap-2">
                    {show ? app.sharedSecret : "•".repeat(24)}
                    <button type="button" onClick={() => setRevealed((r) => ({ ...r, [app.id]: !r[app.id] }))}>{show ? <EyeOff weight="Filled" className="w-3.5 h-3.5 text-gray-400" /> : <Eye weight="Filled" className="w-3.5 h-3.5 text-gray-400" />}</button>
                    <button type="button" onClick={() => void copy(app.sharedSecret)}><Copy weight="Filled" className="w-3.5 h-3.5 text-gray-400" /></button>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
                <span className="truncate">{app.callbackUrl ? `Callback: ${app.callbackUrl}` : "No callback URL"}</span>
                <div className="flex items-center gap-3 shrink-0">
                  <form action={regenerateApiKeyAction}>
                    <input type="hidden" name="id" value={app.id} />
                    <button type="submit" className="inline-flex items-center gap-1 text-[#2A7A5D] hover:underline"><Refresh weight="Filled" className="w-3.5 h-3.5" />Roll API key</button>
                  </form>
                  <form action={regenerateSecretAction}>
                    <input type="hidden" name="id" value={app.id} />
                    <button type="submit" className="inline-flex items-center gap-1 text-[#2A7A5D] hover:underline"><Refresh weight="Filled" className="w-3.5 h-3.5" />Regenerate secret</button>
                  </form>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
