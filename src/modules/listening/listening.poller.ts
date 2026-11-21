import { AppError } from "../../util/errors.js";
import type { Logger } from "../../util/logger.js";
import { SpotifyRateLimitError } from "../spotify/spotify.client.js";
import type { SpotifyService } from "../spotify/spotify.service.js";
import type { ListeningService } from "./listening.service.js";

export interface ListeningPollerConfig {
  intervalMs: number;
  concurrency: number;
}

export class ListeningPoller {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private polling = false;

  constructor(
    private readonly spotifyService: SpotifyService,
    private readonly listeningService: ListeningService,
    private readonly logger: Logger,
    private readonly config: ListeningPollerConfig,
  ) {}

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.timer = setInterval(() => {
      void this.poll();
    }, this.config.intervalMs);
    void this.poll();
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    while (this.polling) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 25);
      });
    }
  }

  async poll(): Promise<void> {
    if (this.polling || !this.running) {
      return;
    }
    this.polling = true;
    try {
      const accounts = await this.spotifyService.listActiveAccounts();
      await this.runWithConcurrency(accounts, this.config.concurrency, async (account) => {
        await this.pollAccount(account);
      });
    } catch (error) {
      this.logger.error("poll cycle failed", { error: error instanceof Error ? error.message : "unknown" });
    } finally {
      this.polling = false;
    }
  }

  private async pollAccount(account: Awaited<ReturnType<SpotifyService["listActiveAccounts"]>>[number]): Promise<void> {
    try {
      const current = await this.spotifyService.getCurrentlyPlayingForAccount(account);
      await this.listeningService.processCurrentPlayback(account.userId, current, new Date());
    } catch (error) {
      if (error instanceof SpotifyRateLimitError) {
        this.logger.warn("spotify rate limited", {
          userId: account.userId,
          retryAfterSeconds: error.retryAfterSeconds ?? null,
        });
        return;
      }
      if (error instanceof AppError && error.code === "SPOTIFY_REAUTH_REQUIRED") {
        this.logger.warn("spotify account requires reauthorization", { userId: account.userId });
        return;
      }
      this.logger.warn("failed to poll spotify account", {
        userId: account.userId,
        error: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  private async runWithConcurrency<T>(items: T[], concurrency: number, worker: (item: T) => Promise<void>): Promise<void> {
    const queue = [...items];
    const runners = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      for (;;) {
        const item = queue.shift();
        if (!item) {
          return;
        }
        await worker(item);
      }
    });
    await Promise.all(runners);
  }
}
