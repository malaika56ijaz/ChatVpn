// app/_layout.tsx

// ✅ MUST be first — initializes Firebase before anything else
import "@/config/firebase";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/config/firebase";

const PUBLIC_SEGMENTS = ["(auth)", "onboarding", "index"];

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router   = useRouter();

  // ── auth guard ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (loading) return;

    const currentSegment = segments[0] ?? "";
    const inPublicRoute  = PUBLIC_SEGMENTS.includes(currentSegment);

    console.log("[Nav] segment:", currentSegment, "| user:", user?.uid ?? "null");

    if (!user && !inPublicRoute) {
      router.replace("/(auth)/login");
    } else if (user && inPublicRoute) {
      router.replace("/(tabs)/chat");
    }
  }, [user, loading, segments]);

  // ── backfill missing fields for existing users ──────────────────────────
  useEffect(() => {
    if (!user) return;

    const backfillUserFields = async () => {
      try {
        const userRef  = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        const data     = userSnap.data();

        const updates: Record<string, any> = {};

        // Add emailLower if missing — needed for email contact search
        if (!data?.emailLower && user.email) {
          updates.emailLower = user.email.toLowerCase();
        }

        // Add phone if missing
        if (!data?.phone) {
          updates.phone = "";
        }

        // Add usernameLower if missing
        if (!data?.usernameLower && data?.username) {
          updates.usernameLower = data.username.toLowerCase();
        }

        // Only write if something is missing
        if (Object.keys(updates).length > 0) {
          await updateDoc(userRef, updates);
          console.log("[Backfill] Updated fields:", Object.keys(updates));
        }
      } catch (e) {
        // Non-critical — silently fail
        console.log("[Backfill] Skipped:", e);
      }
    };

    backfillUserFields();
  }, [user?.uid]);

  // ── loading screen ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F8F9FF",
      }}>
        <ActivityIndicator size="large" color="#0D7377" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}