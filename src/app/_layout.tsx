import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import SplashScreen from "./index";

// Any route segment considered "public" (accessible while logged out)
const PUBLIC_SEGMENTS = ["login", "signup", "onboarding"];

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments(); // e.g. ["chats"] or ["login"]
  const router = useRouter();

  useEffect(() => {
    if (loading) return; // wait for Firebase to finish restoring session

    const currentSegment = segments[0] ?? "";
    const inPublicRoute = PUBLIC_SEGMENTS.includes(currentSegment);

    if (!user && !inPublicRoute) {
      // Logged out, but sitting on a protected route → send to login
      router.replace("/login");
    } else if (user && inPublicRoute) {
      // Logged in, but sitting on login/signup → send to chats
      router.replace("/(tabs)/chat");
    }
  }, [user, loading, segments]);

  // Wait until Firebase finishes restoring the session
  if (loading) {
    return <SplashScreen />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}