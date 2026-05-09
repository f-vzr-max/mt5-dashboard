/**
 * Lightweight tail-throttle: returns a callable that fires the latest call
 * at most once per `intervalMs`. The trailing call is preserved (so the
 * final value never gets dropped). Suitable for coalescing Realtime bursts.
 */
export function createTrailingThrottle<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  intervalMs: number,
): {
  call: (...args: TArgs) => void
  flush: () => void
  cancel: () => void
} {
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending: TArgs | null = null
  let lastRun = 0

  function fire(): void {
    if (!pending) return
    const args = pending
    pending = null
    lastRun = Date.now()
    timer = null
    fn(...args)
  }

  function call(...args: TArgs): void {
    pending = args
    if (timer) return
    const elapsed = Date.now() - lastRun
    const wait = elapsed >= intervalMs ? 0 : intervalMs - elapsed
    timer = setTimeout(fire, wait)
  }

  function flush(): void {
    if (timer) clearTimeout(timer)
    timer = null
    fire()
  }

  function cancel(): void {
    if (timer) clearTimeout(timer)
    timer = null
    pending = null
  }

  return { call, flush, cancel }
}
