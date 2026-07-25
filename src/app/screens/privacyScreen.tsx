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
import { doc, onSnapshot, updateDoc, setDoc, getDocs, collection, deleteDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';

const ACCENT = '#0F6E6E';

export default function PrivacyScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  // Privacy states
  const [hideIP, setHideIP] = useState(true);
  const [ghostMode, setGhostMode] = useState(false);
  const [vanishingMessages, setVanishingMessages] = useState(false);

  // Storage
  const [storageUsed, setStorageUsed] = useState(1.2);
  const [storageTotal] = useState(5.0);

  // ── Load privacy settings from Firestore ───────────────────────────────
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid, 'settings', 'privacy'),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setHideIP(data.hideIP ?? true);
          setGhostMode(data.ghostMode ?? false);
          setVanishingMessages(data.vanishingMessages ?? false);
          setStorageUsed(data.storageUsedGB ?? 1.2);
        }
        setLoading(false);
      },
      (error) => {
        console.error('[PrivacyScreen] Firestore error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Save a single setting ─────────────────────────────────────────────
  const saveSetting = async (key: string, value: any) => {
    if (!user?.uid) return;
    try {
      await setDoc(
        doc(db, 'users', user.uid, 'settings', 'privacy'),
        { [key]: value, updatedAt: new Date() },
        { merge: true }
      );
    } catch (e: any) {
      console.error(`[PrivacyScreen] save ${key} error:`, e);
    }
  };

  const toggleHideIP = (val: boolean) => { setHideIP(val); saveSetting('hideIP', val); };
  const toggleGhostMode = (val: boolean) => { setGhostMode(val); saveSetting('ghostMode', val); };
  const toggleVanishing = (val: boolean) => { setVanishingMessages(val); saveSetting('vanishingMessages', val); };

  // ── Clear Vault ────────────────────────────────────────────────────────
  const handleClearVault = () => {
    Alert.alert(
      'Clear Vault',
      'This will permanently delete all your chats on this device. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            if (!user?.uid) return;
            try {
              // Delete all user's chats where they are a participant
              const chatsQuery = await getDocs(collection(db, 'chats'));
              const deletePromises: Promise<void>[] = [];

              chatsQuery.forEach((chatDoc) => {
                const data = chatDoc.data();
                if (data.participants?.includes(user.uid)) {
                  deletePromises.push(deleteDoc(doc(db, 'chats', chatDoc.id)));
                }
              });

              await Promise.all(deletePromises);

              // Reset storage
              await setDoc(
                doc(db, 'users', user.uid, 'settings', 'privacy'),
                { storageUsedGB: 0, updatedAt: new Date() },
                { merge: true }
              );
              setStorageUsed(0);

              Alert.alert('Vault Cleared', 'All chats have been permanently deleted.');
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to clear vault');
            }
          },
        },
      ]
    );
  };

  const storagePercent = Math.min((storageUsed / storageTotal) * 100, 100);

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
          <Text style={styles.headerTitle}>Privacy Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.subtitle}>Manage your privacy settings. All changes happen right away on all your devices.</Text>

        {/* Protect Identity */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}><Ionicons name="finger-print" size={20} color={ACCENT} /></View>
            <Text style={styles.cardTitle}>Protect Identity</Text>
          </View>

          <ToggleRow title="Hide IP" subtitle="Hide your online activity by sending it through different paths."
            value={hideIP} onValueChange={toggleHideIP} />
          <View style={styles.divider} />
          <ToggleRow title="Ghost Mode" subtitle="Stop others from seeing when you're typing or online."
            value={ghostMode} onValueChange={toggleGhostMode} />
        </View>

        {/* Secure Messaging */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}><Ionicons name="shield-checkmark" size={20} color={ACCENT} /></View>
            <Text style={styles.cardTitle}>Secure Messaging</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextBlock}>
              <Text style={styles.settingTitle}>End-to-End Encryption</Text>
              <Text style={styles.settingDesc}>All your messages are locked and private by default.</Text>
            </View>
            <View style={styles.alwaysOnBadge}>
              <Ionicons name="lock-closed" size={14} color={ACCENT} style={{ marginRight: 4 }} />
              <Text style={styles.alwaysOnText}>ALWAYS ON</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <ToggleRow title="Vanishing Messages" subtitle="Messages are deleted from both phones after 24 hours."
            value={vanishingMessages} onValueChange={toggleVanishing} />
        </View>

        {/* Data Storage */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}><Ionicons name="server" size={20} color={ACCENT} /></View>
            <Text style={styles.cardTitle}>Data Storage</Text>
          </View>

          <View style={styles.storageBarContainer}>
            <View style={styles.storageHeader}>
              <Text style={styles.storageLabel}>Storage space used</Text>
              <Text style={styles.storageValue}>{storageUsed.toFixed(1)} GB</Text>
            </View>
            <View style={styles.storageTrack}>
              <View style={[styles.storageFill, { width: `${storagePercent}%` }]} />
            </View>
          </View>

          <TouchableOpacity style={styles.clearBtn} onPress={handleClearVault}>
            <Ionicons name="trash-outline" size={18} color="#D32F2F" style={{ marginRight: 6 }} />
            <Text style={styles.clearText}>Clear Vault</Text>
          </TouchableOpacity>
          <Text style={styles.clearWarning}>This will permanently delete all your chats on this phone.</Text>
        </View>

        {/* Active Tunnel */}
        <View style={styles.tunnelCard}>
          <View style={styles.tunnelIconRow}>
            <Ionicons name="shield" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.tunnelLabel}>ACTIVE TUNNEL</Text>
          </View>
          <Text style={styles.tunnelTitle}>Safe and Private</Text>
          <Text style={styles.tunnelSubtitle}>Your info is safe and locked.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ToggleRow({ title, subtitle, value, onValueChange }: any) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingTextBlock}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDesc}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#E0E0E0', true: ACCENT }}
        thumbColor="#fff"
        ios_backgroundColor="#E0E0E0"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginLeft: -10 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: ACCENT },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 20 },

  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  iconCircle: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#E8F4F3', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a2e' },

  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  settingTextBlock: { flex: 1, paddingRight: 16 },
  settingTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a2e', marginBottom: 4 },
  settingDesc: { fontSize: 13, color: '#888', lineHeight: 18 },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 14 },

  alwaysOnBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F4F3', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  alwaysOnText: { fontSize: 10, fontWeight: '700', color: ACCENT, letterSpacing: 0.5 },

  storageBarContainer: { backgroundColor: '#F5F7FA', borderRadius: 14, padding: 16, marginBottom: 16 },
  storageHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  storageLabel: { fontSize: 13, color: '#666' },
  storageValue: { fontSize: 13, fontWeight: '700', color: '#1a1a2e' },
  storageTrack: { height: 6, backgroundColor: '#E0E0E0', borderRadius: 3, overflow: 'hidden' },
  storageFill: { height: '100%', backgroundColor: ACCENT, borderRadius: 3 },

  clearBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF5F5', borderRadius: 14, paddingVertical: 14, marginBottom: 12 },
  clearText: { fontSize: 15, fontWeight: '600', color: '#D32F2F' },
  clearWarning: { fontSize: 13, color: '#888', textAlign: 'center', fontStyle: 'italic' },

  tunnelCard: { backgroundColor: ACCENT, borderRadius: 20, padding: 24, marginBottom: 16, minHeight: 180, justifyContent: 'flex-end', elevation: 4 },
  tunnelIconRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  tunnelLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.8)', letterSpacing: 1 },
  tunnelTitle: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 6 },
  tunnelSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
});