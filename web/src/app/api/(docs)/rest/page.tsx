export default function RestPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">REST &amp; Formats</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          The Scrobbl developer API is available at <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code>. Requests can be sent as GET query params or POST form/JSON bodies.
        </p>
      </div>
      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-3 text-sm text-gray-600">
        <p><span className="font-medium text-gray-800">Base URL:</span> <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code></p>
        <p><span className="font-medium text-gray-800">Methods:</span> GET and POST. Write methods should use POST.</p>
        <p><span className="font-medium text-gray-800">Format:</span> <code className="font-mono bg-[#F7F8FA] px-1 rounded">format=json</code> (default) or <code className="font-mono bg-[#F7F8FA] px-1 rounded">format=xml</code>.</p>
        <p><span className="font-medium text-gray-800">Errors:</span> Returned as Scrobbl-compatible error codes/messages in JSON or XML.</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`curl "http://localhost:3001/api/2.0?method=user.getInfo&user=aaryn&api_key=YOUR_KEY&format=json"`}</code></pre>
      </div>
    </div>
  );
}
