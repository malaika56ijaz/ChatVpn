import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

// ------------------------------------------------------------------
// CyberLock Pro — Profile Screen
// Self-contained React Native screen. Drop this file into your app
// and render <ProfileScreen /> from a navigator, or use it directly
// as App.js in an Expo project.
//
// Requires: react-native-vector-icons (or @expo/vector-icons if using Expo)
//   npm install react-native-vector-icons
//   (Expo users: import Ionicons from '@expo/vector-icons/Ionicons' instead)
// ------------------------------------------------------------------

const ACCENT = '#0F6E6E';
const ACCENT_DARK = '#0B5757';

const user = {
  name: 'Elena Rodriguez',
  email: 'elena.rodriguez@cyberlock.io',
  avatar: 'https://i.pravatar.cc/300?img=47',
  plan: 'CyberLock Pro',
  planTag: 'PREMIUM PLAN',
  badge: 'PRO',
  status: 'Active',
  renews: 'Renews Oct 28, 2024',
  securityScore: 92,
};

export default function ProfileScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('Profile');

  // --- Handlers -----------------------------------------------------
  const goTo = (screenName) => {
    // If you're using React Navigation, this will actually navigate.
    // Otherwise it falls back to an alert so you can see the tap works.
    if (navigation && navigation.navigate) {
      navigation.navigate(screenName);
    } else {
      Alert.alert(screenName, `Navigating to ${screenName}...`);
    }
  };

  const handleEditAvatar = () => {
    Alert.alert('Edit Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: () => console.log('Take photo pressed') },
      { text: 'Choose from Library', onPress: () => console.log('Choose from library pressed') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSettingsGear = () => goTo('AppSettings');
  const handleEditProfile = () => goTo('EditProfile');
  const handlePrivacySettings = () => goTo('PrivacySettings');
  const handleAppSettings = () => goTo('AppSettings');
  const handleHelpSupport = () => goTo('HelpSupport');

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          // Wire this up to your auth logic, e.g. signOut()
          console.log('User logged out');
          Alert.alert('Logged out', 'You have been logged out.');
        },
      },
    ]);
  };

  const tabs = [
    { key: 'Home', icon: 'home-outline', activeIcon: 'home' },
    { key: 'Chats', icon: 'chatbubble-outline', activeIcon: 'chatbubble' },
    { key: 'VPN', icon: 'globe-outline', activeIcon: 'globe' },
    { key: 'Calls', icon: 'call-outline', activeIcon: 'call' },
    { key: 'Profile', icon: 'person-outline', activeIcon: 'person' },
  ];

  const handleTabPress = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey !== 'Profile') goTo(tabKey);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerAvatarWrap} onPress={handleEditAvatar} activeOpacity={0.7}>
          <Image source={{ uri: user.avatar }} style={styles.headerAvatar} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity onPress={handleSettingsGear} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="settings-outline" size={24} color={ACCENT} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Avatar + name */}
        <View style={styles.profileSection}>
          <View style={styles.avatarWrap}>
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
            <TouchableOpacity style={styles.editBadge} onPress={handleEditAvatar} activeOpacity={0.8}>
              <Ionicons name="pencil" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>

        {/* Plan card */}
        <View style={styles.card}>
          <View style={styles.planTopRow}>
            <View style={styles.planPill}>
              <Text style={styles.planPillText}>{user.planTag}</Text>
            </View>
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>{user.badge}</Text>
            </View>
          </View>
          <Text style={styles.planName}>{user.plan}</Text>
          <View style={styles.planBottomRow}>
            <View style={styles.statusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>{user.status}</Text>
            </View>
            <Text style={styles.renewsText}>{user.renews}</Text>
          </View>
        </View>

        {/* Security score card */}
        <View style={styles.card}>
          <View style={styles.securityRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.securityTitle}>Security Score</Text>
              <Text style={styles.securitySubtitle}>Your connection is highly encrypted.</Text>
              <View style={styles.protectionRow}>
                <Ionicons name="shield-checkmark" size={16} color={ACCENT} />
                <Text style={styles.protectionText}>Excellent Protection</Text>
              </View>
            </View>
            <ScoreRing score={user.securityScore} />
          </View>
        </View>

        {/* Account settings list */}
        <View style={styles.listCard}>
          <Text style={styles.listHeader}>ACCOUNT SETTINGS</Text>

          <SettingsRow icon="person-outline" label="Edit Profile" onPress={handleEditProfile} />
          <Divider />
          <SettingsRow icon="lock-closed-outline" label="Privacy Settings" onPress={handlePrivacySettings} />
          <Divider />
          <SettingsRow icon="settings-outline" label="App Settings" onPress={handleAppSettings} />
          <Divider />
          <SettingsRow icon="help-circle-outline" label="Help & Support" onPress={handleHelpSupport} isLast />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={18} color="#DC3545" style={{ marginRight: 6 }} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// --- Sub-components ---------------------------------------------------

function SettingsRow({ icon, label, onPress, isLast }) {
  return (
    <TouchableOpacity
      style={[styles.settingsRow, isLast && { borderBottomWidth: 0 }]}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={styles.settingsIconWrap}>
        <Ionicons name={icon} size={18} color={ACCENT_DARK} />
      </View>
      <Text style={styles.settingsLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#B0B5BD" />
    </TouchableOpacity>
  );
}

function Divider() {
  return <View style={styles.rowDivider} />;
}

// Simple circular progress ring built with two overlapping arcs via borders.
// For a pixel-perfect ring, consider react-native-svg's <Circle strokeDashoffset>.
function ScoreRing({ score }) {
  return (
    <View style={styles.ringOuter}>
      <View style={styles.ringInner}>
        <Text style={styles.ringScore}>{score}</Text>
        <Text style={styles.ringMax}>/ 100</Text>
      </View>
    </View>
  );
}

// --- Styles -------------------------------------------------------------

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FA' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#F5F7FA',
  },
  headerAvatarWrap: { width: 36, height: 36, borderRadius: 18, overflow: 'hidden' },
  headerAvatar: { width: '100%', height: '100%' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: ACCENT_DARK },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },

  profileSection: { alignItems: 'center', marginTop: 10, marginBottom: 20 },
  avatarWrap: { width: 130, height: 130, marginBottom: 14 },
  avatar: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 3,
    borderColor: ACCENT,
  },
  editBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: ACCENT_DARK,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F5F7FA',
  },
  name: { fontSize: 24, fontWeight: '700', color: '#1A1D24' },
  email: { fontSize: 14, color: '#6B7280', marginTop: 4 },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  planTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planPill: { backgroundColor: '#EDE7FB', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  planPillText: { color: '#7C5CE0', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  proBadge: { backgroundColor: ACCENT_DARK, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  proBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  planName: { fontSize: 20, fontWeight: '700', color: '#1A1D24', marginTop: 10 },
  planBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E', marginRight: 6 },
  statusText: { fontSize: 14, color: '#374151' },
  renewsText: { fontSize: 13, color: '#9CA3AF' },

  securityRow: { flexDirection: 'row', alignItems: 'center' },
  securityTitle: { fontSize: 18, fontWeight: '700', color: '#1A1D24', marginBottom: 6 },
  securitySubtitle: { fontSize: 13, color: '#6B7280', marginBottom: 10, lineHeight: 18 },
  protectionRow: { flexDirection: 'row', alignItems: 'center' },
  protectionText: { fontSize: 13, fontWeight: '600', color: ACCENT_DARK, marginLeft: 6 },

  ringOuter: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 6,
    borderColor: ACCENT_DARK,
    borderRightColor: '#D9E2E2',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '20deg' }],
  },
  ringInner: { alignItems: 'center', transform: [{ rotate: '-20deg' }] },
  ringScore: { fontSize: 24, fontWeight: '700', color: '#1A1D24' },
  ringMax: { fontSize: 12, color: '#9CA3AF' },

  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  listHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.6,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 10,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
  },
  settingsIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  settingsLabel: { flex: 1, fontSize: 15, color: '#1A1D24', fontWeight: '500' },
  rowDivider: { height: 0 },

  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F3C1C6',
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 4,
    marginBottom: 10,
    backgroundColor: '#FEFAFA',
  },
  logoutText: { color: '#DC3545', fontSize: 16, fontWeight: '600' },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEF0F2',
    paddingTop: 8,
    paddingBottom: 18,
  },
  tabItem: { flex: 1, alignItems: 'center' },
  tabIconActiveWrap: {
    backgroundColor: '#DCEDEB',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 14,
  },
  tabLabel: { fontSize: 11, color: '#8A8F98', marginTop: 4 },
  tabLabelActive: { color: ACCENT_DARK, fontWeight: '600' },
});