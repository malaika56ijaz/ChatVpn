import React, { useMemo, useState } from 'react';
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

function getPasswordStrength(password: string) {
  if (!password) return { label: '', score: 0, color: colors.track };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: 'Weak Password', score: 1, color: colors.weak };
  if (score <= 3) return { label: 'Medium Password', score: 2, color: colors.medium };
  return { label: 'Strong Password', score: 3, color: colors.strong };
}

export default function SignUpScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleCreateAccount = () => {
    if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      Alert.alert('Missing information', 'Please fill in every field to continue.');
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Your password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords don\u2019t match', 'Please make sure both password fields match.');
      return;
    }

    setSubmitting(true);
    // TODO: replace with your real sign-up call (Firebase, Supabase, your API, etc.)
    setTimeout(() => {
      setSubmitting(false);
      Alert.alert('Account created', 'Welcome to ChatVPN! Please log in to continue.', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login') },
      ]);
    }, 800);
  };

  const handleGoogleSignUp = () => {
    // TODO: wire up expo-auth-session / Google Sign-In here.
    Alert.alert('Google Sign-In', 'Connect this button to your Google auth provider.');
  };

  const handleLogin = () => router.push('/(auth)/login');

  return (
        <LinearGradient
          colors={["#F8F9FF", "#EEF4FF", "#E8F0F8"]}
          style={styles.flex}
        >
        <SafeAreaView style={styles.flex}>
        <StatusBar barStyle="light-content" />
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
              <Text style={styles.brandTitle}>Create Your Account</Text>
              <Text style={styles.brandSubtitle}>Secure your connection in seconds.</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.label}>FULL NAME</Text>
              <View style={styles.inputWrap}>
                <MaterialIcons name="person-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="John Doe"
                  placeholderTextColor={colors.placeholder}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>

              <Text style={[styles.label, { marginTop: 20 }]}>EMAIL ADDRESS</Text>
              <View style={styles.inputWrap}>
                <MaterialIcons name="mail-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="john@example.com"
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
                  placeholder="Create a password"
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

              <View style={styles.strengthTrack}>
                <View
                  style={[
                    styles.strengthFill,
                    { width: `${(strength.score / 3) * 100}%`, backgroundColor: strength.color },
                  ]}
                />
              </View>
              <View style={styles.strengthRow}>
                <Text style={[styles.strengthLabel, { color: strength.color || colors.placeholder }]}>
                  {strength.label || ' '}
                </Text>
                <Text style={styles.strengthHint}>Minimum 8 characters</Text>
              </View>

              <Text style={[styles.label, { marginTop: 12 }]}>CONFIRM PASSWORD</Text>
              <View style={styles.inputWrap}>
                <MaterialIcons name="lock-reset" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Re-enter your password"
                  placeholderTextColor={colors.placeholder}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword((v) => !v)} hitSlop={10}>
                  <MaterialIcons
                    name={showConfirmPassword ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={colors.placeholder}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.createButton, submitting && styles.buttonDisabled]}
                activeOpacity={0.9}
                onPress={handleCreateAccount}
                disabled={submitting}
              >
                <Text style={styles.createText}>{submitting ? 'Creating account...' : 'Create Account'}</Text>
                {!submitting && (
                  <MaterialIcons name="arrow-forward" size={18} color={colors.white} />
                )}
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity style={styles.googleButton} activeOpacity={0.85} onPress={handleGoogleSignUp}>
                <View style={styles.googleGWrap}>
                  <Text style={styles.googleG}>G</Text>
                </View>
                <Text style={styles.googleText}>Continue with Google</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.loginRow}>
              <Text style={styles.loginMuted}>Already have an account? </Text>
              <TouchableOpacity onPress={handleLogin} hitSlop={8}>
                <Text style={styles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 40, paddingBottom: 32, justifyContent: 'center' },
  brandBlock: { alignItems: 'center', marginBottom: 28 },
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
  brandTitle: { fontSize: 22, fontWeight: '800', color: colors.onDark, textAlign: 'center' },
  brandSubtitle: { fontSize: 14, color: colors.onDarkMuted, marginTop: 6, textAlign: 'center' },
  card: { backgroundColor: colors.cardBg, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: colors.label, marginBottom: 8 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 14, height: 52, gap: 10 },
  inputIcon: { marginRight: 2 },
  input: { flex: 1, fontSize: 15, color: colors.black },
  strengthTrack: { height: 5, borderRadius: 3, backgroundColor: colors.track, marginTop: 10, overflow: 'hidden' },
  strengthFill: { height: '100%', borderRadius: 3 },
  strengthRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  strengthLabel: { fontSize: 12, fontWeight: '700' },
  strengthHint: { fontSize: 12, color: colors.placeholder },
  createButton: {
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
  createText: { fontSize: 16, fontWeight: '700', color: colors.white },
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
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  loginMuted: { fontSize: 14, color: colors.onDarkMuted },
  loginLink: { fontSize: 14, fontWeight: '700', color: colors.brandTeal },
});