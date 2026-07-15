import { Stack } from "expo-router";

export default function ScreensLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="onborading" />
      <Stack.Screen name="onborading1" />
      <Stack.Screen name="onborading2" />
       <Stack.Screen name="onborading3" />
    </Stack>
  );
}