// src/store/useAuthStore.js
import { create } from "zustand";
import { persist } from "zustand/middleware";

const PLACEHOLDER_TOKENS = new Set(["active-session-token", "demo-offline-token"]);

export const isPlaceholderToken = (token) => !token || PLACEHOLDER_TOKENS.has(token);

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      login: (userData, token = null) => {
        const resolvedToken = token || userData?.token || null;
        if (isPlaceholderToken(resolvedToken)) {
          set({ user: null, token: null });
          return;
        }
        set({
          user: userData,
          token: resolvedToken,
        });
      },

      logout: () =>
        set({
          user: null,
          token: null,
        }),

      isDoctor: () => get().user?.role === "doctor" && !isPlaceholderToken(get().token),
      isLoggedIn: () => Boolean(get().user && !isPlaceholderToken(get().token)),
    }),
    {
      name: "hp-auth-storage",
      onRehydrateStorage: () => (state) => {
        // Clear legacy cached demo sessions automatically
        if (
          state &&
          (isPlaceholderToken(state.token) ||
            state.user?.email === "ananya.sharma@example.com")
        ) {
          state.logout();
        }
      },
    }
  )
);

/**
 * Returns request headers including a verified Bearer JWT whenever the user is logged in.
 */
export const getAuthHeaders = async (extraHeaders = {}) => {
  const { token } = useAuthStore.getState();

  return {
    ...extraHeaders,
    ...(!isPlaceholderToken(token) ? { Authorization: `Bearer ${token}` } : {}),
  };
};
