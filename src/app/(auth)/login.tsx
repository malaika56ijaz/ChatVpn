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
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { signInWithEmailAndPassword, sendPasswordResetEmail, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '@/config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// ─── configure once at module level ──────────────────────────────────────────
GoogleSignin.configure({
  webClientId: '241185489670-opsvhd796cuvria3vlhsgs0utcn7etbq.apps.googleusercontent.com',
  forceCodeForRefreshToken: true,
});

// ─── helpers ──────────────────────────────────────────────────────────────────
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const colors = {
  primary:      '#0D7377',
  primaryDark:  '#0A5C5F',
  cardBg:       '#FFFFFF',
  inputBg:      '#F5F7FA',
  onDark:       '#0B1C30',
  onDarkMuted:  '#4A5568',
  placeholder:  '#94A3B8',
  white:        '#FFFFFF',
  black:        '#1A1A1A',
  border:       '#E5E7EB',
  error:        '#EF4444',
  errorBg:      '#FEF2F2',
};

// ─── reusable field component ─────────────────────────────────────────────────
interface FieldProps {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
  rightIcon?: React.ReactNode;
}

function Field({
  label, icon, value, onChangeText,
  placeholder, secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  rightIcon,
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
export default function LoginScreen() {
  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe]     = useState(false);
  const [submitting, setSubmitting]     = useState(false);
  const [errorMsg, setErrorMsg]         = useState('');

  const { setUser } = useAuth();

  const saveRememberMe = async (value: boolean) => {
    if (value) {
      await AsyncStorage.setItem('rememberMe', 'true');
    } else {
      await AsyncStorage.removeItem('rememberMe');
    }
  };

  // ── email login ──
  const handleLogin = async () => {
    setErrorMsg('');

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    try {
      setSubmitting(true);
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      await saveRememberMe(rememberMe);
      setUser(user);
      router.replace('/(tabs)/chat');
    } catch (error: any) {
      setErrorMsg(getFriendlyError(error.code));
    } finally {
      setSubmitting(false);
    }
  };

  // ── forgot password ──
  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Enter Email', 'Type your email above first, then tap Forgot Password.');
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert('Email Sent', 'Check your inbox for a password reset link.');
    } catch (error: any) {
      Alert.alert('Error', getFriendlyError(error.code));
    }
  };

  // ── google login ──
  const handleGoogleLogin = async () => {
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

      await saveRememberMe(rememberMe);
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
            <Text style={styles.brandTitle}>ChatVPN</Text>
            <Text style={styles.brandSubtitle}>Secure your digital conversation.</Text>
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
              label="EMAIL ADDRESS"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
            />

            <Field
              label="PASSWORD"
              icon="lock-outline"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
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

            {/* remember me + forgot */}
            <View style={styles.rowBetween}>
              <TouchableOpacity
                style={styles.rememberRow}
                activeOpacity={0.7}
                onPress={() => setRememberMe(v => !v)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <MaterialIcons name="check" size={13} color={colors.white} />}
                </View>
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleForgotPassword} hitSlop={8}>
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            {/* login button */}
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && styles.btnDisabled]}
              activeOpacity={0.9}
              onPress={handleLogin}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color={colors.white} />
                : <>
                    <Text style={styles.primaryBtnText}>Login</Text>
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

            {/* google button */}
            <TouchableOpacity
              style={[styles.googleBtn, submitting && styles.btnDisabled]}
              activeOpacity={0.85}
              onPress={handleGoogleLogin}
              disabled={submitting}
            >
              <View style={styles.googleIconWrap}>
                {/* proper Google coloured G */}
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={styles.googleText}>Continue with Google</Text>
            </TouchableOpacity>
          </View>

          {/* sign up link */}
          <View style={styles.bottomRow}>
            <Text style={styles.bottomMuted}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/signup')} hitSlop={8}>
              <Text style={styles.bottomLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── friendly firebase errors ─────────────────────────────────────────────────
function getFriendlyError(code: string): string {
  const map: Record<string, string> = {
    'auth/user-not-found':       'No account found with this email.',
    'auth/wrong-password':       'Incorrect password. Please try again.',
    'auth/invalid-email':        'Please enter a valid email address.',
    'auth/too-many-requests':    'Too many attempts. Please try again later.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/invalid-credential':   'Invalid email or password.',
  };
  return map[code] ?? 'Something went wrong. Please try again.';
}

// ─── styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: '#F8F9FF' },
  flex:  { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 40, paddingBottom: 36, justifyContent: 'center' },

  // brand
  brandBlock:    { alignItems: 'center', marginBottom: 32 },
  logoWrap: {
    width: 72, height: 72, borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 6,
  },
  brandTitle:    { fontSize: 32, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 },
  brandSubtitle: { fontSize: 14, color: colors.onDarkMuted, marginTop: 6 },

  // card
  card: {
    backgroundColor: colors.cardBg,
    borderRadius: 24, padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, shadowRadius: 16, elevation: 3,
  },

  // error banner
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.errorBg,
    borderRadius: 10, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#FECACA',
  },
  errorText: { flex: 1, fontSize: 13, color: colors.error, fontWeight: '500' },

  // field
  label:    { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: colors.primary, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 12, paddingHorizontal: 14, height: 52, gap: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  input: { flex: 1, fontSize: 15, color: colors.black },

  // remember + forgot
  rowBetween:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 24 },
  rememberRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 18, height: 18, borderRadius: 4,
    borderWidth: 1.5, borderColor: '#CBD5E1',
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText:    { fontSize: 13, color: '#374151' },
  forgotText:      { fontSize: 13, fontWeight: '700', color: colors.primary },

  // primary button
  primaryBtn: {
    height: 52, backgroundColor: colors.primaryDark,
    borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 5,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: colors.white },
  btnDisabled:    { opacity: 0.65 },

  // divider
  dividerRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.6, color: '#6B7280' },

  // google
  googleBtn: {
    height: 52, backgroundColor: colors.white,
    borderRadius: 14, borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  googleIconWrap: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  googleG:        { fontSize: 17, fontWeight: '800', color: '#EA4335' },
  googleText:     { fontSize: 15, fontWeight: '700', color: '#1F2937' },

  // bottom
  bottomRow:  { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  bottomMuted:{ fontSize: 14, color: colors.onDarkMuted },
  bottomLink: { fontSize: 14, fontWeight: '700', color: colors.primary },
});