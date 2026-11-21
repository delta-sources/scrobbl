import { sleep } from "./time.js";

export interface RetryOptions {
  attempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  getRetryAfterMs?: (error: unknown) => number | undefined;
}

export async function withRetry<T>(operation: () => Promise<T>, options: RetryOptions): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      return await operation();
    } catch (error) {
      attempt += 1;
      const canRetry = attempt < options.attempts && (options.shouldRetry?.(error, attempt) ?? true);
      if (!canRetry) {
        throw error;
      }
      const retryAfterMs = options.getRetryAfterMs?.(error);
      const exponential = Math.min(options.maxDelayMs, options.baseDelayMs * 2 ** (attempt - 1));
      const jitter = Math.floor(Math.random() * 250);
      const delayMs = Math.max(retryAfterMs ?? 0, exponential + jitter);
      await sleep(delayMs);
    }
  }
}
