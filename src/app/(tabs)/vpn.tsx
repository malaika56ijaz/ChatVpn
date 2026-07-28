import React, { useState, useEffect, useRef } from 'react';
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
  Animated,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// ------------------------------------------------------------------
// CyberLock Pro — Secure Connection (VPN) Screen
// Self-contained React Native screen. Drop this file into your app
// and render <ConnectScreen /> from a navigator.
//
// Requires: react-native-vector-icons
//   npm install react-native-vector-icons
//   (Expo users: import from '@expo/vector-icons/Ionicons' etc.)
// ------------------------------------------------------------------

const ACCENT = '#0F6E6E';
const ACCENT_DARK = '#0B5757';
const SWITCH_ON = '#2563EB';

const SERVERS = [
  { name: 'Switzerland', flag: '🇨🇭', ip: '194.242.110.12' },
  { name: 'United States', flag: '🇺🇸', ip: '104.28.14.90' },
  { name: 'Japan', flag: '🇯🇵', ip: '133.18.201.44' },
  { name: 'Germany', flag: '🇩🇪', ip: '46.4.88.21' },
  { name: 'Singapore', flag: '🇸🇬', ip: '128.199.30.77' },
];

export default function ConnectScreen({ navigation }) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [autoConnect, setAutoConnect] = useState(true);
  const [server, setServer] = useState(SERVERS[0]);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [activeTab, setActiveTab] = useState('Connect');

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef(null);

  // Live stats — randomized slightly to feel "live" once connected
  const [download, setDownload] = useState('124.5');
  const [upload, setUpload] = useState('82.1');
  const [ping, setPing] = useState('12');

  useEffect(() => {
    if (connected) {
      intervalRef.current = setInterval(() => {
        setDurationSeconds((s) => s + 1);
        setDownload((100 + Math.random() * 60).toFixed(1));
        setUpload((60 + Math.random() * 40).toFixed(1));
        setPing(String(8 + Math.floor(Math.random() * 20)));
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [connected]);

  useEffect(() => {
    if (connecting) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [connecting]);

  const formatDuration = (totalSeconds) => {
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const s = String(totalSeconds % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const handleConnectPress = () => {
    if (connected) {
      // Disconnect
      setConnected(false);
      setDurationSeconds(0);
    } else if (!connecting) {
      // Start "connecting" sequence
      setConnecting(true);
      setTimeout(() => {
        setConnecting(false);
        setConnected(true);
      }, 1200);
    }
  };

  const handleChangeServer = () => {
    Alert.alert(
      'Select Server',
      undefined,
      [
        ...SERVERS.map((s) => ({
          text: `${s.flag}  ${s.name}`,
          onPress: () => setServer(s),
        })),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleBack = () => {
    if (navigation && navigation.goBack) {
      navigation.goBack();
    } else {
      Alert.alert('Back', 'Going back...');
    }
  };

  const goTo = (screenName) => {
    if (navigation && navigation.navigate) {
      navigation.navigate(screenName);
    } else {
      Alert.alert(screenName, `Navigating to ${screenName}...`);
    }
  };

  const tabs = [
    { key: 'Connect', icon: 'flash-outline', activeIcon: 'flash' },
    { key: 'Servers', icon: 'globe-outline', activeIcon: 'globe' },
    { key: 'Shield', icon: 'shield-checkmark-outline', activeIcon: 'shield-checkmark' },
    { key: 'Account', icon: 'person-outline', activeIcon: 'person' },
  ];

  const handleTabPress = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey !== 'Connect') goTo(tabKey);
  };

  const buttonLabel = connected ? 'CONNECTED' : connecting ? 'CONNECTING…' : 'CONNECT';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={ACCENT_DARK} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Secure Connection</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Connect button */}
        <View style={styles.connectSection}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity
              style={[
                styles.connectOuter,
                connected && styles.connectOuterActive,
              ]}
              onPress={handleConnectPress}
              activeOpacity={0.85}
            >
              <View style={[styles.connectInner, connected && styles.connectInnerActive]}>
                <Ionicons
                  name="shield-checkmark"
                  size={44}
                  color={connected ? '#fff' : ACCENT_DARK}
                />
                <Text style={[styles.connectLabel, connected && styles.connectLabelActive]}>
                  {buttonLabel}
                </Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard icon="arrow-down-outline" label="Download" value={connected ? download : '0.0'} unit="Mbps" />
          <StatCard icon="arrow-up-outline" label="Upload" value={connected ? upload : '0.0'} unit="Mbps" />
          <StatCard icon="timer-outline" label="Ping" value={connected ? ping : '--'} unit="ms" />
          <StatCard icon="time-outline" label="Duration" value={formatDuration(durationSeconds)} unit="" isMono />
        </View>

        {/* Server row */}
        <TouchableOpacity style={styles.serverRow} onPress={handleChangeServer} activeOpacity={0.7}>
          <Text style={styles.serverFlag}>{server.flag}</Text>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.serverName}>{server.name}</Text>
            <Text style={styles.serverIp}>IP: {server.ip}</Text>
          </View>
          <Text style={styles.changeLink}>Change</Text>
        </TouchableOpacity>

        {/* Auto connect */}
        <View style={styles.autoConnectRow}>
          <Ionicons name="flash" size={18} color={ACCENT_DARK} />
          <Text style={styles.autoConnectLabel}>Auto Connect</Text>
          <Switch
            value={autoConnect}
            onValueChange={setAutoConnect}
            trackColor={{ false: '#E5E7EB', true: SWITCH_ON }}
            thumbColor="#FFFFFF"
            ios_backgroundColor="#E5E7EB"
          />
        </View>

        {/* Change server button */}
        <TouchableOpacity style={styles.changeServerButton} onPress={handleChangeServer} activeOpacity={0.7}>
          <Ionicons name="globe-outline" size={18} color={ACCENT_DARK} style={{ marginRight: 8 }} />
          <Text style={styles.changeServerText}>Change Server</Text>
        </TouchableOpacity>
      </ScrollView>

    </SafeAreaView>
  );
}

// --- Sub-components ---------------------------------------------------

function StatCard({
  icon,
  label,
  value,
  unit,
  isMono,
}: {
  icon: any;
  label: string;
  value: string;
  unit: string;
  isMono?: boolean;
}) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon} size={18} color={ACCENT_DARK} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>
        {value} {unit ? <Text style={styles.statUnit}>{unit}</Text> : null}
      </Text>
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF0F2',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: ACCENT_DARK },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },

  connectSection: { alignItems: 'center', justifyContent: 'center', paddingVertical: 50 },
  connectOuter: {
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectOuterActive: {
    backgroundColor: 'rgba(15,110,110,0.12)',
  },
  connectInner: { alignItems: 'center', justifyContent: 'center' },
  connectInnerActive: {},
  connectLabel: {
    marginTop: 14,
    fontSize: 16,
    fontWeight: '700',
    color: ACCENT_DARK,
    letterSpacing: 1.5,
  },
  connectLabelActive: { color: ACCENT_DARK },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 20,
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  statLabel: { fontSize: 14, color: '#374151', marginTop: 8, marginBottom: 6 },
  statValue: { fontSize: 20, fontWeight: '700', color: '#1A1D24' },
  statUnit: { fontSize: 13, fontWeight: '400', color: '#9CA3AF' },

  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  serverFlag: { fontSize: 32 },
  serverName: { fontSize: 16, fontWeight: '600', color: ACCENT_DARK },
  serverIp: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  changeLink: { fontSize: 15, fontWeight: '600', color: ACCENT_DARK },

  autoConnectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  autoConnectLabel: { flex: 1, fontSize: 15.5, color: '#1A1D24', fontWeight: '500', marginLeft: 10 },

  changeServerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9EDEF',
    borderRadius: 14,
    paddingVertical: 15,
    marginBottom: 10,
  },
  changeServerText: { fontSize: 15, fontWeight: '600', color: ACCENT_DARK },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEF0F2',
    paddingTop: 10,
    paddingBottom: 18,
    paddingHorizontal: 10,
  },
  tabItem: { flex: 1, alignItems: 'center' },
  tabIconWrap: { alignItems: 'center' },
  tabIconActiveWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ACCENT_DARK,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabActiveLabel: { color: '#fff', fontSize: 12, fontWeight: '700', marginLeft: 6 },
  tabLabel: { fontSize: 11, color: '#8A8F98', marginTop: 4 },
});