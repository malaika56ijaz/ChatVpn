import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/context/AuthContext";

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const badgeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.7)).current;

  const { user, loading } = useAuth();

  // Run animations only once
  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(badgeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

// In your splash screen useEffect
useEffect(() => {
  const navigate = async () => {
    const onboardingCompleted =
      await AsyncStorage.getItem("onboardingCompleted");

    setTimeout(() => {
      if (user) {
        router.replace("/(tabs)/chat");
      } else if (onboardingCompleted === "true") {
        router.replace("/(auth)/login");
      } else {
        router.replace("/screens/onboarding");
      }
    }, 3000);
  };

  navigate();
}, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#E8F0F8" />

      <View style={styles.container}>
        {/* Top space */}
        <View style={{ flex: 1 }} />

        {/* Logo card */}
          <Animated.View
            style={[
              styles.logoCard,
              {
                opacity: fadeAnim,
                transform: [
                  { translateY: slideAnim },
                  { scale: scaleAnim },
                ],
              },
            ]}
          >
                    <Image
          source={require("../../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
          </Animated.View>

        {/* App name + tagline */}
        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.appName}>ChatVPN</Text>
          <Text style={styles.tagline}>Secure Calls. Private Conversations.</Text>
        </Animated.View>

        {/* Enterprise badge */}
        <Animated.View style={[styles.badge, { opacity: badgeAnim }]}>
          <View style={styles.badgeIconWrap}>
            <View style={styles.badgeIconInner}>
              {/* Shield icon made from views */}
              <View style={styles.shieldMini} />
            </View>
          </View>
          <Text style={styles.badgeText}>ENTERPRISE SHIELD ACTIVE</Text>
        </Animated.View>

        {/* Bottom space */}
        <View style={{ flex: 1 }} />

        <View style={{ height: 36 }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#E8F0F8",
  },
  container: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
  },

  // Logo card
  logoCard: {
  width: 210,
  height: 210,
  borderRadius: 32,
  backgroundColor: "#FFFFFF",
  alignItems: "center",
  justifyContent: "center",

  shadowColor: "#000",
  shadowOffset: {
    width: 0,
    height: 8,
  },
  shadowOpacity: 0.15,
  shadowRadius: 15,
  elevation: 8,
},
  shieldOuter: {
    width: 128,
    height: 148,
    borderRadius: 64,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    backgroundColor: "#1E1060",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#00E5FF",
  },
  shieldInner: {
    width: 96,
    height: 112,
    borderRadius: 48,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    backgroundColor: "#5B3FC8",
    alignItems: "center",
    justifyContent: "center",
  },
  bubbleWrap: {
    alignItems: "center",
  },
  bubble: {
    width: 62,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(180,140,255,0.75)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  bubbleTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "rgba(180,140,255,0.75)",
    marginTop: -1,
    marginLeft: -18,
  },

  // Text
  textBlock: {
    alignItems: "center",
    marginBottom: 36,
  },
  appName: {
    fontSize: 32,
    fontWeight: "800",
    color: "#0D7377",
    marginBottom: 10,
  },
  tagline: {
    fontSize: 15,
    color: "#4A5568",
    textAlign: "center",
    lineHeight: 22,
  },

  // Badge
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 50,
    paddingVertical: 14,
    paddingHorizontal: 22,
    gap: 10,
    shadowColor: "#A0B8D0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  badgeIconWrap: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeIconInner: {
    width: 24,
    height: 28,
    borderRadius: 12,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    borderWidth: 2.5,
    borderColor: "#0D7377",
    alignItems: "center",
    justifyContent: "center",
  },
  shieldMini: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0D7377",
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0D7377",
    letterSpacing: 1.1,
  },

  // Bottom dots
  dotsBottom: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  dotBottom: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#A0B8D0",
  },
  dotBottomActive: {
    backgroundColor: "#0D7377",
  },
  logo: {
  width: 140,
  height: 140,
},
});