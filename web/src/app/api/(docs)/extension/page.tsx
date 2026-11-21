import Link from "next/link";

export default function ExtensionPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white border border-gray-100 p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2A7A5D]">Browser Extension</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">Scrobble from YouTube Music &amp; SoundCloud</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-600">
          The Scrobbl browser extension detects what you’re playing on supported music sites and sends scrobbles to your Scrobbl account. No third-party developer API keys required.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href="/downloads/scrobbl-extension.zip" download className="rounded-full bg-[#2A7A5D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#23664E]">Download ZIP</a>
          <Link href="/dashboard/api-keys" className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Get personal API key</Link>
        </div>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Supported sources</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-[#F7F8FA] rounded-2xl p-4">
            <div className="flex items-center justify-between"><p className="font-medium text-gray-900">YouTube Music</p><span className="text-[11px] font-semibold bg-[#93C4B1]/20 text-[#2A7A5D] px-2 py-0.5 rounded-full">Supported</span></div>
            <p className="text-sm text-gray-500 mt-2">Track, artist, album, duration, and cover art from music.youtube.com.</p>
          </div>
          <div className="bg-[#F7F8FA] rounded-2xl p-4">
            <div className="flex items-center justify-between"><p className="font-medium text-gray-900">SoundCloud</p><span className="text-[11px] font-semibold bg-[#93C4B1]/20 text-[#2A7A5D] px-2 py-0.5 rounded-full">Supported</span></div>
            <p className="text-sm text-gray-500 mt-2">Track metadata, playback progress, and artwork from soundcloud.com.</p>
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-4">Planned next: YouTube, Bandcamp, Audiomack, Deezer, Apple Music.</p>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Install</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-600">
          <li>Download the <a href="/downloads/scrobbl-extension.zip" download className="text-[#2A7A5D] hover:underline font-medium">extension ZIP</a> and unzip it.</li>
          <li>Open <code className="font-mono bg-[#F7F8FA] px-1 rounded">chrome://extensions</code> (or your Chromium browser’s extensions page).</li>
          <li>Enable <strong>Developer mode</strong>.</li>
          <li>Click <strong>Load unpacked</strong> and select the unzipped folder.</li>
          <li>Create a <Link href="/dashboard/api-keys" className="text-[#2A7A5D] hover:underline font-medium">Personal API key</Link> in Scrobbl.</li>
          <li>Open the extension settings, paste your Scrobbl API base URL and API key, then click <strong>Save</strong> and <strong>Test connection</strong>.</li>
        </ol>
      </div>

      <div className="rounded-[28px] bg-white border border-gray-100 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">How it works</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600">
          <li>The extension reads player metadata (MediaSession/DOM) from supported sites — no microphone or audio recognition.</li>
          <li>It tracks real listening progress and only submits a scrobble once the qualification threshold is reached.</li>
          <li>Scrobbles are sent to your Scrobbl API using your personal API key.</li>
        </ul>
      </div>
    </div>
  );
}
