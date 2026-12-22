// src/store/useAuthStore.js
import { create } from "zustand";
import { persist } from "zustand/middleware";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const DEMO_PLACEHOLDER_TOKENS = new Set(["active-session-token", "demo-offline-token"]);

export const isPlaceholderToken = (token) => !token || DEMO_PLACEHOLDER_TOKENS.has(token);

let inFlightDemoSession = null;
let inFlightDemoRole = null;
let lastDemoFailureAt = 0;
let lastDemoFailureRole = null;
let warnedMissingProdApiUrl = false;
const DEMO_RETRY_COOLDOWN_MS = 30000;

const isHostedPageCallingLocalhost = () => {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  const isLocalHost = host === "localhost" || host === "127.0.0.1";
  return !isLocalHost && API_BASE_URL.includes("localhost");
};

const DEMO_USERS = {
  doctor: {
    name: "Dr. Rashi Shrivastava",
    email: "dr.rashi.homeopathy@gmail.com",
    phone: "+91 98765 43210",
    role: "doctor",
    qualification: "BHMS (Gold Medalist)",
    regNo: "CCH / MP-H-2020-84912",
    avatar: "/doctor-rashi.jpg",
  },
  patient: {
    name: "Ananya Sharma",
    email: "ananya.sharma@example.com",
    phone: "+91 98765 11223",
    role: "patient",
    avatar: "/patient-ananya.jpg",
  },
};

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: DEMO_USERS.patient,
      token: "active-session-token",

      login: (userData, token = null) => {
        inFlightDemoSession = null;
        inFlightDemoRole = null;
        set({
          user: userData,
          token: token || userData?.token || "active-session-token",
        });
      },

      logout: () => {
        inFlightDemoSession = null;
        inFlightDemoRole = null;
        set({
          user: null,
          token: null,
        });
      },

      syncDemoSession: async (targetRole = null) => {
        const currentUser = get().user;
        const role = targetRole || currentUser?.role || "patient";

        if (isHostedPageCallingLocalhost()) {
          if (!warnedMissingProdApiUrl) {
            warnedMissingProdApiUrl = true;
            console.warn(
              "⚠️ VITE_API_URL is not set on this deployed frontend; running in local demo fallback mode."
            );
          }
          return null;
        }

        if (
          lastDemoFailureRole === role &&
          Date.now() - lastDemoFailureAt < DEMO_RETRY_COOLDOWN_MS
        ) {
          return null;
        }

        if (inFlightDemoSession && inFlightDemoRole === role) {
          return inFlightDemoSession;
        }

        inFlightDemoRole = role;
        inFlightDemoSession = (async () => {
          try {
            const res = await fetch(`${API_BASE_URL}/auth/demo-session`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ role }),
              signal: AbortSignal.timeout(15000),
            });
            if (!res.ok) {
              lastDemoFailureAt = Date.now();
              lastDemoFailureRole = role;
              return null;
            }
            const data = await res.json();
            if (data?.token && get().user?.role === role) {
              lastDemoFailureAt = 0;
              lastDemoFailureRole = null;
              set((state) => ({
                user: {
                  ...(state.user || DEMO_USERS[role]),
                  _id: data._id,
                  name: data.name || state.user?.name,
                  email: data.email || state.user?.email,
                  phone: data.phone || state.user?.phone,
                  role: data.role || role,
                  bloodGroup: data.bloodGroup || state.user?.bloodGroup,
                },
                token: data.token,
              }));
              return data.token;
            }
          } catch {
            // Backend offline — suppress rapid duplicate retries during cooldown
            lastDemoFailureAt = Date.now();
            lastDemoFailureRole = role;
          } finally {
            inFlightDemoSession = null;
            inFlightDemoRole = null;
          }
          return null;
        })();

        return inFlightDemoSession;
      },

      // Allows 1-click toggle between Dr. Rashi (Doctor) and Patient mode for demoing
      switchRole: (newRole) => {
        const normalizedRole = newRole === "doctor" ? "doctor" : "patient";
        set({
          user: DEMO_USERS[normalizedRole],
          token: "active-session-token",
        });
        get().syncDemoSession(normalizedRole);
      },

      isDoctor: () => get().user?.role === "doctor",
      isLoggedIn: () => Boolean(get().user && get().token),
    }),
    {
      name: "hp-auth-storage",
    }
  )
);

/**
 * Returns request headers including a verified Bearer JWT whenever available.
 * Automatically upgrades demo placeholder tokens via /api/auth/demo-session.
 */
export const getAuthHeaders = async (extraHeaders = {}) => {
  const state = useAuthStore.getState();
  let activeToken = state.token;

  if (state.user && isPlaceholderToken(activeToken)) {
    const synced = await state.syncDemoSession(state.user.role);
    if (synced) activeToken = synced;
  }

  return {
    ...extraHeaders,
    ...(!isPlaceholderToken(activeToken) ? { Authorization: `Bearer ${activeToken}` } : {}),
  };
};

