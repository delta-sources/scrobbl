import Link from "next/link";
import type { Route } from "next";
import { METHOD_DOCS } from "@/lib/api-docs";

export default function ApiDocsPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2A7A5D]">Scrobbl Developer API</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">Build with a Scrobbl-compatible scrobbling API</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-600">
          Scrobbl exposes a Scrobbl-compatible API at <code className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[13px]">/api/2.0</code>.
          Use familiar methods like <code className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[13px]">track.scrobble</code>,
          <code className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[13px]">auth.getSession</code>, and
          <code className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[13px]">user.getRecentTracks</code> with JSON or XML responses.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/api/getting-started" className="rounded-full bg-[#2A7A5D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#23664E]">Getting started</Link>
          <Link href="/dashboard/api-keys" className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Get API keys</Link>
          <Link href="/api/playground" className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Open playground</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "1. Create an app", body: "Generate an API key and shared secret in the Developer console.", href: "/dashboard/developer" },
          { title: "2. Authenticate users", body: "Use token web auth, or mobile session auth for trusted clients.", href: "/api/authentication" },
          { title: "3. Scrobble & read", body: "Send now playing/scrobbles and query user listening data.", href: "/api/scrobbling" },
        ].map((c) => (
          <Link key={c.title} href={c.href as Route} className="rounded-[24px] bg-white border border-gray-100 p-5 shadow-sm hover:border-[#93C4B1]/60 transition">
            <h2 className="font-semibold text-gray-900">{c.title}</h2>
            <p className="mt-2 text-sm text-gray-500 leading-6">{c.body}</p>
          </Link>
        ))}
      </section>

      <section className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-900">Endpoint</h2>
          <code className="rounded-xl bg-[#F7F8FA] px-3 py-2 text-sm font-mono text-gray-700">GET/POST /api/2.0</code>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-gray-400">
                <th className="py-2 pr-4 font-medium">Method</th>
                <th className="py-2 pr-4 font-medium">Auth</th>
                <th className="py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody>
              {METHOD_DOCS.map((m) => (
                <tr key={m.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-2 pr-4"><Link href={`/api/show/${m.id}`} className="font-mono text-[#2A7A5D] hover:underline">{m.id}</Link></td>
                  <td className="py-2 pr-4 text-gray-500">{m.auth}</td>
                  <td className="py-2 text-gray-600">{m.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
