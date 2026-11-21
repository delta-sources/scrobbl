export default function AuthenticationPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Authentication</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          Scrobbl supports Scrobbl-compatible authentication. Write methods require an API key, an <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_sig</code>, and a session key <code className="font-mono bg-[#F7F8FA] px-1 rounded">sk</code>.
        </p>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Web auth flow</h2>
        <ol className="list-decimal pl-5 text-sm text-gray-600 space-y-2">
          <li>Call <code className="font-mono bg-[#F7F8FA] px-1 rounded">auth.getToken</code> with <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_key</code> and <code className="font-mono bg-[#F7F8FA] px-1 rounded">api_sig</code>.</li>
          <li>Redirect the user to <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/auth?api_key=...&amp;token=...</code>.</li>
          <li>After approval, Scrobbl redirects to your app callback URL with <code className="font-mono bg-[#F7F8FA] px-1 rounded">token</code>.</li>
          <li>Call <code className="font-mono bg-[#F7F8FA] px-1 rounded">auth.getSession</code> with the same token to receive a session key.</li>
        </ol>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`GET /api/2.0?method=auth.getToken&api_key=YOUR_KEY&api_sig=SIGNATURE&format=json

# Redirect user
/api/auth?api_key=YOUR_KEY&token=TOKEN

GET /api/2.0?method=auth.getSession&api_key=YOUR_KEY&token=TOKEN&api_sig=SIGNATURE&format=json`}</code></pre>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Mobile/session auth</h2>
        <p className="text-sm text-gray-600">For trusted first-party clients, use <code className="font-mono bg-[#F7F8FA] px-1 rounded">auth.getMobileSession</code> with username and password. The request must be signed.</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`POST /api/2.0
method=auth.getMobileSession
api_key=YOUR_KEY
username=aaryn
password=...
api_sig=SIGNATURE
format=json`}</code></pre>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Signature (api_sig)</h2>
        <p className="text-sm text-gray-600">
          For signed methods, sort all parameter names alphabetically (excluding <code className="font-mono bg-[#F7F8FA] px-1 rounded">format</code> and <code className="font-mono bg-[#F7F8FA] px-1 rounded">callback</code>), concatenate <code className="font-mono bg-[#F7F8FA] px-1 rounded">name+value</code> pairs, append your shared secret, then MD5 the UTF-8 string.
        </p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`base = "api_key" + api_key + "method" + method + ... + shared_secret
api_sig = md5(base)`}</code></pre>
      </div>
    </div>
  );
}
