import {
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  getDoc,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { UserModel } from "@/models/User";

export const createUserProfile = async (
  user: any,
  data: { fullName: string }
): Promise<void> => {
  try {
    const username = data.fullName
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[^a-z0-9]/g, "");

    await setDoc(
      doc(db, "users", user.uid),
      {
        uid: user.uid,
        fullName: data.fullName || user.displayName || "",
        username,
        usernameLower: username.toLowerCase(), // for search queries
        email: user.email || "",
        photoURL: user.photoURL || "",
        status: "online",
        lastSeen: serverTimestamp(),
        createdAt: serverTimestamp(),
        // Default plan & security fields
        plan: "CyberLock Free",
        planTag: "FREE PLAN",
        badge: "FREE",
        renews: "Upgrade to Pro",
        securityScore: 50,
      } satisfies Omit<UserModel, "lastSeen" | "createdAt"> & object,
      { merge: true }
    );
  } catch (error: any) {
    console.error("createUserProfile failed:", error.code, error.message);
    throw error;
  }
};

export const updateUserStatus = async (
  uid: string,
  isOnline: boolean
): Promise<void> => {
  try {
    await updateDoc(doc(db, "users", uid), {
      status: isOnline ? "online" : "offline",
      lastSeen: serverTimestamp(),
    });
  } catch (error: any) {
    console.error("updateUserStatus failed:", error.code, error.message);
    throw error;
  }
};

// Update user plan (call after payment/subscription)
export const updateUserPlan = async (
  uid: string,
  plan: "Free" | "Pro" | "Enterprise"
): Promise<void> => {
  try {
    const planData = {
      Free: { plan: "CyberLock Free", planTag: "FREE PLAN", badge: "FREE", renews: "Upgrade to Pro" },
      Pro: { plan: "CyberLock Pro", planTag: "PREMIUM PLAN", badge: "PRO", renews: "Renews monthly" },
      Enterprise: { plan: "CyberLock Enterprise", planTag: "ENTERPRISE PLAN", badge: "ENTERPRISE", renews: "Renews annually" },
    };

    await updateDoc(doc(db, "users", uid), {
      ...planData[plan],
      updatedAt: serverTimestamp(),
    });
  } catch (error: any) {
    console.error("updateUserPlan failed:", error.code, error.message);
    throw error;
  }
};

// Update security score based on settings
export const updateSecurityScore = async (uid: string): Promise<number> => {
  try {
    let score = 50;

    const userDoc = await getDoc(doc(db, "users", uid));
    const userData = userDoc.data();

    if (userData?.photoURL) score += 10;

    const vpnDoc = await getDoc(doc(db, "users", uid, "settings", "vpn"));
    if (vpnDoc.exists() && vpnDoc.data().isConnected) score += 15;
    if (vpnDoc.exists() && vpnDoc.data().killSwitch) score += 5;

    const securityDoc = await getDoc(doc(db, "users", uid, "settings", "security"));
    if (securityDoc.exists() && securityDoc.data().twoFactorEnabled) score += 10;
    if (securityDoc.exists() && securityDoc.data().appLockEnabled) score += 10;

    score = Math.min(score, 100);

    await updateDoc(doc(db, "users", uid), {
      securityScore: score,
      updatedAt: serverTimestamp(),
    });

    return score;
  } catch (error: any) {
    console.error("updateSecurityScore failed:", error.code, error.message);
    throw error;
  }
};