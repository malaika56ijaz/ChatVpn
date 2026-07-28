import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, auth } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { updateUserStatus } from '../../service/userService';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const ACCENT = '#0F6E6E';

const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Chinese', 'Arabic'];
const REGIONS = ['Global', 'North America', 'Europe', 'Asia Pacific', 'Middle East'];
const THEMES = ['System', 'Light', 'Dark'];
const ICONS = ['Default Cyan', 'Dark Mode', 'Premium Gold'];
const PROTOCOLS = ['WireGuard', 'OpenVPN', 'IKEv2', 'Shadowsocks'];

export default function AppSettingsScreen() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);

  // Settings states
  const [language, setLanguage] = useState('English');
  const [region, setRegion] = useState('Global');
  const [themeMode, setThemeMode] = useState('System');
  const [appIcon, setAppIcon] = useState('Default Cyan');
  const [protocol, setProtocol] = useState('WireGuard');
  const [autoConnect, setAutoConnect] = useState(true);
  const [killSwitch, setKillSwitch] = useState(false);
  const [mediaAutoDownload, setMediaAutoDownload] = useState(true);
  const [betaFeatures, setBetaFeatures] = useState(false);
  const [debugLogs, setDebugLogs] = useState(false);
  const [cacheSize, setCacheSize] = useState('124 MB');

  // ── Load settings from Firestore ────────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid, 'settings', 'app'),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setLanguage(data.language || 'English');
          setRegion(data.region || 'Global');
          setThemeMode(data.themeMode || 'System');
          setAppIcon(data.appIcon || 'Default Cyan');
          setProtocol(data.protocol || 'WireGuard');
          setAutoConnect(data.autoConnect ?? true);
          setKillSwitch(data.killSwitch ?? false);
          setMediaAutoDownload(data.mediaAutoDownload ?? true);
          setBetaFeatures(data.betaFeatures ?? false);
          setDebugLogs(data.debugLogs ?? false);
          setCacheSize(data.cacheSize || '124 MB');
        }
        setLoading(false);
      },
      (error) => {
        console.error('[AppSettings] Firestore error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Save setting helper ───────────────────────────────────────────────
  const saveSetting = async (key: string, value: any) => {
    if (!user?.uid) return;
    try {
      await setDoc(
        doc(db, 'users', user.uid, 'settings', 'app'),
        { [key]: value, updatedAt: new Date() },
        { merge: true }
      );
    } catch (e: any) {
      console.error(`[AppSettings] save ${key} error:`, e);
    }
  };

  const toggleAutoConnect = (val: boolean) => { setAutoConnect(val); saveSetting('autoConnect', val); };
  const toggleKillSwitch = (val: boolean) => { setKillSwitch(val); saveSetting('killSwitch', val); };
  const toggleMediaDownload = (val: boolean) => { setMediaAutoDownload(val); saveSetting('mediaAutoDownload', val); };
  const toggleBeta = (val: boolean) => { setBetaFeatures(val); saveSetting('betaFeatures', val); };
  const toggleDebug = (val: boolean) => { setDebugLogs(val); saveSetting('debugLogs', val); };

  const handleSelect = (title: string, options: string[], current: string, setter: (v: string) => void, key: string) => {
    const buttons: any[] = options.map((opt) => ({
      text: opt,
      onPress: () => { setter(opt); saveSetting(key, opt); },
    }));
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(title, 'Select an option', buttons);
  };

  const handleClearCache = () => {
    Alert.alert('Clear Cache', 'Remove all temporary files?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear', style: 'destructive',
        onPress: async () => {
          setCacheSize('0 MB');
          await saveSetting('cacheSize', '0 MB');
          Alert.alert('Success', 'Cache cleared');
        },
      },
    ]);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          try {
            if (user) await updateUserStatus(user.uid, false);
            await signOut(auth);
            try { await GoogleSignin.signOut(); } catch (e) {}
            await AsyncStorage.removeItem('rememberMe');
            setUser(null);
            router.replace('/(auth)/login');
          } catch (e: any) { Alert.alert('Error', e.message); }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={ACCENT} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>App Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* GENERAL */}
        <Text style={styles.sectionLabel}>GENERAL</Text>
        <View style={styles.card}>
          <SettingRow title="Language" subtitle={language}
            onPress={() => handleSelect('Select Language', LANGUAGES, language, setLanguage, 'language')} />
          <View style={styles.divider} />
          <SettingRow title="Region" subtitle={region}
            onPress={() => handleSelect('Select Region', REGIONS, region, setRegion, 'region')} />
        </View>

        {/* APPEARANCE */}
        <Text style={styles.sectionLabel}>APPEARANCE</Text>
        <View style={styles.card}>
          <SettingRow title="Theme Mode" subtitle={themeMode}
            onPress={() => handleSelect('Select Theme', THEMES, themeMode, setThemeMode, 'themeMode')} />
          <View style={styles.divider} />
          <SettingRow title="App Icon" subtitle={appIcon}
            onPress={() => handleSelect('Select Icon', ICONS, appIcon, setAppIcon, 'appIcon')} />
        </View>

        {/* CONNECTION */}
        <Text style={styles.sectionLabel}>CONNECTION</Text>
        <View style={styles.card}>
          <ToggleRow title="Auto-Connect" subtitle="Always secure your connection" value={autoConnect} onValueChange={toggleAutoConnect} />
          <View style={styles.divider} />
          <SettingRow title="Protocol" subtitle={protocol}
            onPress={() => handleSelect('Select Protocol', PROTOCOLS, protocol, setProtocol, 'protocol')} />
          <View style={styles.divider} />
          <ToggleRow title="Kill Switch" subtitle="Block internet if VPN disconnects" value={killSwitch} onValueChange={toggleKillSwitch} />
        </View>

        {/* DATA & STORAGE */}
        <Text style={styles.sectionLabel}>DATA & STORAGE</Text>
        <View style={styles.card}>
          <ToggleRow title="Media Auto-Download" subtitle="On mobile networks" value={mediaAutoDownload} onValueChange={toggleMediaDownload} />
          <View style={styles.divider} />
          <View style={styles.cacheRow}>
            <View>
              <Text style={styles.rowTitle}>Cache Management</Text>
              <Text style={styles.rowSubtitle}>Current: {cacheSize}</Text>
            </View>
            <TouchableOpacity style={styles.clearCacheBtn} onPress={handleClearCache}>
              <Text style={styles.clearCacheText}>Clear Cache</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ADVANCED */}
        <Text style={styles.sectionLabel}>ADVANCED</Text>
        <View style={styles.card}>
          <ToggleRow title="Beta Features" subtitle="Access experimental VPN technologies" value={betaFeatures} onValueChange={toggleBeta} />
          <View style={styles.divider} />
          <ToggleRow title="Debug Logs" subtitle="Record technical info for support" value={debugLogs} onValueChange={toggleDebug} />
        </View>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingRow({ title, subtitle, onPress }: any) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.6}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#B0B5BD" />
    </TouchableOpacity>
  );
}

function ToggleRow({ title, subtitle, value, onValueChange }: any) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ false: '#E0E0E0', true: ACCENT }} thumbColor="#fff" ios_backgroundColor="#E0E0E0" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginLeft: -10 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: ACCENT },

  sectionLabel: { fontSize: 11, fontWeight: '700', color: ACCENT, letterSpacing: 1.2, marginTop: 20, marginBottom: 10, marginLeft: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14 },
  rowTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a2e', marginBottom: 3 },
  rowSubtitle: { fontSize: 13, color: '#888' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginLeft: 18 },

  cacheRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14 },
  clearCacheBtn: { backgroundColor: '#E8F4F3', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  clearCacheText: { fontSize: 13, fontWeight: '600', color: ACCENT },

  signOutBtn: { backgroundColor: '#FFF5F5', borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 24, marginBottom: 8, borderWidth: 1, borderColor: '#FFE0E0' },
  signOutText: { fontSize: 16, fontWeight: '600', color: '#D32F2F' },
});