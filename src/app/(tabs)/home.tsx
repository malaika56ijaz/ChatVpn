import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from "react-native";

// ─── Data ──────────────────────────────────────────────────────────────────────
const RECENT_CHATS = [
  {
    id: "1",
    name: "Sarah Chen",
    message: "Hey, did the encrypted file arrive?",
    time: "2m ago",
    initials: "SC",
    online: true,
    avatarBg: "#C6F6D5",
    avatarText: "#276749",
  },
  {
    id: "2",
    name: "Marcus Thorne",
    message: "Server migration complete.",
    time: "1h ago",
    initials: "MT",
    online: false,
    avatarBg: "#BEE3F8",
    avatarText: "#2B6CB0",
  },
];

const RECENT_CALLS = [
  {
    id: "1",
    name: "Riya Kapoor",
    message: "Encrypted call · 12 min",
    time: "3h ago",
    initials: "RK",
    online: false,
    avatarBg: "#E9D8FD",
    avatarText: "#553C9A",
  },
  {
    id: "2",
    name: "David Wu",
    message: "Encrypted call · 34 min",
    time: "Yesterday",
    initials: "DW",
    online: false,
    avatarBg: "#FEEBC8",
    avatarText: "#7B341E",
  },
];

const QUICK_ACTIONS = [
  { id: "1", label: "Connect VPN", icon: "🌐" },
  { id: "2", label: "Start Chat", icon: "💬" },
  { id: "3", label: "Start Call", icon: "📞" },
  { id: "4", label: "Add Friend", icon: "👤" },
];

// ─── Sub-components ────────────────────────────────────────────────────────────
function SecurityScore() {
  return (
    <View style={s.card}>
      <View style={s.scoreRow}>
        <View style={s.scoreRing}>
          <Text style={s.scoreNum}>98</Text>
        </View>
        <View>
          <Text style={s.scoreLabel}>EXCELLENT SECURITY</Text>
          <Text style={s.scoreStatus}>System Optimal</Text>
        </View>
      </View>
    </View>
  );
}

function VPNStatus() {
  const [connected, setConnected] = useState(true);
  return (
    <View style={s.vpnCard}>
      {/* Glow blob */}
      <View style={s.vpnGlow} />

      <View style={s.vpnStatusRow}>
        <View style={s.onlineDot} />
        <Text style={s.vpnStatusLabel}>CONNECTION ACTIVE</Text>
      </View>

      <View style={s.vpnTitleRow}>
        <Text style={s.vpnTitle}>{connected ? "Connected" : "Disconnected"}</Text>
        <View style={s.globeIcon}>
          <Text style={{ fontSize: 18 }}>🌐</Text>
        </View>
      </View>

      <View style={s.vpnDetails}>
        <View style={s.vpnDetail}>
          <Text style={s.vpnDetailLabel}>Current IP</Text>
          <Text style={s.vpnDetailValue}>192.168.1.1</Text>
        </View>
        <View style={s.vpnDetail}>
          <Text style={s.vpnDetailLabel}>Location</Text>
          <Text style={s.vpnDetailValue}>🇨🇭  Switzerland</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[s.disconnectBtn, !connected && s.connectBtn]}
        onPress={() => setConnected(!connected)}
        activeOpacity={0.85}
      >
        <Text style={s.disconnectText}>
          {connected ? "Disconnect VPN" : "Connect VPN"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function DataUsage() {
  return (
    <View style={s.card}>
      <View style={s.dataHeader}>
        <Text style={s.dataTitle}>Data Usage</Text>
        <Text style={{ fontSize: 18 }}>🔄</Text>
      </View>
      <View style={s.dataAmountRow}>
        <Text style={s.dataGB}>2.4 GB</Text>
        <Text style={s.dataOf}>of 5 GB</Text>
      </View>
      <View style={s.progressBg}>
        <View style={[s.progressFill, { width: "48%" }]} />
      </View>
      <Text style={s.dataDesc}>
        48% of monthly limit used. Your connection is being optimized for speed.
      </Text>
      <Text style={s.zurichNode}>ZURICH NODE</Text>
    </View>
  );
}

function QuickActions() {
  return (
    <View>
      <Text style={s.sectionTitle}>Quick Actions</Text>
      <View style={s.actionsGrid}>
        {QUICK_ACTIONS.map((action) => (
          <TouchableOpacity key={action.id} style={s.actionBtn} activeOpacity={0.75}>
            <View style={s.actionIconBox}>
              <Text style={{ fontSize: 22 }}>{action.icon}</Text>
            </View>
            <Text style={s.actionLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function ChatItem({ item }) {
  return (
    <View style={s.chatItem}>
      <View style={[s.chatAvatar, { backgroundColor: item.avatarBg }]}>
        <Text style={[s.chatInitials, { color: item.avatarText }]}>
          {item.initials}
        </Text>
        {item.online && <View style={s.chatOnlineDot} />}
      </View>
      <View style={s.chatInfo}>
        <View style={s.chatRow}>
          <Text style={s.chatName}>{item.name}</Text>
          <Text style={s.chatTime}>{item.time}</Text>
        </View>
        <Text style={s.chatMsg} numberOfLines={1}>
          {item.message}
        </Text>
      </View>
    </View>
  );
}

function RecentActivity() {
  const [activeTab, setActiveTab] = useState("chats");
  const data = activeTab === "chats" ? RECENT_CHATS : RECENT_CALLS;

  return (
    <View style={s.card}>
      {/* Tabs */}
      <View style={s.tabsRow}>
        <TouchableOpacity
          style={[s.tab, activeTab === "chats" && s.tabActive]}
          onPress={() => setActiveTab("chats")}
          activeOpacity={0.7}
        >
          <Text style={[s.tabText, activeTab === "chats" && s.tabTextActive]}>
            Recent Chats
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, activeTab === "calls" && s.tabActive]}
          onPress={() => setActiveTab("calls")}
          activeOpacity={0.7}
        >
          <Text style={[s.tabText, activeTab === "calls" && s.tabTextActive]}>
            Recent Calls
          </Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      {data.map((item) => (
        <ChatItem key={item.id} item={item} />
      ))}

      <TouchableOpacity style={s.viewAll} activeOpacity={0.7}>
        <Text style={s.viewAllText}>View All Activity</Text>
      </TouchableOpacity>
    </View>
  );
}



// ─── Main Screen ───────────────────────────────────────────────────────────────
export default function HomeScreen() {
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Top bar */}
      <View style={s.topBar}>
        <Text style={s.topBarLogo}>ChatVPN</Text>
        <View style={s.topBarRight}>
          <View style={s.shieldBtn}>
            <Text style={{ fontSize: 16 }}>🛡</Text>
          </View>
          <View style={s.userAvatar}>
            <Text style={s.userAvatarText}>AX</Text>
          </View>
        </View>
      </View>

      {/* Scrollable content */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome */}
        <View style={s.welcome}>
          <Text style={s.welcomeTitle}>Welcome back, Alex</Text>
          <Text style={s.welcomeSub}>Your connection is secured and monitored.</Text>
        </View>

        <SecurityScore />
        <VPNStatus />
        <DataUsage />
        <QuickActions />
        <RecentActivity />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const TEAL = "#0D7377";
const CARD_BG = "#FFFFFF";
const PAGE_BG = "#F0F4F8";
const BORDER = "#E2EAF0";
const TEXT_PRIMARY = "#1A202C";
const TEXT_MUTED = "#718096";

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PAGE_BG },

  // Top bar
  topBar: {
    backgroundColor: CARD_BG,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
  },
  topBarLogo: { fontSize: 18, fontWeight: "700", color: TEAL },
  topBarRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  shieldBtn: {
    width: 30, height: 30, borderRadius: 8,
    borderWidth: 1.5, borderColor: TEAL,
    alignItems: "center", justifyContent: "center",
  },
  userAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: "#764BA2",
    alignItems: "center", justifyContent: "center",
  },
  userAvatarText: { color: "#fff", fontSize: 12, fontWeight: "600" },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 90 },

  // Welcome
  welcome: { marginBottom: 16 },
  welcomeTitle: { fontSize: 22, fontWeight: "800", color: TEXT_PRIMARY, marginBottom: 2 },
  welcomeSub: { fontSize: 13, color: TEXT_MUTED },

  // Card base
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: BORDER,
  },

  // Security score
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  scoreRing: {
    width: 58, height: 58, borderRadius: 29,
    borderWidth: 3, borderColor: TEAL,
    alignItems: "center", justifyContent: "center",
  },
  scoreNum: { fontSize: 20, fontWeight: "700", color: TEAL },
  scoreLabel: { fontSize: 10, fontWeight: "700", color: TEAL, letterSpacing: 1, marginBottom: 2 },
  scoreStatus: { fontSize: 13, color: TEXT_MUTED },

  // VPN card
  vpnCard: {
    backgroundColor: CARD_BG,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: BORDER,
    position: "relative",
    overflow: "hidden",
  },
  vpnGlow: {
    position: "absolute", top: -20, right: -20,
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: "rgba(13,115,119,0.07)",
  },
  vpnStatusRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  onlineDot: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: "#22C55E", marginRight: 6,
  },
  vpnStatusLabel: {
    fontSize: 11, fontWeight: "700", color: "#22C55E", letterSpacing: 0.8,
  },
  vpnTitleRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", marginBottom: 14,
  },
  vpnTitle: { fontSize: 28, fontWeight: "800", color: TEXT_PRIMARY },
  globeIcon: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "#E0F2F3",
    alignItems: "center", justifyContent: "center",
  },
  vpnDetails: { flexDirection: "row", gap: 10, marginBottom: 14 },
  vpnDetail: {
    flex: 1, backgroundColor: "#F7FAFC",
    borderRadius: 10, padding: 10,
  },
  vpnDetailLabel: { fontSize: 11, color: TEXT_MUTED, marginBottom: 3 },
  vpnDetailValue: { fontSize: 13, fontWeight: "600", color: TEXT_PRIMARY },
  disconnectBtn: {
    backgroundColor: TEAL, borderRadius: 12,
    paddingVertical: 14, alignItems: "center",
  },
  connectBtn: { backgroundColor: "#22C55E" },
  disconnectText: { fontSize: 15, fontWeight: "700", color: "#fff" },

  // Data usage
  dataHeader: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 8,
  },
  dataTitle: { fontSize: 15, fontWeight: "600", color: TEXT_PRIMARY },
  dataAmountRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  dataGB: { fontSize: 24, fontWeight: "800", color: TEAL },
  dataOf: { fontSize: 12, color: TEXT_MUTED },
  progressBg: {
    backgroundColor: "#E2EAF0", borderRadius: 6,
    height: 7, marginVertical: 8,
  },
  progressFill: {
    backgroundColor: TEAL, borderRadius: 6, height: 7,
  },
  dataDesc: { fontSize: 12, color: TEXT_MUTED, lineHeight: 18 },
  zurichNode: {
    fontSize: 11, fontWeight: "700", color: TEAL,
    letterSpacing: 1, marginTop: 12,
  },

  // Quick actions
  sectionTitle: {
    fontSize: 16, fontWeight: "700", color: TEXT_PRIMARY, marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: "row", flexWrap: "wrap",
    gap: 10, marginBottom: 12,
  },
  actionBtn: {
    width: "47.5%",
    backgroundColor: CARD_BG,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: BORDER,
    padding: 18,
    alignItems: "center",
    gap: 10,
  },
  actionIconBox: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "#E0F2F3",
    alignItems: "center", justifyContent: "center",
  },
  actionLabel: { fontSize: 12, color: TEXT_MUTED, fontWeight: "500" },

  // Tabs
  tabsRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: BORDER,
    marginBottom: 12,
  },
  tab: { paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: TEAL },
  tabText: { fontSize: 13, fontWeight: "600", color: TEXT_MUTED },
  tabTextActive: { color: TEAL },

  // Chat items
  chatItem: {
    flexDirection: "row", alignItems: "center",
    gap: 12, paddingVertical: 10,
    borderBottomWidth: 0.5, borderBottomColor: "#F0F4F8",
  },
  chatAvatar: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  chatInitials: { fontSize: 14, fontWeight: "700" },
  chatOnlineDot: {
    position: "absolute", bottom: 1, right: 1,
    width: 11, height: 11, borderRadius: 6,
    backgroundColor: "#22C55E",
    borderWidth: 1.5, borderColor: "#fff",
  },
  chatInfo: { flex: 1 },
  chatRow: {
    flexDirection: "row", justifyContent: "space-between", marginBottom: 2,
  },
  chatName: { fontSize: 14, fontWeight: "600", color: TEXT_PRIMARY },
  chatTime: { fontSize: 11, color: "#A0AEC0" },
  chatMsg: { fontSize: 12, color: TEXT_MUTED },
  viewAll: { alignItems: "center", paddingTop: 14 },
  viewAllText: { fontSize: 13, fontWeight: "600", color: TEAL },

  // Bottom nav
  bottomNav: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: CARD_BG,
    borderTopWidth: 0.5, borderTopColor: BORDER,
    flexDirection: "row", justifyContent: "space-around",
    paddingTop: 10, paddingBottom: 20,
  },
  navItem: { alignItems: "center", gap: 3, minWidth: 52 },
  navActiveWrap: {
    backgroundColor: "#E0F2F3", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 4,
  },
  navIcon: { fontSize: 22 },
  navLabel: { fontSize: 10, color: "#A0AEC0", fontWeight: "500" },
  navLabelActive: { color: TEAL },
});