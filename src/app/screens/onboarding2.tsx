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
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

const colors = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  primaryDark: '#004650',
  onPrimaryContainer: '#ffffff',
  secondary: '#712ae2',
  background: '#f8f9ff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outlineVariant: '#bec8cb',
  white: '#ffffff',
  cyan: '#3fd0e0',
  pink: '#d67ae8',
  green: '#2fbf71',
};

const { width } = Dimensions.get('window');
const CARD_SIZE = Math.min(width * 0.86, 400);
const handleSkip = () => router.push('/(auth)/login');
  const handleBack = () => router.back();
  const handleNext = () => router.push('/screens/onboarding3');

export default function VoiceVideoScreen() {
  const pulseAnim = useRef(new Animated.Value(0.9)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.9, duration: 1400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const handlePressIn = () =>
    Animated.spring(pressAnim, { toValue: 0.97, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.spring(pressAnim, { toValue: 1, friction: 4, useNativeDriver: true }).start();

  // Navigation
  const handleSkip = () => router.push('/(auth)/login');
  const handleNext = () => router.push('/screens/onboarding3');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <TouchableOpacity onPress={handleSkip} activeOpacity={0.7} hitSlop={10}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.main}>
        <View style={styles.cardWrapper}>
          <LinearGradient colors={['#e9eefb', '#dee3f4']} style={styles.card}>
            <Animated.Image
              source={require("../../../assets/images/voiceVideo.png")}
              resizeMode="contain"
              style={[
                styles.phoneImage,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            />

            <View style={styles.chip}>
              <View style={styles.chipIconWrap}>
                <MaterialIcons name="lock" size={20} color={colors.white} />
              </View>
              <View>
                <Text style={styles.chipTitle}>ENCRYPTION ACTIVE</Text>
                <Text style={styles.chipSubtitle}>E2E Secure Channel</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.textBlock}>
          <Text style={styles.headline}>Private Voice & Video Calls</Text>
          <Text style={styles.subtext}>
            High-quality encrypted communication. Experience crystal clear
            audio and HD video without compromising your data privacy.
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={[styles.dot, styles.dotActive]} />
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
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "flex-end",
  paddingTop:30,
},
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.primary, marginLeft: 20 },
  skipText: { fontSize: 17, fontWeight: '600', color: colors.onSurface, paddingVertical: 8, paddingHorizontal: 12 },
  main: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  cardWrapper: {
    width: CARD_SIZE,
    marginBottom: 28,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.12,
    shadowRadius: 30,
    elevation: 8,
  },
  card: { borderRadius: 28, alignItems: 'center', paddingTop: 28, paddingBottom: 40, paddingHorizontal: 16 },

  chip: {
    width: '100%',
    marginTop: 4,
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  chipIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  chipTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.4, color: colors.primary },
  chipSubtitle: { fontSize: 14, color: colors.onSurfaceVariant, marginTop: 2 },
  textBlock: { alignItems: 'center', maxWidth: 340, gap: 12 },
  headline: { fontSize: 26, lineHeight: 32, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
  subtext: { fontSize: 16, lineHeight: 24, color: colors.onSurfaceVariant, textAlign: 'center' },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(190,200,203,0.3)',
    alignItems: 'center',
    gap: 16,
  },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(190,200,203,0.5)' },
  dotActive: { width: 24, backgroundColor: colors.primary },
  nextGradient: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextText: { fontSize: 18, fontWeight: '700', color: colors.onPrimaryContainer, marginRight: 4 },
  stepText: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  phoneImage: {
  width: "85%",
  height: 280,
  marginBottom: 20,
},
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
});