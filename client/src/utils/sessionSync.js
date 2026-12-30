// src/utils/sessionSync.js
import toast from "react-hot-toast";
import { isPlaceholderToken, useAuthStore } from "../store/useAuthStore";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let interceptorInstalled = false;
let lastForcedLogoutAt = 0;

const triggerForcedLogout = (message, onNavigateLogin) => {
  const now = Date.now();
  const store = useAuthStore.getState();
  if (!store.isLoggedIn()) return;

  store.syncExternalLogout();

  if (now - lastForcedLogoutAt > 2500) {
    lastForcedLogoutAt = now;
    toast.error(message, { duration: 5000 });
  }

  if (typeof onNavigateLogin === "function") {
    onNavigateLogin();
  }
};

/**
 * Wraps window.fetch so any 401 SESSION_REPLACED from the backend immediately logs out stale devices/tabs.
 */
export const installSessionFetchInterceptor = (onNavigateLogin) => {
  if (interceptorInstalled || typeof window === "undefined") return;
  interceptorInstalled = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const response = await originalFetch(input, init);
    const url = typeof input === "string" ? input : input?.url || "";

    if (
      response.status === 401 &&
      url.startsWith(API_BASE_URL) &&
      !url.includes("/auth/login") &&
      !url.includes("/auth/register") &&
      !url.includes("/auth/logout")
    ) {
      try {
        const payload = await response.clone().json();
        if (payload?.code === "SESSION_REPLACED" || url.includes("/auth/session")) {
          triggerForcedLogout(
            payload?.message ||
              "You were signed out because this account logged in on another device or tab.",
            onNavigateLogin
          );
        }
      } catch {
        // Ignore non-JSON error responses
      }
    }

    return response;
  };
};

/**
 * Checks with backend whether current session token is still the single active session.
 */
export const verifyActiveSession = async () => {
  const { token, isLoggedIn } = useAuthStore.getState();
  if (!isLoggedIn() || isPlaceholderToken(token)) return;

  try {
    await window.fetch(`${API_BASE_URL}/auth/session`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Ignore transient network errors while offline
  }
};

/**
 * Subscribes to same-browser cross-tab auth storage changes so older tabs log out immediately.
 */
export const subscribeCrossTabSession = (onNavigateLogin) => {
  if (typeof window === "undefined") return () => {};

  const handleStorageChange = (event) => {
    if (event.key !== "hp-auth-storage") return;

    const currentToken = useAuthStore.getState().token;
    if (isPlaceholderToken(currentToken)) return;

    let nextToken = null;
    if (event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        nextToken = parsed?.state?.token || null;
      } catch {
        nextToken = null;
      }
    }

    if (nextToken !== currentToken) {
      triggerForcedLogout(
        nextToken
          ? "Signed out: A newer session was opened in another tab."
          : "You have been signed out from another tab.",
        onNavigateLogin
      );
    }
  };

  window.addEventListener("storage", handleStorageChange);
  return () => window.removeEventListener("storage", handleStorageChange);
};
