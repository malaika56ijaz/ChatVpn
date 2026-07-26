// app/_layout.tsx
import "@/config/firebase"; // ✅ first import

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

const PUBLIC_SEGMENTS = ["(auth)", "onboarding", "index"];

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router   = useRouter();

  useEffect(() => {
    if (loading) return;

    const currentSegment = segments[0] ?? "";
    const inPublicRoute  = PUBLIC_SEGMENTS.includes(currentSegment);

    console.log("[Nav] segment:", currentSegment, "user:", user?.uid ?? "null");

    if (!user && !inPublicRoute) {
      router.replace("/(auth)/login");
    } else if (user && inPublicRoute) {
      router.replace("/(tabs)/chat"); // ✅ fixed from /(tabs)/chat
    }
  }, [user, loading, segments]);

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