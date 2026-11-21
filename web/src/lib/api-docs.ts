export interface MethodParam {
  name: string;
  required: boolean;
  type: string;
  description: string;
}

export interface MethodDoc {
  id: string;
  package: string;
  method: string;
  http: "GET" | "POST";
  auth: "api_key" | "signed" | "session";
  description: string;
  params: MethodParam[];
  sample: Record<string, unknown>;
}

const P = (name: string, required: boolean, type: string, description: string): MethodParam => ({ name, required, type, description });

export const METHOD_DOCS: MethodDoc[] = [
  {
    id: "auth.getToken", package: "auth", method: "getToken", http: "GET", auth: "signed",
    description: "Fetch a request token for web authentication.",
    params: [P("api_key", true, "string", "Your API key"), P("api_sig", true, "string", "Method signature")],
    sample: { token: "0123456789abcdef0123456789abcdef" },
  },
  {
    id: "auth.getSession", package: "auth", method: "getSession", http: "GET", auth: "signed",
    description: "Exchange an authorized token for a session key.",
    params: [P("api_key", true, "string", "Your API key"), P("token", true, "string", "Authorized request token"), P("api_sig", true, "string", "Method signature")],
    sample: { session: { name: "username", key: "session_key_here", subscriber: "0" } },
  },
  {
    id: "auth.getMobileSession", package: "auth", method: "getMobileSession", http: "POST", auth: "signed",
    description: "Authenticate with username/password and get a session key.",
    params: [P("api_key", true, "string", "Your API key"), P("username", true, "string", "Username"), P("password", true, "string", "Password"), P("api_sig", true, "string", "Method signature")],
    sample: { session: { name: "username", key: "session_key_here", subscriber: "0" } },
  },
  {
    id: "track.updateNowPlaying", package: "track", method: "updateNowPlaying", http: "POST", auth: "session",
    description: "Update the currently playing track for a user.",
    params: [P("api_key", true, "string", "Your API key"), P("sk", true, "string", "Session key"), P("api_sig", true, "string", "Method signature"), P("artist", true, "string", "Artist name"), P("track", true, "string", "Track name"), P("album", false, "string", "Album name"), P("duration", false, "number", "Track duration in seconds")],
    sample: { nowplaying: { artist: { "#text": "Ken Carson" }, track: { "#text": "DIS 1 GOT IT" }, ignoredMessage: { code: "0", "#text": "" } } },
  },
  {
    id: "track.scrobble", package: "track", method: "scrobble", http: "POST", auth: "session",
    description: "Scrobble one or more tracks (up to 50 per request).",
    params: [P("api_key", true, "string", "Your API key"), P("sk", true, "string", "Session key"), P("api_sig", true, "string", "Method signature"), P("artist[i]", true, "string", "Artist name"), P("track[i]", true, "string", "Track name"), P("timestamp[i]", true, "number", "UNIX timestamp in seconds"), P("album[i]", false, "string", "Album name")],
    sample: { scrobbles: { "@attr": { accepted: "1", ignored: "0" }, scrobble: { artist: { "#text": "Ken Carson" }, track: { "#text": "DIS 1 GOT IT" }, timestamp: "1710000000" } } },
  },
  {
    id: "track.love", package: "track", method: "love", http: "POST", auth: "session",
    description: "Love a track.",
    params: [P("api_key", true, "string", "Your API key"), P("sk", true, "string", "Session key"), P("api_sig", true, "string", "Method signature"), P("artist", true, "string", "Artist name"), P("track", true, "string", "Track name")],
    sample: {},
  },
  {
    id: "track.unlove", package: "track", method: "unlove", http: "POST", auth: "session",
    description: "Unlove a track.",
    params: [P("api_key", true, "string", "Your API key"), P("sk", true, "string", "Session key"), P("api_sig", true, "string", "Method signature"), P("artist", true, "string", "Artist name"), P("track", true, "string", "Track name")],
    sample: {},
  },
  {
    id: "track.getInfo", package: "track", method: "getInfo", http: "GET", auth: "api_key",
    description: "Get metadata for a track.",
    params: [P("api_key", true, "string", "Your API key"), P("artist", true, "string", "Artist name"), P("track", true, "string", "Track name")],
    sample: { track: { name: "DIS 1 GOT IT", artist: { name: "Ken Carson" }, duration: "180000" } },
  },
  {
    id: "track.search", package: "track", method: "search", http: "GET", auth: "api_key",
    description: "Search for tracks.",
    params: [P("api_key", true, "string", "Your API key"), P("track", true, "string", "Track name"), P("limit", false, "number", "Results per page"), P("page", false, "number", "Page number")],
    sample: { results: { trackmatches: { track: [{ name: "DIS 1 GOT IT", artist: "Ken Carson" }] } } },
  },
  {
    id: "user.getInfo", package: "user", method: "getInfo", http: "GET", auth: "api_key",
    description: "Get profile information for a user.",
    params: [P("api_key", true, "string", "Your API key"), P("user", true, "string", "Username")],
    sample: { user: { name: "aaryn", playcount: "20", registered: { unixtime: "1710000000" } } },
  },
  {
    id: "user.getRecentTracks", package: "user", method: "getRecentTracks", http: "GET", auth: "api_key",
    description: "Get recent tracks listened to by a user.",
    params: [P("api_key", true, "string", "Your API key"), P("user", true, "string", "Username"), P("limit", false, "number", "Max 200"), P("page", false, "number", "Page number"), P("from", false, "number", "UNIX timestamp"), P("to", false, "number", "UNIX timestamp")],
    sample: { recenttracks: { "@attr": { user: "aaryn", page: "1", total: "20" }, track: [{ name: "DIS 1 GOT IT", artist: { "#text": "Ken Carson" } }] } },
  },
  {
    id: "user.getTopTracks", package: "user", method: "getTopTracks", http: "GET", auth: "api_key",
    description: "Get top tracks for a user.",
    params: [P("api_key", true, "string", "Your API key"), P("user", true, "string", "Username"), P("period", false, "string", "overall|7day|1month|3month|6month|12month"), P("limit", false, "number", "Max 200"), P("page", false, "number", "Page number")],
    sample: { toptracks: { track: [{ name: "DIS 1 GOT IT", playcount: "6" }] } },
  },
  {
    id: "user.getTopArtists", package: "user", method: "getTopArtists", http: "GET", auth: "api_key",
    description: "Get top artists for a user.",
    params: [P("api_key", true, "string", "Your API key"), P("user", true, "string", "Username"), P("period", false, "string", "overall|7day|1month|3month|6month|12month")],
    sample: { topartists: { artist: [{ name: "Ken Carson", playcount: "9" }] } },
  },
  {
    id: "user.getTopAlbums", package: "user", method: "getTopAlbums", http: "GET", auth: "api_key",
    description: "Get top albums for a user.",
    params: [P("api_key", true, "string", "Your API key"), P("user", true, "string", "Username"), P("period", false, "string", "overall|7day|1month|3month|6month|12month")],
    sample: { topalbums: { album: [{ name: "Album", playcount: "5" }] } },
  },
  {
    id: "user.getLovedTracks", package: "user", method: "getLovedTracks", http: "GET", auth: "api_key",
    description: "Get loved tracks for a user.",
    params: [P("api_key", true, "string", "Your API key"), P("user", true, "string", "Username"), P("limit", false, "number", "Max 200"), P("page", false, "number", "Page number")],
    sample: { lovedtracks: { track: [{ name: "DIS 1 GOT IT", artist: { name: "Ken Carson" } }] } },
  },
  {
    id: "artist.getInfo", package: "artist", method: "getInfo", http: "GET", auth: "api_key",
    description: "Get metadata for an artist.",
    params: [P("api_key", true, "string", "Your API key"), P("artist", true, "string", "Artist name")],
    sample: { artist: { name: "Ken Carson", stats: { playcount: "9" } } },
  },
  {
    id: "artist.search", package: "artist", method: "search", http: "GET", auth: "api_key",
    description: "Search for artists.",
    params: [P("api_key", true, "string", "Your API key"), P("artist", true, "string", "Artist name")],
    sample: { results: { artistmatches: { artist: [{ name: "Ken Carson" }] } } },
  },
  {
    id: "album.getInfo", package: "album", method: "getInfo", http: "GET", auth: "api_key",
    description: "Get metadata for an album.",
    params: [P("api_key", true, "string", "Your API key"), P("artist", true, "string", "Artist name"), P("album", true, "string", "Album name")],
    sample: { album: { name: "Album", artist: "Ken Carson" } },
  },
  {
    id: "album.search", package: "album", method: "search", http: "GET", auth: "api_key",
    description: "Search for albums.",
    params: [P("api_key", true, "string", "Your API key"), P("album", true, "string", "Album name")],
    sample: { results: { albummatches: { album: [{ name: "Album", artist: "Ken Carson" }] } } },
  },
  {
    id: "chart.getTopTracks", package: "chart", method: "getTopTracks", http: "GET", auth: "api_key",
    description: "Get top tracks across the platform.",
    params: [P("api_key", true, "string", "Your API key"), P("limit", false, "number", "Max 100"), P("page", false, "number", "Page number")],
    sample: { tracks: { track: [{ name: "DIS 1 GOT IT", playcount: "6" }] } },
  },
  {
    id: "chart.getTopArtists", package: "chart", method: "getTopArtists", http: "GET", auth: "api_key",
    description: "Get top artists across the platform.",
    params: [P("api_key", true, "string", "Your API key"), P("limit", false, "number", "Max 100"), P("page", false, "number", "Page number")],
    sample: { artists: { artist: [{ name: "Ken Carson", playcount: "9" }] } },
  },
];

export const DOC_PACKAGES = ["album", "artist", "auth", "chart", "track", "user"] as const;
