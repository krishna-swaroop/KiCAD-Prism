import { fetchJson } from "@/lib/api";
import type { ActiveSession, AuthConfig, PasswordLoginResult, User } from "@/types/auth";

const AUTH_CALLBACK_PATH = "/auth/callback";

interface LoginRequest {
  code: string;
  state: string;
  redirectUri: string;
}

export function getOidcAuthRedirectUri() {
  return `${window.location.origin}${AUTH_CALLBACK_PATH}`;
}

export function isAuthCallbackPath() {
  return window.location.pathname === AUTH_CALLBACK_PATH;
}

/**
 * Ask the backend to start a login.
 *
 * State, nonce, and the PKCE verifier are generated server-side and pinned to this
 * browser through an HttpOnly cookie, so nothing security-relevant is stored in
 * sessionStorage where page scripts could read or overwrite it.
 */
export async function startOidcLogin() {
  const { authorization_url } = await fetchJson<{ authorization_url: string }>(
    "/api/auth/login/start",
    { method: "POST" },
    "Failed to start sign-in"
  );
  return authorization_url;
}

let cachedAuthConfig: Promise<AuthConfig> | null = null;

export function resetAuthConfigCache() {
  cachedAuthConfig = null;
  commentLiveAvailability = null;
}

export function fetchAuthConfig(signal?: AbortSignal) {
  if (signal?.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }
  if (!cachedAuthConfig) {
    cachedAuthConfig = fetchJson<AuthConfig>(
      "/api/auth/config",
      undefined,
      "Failed to fetch auth config"
    ).catch((err) => {
      cachedAuthConfig = null;
      throw err;
    });
  }
  if (!signal) {
    return cachedAuthConfig;
  }
  return new Promise<AuthConfig>((resolve, reject) => {
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    cachedAuthConfig!.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
}

let commentLiveAvailability: Promise<boolean> | null = null;

/**
 * Whether the backend streams comment changes (PRISM_COMMENT_LIVE_ENABLED).
 * Off, its socket closes immediately, so the client polls instead. A failed
 * config read keeps the socket: the setting is on unless the backend says off.
 */
export function commentLiveAvailable(): Promise<boolean> {
  commentLiveAvailability ??= fetchAuthConfig().then(
    (config) => config.comment_live_enabled !== false,
    () => {
      // Not remembered: the next caller asks again.
      commentLiveAvailability = null;
      return true;
    },
  );
  return commentLiveAvailability;
}

export function fetchCurrentUser(signal?: AbortSignal) {
  return fetchJson<User>(
    "/api/auth/me",
    signal ? { signal } : undefined,
    "Failed to fetch current user"
  );
}

export function exchangeOidcAuthCode(code: string, state: string) {
  const payload: LoginRequest = {
    code,
    state,
    redirectUri: getOidcAuthRedirectUri(),
  };

  return fetchJson<User>(
    "/api/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Authentication failed"
  );
}

export function loginWithPassword(email: string, password: string, rememberMe: boolean) {
  return fetchJson<PasswordLoginResult>(
    "/api/auth/login/password",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, remember_me: rememberMe }),
    },
    "Sign-in failed"
  );
}

export function changeOwnPassword(currentPassword: string, newPassword: string) {
  return fetchJson<{ success: boolean }>(
    "/api/auth/password/change",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    },
    "Failed to change password"
  );
}

export function fetchActiveSessions(signal?: AbortSignal) {
  return fetchJson<ActiveSession[]>(
    "/api/auth/sessions",
    signal ? { signal } : undefined,
    "Failed to load active sessions"
  );
}

export function revokeOtherSessions() {
  return fetchJson<{ revoked: number }>(
    "/api/auth/sessions/revoke-others",
    { method: "POST" },
    "Failed to sign out other sessions"
  );
}

const LOGIN_NEXT_KEY = "kicad_prism_login_next";

// `?next` only ever drives post-login in-app navigation, and both this stash
// path and consumeStashedLoginNext() independently enforce same-origin — no
// privileged action is reachable from a crafted link.
export function sameOriginNextPath(): string | null {
  // react-doctor-disable-next-line react-doctor/url-prefilled-privileged-action
  const raw = new URLSearchParams(window.location.search).get("next");
  if (!raw) return null;
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return raw.startsWith("/") ? raw : null;
  }
}

export function stashLoginNext(): void {
  const next = sameOriginNextPath();
  if (next) window.sessionStorage.setItem(LOGIN_NEXT_KEY, next);
}

/**
 * Remember exactly where the user was when a mid-session 401 hit, so the
 * post-login redirect returns them to the same workspace, tab, and dialog.
 */
export function stashCurrentLocation(): void {
  const next = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next && !next.startsWith("/auth/callback")) {
    window.sessionStorage.setItem(LOGIN_NEXT_KEY, next);
  }
}

export function consumeStashedLoginNext(): string | null {
  const stored = window.sessionStorage.getItem(LOGIN_NEXT_KEY);
  if (stored) window.sessionStorage.removeItem(LOGIN_NEXT_KEY);
  const candidate = stored || sameOriginNextPath();
  if (!candidate) return null;
  try {
    const url = new URL(candidate, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return candidate.startsWith("/") ? candidate : null;
  }
}
