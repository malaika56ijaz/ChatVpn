import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

// ─── Design tokens (pulled 1:1 from the HTML mockup's tailwind.config) ─────
const colors = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  secondary: '#712ae2',
  secondaryContainer: '#8a4cfc',
  tertiaryContainer: '#666e85',
  background: '#f8f9ff',
  surfaceContainerLowest: '#ffffff',
  surfaceContainer: '#e5eeff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outline: '#6e797c',
  outlineVariant: '#bec8cb',
  placeholder: '#8a94a6',
  online: '#005f6e', // status-glow dot uses `bg-primary` in the mockup
  offline: '#bec8cb',
  divider: 'rgba(190,200,203,0.1)',
};

// ─── Types ──────────────────────────────────────────────────────────────────
interface AppUser {
  uid: string;
  fullName: string;
  username?: string;
  email: string;
  photoURL?: string;
  status?: 'online' | 'offline';
  lastInteraction?: any;
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function getInitials(fullName: string) {
  return fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// Deterministic color pick for initials avatars, mirroring the mockup's
// mix of secondary/tertiary container colors for different contacts.
function getInitialsPalette(uid: string) {
  const palettes = [
    { bg: 'rgba(138,76,252,0.15)', fg: colors.secondary }, // secondary-container/20
    { bg: 'rgba(102,110,133,0.15)', fg: colors.tertiaryContainer }, // tertiary-container/20
  ];
  const idx = uid.charCodeAt(0) % palettes.length;
  return palettes[idx];
}

export default function NewChatScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [allContacts, setAllContacts] = useState<AppUser[]>([]);
  const [recentContacts, setRecentContacts] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<AppUser[]>([]);

  // ── Load the current user's real contacts/connections ──────────────────
  // Assumes `users/{uid}/connections` subcollection storing connection uids.
  useEffect(() => {
    if (!user?.uid) return;

    const loadContacts = async () => {
      try {
        setLoading(true);

        const connectionsSnap = await getDocs(
          collection(db, 'users', user.uid, 'connections')
        );
        const connectionUids = connectionsSnap.docs.map((d) => d.id);

        if (connectionUids.length === 0) {
          setAllContacts([]);
          setRecentContacts([]);
          setLoading(false);
          return;
        }

        // Firestore 'in' queries max out at 30 ids — chunk if needed
        const chunks: string[][] = [];
        for (let i = 0; i < connectionUids.length; i += 30) {
          chunks.push(connectionUids.slice(i, i + 30));
        }

        const usersData: AppUser[] = [];
        for (const chunk of chunks) {
          const usersQuery = query(
            collection(db, 'users'),
            where('__name__', 'in', chunk)
          );
          const snap = await getDocs(usersQuery);
          snap.docs.forEach((d) => {
            const data = d.data();
            usersData.push({
              uid: d.id,
              fullName: data.fullName ?? 'Unknown',
              username: data.username,
              email: data.email,
              photoURL: data.photoURL,
              status: data.status ?? 'offline',
              lastInteraction: data.lastInteraction ?? null,
            });
          });
        }

        usersData.sort((a, b) => a.fullName.localeCompare(b.fullName));
        setAllContacts(usersData);

        const recent = [...usersData]
          .filter((u) => u.lastInteraction)
          .sort(
            (a, b) =>
              (b.lastInteraction?.toMillis?.() ?? 0) -
              (a.lastInteraction?.toMillis?.() ?? 0)
          )
          .slice(0, 6);
        setRecentContacts(recent.length > 0 ? recent : usersData.slice(0, 6));
      } catch (error) {
        console.error('[NewChatScreen] contacts error:', error);
        setAllContacts([]);
        setRecentContacts([]);
      } finally {
        setLoading(false);
      }
    };

    loadContacts();
  }, [user?.uid]);

  // ── @username search against Firestore (requires `usernameLower` field) ─
  useEffect(() => {
    if (!searchQuery.trim() || !searchQuery.startsWith('@')) {
      setSearchResults([]);
      return;
    }
    const handle = searchQuery.slice(1).toLowerCase();
    if (!handle) return;

    const doSearch = async () => {
      try {
        setSearching(true);
        const usersQuery = query(
          collection(db, 'users'),
          where('usernameLower', '>=', handle),
          where('usernameLower', '<=', handle + '\uf8ff'),
          orderBy('usernameLower'),
          limit(10)
        );
        const snap = await getDocs(usersQuery);
        const results: AppUser[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: d.id,
              fullName: data.fullName ?? 'Unknown',
              username: data.username,
              email: data.email,
              photoURL: data.photoURL,
              status: data.status ?? 'offline',
            };
          })
          .filter((u) => u.uid !== user?.uid);
        setSearchResults(results);
      } catch (error) {
        console.error('[NewChatScreen] search error:', error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    };

    const debounce = setTimeout(doSearch, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery, user?.uid]);

  // ── Local name filter for plain-text (non-@) queries ────────────────────
  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.startsWith('@')) return allContacts;
    const q = searchQuery.toLowerCase();
    return allContacts.filter((c) => c.fullName.toLowerCase().includes(q));
  }, [searchQuery, allContacts]);

  const displayedContacts = searchQuery.startsWith('@')
    ? searchResults
    : filteredContacts;

  const showQuickActionsAndRecent = !searchQuery.trim();

  // ── Start (or resume) a 1:1 chat ────────────────────────────────────────
  const startChat = async (otherUser: AppUser) => {
    if (!user?.uid) return;
    try {
      const existingQuery = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', user.uid)
      );
      const existingSnap = await getDocs(existingQuery);
      const existingChat = existingSnap.docs.find((d) =>
        (d.data().participants as string[]).includes(otherUser.uid)
      );

      if (existingChat) {
        router.push(`/chat/${existingChat.id}`);
        return;
      }

      const newChat = await addDoc(collection(db, 'chats'), {
        participants: [user.uid, otherUser.uid],
        participantInfo: {
          [otherUser.uid]: {
            fullName: otherUser.fullName,
            photoURL: otherUser.photoURL ?? null,
            status: otherUser.status ?? 'offline',
          },
        },
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
        lastMessageSenderId: null,
        unreadCount: { [user.uid]: 0, [otherUser.uid]: 0 },
      });

      router.push(`/chat/${newChat.id}`);
    } catch (error) {
      console.error('[NewChatScreen] startChat error:', error);
    }
  };

  const goBack = () => router.back();
  const goToNewGroup = () => router.push('/chat/new-group');
  const goToNewContact = () => router.push('/chat/new-contact');

  // ── Row renderers ────────────────────────────────────────────────────────
  const renderRecentItem = ({ item }: { item: AppUser }) => (
    <TouchableOpacity
      style={styles.recentItem}
      activeOpacity={0.8}
      onPress={() => startChat(item)}
    >
      <View style={styles.recentAvatarWrap}>
        {item.photoURL ? (
          <Image source={{ uri: item.photoURL }} style={styles.recentAvatar} />
        ) : (
          <View
            style={[
              styles.recentAvatar,
              styles.initialsAvatar,
              { backgroundColor: getInitialsPalette(item.uid).bg },
            ]}
          >
            <Text
              style={[
                styles.initialsTextSmall,
                { color: getInitialsPalette(item.uid).fg },
              ]}
            >
              {getInitials(item.fullName)}
            </Text>
          </View>
        )}
        <View
          style={[
            styles.statusDot,
            { backgroundColor: item.status === 'online' ? colors.online : colors.offline },
          ]}
        />
      </View>
      <Text style={styles.recentLabel} numberOfLines={1}>
        {item.fullName.split(' ')[0]}
      </Text>
    </TouchableOpacity>
  );

  const renderContactItem = ({ item, index }: { item: AppUser; index: number }) => {
    const palette = getInitialsPalette(item.uid);
    const isLast = index === displayedContacts.length - 1;
    return (
      <>
        <TouchableOpacity
          style={styles.contactRow}
          activeOpacity={0.7}
          onPress={() => startChat(item)}
        >
          <View style={styles.contactAccentBar} />
          <View style={styles.contactLeft}>
            {item.photoURL ? (
              <View style={styles.contactAvatarWrap}>
                <Image source={{ uri: item.photoURL }} style={styles.contactAvatar} />
                {item.status === 'online' && <View style={styles.contactStatusDot} />}
              </View>
            ) : (
              <View
                style={[styles.contactAvatar, styles.initialsAvatar, { backgroundColor: palette.bg }]}
              >
                <Text style={[styles.initialsTextLarge, { color: palette.fg }]}>
                  {getInitials(item.fullName)}
                </Text>
              </View>
            )}
            <View>
              <Text style={styles.contactName}>{item.fullName}</Text>
              {item.username && (
                <Text style={styles.contactUsername}>@{item.username}</Text>
              )}
            </View>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.outlineVariant} />
        </TouchableOpacity>
        {!isLast && <View style={styles.rowDivider} />}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} hitSlop={12} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Chat</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={displayedContacts}
          keyExtractor={(item) => item.uid}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              {/* Search */}
              <View style={styles.searchWrap}>
                <MaterialIcons name="search" size={20} color={colors.outline} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search contacts or @username"
                  placeholderTextColor={colors.placeholder}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                />
                {searching && <ActivityIndicator size="small" color={colors.primary} />}
              </View>

              {showQuickActionsAndRecent && (
                <>
                  {/* Quick actions */}
                  <View style={styles.quickActions}>
                    <TouchableOpacity
                      style={styles.actionCard}
                      activeOpacity={0.85}
                      onPress={goToNewGroup}
                    >
                      <View style={[styles.actionIcon, { backgroundColor: 'rgba(0,95,110,0.1)' }]}>
                        <MaterialIcons name="group" size={22} color={colors.primary} />
                      </View>
                      <View style={styles.actionTextWrap}>
                        <Text style={styles.actionTitle}>Create a New Group</Text>
                        <Text style={styles.actionSubtitle}>
                          Encrypted collaboration for teams
                        </Text>
                      </View>
                      <MaterialIcons
                        name="chevron-right"
                        size={22}
                        color={colors.outlineVariant}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionCard}
                      activeOpacity={0.85}
                      onPress={goToNewContact}
                    >
                      <View style={[styles.actionIcon, { backgroundColor: 'rgba(113,42,226,0.1)' }]}>
                        <MaterialIcons name="security" size={20} color={colors.secondary} />
                      </View>
                      <View style={styles.actionTextWrap}>
                        <Text style={styles.actionTitle}>Create a New Contact</Text>
                        <Text style={styles.actionSubtitle}>
                          Direct peer-to-peer vanishing chat
                        </Text>
                      </View>
                      <MaterialIcons
                        name="chevron-right"
                        size={22}
                        color={colors.outlineVariant}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Recent */}
                  {recentContacts.length > 0 && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>RECENT</Text>
                      <FlatList
                        data={recentContacts}
                        keyExtractor={(item) => item.uid}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.recentRow}
                        renderItem={renderRecentItem}
                      />
                    </View>
                  )}
                </>
              )}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  {searchQuery.startsWith('@') ? 'SEARCH RESULTS' : 'ALL CONTACTS'}
                </Text>
              </View>
            </>
          }
          renderItem={renderContactItem}
          ListFooterComponent={displayedContacts.length > 0 ? <View style={styles.listCard} /> : null}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <MaterialIcons name="person-search" size={40} color={colors.outlineVariant} />
              <Text style={styles.emptyText}>
                {searchQuery ? 'No contacts found' : 'No contacts yet'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 64,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(190,200,203,0.3)',
    backgroundColor: colors.background,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: colors.onSurface },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  listContent: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    gap: 10,
    shadowColor: colors.onSurface,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.onSurface },

  quickActions: { marginTop: 32, gap: 8 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    padding: 16,
    gap: 16,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextWrap: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  actionSubtitle: { fontSize: 14, color: colors.onSurfaceVariant, marginTop: 2 },

  section: { marginTop: 32, gap: 16 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },

  recentRow: { gap: 24, paddingBottom: 4 },
  recentItem: { alignItems: 'center', gap: 8, width: 64 },
  recentAvatarWrap: { width: 64, height: 64 },
  recentAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: 'rgba(0,95,110,0.2)',
  },
  statusDot: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.surfaceContainerLowest,
  },
  recentLabel: { fontSize: 12, fontWeight: '600', color: colors.onSurface },

  listCard: { height: 0 },

  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLowest,
    paddingVertical: 16,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  contactAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: 'transparent',
  },
  contactLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 },
  contactAvatarWrap: { width: 48, height: 48 },
  contactAvatar: { width: 48, height: 48, borderRadius: 24 },
  contactStatusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surfaceContainerLowest,
  },
  initialsAvatar: { alignItems: 'center', justifyContent: 'center' },
  initialsTextLarge: { fontSize: 16, fontWeight: '700' },
  initialsTextSmall: { fontSize: 14, fontWeight: '700' },
  contactName: { fontSize: 16, fontWeight: '600', color: colors.onSurface },
  contactUsername: { fontSize: 12, color: colors.primary, marginTop: 2 },
  rowDivider: { height: 1, backgroundColor: colors.divider, marginHorizontal: 16 },

  emptyWrap: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyText: { fontSize: 14, color: colors.placeholder },
});