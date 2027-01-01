import { useState, useEffect, useCallback } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from "firebase/auth";
import { ref, get, set, update } from "firebase/database";
import { auth, db, provider } from "../firebase";
import { PLAN_START_DATE, setActivePlanStartDate } from "../data/curriculum365";

const LOCAL_USER_KEY = "devtrack_local_user";

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function readLocalUser() {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Ensures users/{uid}/profile exists in Firebase RTDB and returns that user's planStartDate.
 * - Brand-new user (no profile AND no prior data) -> starts on TODAY (Day 1).
 * - Existing user (prior data exists, no profile yet) -> keeps PLAN_START_DATE so progress isn't shifted.
 */
async function ensureUserProfile(firebaseUser, { displayNameOverride, providerName, isNewSignup = false } = {}) {
  const profileRef = ref(db, `users/${firebaseUser.uid}/profile`);
  const profileSnap = await get(profileRef);
  const now = new Date().toISOString();

  if (profileSnap.exists()) {
    const existing = profileSnap.val();
    const startDate = existing.planStartDate || PLAN_START_DATE;
    await update(profileRef, {
      lastLoginAt: now,
      ...(displayNameOverride ? { displayName: displayNameOverride } : {}),
    });
    return { ...existing, planStartDate: startDate };
  }

  let startDate = todayIso();
  if (!isNewSignup) {
    // Check if this account already has legacy data — if so, preserve their existing timeline
    const userRootSnap = await get(ref(db, `users/${firebaseUser.uid}`));
    if (userRootSnap.exists()) {
      startDate = PLAN_START_DATE;
    }
  }

  const profile = {
    displayName: displayNameOverride || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User",
    email: firebaseUser.email || "",
    provider: providerName || firebaseUser.providerData?.[0]?.providerId || "password",
    planStartDate: startDate,
    createdAt: now,
    lastLoginAt: now,
  };
  await set(profileRef, profile);
  return profile;
}

/**
 * useAuth — supports:
 *   1. Email/Password Sign-Up & Sign-In + Password Reset (Firebase Auth + RTDB profile)
 *   2. Google Sign-In (popup with redirect fallback + RTDB profile)
 *   3. Local device mode (no account required, stored in localStorage)
 *
 * Each newly signed-up user gets their own isolated uid and starts at Day 1.
 */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [planStartDate, setPlanStartDate] = useState(PLAN_START_DATE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const applyStartDate = useCallback((iso) => {
    const next = iso || PLAN_START_DATE;
    setActivePlanStartDate(next);
    setPlanStartDate(next);
  }, []);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      if (err?.code) setError(friendlyAuthError(err));
    });

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        try { localStorage.removeItem(LOCAL_USER_KEY); } catch { /* ignore */ }
        try {
          const profile = await ensureUserProfile(u);
          applyStartDate(profile.planStartDate);
          setUser(u);
        } catch (err) {
          console.error("Failed to load user profile:", err);
          applyStartDate(PLAN_START_DATE);
          setUser(u);
        }
      } else {
        const local = readLocalUser();
        if (local) {
          applyStartDate(local.planStartDate || todayIso());
          setUser(local);
        } else {
          applyStartDate(PLAN_START_DATE);
          setUser(null);
        }
      }
      setLoading(false);
    });
    return unsub;
  }, [applyStartDate]);

  // ── Google Sign-In ──────────────────────────────────────────────────────────
  const signIn = async () => {
    setError(null);
    setNotice(null);
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err?.code === "auth/popup-blocked") {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          setError(friendlyAuthError(redirectErr));
          return;
        }
      }
      setError(friendlyAuthError(err));
    }
  };

  // ── Email/Password Sign-Up (always starts at Day 1) ─────────────────────────
  const signUpWithEmail = async (name, email, password) => {
    setError(null);
    setNotice(null);
    const trimmedEmail = (email || "").trim();
    const trimmedName = (name || "").trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both email and password.");
      return false;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return false;
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName });
      }
      const profile = await ensureUserProfile(cred.user, {
        displayNameOverride: trimmedName || undefined,
        providerName: "password",
        isNewSignup: true,
      });
      applyStartDate(profile.planStartDate);
      return true;
    } catch (err) {
      setError(friendlyAuthError(err));
      return false;
    }
  };

  // ── Email/Password Sign-In ──────────────────────────────────────────────────
  const signInWithEmail = async (email, password) => {
    setError(null);
    setNotice(null);
    const trimmedEmail = (email || "").trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both email and password.");
      return false;
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      const profile = await ensureUserProfile(cred.user, { providerName: "password" });
      applyStartDate(profile.planStartDate);
      return true;
    } catch (err) {
      setError(friendlyAuthError(err));
      return false;
    }
  };

  // ── Password Reset ──────────────────────────────────────────────────────────
  const resetPassword = async (email) => {
    setError(null);
    setNotice(null);
    const trimmedEmail = (email || "").trim();
    if (!trimmedEmail) {
      setError("Enter your email address first to reset your password.");
      return false;
    }
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setNotice("Password reset email sent. Check your inbox.");
      return true;
    } catch (err) {
      setError(friendlyAuthError(err));
      return false;
    }
  };

  // ── Local Storage Mode (no account required, starts at Day 1) ───────────────
  const signInLocal = (name = "") => {
    setError(null);
    setNotice(null);
    const existing = readLocalUser();
    const startDate = existing?.planStartDate || todayIso();
    const localUser = {
      uid: "local",
      displayName: name.trim() || existing?.displayName || "Local User",
      email: "Stored on this device",
      isLocal: true,
      planStartDate: startDate,
    };
    try {
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
    } catch {
      setError("Could not access browser storage.");
      return;
    }
    applyStartDate(startDate);
    setUser(localUser);
  };

  const logout = async () => {
    setError(null);
    setNotice(null);
    if (user?.isLocal) {
      try { localStorage.removeItem(LOCAL_USER_KEY); } catch { /* ignore */ }
      applyStartDate(PLAN_START_DATE);
      setUser(null);
      return;
    }
    try {
      await signOut(auth);
      applyStartDate(PLAN_START_DATE);
    } catch (err) {
      setError(friendlyAuthError(err));
    }
  };

  const updatePlanStartDate = useCallback(async (iso) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    applyStartDate(iso);
    if (!user) return true;
    if (user.isLocal) {
      try {
        const local = readLocalUser() || user;
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify({ ...local, planStartDate: iso }));
      } catch { /* ignore */ }
      setUser((prev) => (prev ? { ...prev, planStartDate: iso } : prev));
      return true;
    }
    try {
      await update(ref(db, `users/${user.uid}/profile`), {
        planStartDate: iso,
        updatedAt: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.error("Failed to update planStartDate:", err);
      setError("Could not save start date. Check your connection.");
      return false;
    }
  }, [user, applyStartDate]);

  const clearMessages = useCallback(() => {
    setError(null);
    setNotice(null);
  }, []);

  return {
    user,
    planStartDate,
    updatePlanStartDate,
    loading,
    error,
    notice,
    clearMessages,
    signIn,
    signUpWithEmail,
    signInWithEmail,
    resetPassword,
    signInLocal,
    logout,
  };
}

function friendlyAuthError(err) {
  switch (err?.code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled in Firebase Console yet (Authentication → Sign-in method).";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in window was closed before completing.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Auth. Add it in Firebase Console or use Email/Password.";
    case "auth/network-request-failed":
      return "Network error. Check your connection or continue in local mode below.";
    case "auth/popup-blocked":
      return "Pop-up was blocked by the browser. Allow pop-ups or use Email/Password.";
    default:
      return err?.message || "Authentication failed. Please try again.";
  }
}
