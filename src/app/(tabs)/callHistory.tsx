import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  Pressable, SafeAreaView, ScrollView, Image, Alert,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// ─── Types ────────────────────────────────────────────────────────────────────
type CallType = 'missed' | 'incoming' | 'outgoing';

type CallEntry = {
  id: string;
  name: string;
  time: string;
  type: CallType;
  meta: string;
  avatarUri?: string;
  initials?: string;
  initialsColor?: string;
};

// ─── Mock Data ────────────────────────────────────────────────────────────────
const CALL_HISTORY: CallEntry[] = [
  { id: '1', name: 'Sarah Chen', time: '2 hours ago', type: 'missed', meta: 'Mobile', avatarUri: 'https://i.pravatar.cc/150?img=5' },
  { id: '2', name: 'Marcus Th...', time: 'Today, 11:42 AM', type: 'incoming', meta: '14:20', avatarUri: 'https://i.pravatar.cc/150?img=12' },
  { id: '3', name: 'Elena Rodrig...', time: 'Yesterday', type: 'outgoing', meta: '08:45', avatarUri: 'https://i.pravatar.cc/150?img=32' },
  { id: '4', name: 'Jameson David', time: 'Oct 24', type: 'missed', meta: 'Work', initials: 'JD', initialsColor: '#6B7280' },
  { id: '5', name: "Liam O'Donnell", time: 'Oct 23', type: 'incoming', meta: '02:14', avatarUri: 'https://i.pravatar.cc/150?img=51' },
];

const FILTERS = ['All', 'Missed', 'Incoming', 'Outgoing'] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getCallBadgeColor(type: CallType) {
  switch (type) {
    case 'missed': return '#EF4444';
    case 'incoming': return '#22C55E';
    case 'outgoing': return '#3B82F6';
  }
}

function getCallLabel(type: CallType) {
  switch (type) {
    case 'missed': return 'Missed';
    case 'incoming': return 'Incoming';
    case 'outgoing': return 'Outgoing';
  }
}

function getArrowIcon(type: CallType) {
  switch (type) {
    case 'missed': return 'arrow-down-left';
    case 'incoming': return 'arrow-down-left';
    case 'outgoing': return 'arrow-up-right';
  }
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ entry }: { entry: CallEntry }) {
  const badgeColor = getCallBadgeColor(entry.type);
  return (
    <View style={styles.avatarWrap}>
      {entry.avatarUri ? (
        <Image source={{ uri: entry.avatarUri }} style={styles.avatarImg} />
      ) : (
        <View style={[styles.avatarFallback, { backgroundColor: entry.initialsColor }]}>
          <Text style={styles.avatarInitials}>{entry.initials}</Text>
        </View>
      )}
      <View style={[styles.avatarBadge, { backgroundColor: badgeColor }]}>
        <Feather name={getArrowIcon(entry.type) as any} size={10} color="#fff" />
      </View>
    </View>
  );
}

// ─── Call Row ─────────────────────────────────────────────────────────────────
function CallRow({
  entry, onCallPress, onRowPress,
}: {
  entry: CallEntry;
  onCallPress: (entry: CallEntry) => void;
  onRowPress: (entry: CallEntry) => void;
}) {
  const isMissed = entry.type === 'missed';

  return (
    // ✅ Tapping anywhere on the row (except the call button) opens the chat screen
    <Pressable
      style={({ pressed }) => [styles.callCard, pressed && styles.callCardPressed]}
      onPress={() => onRowPress(entry)}
    >
      <Avatar entry={entry} />

      <View style={styles.callInfo}>
        <View style={styles.callTopRow}>
          <Text style={styles.callName} numberOfLines={1}>{entry.name}</Text>
          <Text style={styles.callTime}>{entry.time}</Text>
        </View>
        <View style={styles.callMetaRow}>
          <Feather
            name={getArrowIcon(entry.type) as any}
            size={13}
            color={isMissed ? '#EF4444' : getCallBadgeColor(entry.type)}
          />
          <Text style={[styles.callMetaText, isMissed && styles.callMetaMissed]}>
            {getCallLabel(entry.type)} • {entry.meta}
          </Text>
        </View>
      </View>

      {/* Call button — separate tap target, opens voice/video picker */}
      <Pressable
        style={styles.callButton}
        onPress={(e) => {
          e.stopPropagation(); // ✅ prevents the row's onPress from also firing
          onCallPress(entry);
        }}
      >
        <Ionicons name="call" size={18} color={isMissed ? '#fff' : PRIMARY} />
      </Pressable>
    </Pressable>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function CallHistoryScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<typeof FILTERS[number]>('All');
  const [search, setSearch] = useState('');

  const filteredCalls = CALL_HISTORY.filter((c) => {
    const matchesFilter = activeFilter === 'All' || c.type === activeFilter.toLowerCase();
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // ── Call button → choose Voice or Video call ──────────────────────────────
  const handleCallPress = (entry: CallEntry) => {
    Alert.alert(
      entry.name,
      'Choose call type',
      [
        {
          text: 'Voice Call',
          onPress: () =>
            router.push({
              pathname: '/voice-call/[id]',
              params: { name: entry.name, avatar: entry.avatarUri ?? '' },
            } as any),
        },
        {
          text: 'Video Call',
          onPress: () =>
            router.push({
              pathname: '/call/video-call',
              params: { name: entry.name, avatar: entry.avatarUri ?? '' },
            } as any),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.headerIconBtn}>
          <Ionicons name="search" size={20} color={PRIMARY} />
        </Pressable>
        <Text style={styles.headerTitle}>Call History</Text>
        <Pressable style={styles.headerIconBtn}>
          <Ionicons name="options-outline" size={20} color={PRIMARY} />
        </Pressable>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#9CA3AF" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts or history..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((filter) => {
          const active = activeFilter === filter;
          return (
            <Pressable
              key={filter}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {filter}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Call list */}
      <FlatList
        data={filteredCalls}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <CallRow entry={item} onCallPress={handleCallPress} />
        )}
      />
      
    </SafeAreaView>
  );
}

// ─── Tab Item ─────────────────────────────────────────────────────────────────
function TabItem({
  icon, label, active, onPress,
}: {
  icon: any; label: string; active?: boolean; onPress: () => void;
}) {
  return (
    <Pressable style={styles.tabItem} onPress={onPress}>
      {active ? (
        <View style={styles.tabActiveCircle}>
          <Ionicons name={icon} size={20} color="#fff" />
        </View>
      ) : (
        <Ionicons name={icon} size={22} color="#9CA3AF" />
      )}
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const PRIMARY    = '#0F766E';
const BG         = '#F4F6F8';
const BORDER     = '#E5E7EB';
const TEXT_DARK  = '#111827';
const TEXT_MUTED = '#6B7280';

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16,
  },
  headerIconBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle:   { fontSize: 24, fontWeight: '800', color: PRIMARY },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 16,
    marginHorizontal: 20, paddingHorizontal: 14, paddingVertical: 4,
    marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04, shadowRadius: 8, elevation: 1,
  },
  searchIcon:  { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 14, fontSize: 15, color: TEXT_DARK },

  filterRow: { paddingHorizontal: 20, gap: 10, paddingBottom: 20 },
  filterPill: {
    backgroundColor: '#fff', borderRadius: 20,
    paddingHorizontal: 18, paddingVertical: 10,
    borderWidth: 1, borderColor: BORDER,
  },
  filterPillActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  filterText:       { fontSize: 14, fontWeight: '600', color: TEXT_MUTED },
  filterTextActive: { color: '#fff' },

  listContent: { paddingHorizontal: 20, paddingBottom: 100, gap: 12 },

  callCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 18, padding: 14, gap: 12,
    borderWidth: 1, borderColor: '#EEF2F1',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },

  avatarWrap:      { position: 'relative' },
  avatarImg:       { width: 52, height: 52, borderRadius: 26 },
  avatarFallback:  { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarInitials:  { color: '#fff', fontWeight: '800', fontSize: 16 },
  avatarBadge: {
    position: 'absolute', bottom: -2, right: -2,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#fff',
  },

  callInfo:    { flex: 1 },
  callTopRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  callName:    { fontSize: 16, fontWeight: '700', color: TEXT_DARK, flexShrink: 1, marginRight: 8 },
  callTime:    { fontSize: 12, color: TEXT_MUTED },
  callMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  callMetaText:{ fontSize: 13, color: TEXT_MUTED, fontWeight: '500' },
  callMetaMissed: { color: '#EF4444', fontWeight: '600' },

  callButton: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#E6F4F1',
    alignItems: 'center', justifyContent: 'center',
  },

  tabBar: {
    flexDirection: 'row', backgroundColor: '#fff',
    paddingVertical: 10, paddingBottom: 20,
    borderTopWidth: 1, borderTopColor: BORDER,
    position: 'absolute', bottom: 0, left: 0, right: 0,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 4 },
  tabActiveCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center',
  },
  tabLabel:       { fontSize: 11, color: '#9CA3AF', fontWeight: '600' },
  tabLabelActive: { color: PRIMARY, fontWeight: '700' },
});