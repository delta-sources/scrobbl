import "dotenv/config";

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing env ${name}`);
  return value;
}

export const config = {
  token: required("DISCORD_TOKEN"),
  clientId: required("DISCORD_CLIENT_ID"),
  webUrl: (process.env.SCROBBL_WEB_URL || "http://localhost:3001").replace(/\/$/, ""),
  apiUrl: (process.env.SCROBBL_API_URL || "http://localhost:3000").replace(/\/$/, ""),
  apiKey: required("SCROBBL_API_KEY"),
};

/** Scrobbl brand green */
export const BRAND_COLOR = 0x2a7a5d;
