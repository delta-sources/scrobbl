import { describe, expect, it, vi } from "vitest";
import { TrackService } from "../../src/modules/tracks/track.service.js";

function createService() {
  const repo = {
    upsertBySpotifyId: vi.fn().mockResolvedValue({ id: "t1", spotifyTrackId: "sp1" }),
    upsertByProvider: vi.fn().mockResolvedValue({ id: "t2", spotifyTrackId: null }),
    createGeneric: vi.fn().mockResolvedValue({ id: "t3", spotifyTrackId: null }),
    findByProvider: vi.fn(),
    findById: vi.fn(),
  };
  return { service: new TrackService(repo as never), repo };
}

describe("TrackService", () => {
  it("uses provider identifier when provider and providerTrackId are present", async () => {
    const { service, repo } = createService();
    await service.ensureTrack({
      provider: "youtube_music",
      providerTrackId: "yt-123",
      name: "Song",
      albumName: "Album",
      albumArtist: "Artist",
      artists: ["Artist"],
      durationMs: 180000,
      albumImageUrl: "https://img.test/a.jpg",
    });
    expect(repo.upsertByProvider).toHaveBeenCalledWith("youtube_music", "yt-123", expect.objectContaining({ name: "Song" }));
    expect(repo.upsertBySpotifyId).not.toHaveBeenCalled();
  });

  it("falls back to spotifyTrackId for spotify compatibility", async () => {
    const { service, repo } = createService();
    await service.ensureTrack({
      spotifyTrackId: "sp-1",
      name: "Song",
      albumName: "Album",
      albumArtist: "Artist",
      artists: ["Artist"],
      durationMs: 180000,
    });
    expect(repo.upsertBySpotifyId).toHaveBeenCalled();
  });

  it("creates generic track when no provider id is available", async () => {
    const { service, repo } = createService();
    await service.ensureTrack({
      name: "Song",
      albumName: "Album",
      albumArtist: "Artist",
      artists: ["Artist"],
      durationMs: 180000,
    });
    expect(repo.createGeneric).toHaveBeenCalled();
  });
});
