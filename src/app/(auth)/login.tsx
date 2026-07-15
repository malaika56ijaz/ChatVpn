import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

// ---------------------------------------------
// Design tokens — intentionally dark, matching the auth screens in the
// original designs (the onboarding flow uses a light theme by design;
// this is not a bug, just two different visual moments in the product).
// ---------------------------------------------
const colors = {
  bgTop: '#F8F9FF',
  bgBottom: '#E8F0F8',

  primary: '#0D7377',
  primaryDark: '#0A5C5F',
  brandTeal: '#0D7377',

  cardBg: '#FFFFFF',
  inputBg: '#F5F7FA',

  onDark: '#0B1C30',
  onDarkMuted: '#4A5568',

  label: '#0D7377',
  placeholder: '#94A3B8',

  white: '#FFFFFF',
  black: '#1A1A1A',
  link: '#0D7377',
};
function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing information', 'Please enter both your email and password.');
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    // TODO: replace with your real auth call (Firebase, Supabase, your API, etc.)
    setTimeout(() => {
      setSubmitting(false);
      // On success, replace so the user can't navigate "back" into the login screen.
      router.replace('/(tabs)/home');
    }, 800);
  };

  const handleForgotPassword = () => {
    if (!email.trim()) {
      Alert.alert('Enter your email', 'Type your email above first, then tap "Forgot Password?" to reset it.');
      return;
    }
    Alert.alert('Reset link sent', `If an account exists for ${email}, a reset link has been sent.`);
    // TODO: wire to router.push('/auth/reset-password') if you build that screen.
  };

  const handleGoogleLogin = () => {
    // TODO: wire up expo-auth-session / Google Sign-In here.
    Alert.alert('Google Sign-In', 'Connect this button to your Google auth provider.');
  };

  const handleSignUp = () => router.push('/(auth)/signup');

  return (
<View style={[styles.flex, { backgroundColor: "#F8F9FF" }]}>
          <SafeAreaView style={styles.flex}>
        <StatusBar barStyle="light-content" backgroundColor="#E8F0F8" />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.brandBlock}>
              <View style={styles.logoWrap}>
                <MaterialIcons name="shield" size={44} color={colors.primary} />
              </View>
              <Text style={styles.brandTitle}>ChatVPN</Text>
              <Text style={styles.brandSubtitle}>Secure your digital conversation.</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.label}>EMAIL ADDRESS</Text>
              <View style={styles.inputWrap}>
                <MaterialIcons name="mail-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor={colors.placeholder}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <Text style={[styles.label, { marginTop: 20 }]}>PASSWORD</Text>
              <View style={styles.inputWrap}>
                <MaterialIcons name="lock-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.placeholder}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                  <MaterialIcons
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={colors.placeholder}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.rowBetween}>
                <TouchableOpacity
                  style={styles.rememberRow}
                  activeOpacity={0.7}
                  onPress={() => setRememberMe((v) => !v)}
                >
                  <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                    {rememberMe && <MaterialIcons name="check" size={14} color={colors.white} />}
                  </View>
                  <Text style={styles.rememberText}>Remember me</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleForgotPassword} hitSlop={8}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.loginButton, submitting && styles.buttonDisabled]}
                activeOpacity={0.9}
                onPress={handleLogin}
                disabled={submitting}
              >
                <Text style={styles.loginText}>{submitting ? 'Logging in...' : 'Login'}</Text>
                {!submitting && (
                  <MaterialIcons name="arrow-forward" size={18} color={colors.white} />
                )}
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity style={styles.googleButton} activeOpacity={0.85} onPress={handleGoogleLogin}>
                <View style={styles.googleGWrap}>
                  <Text style={styles.googleG}>G</Text>
                </View>
                <Text style={styles.googleText}>Google</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.signUpRow}>
              <Text style={styles.signUpMuted}>Don't have an account? </Text>
              <TouchableOpacity onPress={handleSignUp} hitSlop={8}>
                <Text style={styles.signUpLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 40, paddingBottom: 32, justifyContent: 'center' },
  brandBlock: { alignItems: 'center', marginBottom: 32 },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
  },
  brandTitle: { fontSize: 34, fontWeight: '800', color: colors.brandTeal, letterSpacing: -0.5 },
  brandSubtitle: { fontSize: 14, color: colors.onDarkMuted, marginTop: 6 },
  card: { backgroundColor: colors.cardBg, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: colors.label, marginBottom: 8 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 14, height: 52, gap: 10 },
  inputIcon: { marginRight: 2 },
  input: { flex: 1, fontSize: 15, color: colors.black },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText: { fontSize: 13, color: '#374151' },
  forgotText: { fontSize: 13, fontWeight: '700', color: colors.link },
  loginButton: {
    height: 52,
    backgroundColor: colors.primaryDark,
    borderRadius: 14,
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 5,
  },
  buttonDisabled: { opacity: 0.7 },
  loginText: { fontSize: 16, fontWeight: '700', color: colors.white },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(0,0,0,0.15)' },
  dividerText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.6, color: '#4b5563' },
  googleButton: {
    height: 52,
    backgroundColor: colors.white,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  googleGWrap: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  googleG: { fontSize: 16, fontWeight: '800', color: '#EA4335' },
  googleText: { fontSize: 15, fontWeight: '700', color: '#1f2937' },
  signUpRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  signUpMuted: { fontSize: 14, color: colors.onDarkMuted },
  signUpLink: { fontSize: 14, fontWeight: '700', color: colors.brandTeal },
});