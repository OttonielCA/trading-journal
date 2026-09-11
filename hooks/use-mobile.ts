import { useSyncExternalStore } from "react"

const MOBILE_BREAKPOINT = 640
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function subscribe(callback: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

function getSnapshot() {
  return window.matchMedia(QUERY).matches
}

function getServerSnapshot() {
  return false
}

/**
 * True below the `sm` breakpoint. Uses useSyncExternalStore so SSR renders the
 * desktop tree and the client swaps after hydration without a mismatch.
 */
export function useIsMobile() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
