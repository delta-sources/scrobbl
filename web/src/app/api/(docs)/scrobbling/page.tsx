export default function ScrobblingPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Scrobbling</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          Use <code className="font-mono bg-[#F7F8FA] px-1 rounded">track.updateNowPlaying</code> to set the current track, and <code className="font-mono bg-[#F7F8FA] px-1 rounded">track.scrobble</code> to submit played tracks. Both require a signed session.
        </p>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Now Playing</h2>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`POST /api/2.0
method=track.updateNowPlaying
api_key=YOUR_KEY
sk=SESSION_KEY
artist=Ken Carson
track=DIS 1 GOT IT
album=More Chaos
duration=180
api_sig=SIGNATURE
format=json`}</code></pre>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Scrobble</h2>
        <p className="text-sm text-gray-600">Submit up to 50 scrobbles per request. Timestamps are UNIX seconds. Use indexed params for batches (<code className="font-mono bg-[#F7F8FA] px-1 rounded">artist[0]</code>, <code className="font-mono bg-[#F7F8FA] px-1 rounded">track[0]</code>, ...).</p>
        <pre className="bg-[#111827] text-gray-100 rounded-2xl p-4 text-xs overflow-x-auto"><code>{`POST /api/2.0
method=track.scrobble
api_key=YOUR_KEY
sk=SESSION_KEY
artist[0]=Ken Carson
track[0]=DIS 1 GOT IT
timestamp[0]=1710000000
album[0]=More Chaos
api_sig=SIGNATURE
format=json`}</code></pre>
      </div>
    </div>
  );
}
