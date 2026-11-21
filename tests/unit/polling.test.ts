import { describe, expect, it, vi } from "vitest";
import { ListeningPoller } from "../../src/modules/listening/listening.poller.js";

function createPoller(accounts: { userId: string }[], currentByUser: Record<string, unknown> = {}) {
  const spotifyService = {
    listActiveAccounts: vi.fn().mockResolvedValue(accounts),
    getCurrentlyPlayingForAccount: vi.fn().mockImplementation((account: { userId: string }) => Promise.resolve(currentByUser[account.userId] ?? null)),
  };
  const listeningService = {
    processCurrentPlayback: vi.fn().mockResolvedValue(undefined),
  };
  const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const poller = new ListeningPoller(spotifyService as never, listeningService as never, logger, {
    intervalMs: 15000,
    concurrency: 2,
  });
  return { poller, spotifyService, listeningService, logger };
}

describe("ListeningPoller", () => {
  it("polls active accounts and processes playback", async () => {
    const { poller, listeningService } = createPoller([{ userId: "u1" }, { userId: "u2" }], {
      u1: { isPlaying: true, progressMs: 1, timestamp: 1, currentlyPlayingType: "track", track: null },
    });
    (poller as unknown as { running: boolean }).running = true;
    await poller.poll();
    expect(listeningService.processCurrentPlayback).toHaveBeenCalledTimes(2);
  });

  it("isolates errors between users", async () => {
    const { poller, spotifyService, listeningService, logger } = createPoller([{ userId: "u1" }, { userId: "u2" }]);
    spotifyService.getCurrentlyPlayingForAccount
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(null);
    (poller as unknown as { running: boolean }).running = true;
    await poller.poll();
    expect(listeningService.processCurrentPlayback).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalled();
  });
});
