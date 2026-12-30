// src/store/useAuthStore.js
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { queryClient } from "../services/queryClient";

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
        if (prevUserId && nextUserId && String(prevUserId) !== String(nextUserId)) {
          clearUserScopedCaches();
        } else if (!prevUserId) {
          clearUserScopedCaches();
        }

        set({
          user: userData,
          token: resolvedToken,
        });
      },

      logout: () => {
        clearUserScopedCaches();
        set({
          user: null,
          token: null,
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
