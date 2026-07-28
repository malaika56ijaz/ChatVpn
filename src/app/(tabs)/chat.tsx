import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Swipeable, GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  Timestamp,
  doc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { db, storage } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

// ─── Design tokens ──────────────────────────────────────────────────────────
const colors = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  background: '#f8f9ff',
  white: '#ffffff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outlineVariant: '#bec8cb',
  searchBg: '#eef1f6',
  online: '#22c55e',
  badgeBg: '#0b6b73',
  divider: 'rgba(190,200,203,0.3)',
  placeholder: '#8a94a6',
  archiveBg: '#5a6b73',
  muteBg: '#8a94a6',
  pinBg: '#eef1f6',
};

type TabKey = 'all' | 'unread' | 'groups';

// ─── Types ──────────────────────────────────────────────────────────────────
interface AppUser {
  uid: string;
  fullName: string;
  username?: string;
  email: string;
  photoURL?: string;
  status?: 'online' | 'offline';
}

interface ChatConversation {
  id: string;
  isGroup: boolean;
  groupName?: string;
  groupPhotoURL?: string;
  otherUser: {
    uid: string;
    fullName: string;
    photoURL?: string;
    status?: 'online' | 'offline';
  };
  lastMessage: string;
  lastMessageTime: Timestamp | null;
  createdAt: Timestamp | null;
  unreadCount: number;
  read: boolean;
  archived: boolean;
  pinned: boolean;
  muted: boolean;
}

interface StoryUser {
  uid: string;
  fullName: string;
  photoURL?: string;
  hasActiveStory: boolean;
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function formatTime(timestamp: Timestamp | null): string {
  if (!timestamp) return '';
  const date = timestamp.toDate();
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

function getAvatarUrl(user: { photoURL?: string; fullName: string }) {
  return (
    user.photoURL ||
    `https://ui-avatars.com/api/?background=007a8c&color=fff&name=${encodeURIComponent(
      user.fullName
    )}`
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ChatsScreen() {
  const [query_, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const { user, userProfile } = useAuth();

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [storyUsers, setStoryUsers] = useState<StoryUser[]>([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [uploadingStory, setUploadingStory] = useState(false);

  // Keep a ref to open swipeable rows so only one is open at a time
  const openRowRef = useRef<Swipeable | null>(null);

  useEffect(() => {
    if (!user?.uid) return;

    // NOTE: No orderBy here — Firestore orderBy('lastMessageTime') silently
    // drops docs where lastMessageTime is null (e.g. brand-new empty groups).
    // We sort client-side instead so every chat/group always appears.
    const chatsQuery = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(
      chatsQuery,
      (snapshot) => {
        const chats: ChatConversation[] = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            const isGroup = !!data.isGroup;
            const otherUid = (data.participants as string[]).find(
              (uid) => uid !== user.uid
            );
            const otherInfo = otherUid ? data.participantInfo?.[otherUid] : null;

            return {
              id: docSnap.id,
              isGroup,
              groupName: data.groupName,
              groupPhotoURL: data.groupPhotoURL,
              otherUser: {
                uid: otherUid ?? '',
                fullName: otherInfo?.fullName ?? 'Unknown',
                photoURL: otherInfo?.photoURL,
                status: otherInfo?.status ?? 'offline',
              },
              lastMessage: data.lastMessage ?? '',
              lastMessageTime: data.lastMessageTime ?? null,
              createdAt: data.createdAt ?? null,
              unreadCount: data.unreadCount?.[user.uid] ?? 0,
              read: data.lastMessageSenderId === user.uid,
              archived: (data.archivedBy ?? []).includes(user.uid),
              pinned: (data.pinnedBy ?? []).includes(user.uid),
              muted: (data.mutedBy ?? []).includes(user.uid),
            };
          })
          // Sort newest-first client-side, falling back to createdAt for groups
          // with no messages yet (lastMessageTime will be null for those).
          .sort((a, b) => {
            const ta = a.lastMessageTime?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
            const tb = b.lastMessageTime?.toMillis() ?? b.createdAt?.toMillis() ?? 0;
            return tb - ta;
          });

        setConversations(chats);
        setLoadingChats(false);
      },
      (error) => {
        console.error('[ChatsScreen] conversations error:', error);
        setLoadingChats(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Real-time active stories listener ────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) return;

    const storiesQuery = query(
      collection(db, 'stories'),
      where('expiresAt', '>', Timestamp.now()),
      orderBy('expiresAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      storiesQuery,
      (snapshot) => {
        const seen = new Map<string, StoryUser>();
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.uid === user.uid) return;
          if (!seen.has(data.uid)) {
            seen.set(data.uid, {
              uid: data.uid,
              fullName: data.fullName,
              photoURL: data.photoURL,
              hasActiveStory: true,
            });
          }
        });
        setStoryUsers(Array.from(seen.values()));
      },
      (error) => {
        console.error('[ChatsScreen] stories error:', error);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Derived lists: split archived out first, then filter by tab + search ─
  const nonArchivedConversations = useMemo(
    () => conversations.filter((c) => !c.archived),
    [conversations]
  );

  const archivedCount = useMemo(
    () => conversations.filter((c) => c.archived).length,
    [conversations]
  );

  const tabFilteredConversations = useMemo(() => {
    switch (activeTab) {
      case 'unread':
        return nonArchivedConversations.filter((c) => c.unreadCount > 0);
      case 'groups':
        return nonArchivedConversations.filter((c) => c.isGroup);
      default:
        return nonArchivedConversations;
    }
  }, [activeTab, nonArchivedConversations]);

  const filteredConversations = useMemo(() => {
    let list = tabFilteredConversations;
    if (query_.trim()) {
      const q = query_.toLowerCase();
      list = list.filter((c) =>
        (c.isGroup ? c.groupName ?? '' : c.otherUser.fullName)
          .toLowerCase()
          .includes(q)
      );
    }
    // Pinned chats always float to the top within whatever tab is active
    return [...list].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0;
    });
  }, [query_, tabFilteredConversations]);

  const unreadTotal = useMemo(
    () => nonArchivedConversations.reduce((sum, c) => sum + (c.unreadCount > 0 ? 1 : 0), 0),
    [nonArchivedConversations]
  );
  const groupsTotal = useMemo(
    () => nonArchivedConversations.filter((c) => c.isGroup).length,
    [nonArchivedConversations]
  );

  // ── Navigation ───────────────────────────────────────────────────────────
  // Groups open the dedicated group chat screen; 1:1 chats open the regular one.
  const openConversation = (chatId: string, isGroup: boolean) =>
    router.push(isGroup ? `/chat/group/${chatId}` : `/chat/${chatId}`);
  const openNewChat = () => {
    router.push({ pathname: '/chat/newchat' });
  };
  const viewStory = (uid: string) => router.push(`/story/${uid}`);
  const openArchived = () => router.push('/chat/archivedChatsScreen');

  // ── Chat actions (archive / pin / mute / mark read) ─────────────────────
  const setChatFlag = async (
    chatId: string,
    field: 'archivedBy' | 'pinnedBy' | 'mutedBy',
    shouldAdd: boolean
  ) => {
    if (!user?.uid) return;
    try {
      const chatRef = doc(db, 'chats', chatId);
      const current = conversations.find((c) => c.id === chatId);
      const flagKey =
        field === 'archivedBy' ? 'archived' : field === 'pinnedBy' ? 'pinned' : 'muted';
      const existingList =
        field === 'archivedBy'
          ? current?.archived
          : field === 'pinnedBy'
          ? current?.pinned
          : current?.muted;

      // Optimistic local update
      setConversations((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, [flagKey]: shouldAdd } : c))
      );

      await updateDoc(chatRef, {
        [field]: shouldAdd
          ? 
            [user.uid]
          : [],
      });
    } catch (error) {
      console.error(`[ChatsScreen] ${field} toggle error:`, error);
    }
  };

  const archiveChat = (chatId: string) => setChatFlag(chatId, 'archivedBy', true);
  const unarchiveChat = (chatId: string) => setChatFlag(chatId, 'archivedBy', false);
  const togglePin = (chatId: string, currentlyPinned: boolean) =>
    setChatFlag(chatId, 'pinnedBy', !currentlyPinned);
  const toggleMute = (chatId: string, currentlyMuted: boolean) =>
    setChatFlag(chatId, 'mutedBy', !currentlyMuted);

  const markAsRead = async (chatId: string) => {
    if (!user?.uid) return;
    try {
      setConversations((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c))
      );
      await updateDoc(doc(db, 'chats', chatId), {
        [`unreadCount.${user.uid}`]: 0,
      });
    } catch (error) {
      console.error('[ChatsScreen] markAsRead error:', error);
    }
  };

  const confirmArchive = (item: ChatConversation) => {
    archiveChat(item.id);
  };

  // ── Create story flow ────────────────────────────────────────────────────
  const handleCreateStory = async () => {
    if (!user?.uid) return;

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission needed',
          'Please allow access to your photos to post a story.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
        aspect: [9, 16],
      });

      if (result.canceled || !result.assets?.[0]) return;

      setUploadingStory(true);

      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const filename = `stories/${user.uid}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      await uploadBytes(storageRef, blob);
      const mediaUrl = await getDownloadURL(storageRef);

      const expiresAt = Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);

      await addDoc(collection(db, 'stories'), {
        uid: user.uid,
        fullName: userProfile?.fullName ?? 'You',
        photoURL: userProfile?.photoURL ?? null,
        mediaUrl,
        createdAt: serverTimestamp(),
        expiresAt,
      });

      Alert.alert('Story posted!', 'Your story is now live for 24 hours.');
    } catch (error) {
      console.error('[ChatsScreen] story upload error:', error);
      Alert.alert('Error', 'Failed to post story. Please try again.');
    } finally {
      setUploadingStory(false);
    }
  };

  // ── Swipe actions (right side reveal: Pin / Mute / Archive) ─────────────
  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    item: ChatConversation
  ) => {
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [180, 0],
    });

    return (
      <Animated.View style={[styles.swipeActionsRow, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={[styles.swipeAction, { backgroundColor: colors.pinBg }]}
          onPress={() => {
            togglePin(item.id, item.pinned);
            openRowRef.current?.close();
          }}
        >
          <MaterialIcons
            name={item.pinned ? 'push-pin' : 'push-pin'}
            size={20}
            color={colors.primary}
          />
          <Text style={styles.swipeActionLabelDark}>{item.pinned ? 'Unpin' : 'Pin'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.swipeAction, { backgroundColor: colors.muteBg }]}
          onPress={() => {
            toggleMute(item.id, item.muted);
            openRowRef.current?.close();
          }}
        >
          <MaterialIcons
            name={item.muted ? 'notifications' : 'notifications-off'}
            size={20}
            color={colors.white}
          />
          <Text style={styles.swipeActionLabel}>{item.muted ? 'Unmute' : 'Mute'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.swipeAction, { backgroundColor: colors.archiveBg }]}
          onPress={() => {
            confirmArchive(item);
            openRowRef.current?.close();
          }}
        >
          <MaterialIcons name="archive" size={20} color={colors.white} />
          <Text style={styles.swipeActionLabel}>Archive</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderLeftActions = (
    progress: Animated.AnimatedInterpolation<number>,
    item: ChatConversation
  ) => {
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [-90, 0],
    });
    return (
      <Animated.View style={[styles.swipeLeftRow, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={[styles.swipeAction, { backgroundColor: colors.primaryContainer }]}
          onPress={() => {
            markAsRead(item.id);
            openRowRef.current?.close();
          }}
        >
          <MaterialIcons name="mark-chat-read" size={20} color={colors.white} />
          <Text style={styles.swipeActionLabel}>Read</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const TABS: { key: TabKey; label: string; count?: number }[] = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread', count: unreadTotal },
    { key: 'groups', label: 'Groups', count: groupsTotal },
  ];

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        {loadingChats ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <>
                {/* Search */}
                <View style={styles.searchWrap}>
                  <MaterialIcons name="search" size={20} color={colors.placeholder} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search chats ..."
                    placeholderTextColor={colors.placeholder}
                    value={query_}
                    onChangeText={setQuery}
                  />
                </View>

                {/* Connections / stories */}
                <Text style={styles.sectionTitle}>Connections</Text>
                <FlatList
                  data={storyUsers}
                  keyExtractor={(item) => item.uid}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.storiesRow}
                  ListHeaderComponent={
                    <TouchableOpacity
                      style={styles.storyItem}
                      activeOpacity={0.8}
                      onPress={handleCreateStory}
                      disabled={uploadingStory}
                    >
                      <View style={styles.addStoryCircle}>
                        {uploadingStory ? (
                          <ActivityIndicator size="small" color={colors.primary} />
                        ) : (
                          <MaterialIcons name="add" size={26} color={colors.primary} />
                        )}
                      </View>
                      <Text style={styles.storyLabel} numberOfLines={1}>
                        Your Story
                      </Text>
                    </TouchableOpacity>
                  }
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.storyItem}
                      activeOpacity={0.8}
                      onPress={() => viewStory(item.uid)}
                    >
                      <View style={styles.storyAvatarWrap}>
                        <Image
                          source={{ uri: getAvatarUrl(item) }}
                          style={styles.storyAvatar}
                        />
                        {item.hasActiveStory && <View style={styles.onlineDot} />}
                      </View>
                      <Text style={styles.storyLabel} numberOfLines={1}>
                        {item.fullName}
                      </Text>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <Text style={styles.emptyStoriesText}>No active stories</Text>
                  }
                />

                {/* Archived chats entry point — WhatsApp style row */}
                {archivedCount > 0 && (
                  <TouchableOpacity
                    style={styles.archivedRow}
                    activeOpacity={0.8}
                    onPress={openArchived}
                  >
                    <View style={styles.archivedIconWrap}>
                      <MaterialIcons name="archive" size={20} color={colors.primary} />
                    </View>
                    <Text style={styles.archivedLabel}>Archived</Text>
                    <View style={styles.archivedCountBadge}>
                      <Text style={styles.archivedCountText}>{archivedCount}</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Tab navigation: All / Unread / Groups */}
                <View style={styles.tabsRow}>
                  {TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    return (
                      <TouchableOpacity
                        key={tab.key}
                        style={[styles.tabChip, isActive && styles.tabChipActive]}
                        activeOpacity={0.8}
                        onPress={() => setActiveTab(tab.key)}
                      >
                        <Text
                          style={[styles.tabChipText, isActive && styles.tabChipTextActive]}
                        >
                          {tab.label}
                          {typeof tab.count === 'number' && tab.count > 0
                            ? ` (${tab.count})`
                            : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Messages</Text>
              </>
            }
            renderItem={({ item }) => (
              <Swipeable
                friction={2}
                overshootRight={false}
                overshootLeft={false}
                renderRightActions={(progress) => renderRightActions(progress, item)}
                renderLeftActions={(progress) => renderLeftActions(progress, item)}
                onSwipeableWillOpen={(direction) => {
                  // ensure only one row is open at a time — handled per-row via ref pattern
                }}
              >
                <TouchableOpacity
                  style={[
                    styles.conversationCard,
                    item.pinned && styles.conversationCardPinned,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => openConversation(item.id, item.isGroup)}
                  onLongPress={() =>
                    Alert.alert(item.isGroup ? item.groupName ?? 'Group' : item.otherUser.fullName, undefined, [
                      { text: item.pinned ? 'Unpin' : 'Pin', onPress: () => togglePin(item.id, item.pinned) },
                      { text: item.muted ? 'Unmute' : 'Mute', onPress: () => toggleMute(item.id, item.muted) },
                      { text: 'Archive', onPress: () => archiveChat(item.id) },
                      { text: 'Mark as read', onPress: () => markAsRead(item.id) },
                      { text: 'Cancel', style: 'cancel' },
                    ])
                  }
                >
                  <View style={styles.conversationAvatarWrap}>
                    <Image
                      source={{
                        uri: item.isGroup
                          ? item.groupPhotoURL ??
                            `https://ui-avatars.com/api/?background=007a8c&color=fff&name=${encodeURIComponent(
                              item.groupName ?? 'Group'
                            )}`
                          : getAvatarUrl(item.otherUser),
                      }}
                      style={styles.conversationAvatar}
                    />
                    {!item.isGroup && item.otherUser.status === 'online' && (
                      <View style={styles.onlineDotSmall} />
                    )}
                    {item.isGroup && (
                      <View style={styles.groupBadge}>
                        <MaterialIcons name="group" size={10} color={colors.white} />
                      </View>
                    )}
                  </View>

                  <View style={styles.conversationBody}>
                    <View style={styles.conversationTopRow}>
                      <View style={styles.conversationNameRow}>
                        {item.pinned && (
                          <MaterialIcons
                            name="push-pin"
                            size={13}
                            color={colors.placeholder}
                            style={{ marginRight: 4 }}
                          />
                        )}
                        <Text
                          style={[
                            styles.conversationName,
                            item.unreadCount > 0 && styles.conversationNameUnread,
                          ]}
                          numberOfLines={1}
                        >
                          {item.isGroup ? item.groupName ?? 'Group' : item.otherUser.fullName}
                        </Text>
                        {item.muted && (
                          <MaterialIcons
                            name="notifications-off"
                            size={13}
                            color={colors.placeholder}
                            style={{ marginLeft: 4 }}
                          />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.conversationTime,
                          item.unreadCount > 0 && styles.conversationTimeUnread,
                        ]}
                      >
                        {formatTime(item.lastMessageTime)}
                      </Text>
                    </View>
                    <View style={styles.conversationBottomRow}>
                      <Text
                        style={[
                          styles.conversationMessage,
                          item.unreadCount > 0 && styles.conversationMessageUnread,
                        ]}
                        numberOfLines={1}
                      >
                        {item.lastMessage || 'Say hello 👋'}
                      </Text>
                      {item.unreadCount > 0 ? (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
                        </View>
                      ) : item.read ? (
                        <MaterialIcons name="done-all" size={16} color={colors.primary} />
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>
              </Swipeable>
            )}
            ListEmptyComponent={
              <View style={styles.emptyChats}>
                <MaterialIcons
                  name="chat-bubble-outline"
                  size={40}
                  color={colors.outlineVariant}
                />
                <Text style={styles.emptyChatsText}>
                  {activeTab === 'unread'
                    ? 'No unread chats'
                    : activeTab === 'groups'
                    ? 'No group chats yet'
                    : 'No conversations yet'}
                </Text>
                <Text style={styles.emptyChatsSubtext}>
                  Tap the button below to start chatting
                </Text>
              </View>
            }
          />
        )}

        {/* Floating new-chat button */}
        <TouchableOpacity style={styles.fab} activeOpacity={0.9} onPress={openNewChat}>
          <MaterialIcons name="chat-bubble-outline" size={24} color={colors.white} />
        </TouchableOpacity>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  listContent: { paddingHorizontal: 16, paddingBottom: 100, paddingTop: 90, },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.searchBg, borderRadius: 24,
    paddingHorizontal: 16, height: 48, gap: 10, marginTop: 36, marginBottom: 20,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.onSurface },

  sectionTitle: {
    fontSize: 18, fontWeight: '700', color: colors.onSurfaceVariant,
    marginTop: -20, marginBottom: 2,
  },

  storiesRow: { gap: 16, paddingRight: 8 },
  storyItem: { alignItems: 'center', width: 68 },
  addStoryCircle: {
    width: 60, height: 60, borderRadius: 30,
    borderWidth: 1.5, borderColor: colors.primaryContainer, borderStyle: 'dashed',
    backgroundColor: 'rgba(0,122,140,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  storyAvatarWrap: { width: 60, height: 60 },
  storyAvatar: {
    width: 60, height: 60, borderRadius: 30,
    borderWidth: 2, borderColor: colors.primaryContainer,
  },
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: colors.online, borderWidth: 2, borderColor: colors.background,
  },
  storyLabel: {
    fontSize: 12, fontWeight: '600', color: colors.onSurface,
    marginTop: 6, textAlign: 'center',
  },
  emptyStoriesText: { fontSize: 13, color: colors.placeholder, alignSelf: 'center', paddingVertical: 20 },

  archivedRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.white, borderRadius: 14, padding: 12,
    marginTop: 8, gap: 12,
  },
  archivedIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,95,110,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  archivedLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.onSurface },
  archivedCountBadge: {
    minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6,
    backgroundColor: colors.searchBg, alignItems: 'center', justifyContent: 'center',
  },
  archivedCountText: { fontSize: 12, fontWeight: '700', color: colors.onSurfaceVariant },

  tabsRow: {
    flexDirection: 'row', gap: 8, marginTop: 16,
  },
  tabChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: colors.searchBg,
  },
  tabChipActive: { backgroundColor: colors.primaryContainer },
  tabChipText: { fontSize: 13, fontWeight: '600', color: colors.onSurfaceVariant },
  tabChipTextActive: { color: colors.white },

  conversationCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.white, borderRadius: 18, padding: 12,
    marginBottom: 12, gap: 12,
    shadowColor: '#0b1c30', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, shadowRadius: 10, elevation: 2,
  },
  conversationCardPinned: {
    backgroundColor: '#f0f7f8',
  },
  conversationAvatarWrap: { width: 56, height: 56 },
  conversationAvatar: { width: 56, height: 56, borderRadius: 14 },
  onlineDotSmall: {
    position: 'absolute', bottom: -2, right: -2,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: colors.online, borderWidth: 2, borderColor: colors.white,
  },
  groupBadge: {
    position: 'absolute', bottom: -2, right: -2,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.white,
  },
  conversationBody: { flex: 1, gap: 4 },
  conversationTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  conversationNameRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  conversationName: { fontSize: 16, fontWeight: '600', color: colors.onSurface, flexShrink: 1 },
  conversationNameUnread: { fontWeight: '800' },
  conversationTime: { fontSize: 12, color: colors.placeholder, marginLeft: 8 },
  conversationTimeUnread: { color: colors.primary, fontWeight: '700' },
  conversationBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  conversationMessage: { fontSize: 14, color: colors.onSurfaceVariant, flex: 1, marginRight: 8 },
  conversationMessageUnread: { color: colors.onSurface, fontWeight: '600' },
  unreadBadge: {
    minWidth: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.badgeBg, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: { fontSize: 12, fontWeight: '700', color: colors.white },

  swipeActionsRow: { flexDirection: 'row', width: 180, marginBottom: 12 },
  swipeLeftRow: { flexDirection: 'row', width: 90, marginBottom: 12 },
  swipeAction: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4,
    borderRadius: 18, marginLeft: 6,
  },
  swipeActionLabel: { fontSize: 11, fontWeight: '600', color: colors.white },
  swipeActionLabelDark: { fontSize: 11, fontWeight: '600', color: colors.primary },

  emptyChats: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyChatsText: { fontSize: 16, fontWeight: '700', color: colors.onSurfaceVariant },
  emptyChatsSubtext: { fontSize: 13, color: colors.placeholder },

  fab: {
    position: 'absolute', right: 20, bottom: 24,
    width: 56, height: 56, borderRadius: 18,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primaryContainer, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 14, elevation: 6,
  },
});