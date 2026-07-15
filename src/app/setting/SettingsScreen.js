import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  Image,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  StatusBar,
  Linking,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// ------------------------------------------------------------------
// CyberLock Pro — Settings Screen
// Self-contained React Native screen. Drop this file into your app
// and render <SettingsScreen /> from a navigator.
//
// Requires: react-native-vector-icons (or @expo/vector-icons if using Expo)
//   npm install react-native-vector-icons
//   (Expo users: import from '@expo/vector-icons/Ionicons' etc.)
// ------------------------------------------------------------------

const ACCENT = '#0F6E6E';
const ACCENT_DARK = '#0B5757';
const SWITCH_ON = '#2563EB';

export default function SettingsScreen({ navigation }) {
  // --- Toggle state ---------------------------------------------------
  const [launchOnBoot, setLaunchOnBoot] = useState(true);
  const [autoConnect, setAutoConnect] = useState(false);
  const [noiseCancellation, setNoiseCancellation] = useState(true);
  const [killSwitch, setKillSwitch] = useState(true);
  const [dnsProtection, setDnsProtection] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [theme, setTheme] = useState('Light');
  const [activeTab, setActiveTab] = useState('Profile');

  const goTo = (screenName) => {
    if (navigation && navigation.navigate) {
      navigation.navigate(screenName);
    } else {
      Alert.alert(screenName, `Navigating to ${screenName}...`);
    }
  };

  const handleBack = () => {
    if (navigation && navigation.goBack) {
      navigation.goBack();
    } else {
      Alert.alert('Back', 'Going back...');
    }
  };

  const handleTwoFactorPress = () => {
    if (twoFactorEnabled) {
      Alert.alert('Two-Factor Auth', 'Two-factor authentication is currently enabled.', [
        { text: 'Disable', style: 'destructive', onPress: () => setTwoFactorEnabled(false) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      Alert.alert('Enable Two-Factor Auth', 'Set up two-factor authentication for extra security?', [
        { text: 'Set Up', onPress: () => setTwoFactorEnabled(true) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const openLink = (label, url) => {
    if (url) {
      Linking.openURL(url).catch(() => Alert.alert(label, `Could not open ${label}.`));
    } else {
      Alert.alert(label, `Opening ${label}...`);
    }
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
    goTo(tabKey);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={ACCENT_DARK} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <TouchableOpacity onPress={() => goTo('Profile')} activeOpacity={0.7}>
          <Image source={{ uri: 'https://i.pravatar.cc/300?img=47' }} style={styles.headerAvatar} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* GENERAL */}
        <SectionLabel text="GENERAL" />
        <View style={styles.card}>
          <NavRow
            icon={<Ionicons name="settings-outline" size={18} color="#1A1D24" />}
            label="App Preferences"
            onPress={() => goTo('AppPreferences')}
          />
          <Divider />
          <ToggleRow
            icon={<Ionicons name="rocket-outline" size={18} color="#1A1D24" />}
            label="Startup"
            rightLabel="Launch on boot"
            value={launchOnBoot}
            onValueChange={setLaunchOnBoot}
            isLast
          />
        </View>

        {/* VPN */}
        <SectionLabel text="VPN" />
        <View style={styles.card}>
          <NavRow
            icon={<Ionicons name="globe-outline" size={18} color="#1A1D24" />}
            label="Protocol Selection"
            subLabel="WireGuard (Recommended)"
            onPress={() => goTo('ProtocolSelection')}
          />
          <Divider />
          <NavRow
            icon={<MaterialCommunityIcons name="source-branch" size={18} color="#1A1D24" />}
            label="Split Tunneling"
            onPress={() => goTo('SplitTunneling')}
          />
          <Divider />
          <ToggleRow
            icon={<Ionicons name="power-outline" size={18} color="#1A1D24" />}
            label="Auto-Connect"
            value={autoConnect}
            onValueChange={setAutoConnect}
            isLast
          />
        </View>

        {/* CALLS */}
        <SectionLabel text="CALLS" />
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => goTo('CallQuality')}
            activeOpacity={0.6}
          >
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons name="high-definition-box" size={18} color="#1A1D24" />
            </View>
            <Text style={styles.rowLabel}>Call Quality</Text>
            <View style={styles.pill}>
              <Text style={styles.pillText}>HD Audio</Text>
            </View>
          </TouchableOpacity>
          <Divider />
          <ToggleRow
            icon={<MaterialCommunityIcons name="waveform" size={18} color="#1A1D24" />}
            label="Noise Cancellation"
            value={noiseCancellation}
            onValueChange={setNoiseCancellation}
            isLast
          />
        </View>

        {/* SECURITY */}
        <SectionLabel text="SECURITY" />
        <View style={styles.card}>
          <ToggleRow
            icon={<Ionicons name="remove-circle-outline" size={18} color="#1A1D24" />}
            label="Kill Switch"
            value={killSwitch}
            onValueChange={setKillSwitch}
          />
          <Divider />
          <ToggleRow
            icon={<Ionicons name="shield-outline" size={18} color="#1A1D24" />}
            label="DNS Protection"
            value={dnsProtection}
            onValueChange={setDnsProtection}
          />
          <Divider />
          <TouchableOpacity style={styles.row} onPress={handleTwoFactorPress} activeOpacity={0.6}>
            <View style={styles.iconWrap}>
              <Ionicons name="lock-closed-outline" size={18} color="#1A1D24" />
            </View>
            <Text style={styles.rowLabel}>Two-Factor Auth</Text>
            <Text style={twoFactorEnabled ? styles.statusEnabled : styles.statusDisabled}>
              {twoFactorEnabled ? 'Enabled' : 'Disabled'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* APPEARANCE */}
        <SectionLabel text="APPEARANCE" />
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconWrap}>
              <Ionicons name="color-palette-outline" size={18} color="#1A1D24" />
            </View>
            <Text style={styles.rowLabel}>Theme</Text>
            <SegmentedControl options={['Light', 'Dark', 'Auto']} value={theme} onChange={setTheme} />
          </View>
          <Divider />
          <NavRow
            icon={<Ionicons name="globe-outline" size={18} color="#1A1D24" />}
            label="Language"
            rightValue="English"
            onPress={() => goTo('Language')}
            isLast
            hideChevron
          />
        </View>

        {/* ABOUT */}
        <SectionLabel text="ABOUT" />
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconWrap}>
              <Ionicons name="information-circle-outline" size={18} color="#1A1D24" />
            </View>
            <Text style={styles.rowLabel}>Version</Text>
            <Text style={styles.rowValue}>2.4.0</Text>
          </View>
          <Divider />
          <TouchableOpacity
            style={styles.row}
            onPress={() => openLink('Privacy Policy', 'https://example.com/privacy')}
            activeOpacity={0.6}
          >
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons name="shield-lock-outline" size={18} color="#1A1D24" />
            </View>
            <Text style={styles.rowLabel}>Privacy Policy</Text>
            <Ionicons name="open-outline" size={18} color="#9CA3AF" />
          </TouchableOpacity>
          <Divider />
          <TouchableOpacity
            style={styles.row}
            onPress={() => openLink('Terms of Service', 'https://example.com/terms')}
            activeOpacity={0.6}
          >
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons name="script-text-outline" size={18} color="#1A1D24" />
            </View>
            <Text style={styles.rowLabel}>Terms of Service</Text>
            <Ionicons name="open-outline" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom tab bar */}
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => handleTabPress(tab.key)}
              activeOpacity={0.7}
            >
              <View style={isActive ? styles.tabIconActiveWrap : null}>
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={22}
                  color={isActive ? '#fff' : '#8A8F98'}
                />
              </View>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{tab.key}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// --- Sub-components ---------------------------------------------------

function SectionLabel({ text }) {
  return <Text style={styles.sectionLabel}>{text}</Text>;
}

function Divider() {
  return <View style={styles.rowDivider} />;
}

function NavRow({ icon, label, subLabel, rightValue, onPress, isLast, hideChevron }) {
  return (
    <TouchableOpacity
      style={[styles.row, isLast && { borderBottomWidth: 0 }]}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={styles.iconWrap}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {subLabel ? <Text style={styles.rowSubLabel}>{subLabel}</Text> : null}
      </View>
      {rightValue ? <Text style={styles.rowValue}>{rightValue}</Text> : null}
      {!hideChevron && <Ionicons name="chevron-forward" size={18} color="#B0B5BD" />}
    </TouchableOpacity>
  );
}

function ToggleRow({ icon, label, rightLabel, value, onValueChange, isLast }) {
  return (
    <View style={[styles.row, isLast && { borderBottomWidth: 0 }]}>
      <View style={styles.iconWrap}>{icon}</View>
      <Text style={styles.rowLabel}>{label}</Text>
      {rightLabel ? <Text style={styles.rowRightLabel}>{rightLabel}</Text> : null}
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#E5E7EB', true: SWITCH_ON }}
        thumbColor="#FFFFFF"
        ios_backgroundColor="#E5E7EB"
      />
    </View>
  );
}

function SegmentedControl({ options, value, onChange }) {
  return (
    <View style={styles.segmentWrap}>
      {options.map((opt) => {
        const isActive = opt === value;
        return (
          <TouchableOpacity
            key={opt}
            style={[styles.segmentOption, isActive && styles.segmentOptionActive]}
            onPress={() => onChange(opt)}
            activeOpacity={0.7}
          >
            <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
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
    borderBottomWidth: 1,
    borderBottomColor: '#E8EBEE',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: ACCENT_DARK },
  headerAvatar: { width: 34, height: 34, borderRadius: 17 },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 20, paddingTop: 16 },

  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ACCENT,
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 4,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
  },
  rowDivider: { height: 0 },
  iconWrap: { width: 30, alignItems: 'flex-start', justifyContent: 'center', marginRight: 10 },
  rowLabel: { flex: 1, fontSize: 15.5, color: '#1A1D24', fontWeight: '500' },
  rowSubLabel: { fontSize: 12.5, color: '#9CA3AF', marginTop: 2 },
  rowValue: { fontSize: 14, color: '#9CA3AF', marginRight: 4 },
  rowRightLabel: { fontSize: 13.5, color: '#4B5563', marginRight: 10 },

  pill: { backgroundColor: '#E4F2F1', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 },
  pillText: { fontSize: 12.5, fontWeight: '600', color: ACCENT_DARK },

  statusEnabled: { fontSize: 14, fontWeight: '600', color: '#16A34A' },
  statusDisabled: { fontSize: 14, fontWeight: '600', color: '#DC2626' },

  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F3F5',
    borderRadius: 10,
    padding: 3,
  },
  segmentOption: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  segmentOptionActive: {
    backgroundColor: '#E4E9FB',
  },
  segmentText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  segmentTextActive: { color: '#3B4CCA', fontWeight: '700' },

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
    backgroundColor: ACCENT_DARK,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 14,
  },
  tabLabel: { fontSize: 11, color: '#8A8F98', marginTop: 4 },
  tabLabelActive: { color: ACCENT_DARK, fontWeight: '600' },
});
