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
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { auth, db } from '@/config/firebase';
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { createUserProfile } from "../../service/userService";

// ─── configure once at module level ──────────────────────────────────────────
GoogleSignin.configure({
  webClientId: '241185489670-opsvhd796cuvria3vlhsgs0utcn7etbq.apps.googleusercontent.com',
  forceCodeForRefreshToken: true,
});

// ─── helpers ──────────────────────────────────────────────────────────────────
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function getPasswordStrength(password: string) {
  if (!password) return { label: '', score: 0, color: '#E5E7EB' };
  let score = 0;
  if (password.length >= 8)        score++;
  if (/[A-Z]/.test(password))      score++;
  if (/[0-9]/.test(password))      score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score <= 1) return { label: 'Weak',   score: 1, color: '#EF4444' };
  if (score <= 3) return { label: 'Medium', score: 2, color: '#F59E0B' };
  return             { label: 'Strong', score: 3, color: '#22C55E' };
}

function getFriendlyError(code: string): string {
  const map: Record<string, string> = {
    'auth/email-already-in-use':   'An account with this email already exists.',
    'auth/invalid-email':          'Please enter a valid email address.',
    'auth/weak-password':          'Password must be at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return map[code] ?? 'Something went wrong. Please try again.';
}

const colors = {
  primary:     '#0D7377',
  primaryDark: '#0A5C5F',
  cardBg:      '#FFFFFF',
  inputBg:     '#F5F7FA',
  onDark:      '#0B1C30',
  onDarkMuted: '#4A5568',
  placeholder: '#94A3B8',
  white:       '#FFFFFF',
  black:       '#1A1A1A',
  border:      '#E5E7EB',
  error:       '#EF4444',
  errorBg:     '#FEF2F2',
};

// ─── reusable field ───────────────────────────────────────────────────────────
interface FieldProps {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words' | 'sentences';
  rightIcon?: React.ReactNode;
}

function Field({
  label, icon, value, onChangeText, placeholder,
  secureTextEntry = false, keyboardType = 'default',
  autoCapitalize = 'none', rightIcon,
}: FieldProps) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        <MaterialIcons name={icon} size={20} color={colors.placeholder} />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
        />
        {rightIcon}
      </View>
    </View>
  );
}

// ─── main screen ──────────────────────────────────────────────────────────────
export default function SignUpScreen() {
  const [fullName, setFullName]               = useState('');
  const [email, setEmail]                     = useState('');
  const [password, setPassword]               = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword]       = useState(false);
  const [showConfirm, setShowConfirm]         = useState(false);
  const [submitting, setSubmitting]           = useState(false);
  const [errorMsg, setErrorMsg]               = useState('');

  const { setUser } = useAuth();
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  // ── email signup ──
  const handleCreateAccount = async () => {
    setErrorMsg('');

    if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      setErrorMsg('Please fill in every field.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords don't match.");
      return;
    }

    try {
      setSubmitting(true);
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      console.log("1. Auth success");

      await createUserProfile(user, { fullName });
      console.log("2. Firestore success");

      await AsyncStorage.setItem("rememberMe", "true");
      console.log("3. AsyncStorage success");

      setUser(user);
      console.log("4. Context success");

      router.replace("/(tabs)/chat");
      console.log("5. Navigation success");
    } catch (error: any) {
      setErrorMsg(getFriendlyError(error.code));
    } finally {
      setSubmitting(false);
    }
  };

  // ── google signup ──
  const handleGoogleSignUp = async () => {
    setErrorMsg('');
    try {
      setSubmitting(true);
      await GoogleSignin.hasPlayServices();
      await GoogleSignin.signOut(); // force account picker every time
      const userInfo = await GoogleSignin.signIn();
      const idToken  = userInfo.data?.idToken;

      if (!idToken) throw new Error('No Google ID token received.');

      const credential = GoogleAuthProvider.credential(idToken);
      const { user }   = await signInWithCredential(auth, credential);

      await createUserProfile(user, {
      fullName: user.displayName || "",
    });

      await AsyncStorage.setItem('rememberMe', 'true');
      setUser(user);
      router.replace('/(tabs)/chat');
    } catch (error: any) {
      if (error.code !== 'SIGN_IN_CANCELLED') {
        setErrorMsg(getFriendlyError(error.code) || error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FF" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── brand ── */}
          <View style={styles.brandBlock}>
            <View style={styles.logoWrap}>
              <MaterialIcons name="shield" size={44} color={colors.primary} />
            </View>
            <Text style={styles.brandTitle}>Create Account</Text>
            <Text style={styles.brandSubtitle}>Secure your connection in seconds.</Text>
          </View>

          {/* ── card ── */}
          <View style={styles.card}>

            {/* inline error banner */}
            {!!errorMsg && (
              <View style={styles.errorBanner}>
                <MaterialIcons name="error-outline" size={16} color={colors.error} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <Field
              label="FULL NAME"
              icon="person-outline"
              value={fullName}
              onChangeText={setFullName}
              placeholder="John Doe"
              autoCapitalize="words"
            />

            <Field
              label="EMAIL ADDRESS"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
              placeholder="john@example.com"
              keyboardType="email-address"
            />

            <Field
              label="PASSWORD"
              icon="lock-outline"
              value={password}
              onChangeText={setPassword}
              placeholder="Create a password"
              secureTextEntry={!showPassword}
              rightIcon={
                <TouchableOpacity onPress={() => setShowPassword(v => !v)} hitSlop={10}>
                  <MaterialIcons
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={colors.placeholder}
                  />
                </TouchableOpacity>
              }
            />

            {/* password strength bar */}
            {!!password && (
              <View style={{ marginTop: -8, marginBottom: 16 }}>
                <View style={styles.strengthTrack}>
                  <View
                    style={[
                      styles.strengthFill,
                      { width: `${(strength.score / 3) * 100}%`, backgroundColor: strength.color },
                    ]}
                  />
                </View>
                <View style={styles.strengthRow}>
                  <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
                  <Text style={styles.strengthHint}>Minimum 8 characters</Text>
                </View>
              </View>
            )}

            <Field
              label="CONFIRM PASSWORD"
              icon="lock-outline"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter your password"
              secureTextEntry={!showConfirm}
              rightIcon={
                <TouchableOpacity onPress={() => setShowConfirm(v => !v)} hitSlop={10}>
                  <MaterialIcons
                    name={showConfirm ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={colors.placeholder}
                  />
                </TouchableOpacity>
              }
            />

            {/* create button */}
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && styles.btnDisabled]}
              activeOpacity={0.9}
              onPress={handleCreateAccount}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color={colors.white} />
                : <>
                    <Text style={styles.primaryBtnText}>Create Account</Text>
                    <MaterialIcons name="arrow-forward" size={18} color={colors.white} />
                  </>
              }
            </TouchableOpacity>

            {/* divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* google */}
            <TouchableOpacity
              style={[styles.googleBtn, submitting && styles.btnDisabled]}
              activeOpacity={0.85}
              onPress={handleGoogleSignUp}
              disabled={submitting}
            >
              <Text style={styles.googleG}>G</Text>
              <Text style={styles.googleText}>Continue with Google</Text>
            </TouchableOpacity>
          </View>

          {/* login link */}
          <View style={styles.bottomRow}>
            <Text style={styles.bottomMuted}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')} hitSlop={8}>
              <Text style={styles.bottomLink}>Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: '#F8F9FF' },
  flex:  { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 40, paddingBottom: 36, justifyContent: 'center' },

  brandBlock:    { alignItems: 'center', marginBottom: 28 },
  logoWrap: {
    width: 72, height: 72, borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 6,
  },
  brandTitle:    { fontSize: 26, fontWeight: '800', color: colors.onDark, textAlign: 'center' },
  brandSubtitle: { fontSize: 14, color: colors.onDarkMuted, marginTop: 6, textAlign: 'center' },

  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 24, padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, shadowRadius: 16, elevation: 3,
  },

  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.errorBg,
    borderRadius: 10, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#FECACA',
  },
  errorText: { flex: 1, fontSize: 13, color: colors.error, fontWeight: '500' },

  label:    { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: colors.primary, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 12, paddingHorizontal: 14, height: 52, gap: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  input: { flex: 1, fontSize: 15, color: colors.black },

  strengthTrack: { height: 5, borderRadius: 3, backgroundColor: '#E5E7EB', overflow: 'hidden', marginBottom: 6 },
  strengthFill:  { height: '100%', borderRadius: 3 },
  strengthRow:   { flexDirection: 'row', justifyContent: 'space-between' },
  strengthLabel: { fontSize: 12, fontWeight: '700' },
  strengthHint:  { fontSize: 12, color: colors.placeholder },

  primaryBtn: {
    height: 52, backgroundColor: colors.primaryDark,
    borderRadius: 14, marginTop: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 5,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: colors.white },
  btnDisabled:    { opacity: 0.65 },

  dividerRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.6, color: '#6B7280' },

  googleBtn: {
    height: 52, backgroundColor: colors.white,
    borderRadius: 14, borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  googleG:    { fontSize: 17, fontWeight: '800', color: '#EA4335' },
  googleText: { fontSize: 15, fontWeight: '700', color: '#1F2937' },

  bottomRow:   { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  bottomMuted: { fontSize: 14, color: colors.onDarkMuted },
  bottomLink:  { fontSize: 14, fontWeight: '700', color: colors.primary },
});