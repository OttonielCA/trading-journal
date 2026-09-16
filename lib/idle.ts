/**
 * Run `task` once the browser is idle. Used to warm lazily-loaded chunks after
 * the shell has painted, without delaying first paint. Falls back to a short
 * timeout where `requestIdleCallback` is unavailable (Safari).
 */
export function whenIdle(task: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(() => task());
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, 1200);
  return () => window.clearTimeout(id);
}
