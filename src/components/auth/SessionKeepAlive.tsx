"use client";

import { useEffect } from "react";

// Access tokens live 15 minutes (see src/lib/auth/jwt.ts). A plain interval
// isn't enough to keep them fresh: browsers throttle or freeze timers in
// background tabs and while a laptop sleeps, so coming back to a tab after a
// while used to mean a silent "Unauthorized" on the next save or upload.
//
// So, three layers:
//  1. renew on an interval while the tab is open;
//  2. renew as soon as the tab becomes visible / focused again if it's been a
//     while;
//  3. if an API call still comes back 401/403, renew once and replay it — the
//     admin never sees the error unless their session is truly over.
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const STALE_AFTER_MS = 5 * 60 * 1000;
/** Another tab renewed this recently → the shared cookie is already fresh. */
const RECENT_MS = 20 * 1000;
const STAMP_KEY = "pp:auth:refreshed-at";

let installed = false;
let inflight: Promise<void> | null = null;
let nativeFetch: typeof fetch;

function lastRefresh() {
  try {
    return Number(localStorage.getItem(STAMP_KEY)) || 0;
  } catch {
    return 0;
  }
}

async function doRefresh() {
  // Cookies are shared by every tab, and refresh tokens are single-use, so two
  // tabs renewing at once would trip reuse detection. Serialise across tabs
  // and skip if someone else just did it.
  const run = async () => {
    if (Date.now() - lastRefresh() < RECENT_MS) return;
    const res = await nativeFetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" });
    if (res.ok) {
      try {
        localStorage.setItem(STAMP_KEY, String(Date.now()));
      } catch {}
    }
  };
  if (typeof navigator !== "undefined" && navigator.locks) {
    await navigator.locks.request("pp-auth-refresh", run);
  } else {
    await run();
  }
}

/** One renewal at a time per tab; concurrent callers share it. */
function refreshSession() {
  inflight ??= doRefresh()
    .catch(() => {})
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function isOwnApi(input: RequestInfo | URL) {
  if (input instanceof Request) return false; // body may be single-use; leave alone
  const url = new URL(String(input), window.location.href);
  return (
    url.origin === window.location.origin &&
    url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/api/auth/")
  );
}

function installFetchRetry() {
  if (installed) return;
  installed = true;
  nativeFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = await nativeFetch(input, init);
    if ((res.status !== 401 && res.status !== 403) || !isOwnApi(input)) return res;
    // A ReadableStream body can't be sent twice.
    if (init?.body instanceof ReadableStream) return res;

    await refreshSession();
    return nativeFetch(input, init);
  };
}

export function SessionKeepAlive() {
  useEffect(() => {
    installFetchRetry();

    const refreshIfStale = () => {
      if (document.visibilityState === "visible" && Date.now() - lastRefresh() > STALE_AFTER_MS) {
        void refreshSession();
      }
    };

    refreshIfStale();
    const id = setInterval(() => void refreshSession(), REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refreshIfStale);
    window.addEventListener("focus", refreshIfStale);
    window.addEventListener("online", refreshIfStale);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refreshIfStale);
      window.removeEventListener("focus", refreshIfStale);
      window.removeEventListener("online", refreshIfStale);
    };
  }, []);

  return null;
}
