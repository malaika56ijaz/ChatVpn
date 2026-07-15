import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Image,
} from "react-native";
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

const colors = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  onPrimaryContainer: '#ffffff',
  secondary: '#712ae2',
  background: '#f8f9ff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outlineVariant: '#bec8cb',
  white: '#ffffff',
  cyan: '#5fe3e0',
};

const { width } = Dimensions.get('window');
const CARD_SIZE = Math.min(width * 0.82, 380);

export default function VpnProtectionScreen() {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -10, duration: 2200, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const handlePressIn = () =>
    Animated.spring(pressAnim, { toValue: 0.97, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.spring(pressAnim, { toValue: 1, friction: 4, useNativeDriver: true }).start();

  // Navigation
  const handleSkip = () => router.push('/(auth)/login');
  const handleBack = () => router.back();
  const handleNext = () => router.push('/screens/onboarding2');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialIcons name="lock" size={22} color={colors.primary} />
          <Text style={styles.headerTitle}>ChatVPN</Text>
        </View>
        <TouchableOpacity onPress={handleSkip} activeOpacity={0.7} hitSlop={10}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.main}>
        <View style={styles.cardWrapper}>
          <LinearGradient colors={['#e9eefb', '#dfe4f5']} style={styles.card}>
            <Animated.Image
              source={require("../../../assets/images/vpnProtection.png")}
              resizeMode="contain"
              style={[
                styles.vpnImage,
                {
                  transform: [{ translateY: floatAnim }],
                },
              ]}
            />

            <View style={[styles.badge, styles.badgeTopLeft]}>
              <View style={styles.badgeAccent} />
              <MaterialIcons name="lock" size={22} color={colors.primary} />
            </View>

            <View style={[styles.badge, styles.badgeBottomRight]}>
              <View style={[styles.badgeAccent, styles.badgeAccentPurple]} />
              <MaterialIcons name="verified-user" size={22} color={colors.secondary} />
            </View>
          </LinearGradient>
        </View>

        <View style={styles.textBlock}>
          <Text style={styles.headline}>Automatic VPN Protection</Text>
          <Text style={styles.subtext}>
            Connect securely during every call. Our intelligent encryption
            starts whenever you need it most.
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          <View style={styles.dot} />
          <View style={[styles.dot, styles.dotActive]} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={handleBack} activeOpacity={0.7} style={styles.backButton} hitSlop={10}>
            <MaterialIcons name="chevron-left" size={20} color={colors.onSurface} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <Animated.View style={{ transform: [{ scale: pressAnim }] }}>
            <TouchableOpacity
              style={styles.nextButton}
              activeOpacity={0.9}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={handleNext}
            >
              <Text style={styles.nextText}>Next</Text>
              <MaterialIcons name="arrow-forward" size={20} color={colors.onPrimaryContainer} />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    height: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(190,200,203,0.3)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.primary, marginLeft: 8 },
  skipText: { fontSize: 14, fontWeight: '600', color: colors.onSurface, paddingVertical: 8, paddingHorizontal: 12 },
  main: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  cardWrapper: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    marginBottom: 32,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.12,
    shadowRadius: 30,
    elevation: 8,
  },
  card: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, overflow: 'visible' },
  cardTextBlock: { alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
  cardSubtitle: { fontSize: 12, color: colors.onSurfaceVariant, textAlign: 'center', lineHeight: 16 },
  badge: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  badgeTopLeft: { top: -16, left: -16 },
  badgeBottomRight: { bottom: -16, right: -16 },
  badgeAccent: {
    position: 'absolute',
    width: 24,
    height: 80,
    backgroundColor: 'rgba(113,42,226,0.5)',
    borderRadius: 12,
    left: -14,
    bottom: -12,
    zIndex: -1,
  },
  badgeAccentPurple: { left: undefined, right: -14 },
  textBlock: { alignItems: 'center', maxWidth: 340, gap: 12 },
  headline: { fontSize: 26, lineHeight: 32, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
  subtext: { fontSize: 16, lineHeight: 24, color: colors.onSurfaceVariant, textAlign: 'center' },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: 'rgba(190,200,203,0.3)',
    alignItems: 'center',
    gap: 20,
  },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(190,200,203,0.5)' },
  dotActive: { width: 24, backgroundColor: colors.primary },
  actionsRow: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  backText: { fontSize: 16, fontWeight: '600', color: colors.onSurface, marginLeft: 2 },
  nextButton: {
    height: 56,
    minWidth: 160,
    paddingHorizontal: 28,
    backgroundColor: colors.primaryContainer,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: 'rgba(0,95,110,0.4)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
  vpnImage: {
  width: "85%",
height: "85%",
  marginBottom: 70,
},
  nextText: { fontSize: 18, fontWeight: '700', color: colors.onPrimaryContainer, marginRight: 4 },
});