import {
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  getDoc,
} from "firebase/firestore";
import { db } from "@/config/firebase";

// ─── createUserProfile ────────────────────────────────────────────────────────
export const createUserProfile = async (
  user: any,
  data: {
    fullName: string;
    phone?: string; // ← ADDED for phone-based contact search
  }
): Promise<void> => {
  try {
    const username = data.fullName
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[^a-z0-9]/g, "");

    // Normalize phone — remove spaces/dashes so search works
    const normalizedPhone = data.phone
      ? data.phone.replace(/[\s\-\(\)]/g, "")
      : "";

    await setDoc(
      doc(db, "users", user.uid),
      {
        uid:           user.uid,
        fullName:      data.fullName || user.displayName || "",
        username,
        usernameLower: username.toLowerCase(), // ← for username search
        email:         user.email    || "",
        phone:         normalizedPhone,        // ← for phone search
        photoURL:      user.photoURL || "",
        status:        "online",
        lastSeen:      serverTimestamp(),
        createdAt:     serverTimestamp(),

        // Plan & security defaults
        plan:          "CyberLock Free",
        planTag:       "FREE PLAN",
        badge:         "FREE",
        renews:        "Upgrade to Pro",
        securityScore: 50,
      },
      { merge: true }
    );

    console.log("[userService] Profile created for:", user.uid);
  } catch (error: any) {
    console.error("[userService] createUserProfile failed:", error.code, error.message);
    throw error;
  }
};

// ─── updateUserStatus ─────────────────────────────────────────────────────────
export const updateUserStatus = async (
  uid: string,
  isOnline: boolean
): Promise<void> => {
  try {
    await updateDoc(doc(db, "users", uid), {
      status:   isOnline ? "online" : "offline",
      lastSeen: serverTimestamp(),
    });
  } catch (error: any) {
    console.error("[userService] updateUserStatus failed:", error.code, error.message);
    throw error;
  }
};

// ─── updateUserPhone ──────────────────────────────────────────────────────────
// Call this from profile/settings screen when user adds/changes phone number
export const updateUserPhone = async (
  uid: string,
  phone: string
): Promise<void> => {
  try {
    const normalized = phone.replace(/[\s\-\(\)]/g, "");
    await updateDoc(doc(db, "users", uid), {
      phone:     normalized,
      updatedAt: serverTimestamp(),
    });
    console.log("[userService] Phone updated:", normalized);
  } catch (error: any) {
    console.error("[userService] updateUserPhone failed:", error.code, error.message);
    throw error;
  }
};

// ─── updateUserPlan ───────────────────────────────────────────────────────────
export const updateUserPlan = async (
  uid: string,
  plan: "Free" | "Pro" | "Enterprise"
): Promise<void> => {
  try {
    const planData = {
      Free: {
        plan:    "CyberLock Free",
        planTag: "FREE PLAN",
        badge:   "FREE",
        renews:  "Upgrade to Pro",
      },
      Pro: {
        plan:    "CyberLock Pro",
        planTag: "PREMIUM PLAN",
        badge:   "PRO",
        renews:  "Renews monthly",
      },
      Enterprise: {
        plan:    "CyberLock Enterprise",
        planTag: "ENTERPRISE PLAN",
        badge:   "ENTERPRISE",
        renews:  "Renews annually",
      },
    };

    await updateDoc(doc(db, "users", uid), {
      ...planData[plan],
      updatedAt: serverTimestamp(),
    });
  } catch (error: any) {
    console.error("[userService] updateUserPlan failed:", error.code, error.message);
    throw error;
  }
};

// ─── updateSecurityScore ──────────────────────────────────────────────────────
export const updateSecurityScore = async (uid: string): Promise<number> => {
  try {
    let score = 50;

    const userDoc  = await getDoc(doc(db, "users", uid));
    const userData = userDoc.data();

    if (userData?.photoURL) score += 10;
    if (userData?.phone)    score += 5; // ← bonus for adding phone

    const vpnDoc = await getDoc(doc(db, "users", uid, "settings", "vpn"));
    if (vpnDoc.exists() && vpnDoc.data().isConnected) score += 15;
    if (vpnDoc.exists() && vpnDoc.data().killSwitch)  score += 5;

    const securityDoc = await getDoc(doc(db, "users", uid, "settings", "security"));
    if (securityDoc.exists() && securityDoc.data().twoFactorEnabled) score += 10;
    if (securityDoc.exists() && securityDoc.data().appLockEnabled)   score += 5;

    score = Math.min(score, 100);

    await updateDoc(doc(db, "users", uid), {
      securityScore: score,
      updatedAt:     serverTimestamp(),
    });

    return score;
  } catch (error: any) {
    console.error("[userService] updateSecurityScore failed:", error.code, error.message);
    throw error;
  }
};