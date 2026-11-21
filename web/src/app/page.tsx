"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChartBar, Check, Code, Copy, Key, Music, Play, Refresh, Settings } from "reicon-react";
import { ScrobblLogo } from "@/components/ui/scrobbl-logo";

const SAMPLE_BARS: Record<"12m" | "7d", { label: string; value: number }[]> = {
  "12m": [
    { label: "Jun", value: 28 }, { label: "Jul", value: 42 }, { label: "Aug", value: 36 },
    { label: "Sep", value: 58 }, { label: "Oct", value: 74 }, { label: "Nov", value: 92 },
  ],
  "7d": [
    { label: "Mon", value: 45 }, { label: "Tue", value: 62 }, { label: "Wed", value: 38 },
    { label: "Thu", value: 80 }, { label: "Fri", value: 95 }, { label: "Sat", value: 70 },
  ],
};

const SAMPLE_TRACKS = [
  { title: "DIS 1 GOT IT", artist: "Playboi Carti", time: "2m ago" },
  { title: "Jennifer's Body", artist: "Ken Carson", time: "6m ago" },
  { title: "Groove", artist: "Noodah05", time: "11m ago" },
];

const CURL_SNIPPET = `curl -X GET "https://your-scrobbl.app/api/2.0?method=user.getRecentTracks&user=aaryn&api_key=YOUR_API_KEY&format=json"`;

const JSON_RESPONSE = `{
  "recenttracks": {
    "@attr": { "user": "aaryn", "page": "1", "total": "1420" },
    "track": [
      {
        "artist": { "#text": "Playboi Carti" },
        "name": "DIS 1 GOT IT",
        "date": { "uts": "1763705052" }
      }
    ]
  }
}`;

export default function HomePage() {
  const [previewRange, setPreviewRange] = useState<"12m" | "7d">("12m");
  const [copied, setCopied] = useState(false);

  const handleCopyCurl = async () => {
    try { await navigator.clipboard.writeText(CURL_SNIPPET); } catch {
      const el = document.createElement("textarea"); el.value = CURL_SNIPPET; el.style.position = "fixed"; el.style.opacity = "0";
      document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 relative overflow-x-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[760px] h-[520px] rounded-full bg-[#CBE3D8]/55 blur-3xl" />

      <header className="sticky top-4 z-30 px-4 sm:px-6">
        <nav className="max-w-5xl mx-auto bg-white/85 backdrop-blur-md ring-1 ring-slate-200/80 rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-sm">
          <Link href="/" className="flex items-center gap-2.5">
            <ScrobblLogo size={32} />
            <span className="font-bold text-base tracking-tight text-slate-900">Scrobbl</span>
          </Link>
          <div className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-600">
            <a href="#features" className="hover:text-[#2A7A5D] transition">Features</a>
            <a href="#extension" className="hover:text-[#2A7A5D] transition">Extension</a>
            <a href="#api" className="hover:text-[#2A7A5D] transition">API</a>
            <Link href="/api" className="hover:text-[#2A7A5D] transition">Docs</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/signin" className="text-xs font-semibold text-slate-700 hover:text-[#2A7A5D] px-3.5 py-2 rounded-full transition">Sign in</Link>
            <Link href="/signup" className="bg-[#2A7A5D] hover:bg-[#23664E] text-white text-xs font-semibold px-4 py-2 rounded-full shadow-sm transition">Get Started</Link>
          </div>
        </nav>
      </header>

      <main className="relative z-10 px-4 sm:px-6 pt-14 pb-20">
        <section className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-[#93C4B1]/25 text-[#2A7A5D] ring-1 ring-[#93C4B1]/40 px-3.5 py-1 rounded-full text-xs font-semibold mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2A7A5D]" />
            Automatic Spotify Scrobbling &amp; Developer API
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 max-w-3xl mx-auto leading-[1.08]">
            Own your listening history. <span className="text-[#2A7A5D]">Query it anywhere.</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto mt-5 leading-relaxed">
            Connect Spotify once to log every play automatically, explore clean listening analytics, and build on your data with personal keys and a developer API.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="bg-[#2A7A5D] hover:bg-[#23664E] text-white text-sm font-semibold px-6 py-3 rounded-full shadow-sm inline-flex items-center gap-2 transition">
              Create free account <ArrowRight weight="Filled" className="w-4 h-4" />
            </Link>
            <Link href="/dashboard/playground" className="bg-white hover:bg-slate-50 text-slate-700 ring-1 ring-slate-200/90 text-sm font-semibold px-6 py-3 rounded-full inline-flex items-center gap-2 transition">
              <Play weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" /> Try API Playground
            </Link>
          </div>

          <div className="mt-14 text-left bg-[#2A7A5D] rounded-[32px] p-2 sm:p-3 shadow-2xl shadow-[#2A7A5D]/15">
            <div className="flex flex-col md:flex-row rounded-[26px] overflow-hidden">
              <div className="w-full md:w-52 bg-[#2A7A5D] text-white p-5 flex flex-col justify-between shrink-0">
                <div>
                  <div className="flex items-center gap-2.5 mb-7">
                    <ScrobblLogo size={30} className="bg-white/15" />
                    <div>
                      <p className="text-sm font-bold leading-none">Scrobbl</p>
                      <p className="text-[11px] text-white/65 mt-0.5">your dashboard</p>
                    </div>
                  </div>
                  <div className="space-y-1 text-xs font-medium">
                    <div className="flex items-center justify-between bg-white/15 px-3 py-2 rounded-xl text-white"><span className="flex items-center gap-2"><ChartBar weight="Filled" className="w-3.5 h-3.5" /> Overview</span><span className="w-1.5 h-1.5 rounded-full bg-white" /></div>
                    <div className="flex items-center gap-2 px-3 py-2 text-white/70"><Music weight="Filled" className="w-3.5 h-3.5" /> Spotify</div>
                    <div className="flex items-center gap-2 px-3 py-2 text-white/70"><Key weight="Filled" className="w-3.5 h-3.5" /> API Keys</div>
                    <div className="flex items-center gap-2 px-3 py-2 text-white/70"><Play weight="Filled" className="w-3.5 h-3.5" /> Playground</div>
                    <div className="flex items-center gap-2 px-3 py-2 text-white/70"><Settings weight="Filled" className="w-3.5 h-3.5" /> Settings</div>
                  </div>
                </div>
                <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-[11px] text-[#CBE3D8]"><Refresh weight="Filled" className="w-3 h-3" /> Auto-polling active</div>
              </div>

              <div className="flex-1 bg-[#F7F8FA] rounded-t-[26px] md:rounded-l-[26px] md:rounded-tr-none p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white rounded-2xl p-3.5 ring-1 ring-slate-200/70 flex items-center justify-between">
                    <div><p className="text-[11px] text-slate-400">Total Scrobbles</p><p className="text-xl font-bold text-slate-900 mt-0.5">1,420</p></div>
                    <span className="bg-[#93C4B1]/25 text-[#2A7A5D] text-[10px] font-semibold px-2.5 py-0.5 rounded-full">+84 this wk</span>
                  </div>
                  <div className="bg-white rounded-2xl p-3.5 ring-1 ring-slate-200/70"><p className="text-[11px] text-slate-400">Spotify Connection</p><p className="text-sm font-bold text-[#2A7A5D] mt-1">● Connected</p></div>
                  <div className="bg-white rounded-2xl p-3.5 ring-1 ring-slate-200/70"><p className="text-[11px] text-slate-400">Active API Keys</p><p className="text-xl font-bold text-slate-900 mt-0.5">2</p></div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  <div className="lg:col-span-7 bg-white rounded-2xl p-4 ring-1 ring-slate-200/70">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-slate-800">Listening Activity</span>
                      <div className="bg-[#F2F4F7] p-0.5 rounded-full flex text-[10px] font-medium">
                        {(["12m", "7d"] as const).map((r) => (
                          <button key={r} type="button" onClick={() => setPreviewRange(r)} className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${previewRange === r ? "bg-[#2A7A5D] text-white" : "text-slate-500 hover:text-slate-800"}`}>
                            {r === "12m" ? "6 Months" : "7 Days"}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="h-28 flex items-end justify-between gap-2 px-1">
                      {SAMPLE_BARS[previewRange].map((b) => (
                        <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <div className="w-full max-w-[20px] rounded-t-md bg-[#93C4B1] transition-all duration-300" style={{ height: `${b.value}%` }} />
                          <span className="text-[10px] text-slate-400">{b.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="lg:col-span-5 bg-white rounded-2xl p-4 ring-1 ring-slate-200/70">
                    <p className="text-xs font-semibold text-slate-800 mb-3">Recent Scrobbles</p>
                    <div className="space-y-2.5">
                      {SAMPLE_TRACKS.map((track) => (
                        <div key={track.title} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-[#EAF3EE] flex items-center justify-center shrink-0"><Music weight="Filled" className="w-3.5 h-3.5 text-[#2A7A5D]" /></div>
                            <div className="min-w-0"><p className="text-[11px] font-semibold text-slate-800 truncate">{track.title}</p><p className="text-[10px] text-slate-500 truncate">{track.artist}</p></div>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">{track.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="max-w-5xl mx-auto mt-24">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Built for listeners and developers</h2>
            <p className="text-sm text-slate-500 mt-2">Everything you need to archive your Spotify history and power your own apps.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-[24px] p-6 ring-1 ring-slate-200/80 hover:shadow-md transition">
              <div className="w-10 h-10 rounded-xl bg-[#93C4B1]/25 text-[#2A7A5D] flex items-center justify-center mb-4"><Music weight="Filled" className="w-5 h-5" /></div>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Auto Spotify Sync</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Background polling continuously records your plays with timestamps so you never lose track of what you listened to.</p>
            </div>
            <div className="bg-white rounded-[24px] p-6 ring-1 ring-slate-200/80 hover:shadow-md transition">
              <div className="w-10 h-10 rounded-xl bg-[#93C4B1]/25 text-[#2A7A5D] flex items-center justify-center mb-4"><Key weight="Filled" className="w-5 h-5" /></div>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Personal &amp; Developer Keys</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Create personal Bearer keys for your own scripts, or developer app keys for the <code className="font-mono">/api/2.0</code> developer API.</p>
            </div>
            <div className="bg-white rounded-[24px] p-6 ring-1 ring-slate-200/80 hover:shadow-md transition">
              <div className="w-10 h-10 rounded-xl bg-[#93C4B1]/25 text-[#2A7A5D] flex items-center justify-center mb-4"><Code weight="Filled" className="w-5 h-5" /></div>
              <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Built-in Playgrounds</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Test personal API endpoints in the dashboard, or use the developer docs playground to try signed <code className="font-mono">/api/2.0</code> methods.</p>
            </div>
          </div>
        </section>

        <section id="extension" className="max-w-5xl mx-auto mt-24">
          <div className="bg-white rounded-[28px] ring-1 ring-slate-200/80 p-6 sm:p-8 lg:p-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#2A7A5D] mb-2">Browser Extension</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">Scrobble from more than Spotify</h2>
              <p className="text-sm text-slate-500 leading-relaxed">Install the Scrobbl browser extension to track what you play on supported music sites. No third-party developer API keys needed — just connect your Scrobbl account once.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
              <div className="bg-[#F7F8FA] rounded-[20px] p-5 ring-1 ring-slate-200/70">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-slate-900">YouTube Music</p>
                  <span className="bg-[#93C4B1]/25 text-[#2A7A5D] text-[10px] font-semibold px-2.5 py-0.5 rounded-full">Supported</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">Detects track, artist, album, duration, and cover art from music.youtube.com.</p>
              </div>
              <div className="bg-[#F7F8FA] rounded-[20px] p-5 ring-1 ring-slate-200/70">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-slate-900">SoundCloud</p>
                  <span className="bg-[#93C4B1]/25 text-[#2A7A5D] text-[10px] font-semibold px-2.5 py-0.5 rounded-full">Supported</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">Captures track metadata, playback progress, and artwork from soundcloud.com.</p>
              </div>
              <div className="bg-[#F7F8FA] rounded-[20px] p-5 ring-1 ring-slate-200/70">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-slate-900">More coming</p>
                  <span className="bg-slate-200 text-slate-600 text-[10px] font-semibold px-2.5 py-0.5 rounded-full">Soon</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">YouTube, Bandcamp, Audiomack, Deezer, and Apple Music are planned next.</p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#F7F8FA] rounded-[20px] p-5 ring-1 ring-slate-200/70">
                <p className="text-sm font-semibold text-slate-900 mb-3">How to install</p>
                <ol className="space-y-2 text-xs text-slate-600 leading-relaxed list-decimal pl-4">
                  <li>Download the extension zip and unzip it.</li>
                  <li>Open <code className="font-mono bg-white px-1 rounded">chrome://extensions</code> (or your Chromium browser extensions page).</li>
                  <li>Enable <span className="font-medium">Developer mode</span>.</li>
                  <li>Click <span className="font-medium">Load unpacked</span> and select the unzipped folder.</li>
                  <li>Open extension settings, paste your Scrobbl API key, and save.</li>
                </ol>
              </div>
              <div className="bg-[#2A7A5D] rounded-[20px] p-5 text-white flex flex-col justify-between">
                <div>
                  <p className="text-sm font-semibold">Get the extension</p>
                  <p className="text-xs text-white/75 mt-2 leading-relaxed">Download the Scrobbl browser extension, connect your personal API key, and start scrobbling from supported sites.</p>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href="/downloads/scrobbl-extension.zip" download className="inline-flex items-center gap-2 bg-white text-[#2A7A5D] text-xs font-semibold px-4 py-2.5 rounded-full hover:bg-[#F7F8FA] transition">Download ZIP</a>
                  <Link href="/dashboard/api-keys" className="inline-flex items-center gap-2 bg-white/15 text-white text-xs font-semibold px-4 py-2.5 rounded-full hover:bg-white/25 transition">Get API key</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="api" className="max-w-5xl mx-auto mt-24">
          <div className="bg-white rounded-[28px] ring-1 ring-slate-200/80 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-xs font-semibold text-[#2A7A5D] mb-2">Simple REST API</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">Show your live music taste anywhere</h2>
              <p className="text-sm text-slate-500 leading-relaxed mb-5">Fetch recent tracks, top artists, or listening totals with a simple request. Use a personal key for your own data, or create a developer app for the <code className="font-mono bg-[#F7F8FA] px-1 rounded">/api/2.0</code> API.</p>
              <Link href="/api" className="inline-flex items-center gap-2 text-sm font-semibold text-[#2A7A5D] hover:text-[#23664E] transition">
                Read API docs <ArrowRight weight="Filled" className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-3">
              <div className="bg-[#1E1E1E] rounded-2xl p-4 text-left">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Request</span>
                  <button type="button" onClick={() => void handleCopyCurl()} className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 transition cursor-pointer">
                    {copied ? <Check weight="Filled" className="w-3 h-3 text-[#93C4B1]" /> : <Copy weight="Filled" className="w-3 h-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-[#93C4B1] whitespace-pre-wrap break-all leading-relaxed"><code>{CURL_SNIPPET}</code></pre>
              </div>
              <div className="bg-[#1E1E1E] rounded-2xl p-4 text-left">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Response</span>
                  <span className="text-[10px] font-mono text-[#93C4B1]">200 OK</span>
                </div>
                <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap leading-relaxed"><code>{JSON_RESPONSE}</code></pre>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-5xl mx-auto mt-24">
          <div className="bg-[#2A7A5D] text-white rounded-[32px] px-8 py-12 sm:py-14 text-center relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight relative">Ready to start scrobbling?</h2>
            <p className="text-sm text-white/75 mt-3 max-w-md mx-auto relative">Create your account, link Spotify, and get your first API key in under a minute.</p>
            <Link href="/signup" className="mt-7 inline-flex bg-white hover:bg-[#F7F8FA] text-[#2A7A5D] text-sm font-semibold px-7 py-3 rounded-full shadow-sm transition relative">
              Create your account
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-200/70 px-4 sm:px-6 py-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ScrobblLogo size={24} />
            <span className="font-medium text-slate-700">Scrobbl</span>
            <span className="text-slate-400">· Spotify Analytics &amp; Developer API</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/signin" className="hover:text-[#2A7A5D] transition">Sign in</Link>
            <Link href="/signup" className="hover:text-[#2A7A5D] transition">Sign up</Link>
            <Link href="/api" className="hover:text-[#2A7A5D] transition">Docs</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
