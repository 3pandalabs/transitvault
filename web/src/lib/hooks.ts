"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

type Result<T> = { key: string; data?: T; error?: unknown };

/**
 * Loads `fn()` whenever `key` changes (or reload() is called). Loading is
 * derived from "the last result belongs to a different key" rather than set
 * synchronously inside the effect, which keeps React 19's effect lint rules
 * happy and avoids a flash of stale error state.
 */
export function useAsync<T>(fn: () => Promise<T>, key: string | null) {
  const fnRef = useRef(fn);
  useLayoutEffect(() => {
    fnRef.current = fn;
  });
  const [tick, setTick] = useState(0);
  const fullKey = key === null ? null : `${key}#${tick}`;
  const [res, setRes] = useState<Result<T> | null>(null);

  useEffect(() => {
    if (fullKey === null) return;
    let alive = true;
    fnRef.current().then(
      (data) => alive && setRes({ key: fullKey, data }),
      (error) => alive && setRes({ key: fullKey, error }),
    );
    return () => {
      alive = false;
    };
  }, [fullKey]);

  const loading = fullKey !== null && res?.key !== fullKey;
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback(
    (data: T) => setRes((r) => ({ key: r?.key ?? "", data })),
    [],
  );
  return {
    data: res?.data,
    error: loading ? undefined : res?.error,
    loading,
    reload,
    setData,
  };
}

const noopSubscribe = () => () => undefined;

/**
 * The `?next=` path to land on after sign-in/sign-up, or null. Only same-site
 * absolute paths are honoured (no `//host` or `/\host`), so it can't be used as
 * an open redirect. Read via useSyncExternalStore so the auth pages don't need
 * a Suspense boundary for useSearchParams.
 */
export function useNextPath(): string | null {
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("next"),
    () => null,
  );
  return raw && /^\/(?![/\\])/.test(raw) ? raw : null;
}

/** Wraps an async action with busy + error state for buttons/forms. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (fn: () => Promise<unknown>, toMessage: (e: unknown) => string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(toMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}

/**
 * One query-string value, read without useSearchParams (which would need a
 * Suspense boundary for the static build). Null during SSR.
 */
export function useQueryParam(name: string): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}

/** True on a device set to India time. Used for signed-out visitors only: an account's own market always wins. */
export function isIndiaDevice(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return false;
  }
}

/**
 * True when the site is running inside our Android TWA (package
 * com.threepandalabs.transitvault), which always loads with an
 * `android-app://<package>` document.referrer (the custom-tabs fallback does
 * too). Persisted to sessionStorage because the referrer is only reliable on
 * the initial document and is lost after a hard reload on a deep link.
 *
 * Used to keep paid help web-only: the Stripe flow is hidden in the app so
 * in-app purchases stay off Google Play billing. Plain function, not a hook —
 * false during SSR, so callers must only branch on it once client data exists.
 */
export function isInAndroidApp(): boolean {
  if (typeof window === "undefined") return false;
  const fromReferrer = document.referrer.startsWith("android-app://com.threepandalabs.transitvault");
  try {
    if (sessionStorage.getItem("tv-app") === "1") return true;
    if (fromReferrer) sessionStorage.setItem("tv-app", "1");
  } catch {
    // sessionStorage can throw in private modes; fall back to the referrer.
  }
  return fromReferrer;
}
