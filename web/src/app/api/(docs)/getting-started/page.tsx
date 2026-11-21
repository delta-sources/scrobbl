import Link from "next/link";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[24px] bg-white border border-gray-100 p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2A7A5D] text-sm font-bold text-white">{n}</div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <div className="mt-3 text-sm leading-6 text-gray-600 space-y-3">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function GettingStartedPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2A7A5D]">Getting started</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">Get everything you need for the developer API</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-600">
          This guide walks you through creating a developer app, getting credentials, authorizing a user, and sending your first scrobble to <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code>.
        </p>
      </div>

      <Step n={1} title="Create a Scrobbl account">
        <p>You need a Scrobbl account to create developer apps and authorize users.</p>
        <p><Link href="/signup" className="text-[#2A7A5D] font-medium hover:underline">Create an account</Link> or <Link href="/signin" className="text-[#2A7A5D] font-medium hover:underline">sign in</Link>.</p>
      </Step>

      <Step n={2} title="Create a developer application">
        <p>Go to <Link href="/dashboard/api-keys" className="text-[#2A7A5D] font-medium hover:underline">Dashboard → API Keys</Link> and create a <strong>Developer application</strong>.</p>
        <p>You’ll get two credentials — save them:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><code className="font-mono bg-[#F7F8FA] px-1 rounded">api_key</code> — public app identifier, sent with requests.</li>
          <li><code className="font-mono bg-[#F7F8FA] px-1 rounded">shared_secret</code> — used to sign requests. Keep it private.</li>
        </ul>
        <p className="text-gray-500">Optional: set a callback URL if you want users redirected back to your app after authorization.</p>
      </Step>

      <Step n={3} title="Get a request token (auth.getToken)">
        <p>Call <code className="font-mono bg-[#F7F8FA] px-1 rounded">auth.getToken</code> with your <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_key</code> and <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_sig</code>.</p>
        <p><strong>api_sig</strong> = MD5 of all params sorted by name (excluding <code className="font-mono bg-[#F7F8FA] px-1 rounded">format</code>/<code className="font-mono bg-[#F7F8FA] px-1 rounded">callback</code>) as <code className="font-mono bg-[#F7F8FA] px-1 rounded">name+value...+shared_secret</code>.</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`GET /api/2.0?method=auth.getToken&api_key=YOUR_API_KEY&api_sig=YOUR_SIGNATURE&format=json

{
  "token": "AUTHORIZED_REQUEST_TOKEN"
}`}</code></pre>
        <p>You can test this in the <Link href="/api/playground" className="text-[#2A7A5D] font-medium hover:underline">Playground</Link> — paste your shared secret and it auto-generates <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_sig</code>.</p>
      </Step>

      <Step n={4} title="Authorize the user">
        <p>Redirect the user to the Scrobbl authorization page with your app key and token:</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`/api/auth?api_key=YOUR_API_KEY&token=AUTHORIZED_REQUEST_TOKEN`}</code></pre>
        <p>The user signs in (if needed) and approves access. If your app has a callback URL, Scrobbl redirects back with <code className="font-mono bg-[#F7F8FA] px-1 rounded">?token=...</code>.</p>
      </Step>

      <Step n={5} title="Exchange token for a session (auth.getSession)">
        <p>After authorization, exchange the token for a session key:</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`GET /api/2.0?method=auth.getSession&api_key=YOUR_API_KEY&token=AUTHORIZED_REQUEST_TOKEN&api_sig=YOUR_SIGNATURE&format=json

{
  "session": {
    "name": "username",
    "key": "SESSION_KEY",
    "subscriber": "0"
  }
}`}</code></pre>
        <p>Save <code className="font-mono bg-[#F7F8FA] px-1 rounded">session.key</code> as <code className="font-mono bg-[#F7F8FA] px-1 rounded">sk</code>. You’ll use it for scrobble/write methods.</p>
      </Step>

      <Step n={6} title="Send a scrobble">
        <p>Use <code className="font-mono bg-[#F7F8FA] px-1 rounded">track.scrobble</code> (POST, signed, with <code className="font-mono bg-[#F7F8FA] px-1 rounded">sk</code>):</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`POST /api/2.0
method=track.scrobble
api_key=YOUR_API_KEY
sk=SESSION_KEY
artist[0]=Ken Carson
track[0]=DIS 1 GOT IT
timestamp[0]=1710000000
api_sig=YOUR_SIGNATURE
format=json`}</code></pre>
        <p>For the track currently playing, call <code className="font-mono bg-[#F7F8FA] px-1 rounded">track.updateNowPlaying</code> first.</p>
      </Step>

      <div className="rounded-[24px] bg-[#93C4B1]/15 border border-[#93C4B1]/30 p-6">
        <h2 className="text-base font-semibold text-gray-900">Quick reference</h2>
        <div className="mt-3 grid sm:grid-cols-2 gap-3 text-sm text-gray-700">
          <div><span className="text-gray-500">Developer app:</span> <Link href="/dashboard/api-keys" className="text-[#2A7A5D] hover:underline">Dashboard → API Keys</Link></div>
          <div><span className="text-gray-500">Auth page:</span> <code className="font-mono bg-white/70 px-1 rounded">/api/auth?api_key=...&amp;token=...</code></div>
          <div><span className="text-gray-500">API endpoint:</span> <code className="font-mono bg-white/70 px-1 rounded">/api/2.0</code></div>
          <div><span className="text-gray-500">Test it:</span> <Link href="/api/playground" className="text-[#2A7A5D] hover:underline">Developer Playground</Link></div>
        </div>
      </div>
    </div>
  );
}
