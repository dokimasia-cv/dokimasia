const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Registers public/sw.js so repeat visits load from cache and the app works
// offline. Production only: in dev a cache would hide edits.
export function registerOffline() {
  if (
    process.env.NODE_ENV !== "production" ||
    typeof navigator === "undefined" ||
    !("serviceWorker" in navigator)
  )
    return;
  navigator.serviceWorker
    .register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` })
    .catch(() => {});
}
