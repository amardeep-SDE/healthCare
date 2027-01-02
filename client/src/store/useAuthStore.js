// src/store/useAuthStore.js
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { queryClient } from "../services/queryClient";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const PLACEHOLDER_TOKENS = new Set(["active-session-token", "demo-offline-token"]);

const USER_SCOPED_STORAGE_KEYS = [
  "hp_appointments_api",
  "hp_prescriptions_api",
  "hp_patient_tracing_api",
  "hp_patients_directory_api",
  "hp_orders",
  "hp_patient_profile",
  "hp_patient_documents",
];

const clearUserScopedCaches = () => {
  if (typeof window !== "undefined") {
    USER_SCOPED_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
  }
  queryClient.clear();
};

export const isPlaceholderToken = (token) => !token || PLACEHOLDER_TOKENS.has(token);

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      login: (userData, token = null) => {
        const resolvedToken = token || userData?.token || null;
        if (isPlaceholderToken(resolvedToken)) {
          clearUserScopedCaches();
          set({ user: null, token: null });
          return;
        }

        const prevUserId = get().user?._id || get().user?.email || null;
        const nextUserId = userData?._id || userData?.email || null;
        if (!prevUserId || (nextUserId && String(prevUserId) !== String(nextUserId))) {
          clearUserScopedCaches();
        }

        set({
          user: userData,
          token: resolvedToken,
        });
      },

      logout: ({ silentServer = false } = {}) => {
        const activeToken = get().token;
        clearUserScopedCaches();
        set({
          user: null,
          token: null,
        });

        if (!silentServer && !isPlaceholderToken(activeToken) && typeof window !== "undefined") {
          window
            .fetch(`${API_BASE_URL}/auth/logout`, {
              method: "POST",
              headers: { Authorization: `Bearer ${activeToken}` },
              keepalive: true,
            })
            .catch(() => {});
        }
      },

      // Clears local state when a newer session takes over on another tab/device without revoking the newer server session
      syncExternalLogout: () => {
        clearUserScopedCaches();
        set({
          user: null,
          token: null,
        });
      },

      updateVerificationStatus: (patch = {}) => {
        const currentUser = get().user;
        if (!currentUser) return;
        set({
          user: {
            ...currentUser,
            ...patch,
          },
        });
      },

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
          state.logout({ silentServer: true });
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
