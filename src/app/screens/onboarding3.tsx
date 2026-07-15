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
  loginBg: '#e7e9fb',
  chipIconBg: '#dcf3ea',
  cyan: '#3fd0e0',
};

const { width } = Dimensions.get('window');
const CARD_SIZE = Math.min(width * 0.86, 400);

export default function GetStartedScreen() {
  const glowAnim = useRef(new Animated.Value(0.85)).current;
  const signUpPress = useRef(new Animated.Value(1)).current;
  const loginPress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1.1, duration: 1600, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.85, duration: 1600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [glowAnim]);

  const pressIn = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 0.97, useNativeDriver: true }).start();
  const pressOut = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 1, friction: 4, useNativeDriver: true }).start();

  // Navigation
  const handleSkip = () => router.push('/(auth)/login');
  const handleSignUp = () => router.push('/(auth)/signup');
  const handleLogin = () => router.push('/(auth)/login');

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
          <LinearGradient colors={['#eef1fa', '#e3e7f5']} style={styles.card}>
            <View style={styles.innerCard}>
              <Animated.Image
                source={require("../../../assets/images/getStarted.png")}
                resizeMode="contain"
                style={[
                  styles.getStartedImage,
                  {
                    transform: [{ scale: glowAnim }],
                  },
                ]}
              />
              <Text style={styles.innerCardText}>Ready to{'\n'}Get Started?</Text>
            </View>

            <View style={styles.brandRow}>
              <MaterialIcons name="autorenew" size={14} color={colors.onSurfaceVariant} />
              <Text style={styles.brandText}>ChatVPN</Text>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.textBlock}>
          <Text style={styles.headline}>Ready to Get Started?</Text>
          <Text style={styles.subtext}>
            Your journey to complete privacy starts here. Experience
            military-grade encryption with seamless connectivity.
          </Text>
        </View>

        <View style={styles.chipsRow}>
          <View style={styles.chip}>
            <View style={styles.chipIconWrap}>
              <MaterialIcons name="shield" size={20} color={colors.primary} />
            </View>
            <Text style={styles.chipText}>AES-256 Bit</Text>
          </View>
          <View style={styles.chip}>
            <View style={styles.chipIconWrap}>
              <MaterialIcons name="speed" size={20} color={colors.primary} />
            </View>
            <Text style={styles.chipText}>Ultra Fast</Text>
          </View>
        </View>

        <View style={styles.dotsRow}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={[styles.dot, styles.dotActive]} />
        </View>
      </View>

      <View style={styles.footer}>
        <Animated.View style={{ width: '100%', transform: [{ scale: signUpPress }] }}>
          <TouchableOpacity
            style={styles.signUpButton}
            activeOpacity={0.9}
            onPressIn={() => pressIn(signUpPress)}
            onPressOut={() => pressOut(signUpPress)}
            onPress={handleSignUp}
          >
            <Text style={styles.signUpText}>Sign Up</Text>
            <MaterialIcons name="arrow-forward" size={20} color={colors.onPrimaryContainer} />
          </TouchableOpacity>
        </Animated.View>

        <Animated.View style={{ width: '100%', transform: [{ scale: loginPress }] }}>
          <TouchableOpacity
            style={styles.loginButton}
            activeOpacity={0.85}
            onPressIn={() => pressIn(loginPress)}
            onPressOut={() => pressOut(loginPress)}
            onPress={handleLogin}
          >
            <Text style={styles.loginText}>Login</Text>
          </TouchableOpacity>
        </Animated.View>

        <Text style={styles.termsText}>
          By continuing, you agree to our Terms of Service{'\n'}and Privacy
          Policy.
        </Text>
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
  main: { flex: 1, alignItems: 'center', paddingHorizontal: 16, paddingTop: 20 },
  cardWrapper: {
    width: CARD_SIZE,
    marginBottom: 20,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  card: { borderRadius: 24, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 16 },
  innerCard: {
    width: '78%',
    aspectRatio: 0.9,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  innerCardText: { fontSize: 17, fontWeight: '700', color: colors.onSurfaceVariant, textAlign: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end', marginTop: 12 },
  brandText: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },
  textBlock: { alignItems: 'center', maxWidth: 340, gap: 10, marginBottom: 20 },
  headline: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
  subtext: { fontSize: 15, lineHeight: 22, color: colors.onSurfaceVariant, textAlign: 'center' },
  chipsRow: { flexDirection: 'row', gap: 12, width: '100%', marginBottom: 20 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  chipIconWrap: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.chipIconBg, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.onSurface },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(190,200,203,0.5)' },
  dotActive: { width: 24, backgroundColor: colors.primary },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(190,200,203,0.3)',
    alignItems: 'center',
    gap: 12,
  },
  signUpButton: {
    width: '100%',
    height: 56,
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
  signUpText: { fontSize: 18, fontWeight: '700', color: colors.onPrimaryContainer, marginRight: 4 },
  loginButton: { width: '100%', height: 56, backgroundColor: colors.loginBg, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  loginText: { fontSize: 18, fontWeight: '700', color: colors.secondary },
  termsText: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant, textAlign: 'center', marginTop: 4 },
getStartedImage: {
  width: 180,
  height: 180,
  marginBottom: 20,
},

});