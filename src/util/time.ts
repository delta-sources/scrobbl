export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function now(): Date {
  return new Date();
}

export function toUnixMs(date: Date): number {
  return date.getTime();
}
