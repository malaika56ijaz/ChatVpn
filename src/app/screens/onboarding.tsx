import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from "expo-router";

// ---------------------------------------------
// Design tokens (ported from the Tailwind config
// in the original HTML)
// ---------------------------------------------
const colors = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  onPrimaryContainer: '#ddf8ff',
  secondary: '#712ae2',
  background: '#f8f9ff',
  surface: '#f8f9ff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outlineVariant: '#bec8cb',
  white: '#ffffff',
};

const { width } = Dimensions.get('window');
const ILLUSTRATION_SIZE = Math.min(width * 0.8, 360);

export default function OnboardingScreen() {  // Floating animation for the illustration (mirrors the CSS `animate-float`)
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -20,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      {/* ---------------- Header ---------------- */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialIcons name="lock" size={22} color={colors.primary} />
          <Text style={styles.headerTitle}>ChatVPN</Text>
        </View>
        <TouchableOpacity
        activeOpacity={0.7}
        hitSlop={10}
        onPress={() => router.replace("/(auth)/login")}
      >
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>
      </View>

      {/* ---------------- Main content ---------------- */}
      <View style={styles.main}>
        <View style={styles.illustrationWrapper}>
          <Animated.Image
            source={require("../../../assets/images/secure.png")}
            resizeMode="contain"
            style={[
              styles.illustration,
              { transform: [{ translateY: floatAnim }] },
            ]}
          />

          {/* Glassmorphic accent badge */}
          <View style={styles.badge}>
            <View style={styles.badgeIconWrap}>
              <MaterialIcons
                name="enhanced-encryption"
                size={20}
                color={colors.primary}
              />
            </View>
            <View>
              <Text style={styles.badgeLabel}>PROTOCOL</Text>
              <Text style={styles.badgeValue}>AES-256</Text>
            </View>
          </View>
        </View>

        {/* Text content */}
        <View style={styles.textBlock}>
          <Text style={styles.headline}>Secure Messaging</Text>
          <Text style={styles.subtext}>
            End-to-end encrypted conversations that keep your private data
            truly private.
          </Text>
        </View>
      </View>

      {/* ---------------- Footer ---------------- */}
      <View style={styles.footer}>
        {/* Progress dots */}
        <View style={styles.dotsRow}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>

        {/* Continue button */}
        <Animated.View
          style={{ width: '100%', transform: [{ scale: pressAnim }] }}
        >
          <TouchableOpacity
              style={styles.continueButton}
              activeOpacity={0.9}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={() => router.push("/screens/onboarding2")}
            >
              <Text style={styles.continueText}>Continue</Text>

              <MaterialIcons
                name="arrow-forward"
                size={20}
                color={colors.onPrimaryContainer}
              />
            </TouchableOpacity>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    height: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(190,200,203,0.3)',
    backgroundColor: 'rgba(248,249,255,0.9)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    marginLeft: 8,
  },
  skipText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.onSurfaceVariant,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },

  // Main
  main: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  illustrationWrapper: {
    width: ILLUSTRATION_SIZE,
    height: ILLUSTRATION_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  glow: {
    position: 'absolute',
    width: ILLUSTRATION_SIZE,
    height: ILLUSTRATION_SIZE,
    borderRadius: ILLUSTRATION_SIZE / 2,
  },
  illustration: {
    width: '80%',
    height: '80%',
  },
  badge: {
    position: 'absolute',
    top: '22%',
    right: -8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: 'rgba(0,122,140,0.4)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  badgeIconWrap: {
    backgroundColor: 'rgba(0,122,140,0.15)',
    padding: 6,
    borderRadius: 8,
    marginRight: 4,
  },
  badgeLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  badgeValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },

  // Text block
  textBlock: {
    alignItems: 'center',
    maxWidth: 340,
    gap: 12,
  },
  headline: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.onSurface,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },

  // Footer
  footer: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: 'rgba(190,200,203,0.3)',
    backgroundColor: 'rgba(248,249,255,0.95)',
    alignItems: 'center',
    gap: 24,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(190,200,203,0.5)',
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  continueButton: {
    height: 56,
    width: '100%',
    backgroundColor: colors.primaryContainer,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: 'rgba(0,122,140,0.4)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  continueText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.onPrimaryContainer,
    marginRight: 4,
  },
});