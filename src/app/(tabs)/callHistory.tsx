import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  SafeAreaView,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

// ─── Types ────────────────────────────────────────────────────────────────────
type CallType = 'missed' | 'incoming' | 'outgoing';

type CallEntry = {
  id: string;
  name: string;
  time: string;
  type: CallType;
  meta: string;
  avatarUri?: string;
  otherUid?: string;
};

const FILTERS = ['All', 'Missed', 'Incoming', 'Outgoing'] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getCallBadgeColor(type: CallType) {
  switch (type) {
    case 'missed':
      return '#EF4444';
    case 'incoming':
      return '#22C55E';
    case 'outgoing':
      return '#3B82F6';
  }
}

function getCallLabel(type: CallType) {
  switch (type) {
    case 'missed':
      return 'Missed';
    case 'incoming':
      return 'Incoming';
    case 'outgoing':
      return 'Outgoing';
  }
}

function getArrowIcon(type: CallType) {
  switch (type) {
    case 'missed':
      return 'arrow-down-left';
    case 'incoming':
      return 'arrow-down-left';
    case 'outgoing':
      return 'arrow-up-right';
  }
}

function formatCallTime(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Just now';
  const date = ts.toDate();
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const isYesterday =
    new Date(now.getTime() - 86400000).toDateString() === date.toDateString();
  if (isYesterday) return 'Yesterday';

  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ entry }: { entry: CallEntry }) {
  const badgeColor = getCallBadgeColor(entry.type);
  const avatarUrl =
    entry.avatarUri ||
    `https://ui-avatars.com/api/?background=0F766E&color=fff&name=${encodeURIComponent(
      entry.name
    )}`;

  return (
    <View style={styles.avatarWrap}>
      <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
      <View style={[styles.avatarBadge, { backgroundColor: badgeColor }]}>
        <Feather name={getArrowIcon(entry.type) as any} size={10} color="#fff" />
      </View>
    </View>
  );
}

// ─── Call Row ─────────────────────────────────────────────────────────────────
function CallRow({
  entry,
  onCallPress,
  onRowPress,
}: {
  entry: CallEntry;
  onCallPress: (entry: CallEntry) => void;
  onRowPress: (entry: CallEntry) => void;
}) {
  const isMissed = entry.type === 'missed';

  return (
    <Pressable
      style={({ pressed }) => [styles.callCard, pressed && styles.callCardPressed]}
      onPress={() => onRowPress(entry)}
    >
      <Avatar entry={entry} />

      <View style={styles.callInfo}>
        <View style={styles.callTopRow}>
          <Text style={styles.callName} numberOfLines={1}>
            {entry.name}
          </Text>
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

      <Pressable
        style={styles.callButton}
        onPress={(e) => {
          e.stopPropagation();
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
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState<typeof FILTERS[number]>('All');
  const [search, setSearch] = useState('');
  const [calls, setCalls] = useState<CallEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Real-time Firebase Firestore Listener for Call History ────────────────
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const callsQuery = query(
      collection(db, 'calls'),
      where('participants', 'array-contains', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      callsQuery,
      (snapshot) => {
        const history: CallEntry[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const isCaller = data.callerId === user.uid;
          const otherUid = (data.participants as string[] || []).find(
            (uid) => uid !== user.uid
          );
          const otherInfo = otherUid ? data.participantInfo?.[otherUid] : null;

          let type: CallType = 'incoming';
          if (data.status === 'missed') {
            type = 'missed';
          } else if (isCaller) {
            type = 'outgoing';
          }

          return {
            id: docSnap.id,
            name: otherInfo?.fullName || data.otherName || 'Unknown Contact',
            time: formatCallTime(data.createdAt),
            type,
            meta: data.durationLabel || data.callType || 'Voice Call',
            avatarUri: otherInfo?.photoURL || data.otherAvatar,
            otherUid,
          };
        });

        setCalls(history);
        setLoading(false);
      },
      (error) => {
        console.error('[CallHistory] Error fetching real-time calls:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const filteredCalls = calls.filter((c) => {
    const matchesFilter =
      activeFilter === 'All' || c.type === activeFilter.toLowerCase();
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleCallPress = (entry: CallEntry) => {
    Alert.alert(entry.name, 'Choose call type', [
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
            pathname: '/video-call/[id]',
            params: { name: entry.name, avatar: entry.avatarUri ?? '' },
          } as any),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleRowPress = (entry: CallEntry) => {
    if (entry.otherUid) {
      router.push(`/chat/${entry.otherUid}` as any);
    }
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
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={filteredCalls}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <CallRow
              entry={item}
              onCallPress={handleCallPress}
              onRowPress={handleRowPress}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="call-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyText}>No recent calls</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const PRIMARY = '#0F766E';
const BG = '#F4F6F8';
const BORDER = '#E5E7EB';
const TEXT_DARK = '#111827';
const TEXT_MUTED = '#6B7280';

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerIconBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: PRIMARY },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 14, fontSize: 15, color: TEXT_DARK },

  filterRow: { paddingHorizontal: 20, gap: 10, paddingBottom: 20 },
  filterPill: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: BORDER,
  },
  filterPillActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  filterText: { fontSize: 14, fontWeight: '600', color: TEXT_MUTED },
  filterTextActive: { color: '#fff' },

  listContent: { paddingHorizontal: 20, paddingBottom: 100, gap: 12 },

  callCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#EEF2F1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  callCardPressed: { opacity: 0.8 },

  avatarWrap: { position: 'relative' },
  avatarImg: { width: 52, height: 52, borderRadius: 26 },
  avatarBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },

  callInfo: { flex: 1 },
  callTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  callName: { fontSize: 16, fontWeight: '700', color: TEXT_DARK, flexShrink: 1, marginRight: 8 },
  callTime: { fontSize: 12, color: TEXT_MUTED },
  callMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  callMetaText: { fontSize: 13, color: TEXT_MUTED, fontWeight: '500' },
  callMetaMissed: { color: '#EF4444', fontWeight: '600' },

  callButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 8 },
  emptyText: { fontSize: 15, color: TEXT_MUTED },
});