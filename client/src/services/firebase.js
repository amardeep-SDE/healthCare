// src/services/firebase.js
import { getApps, initializeApp } from "firebase/app";
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  RecaptchaVerifier,
  getAuth,
  signInWithPhoneNumber,
  signInWithPopup,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

export const isFirebaseConfigured = () =>
  Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );

const getFirebaseAuthInstance = () => {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Social / Phone OTP login is not configured yet. Please add Firebase keys in client .env."
    );
  }
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return getAuth(app);
};

export const signInWithGoogle = async () => {
  const auth = getFirebaseAuthInstance();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();
  return { idToken, user: result.user };
};

export const signInWithFacebook = async () => {
  const auth = getFirebaseAuthInstance();
  const provider = new FacebookAuthProvider();
  provider.addScope("email");
  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();
  return { idToken, user: result.user };
};

let activeRecaptcha = null;

export const resetFirebaseRecaptcha = () => {
  if (activeRecaptcha) {
    try {
      activeRecaptcha.clear();
    } catch {
      // ignore stale widget cleanup errors
    }
    activeRecaptcha = null;
  }
};

export const sendFirebasePhoneOtp = async (phoneE164, containerId = "recaptcha-container") => {
  const auth = getFirebaseAuthInstance();
  resetFirebaseRecaptcha();

  const containerEl = document.getElementById(containerId);
  if (!containerEl) {
    throw new Error("Verification widget container missing. Please refresh and retry.");
  }
  containerEl.innerHTML = "";

  activeRecaptcha = new RecaptchaVerifier(auth, containerId, {
    size: "invisible",
  });

  const normalized = String(phoneE164 || "").replace(/\s+/g, "");
  const confirmationResult = await signInWithPhoneNumber(auth, normalized, activeRecaptcha);
  return confirmationResult;
};

export const confirmFirebasePhoneOtp = async (confirmationResult, otpCode) => {
  if (!confirmationResult) {
    throw new Error("Please request a Phone OTP first.");
  }
  const result = await confirmationResult.confirm(String(otpCode || "").trim());
  const idToken = await result.user.getIdToken();
  resetFirebaseRecaptcha();
  return { idToken, user: result.user };
};
