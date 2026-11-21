import { describe, expect, it, vi } from "vitest";
import { ScrobbleService } from "../../src/modules/scrobbles/scrobble.service.js";

function createService(overrides?: { createIfNotExists?: ReturnType<typeof vi.fn> }) {
  const scrobbleRepository = {
    createIfNotExists: overrides?.createIfNotExists ?? vi.fn().mockResolvedValue({ id: "scrobble-1" }),
    listByUser: vi.fn(),
  };
  const trackService = {
    ensureTrack: vi.fn().mockResolvedValue({ id: "track-1" }),
  };
  const service = new ScrobbleService(scrobbleRepository as never, trackService as never, {
    minTrackMs: 30000,
    maxPercent: 0.5,
    maxMs: 240000,
  });
  return { service, scrobbleRepository, trackService };
}

const candidate = {
  userId: "user-1",
  track: {
    spotifyTrackId: "spotify-track-1",
    name: "Song",
    albumName: "Album",
    albumArtist: "Album Artist",
    artists: ["Artist"],
    durationMs: 200000,
  },
  playedAt: new Date("2026-01-01T00:00:00.000Z"),
  source: "spotify" as const,
};

describe("ScrobbleService", () => {
  it("rejects tracks that are 30 seconds or shorter", () => {
    const { service } = createService();
    expect(service.isQualified(30000, 30000)).toBe(false);
    expect(service.isQualified(29000, 29000)).toBe(false);
  });

  it("qualifies at half duration for short tracks", () => {
    const { service } = createService();
    expect(service.isQualified(200000, 99999)).toBe(false);
    expect(service.isQualified(200000, 100000)).toBe(true);
  });

  it("qualifies at 4 minutes for long tracks", () => {
    const { service } = createService();
    expect(service.isQualified(600000, 239999)).toBe(false);
    expect(service.isQualified(600000, 240000)).toBe(true);
  });

  it("does not store unqualified scrobbles", async () => {
    const { service, scrobbleRepository, trackService } = createService();
    const result = await service.submitIfQualified(candidate, 1000);
    expect(result).toEqual({ qualified: false, created: false });
    expect(trackService.ensureTrack).not.toHaveBeenCalled();
    expect(scrobbleRepository.createIfNotExists).not.toHaveBeenCalled();
  });

  it("stores qualified scrobbles", async () => {
    const { service, scrobbleRepository, trackService } = createService();
    const result = await service.submitIfQualified(candidate, 120000);
    expect(result).toEqual({ qualified: true, created: true, id: "scrobble-1" });
    expect(trackService.ensureTrack).toHaveBeenCalledOnce();
    expect(scrobbleRepository.createIfNotExists).toHaveBeenCalledOnce();
  });

  it("treats duplicate inserts as idempotent", async () => {
    const { service } = createService({ createIfNotExists: vi.fn().mockResolvedValue(null) });
    const result = await service.submitIfQualified(candidate, 120000);
    expect(result).toEqual({ qualified: true, created: false });
  });

  it("supports generic provider scrobbles and returns created scrobble", async () => {
    const { service, trackService, scrobbleRepository } = createService();
    trackService.ensureTrack.mockResolvedValue({
      id: "track-2",
      spotifyTrackId: null,
      name: "YT Song",
      albumName: "YT Album",
      albumArtist: "YT Artist",
      artists: ["YT Artist"],
      durationMs: 180000,
      albumImageUrl: "https://img.test/yt.jpg",
      createdAt: new Date(),
    });
    const result = await service.submit({
      userId: "user-1",
      source: "youtube_music",
      playedAt: new Date("2026-01-01T00:00:00.000Z"),
      track: {
        provider: "youtube_music",
        providerTrackId: "yt-1",
        name: "YT Song",
        albumName: "YT Album",
        albumArtist: "YT Artist",
        artists: ["YT Artist"],
        durationMs: 180000,
        albumImageUrl: "https://img.test/yt.jpg",
      },
    }, 120000);

    expect(result.qualified).toBe(true);
    expect(result.created).toBe(true);
    expect(result.scrobble?.source).toBe("youtube_music");
    expect(trackService.ensureTrack).toHaveBeenCalledWith(expect.objectContaining({ provider: "youtube_music", providerTrackId: "yt-1" }));
    expect(scrobbleRepository.createIfNotExists).toHaveBeenCalledWith(expect.objectContaining({ source: "youtube_music" }));
  });
});
