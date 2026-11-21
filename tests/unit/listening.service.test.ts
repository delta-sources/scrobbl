import { describe, expect, it, vi } from "vitest";
import { ListeningService } from "../../src/modules/listening/listening.service.js";

function createScrobbleService() {
  return {
    submitIfQualified: vi.fn().mockResolvedValue({ qualified: false, created: false }),
    isQualified: vi.fn(),
    listScrobbles: vi.fn(),
  };
}

function playback(trackId: string, progressMs: number, isPlaying = true) {
  return {
    isPlaying,
    progressMs,
    timestamp: Date.now(),
    currentlyPlayingType: "track",
    track: {
      spotifyTrackId: trackId,
      name: "Song",
      albumName: "Album",
      albumArtist: "Album Artist",
      artists: ["Artist"],
      durationMs: 200000,
    },
  };
}

describe("ListeningService", () => {
  it("accumulates progress and submits when qualified", async () => {
    const scrobbleService = createScrobbleService();
    scrobbleService.submitIfQualified.mockResolvedValue({ qualified: false, created: false });
    const service = new ListeningService(scrobbleService as never);

    await service.processCurrentPlayback("u1", playback("t1", 0), new Date("2026-01-01T00:00:00.000Z"));
    await service.processCurrentPlayback("u1", playback("t1", 15000), new Date("2026-01-01T00:00:15.000Z"));
    await service.processCurrentPlayback("u1", playback("t1", 30000), new Date("2026-01-01T00:00:30.000Z"));

    const lastCall = scrobbleService.submitIfQualified.mock.calls.at(-1) as [{ track: { spotifyTrackId: string } }, number] | undefined;
    expect(lastCall?.[1]).toBe(30000);
  });

  it("finalizes previous track on track change", async () => {
    const scrobbleService = createScrobbleService();
    scrobbleService.submitIfQualified.mockResolvedValue({ qualified: true, created: true, id: "s1" });
    const service = new ListeningService(scrobbleService as never);

    await service.processCurrentPlayback("u1", playback("t1", 10000), new Date("2026-01-01T00:00:00.000Z"));
    await service.processCurrentPlayback("u1", playback("t1", 110000), new Date("2026-01-01T00:01:40.000Z"));
    await service.processCurrentPlayback("u1", playback("t2", 1000), new Date("2026-01-01T00:03:30.000Z"));

    expect(scrobbleService.submitIfQualified).toHaveBeenCalled();
    const calls = scrobbleService.submitIfQualified.mock.calls as [{ track: { spotifyTrackId: string } }, number][];
    expect(calls[0]?.[0].track.spotifyTrackId).toBe("t1");
  });

  it("does not assume unavailable playback means stopped", async () => {
    const scrobbleService = createScrobbleService();
    scrobbleService.submitIfQualified.mockResolvedValue({ qualified: false, created: false });
    const service = new ListeningService(scrobbleService as never);

    await service.processCurrentPlayback("u1", playback("t1", 10000), new Date("2026-01-01T00:00:10.000Z"));
    await service.processCurrentPlayback("u1", null, new Date("2026-01-01T00:00:25.000Z"));
    await service.processCurrentPlayback("u1", playback("t1", 25000), new Date("2026-01-01T00:00:40.000Z"));

    const lastCall = scrobbleService.submitIfQualified.mock.calls.at(-1) as [{ track: { spotifyTrackId: string } }, number] | undefined;
    expect(lastCall?.[0].track.spotifyTrackId).toBe("t1");
    expect(lastCall?.[1]).toBe(15000);
  });

  it("ignores seek jumps when accumulating progress", async () => {
    const scrobbleService = createScrobbleService();
    scrobbleService.submitIfQualified.mockResolvedValue({ qualified: false, created: false });
    const service = new ListeningService(scrobbleService as never);

    await service.processCurrentPlayback("u1", playback("t1", 10000), new Date("2026-01-01T00:00:00.000Z"));
    await service.processCurrentPlayback("u1", playback("t1", 180000), new Date("2026-01-01T00:00:15.000Z"));

    const lastCall = scrobbleService.submitIfQualified.mock.calls.at(-1) as [{ track: { spotifyTrackId: string } }, number] | undefined;
    expect(lastCall?.[1]).toBe(0);
  });
});
