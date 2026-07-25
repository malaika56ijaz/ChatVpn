import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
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
  Timestamp,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

const colors = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  background: '#f8f9ff',
  white: '#ffffff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outlineVariant: '#bec8cb',
  online: '#22c55e',
  divider: 'rgba(190,200,203,0.3)',
  placeholder: '#8a94a6',
};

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
  unreadCount: number;
}

function formatTime(timestamp: Timestamp | null): string {
  if (!timestamp) return '';
  const date = timestamp.toDate();
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isYesterday = new Date(now.getTime() - 86400000).toDateString() === date.toDateString();
  if (isYesterday) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getAvatarUrl(user: { photoURL?: string; fullName: string }) {
  return (
    user.photoURL ||
    `https://ui-avatars.com/api/?background=007a8c&color=fff&name=${encodeURIComponent(user.fullName)}`
  );
}

export default function ArchivedChatsScreen() {
  const { user } = useAuth();
  const [archivedChats, setArchivedChats] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    const chatsQuery = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(
      chatsQuery,
      (snapshot) => {
        const chats: ChatConversation[] = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            const isArchived = (data.archivedBy ?? []).includes(user.uid);
            if (!isArchived) return null;

            const isGroup = !!data.isGroup;
            const otherUid = (data.participants as string[]).find((uid) => uid !== user.uid);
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
              unreadCount: data.unreadCount?.[user.uid] ?? 0,
            };
          })
          .filter((c): c is ChatConversation => c !== null);

        setArchivedChats(chats);
        setLoading(false);
      },
      (error) => {
        console.error('[ArchivedChatsScreen] error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const unarchiveChat = async (chatId: string) => {
    if (!user?.uid) return;
    try {
      setArchivedChats((prev) => prev.filter((c) => c.id !== chatId));
      await updateDoc(doc(db, 'chats', chatId), { archivedBy: [] });
    } catch (error) {
      console.error('[ArchivedChatsScreen] unarchive error:', error);
    }
  };

  const goBack = () => router.back();
  const openConversation = (chatId: string) => router.push(`/chat/${chatId}`);

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    item: ChatConversation
  ) => {
    const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [110, 0] });
    return (
      <Animated.View style={[styles.swipeRow, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={styles.swipeAction}
          onPress={() => unarchiveChat(item.id)}
        >
          <MaterialIcons name="unarchive" size={20} color={colors.white} />
          <Text style={styles.swipeActionLabel}>Unarchive</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

        <View style={styles.header}>
          <TouchableOpacity onPress={goBack} hitSlop={12} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={22} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Archived</Text>
          <View style={{ width: 40 }} />
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={archivedChats}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <Swipeable
                friction={2}
                overshootRight={false}
                renderRightActions={(progress) => renderRightActions(progress, item)}
              >
                <TouchableOpacity
                  style={styles.conversationCard}
                  activeOpacity={0.85}
                  onPress={() => openConversation(item.id)}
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
                  </View>
                  <View style={styles.conversationBody}>
                    <View style={styles.conversationTopRow}>
                      <Text style={styles.conversationName} numberOfLines={1}>
                        {item.isGroup ? item.groupName ?? 'Group' : item.otherUser.fullName}
                      </Text>
                      <Text style={styles.conversationTime}>
                        {formatTime(item.lastMessageTime)}
                      </Text>
                    </View>
                    <Text style={styles.conversationMessage} numberOfLines={1}>
                      {item.lastMessage || 'Say hello 👋'}
                    </Text>
                  </View>
                </TouchableOpacity>
              </Swipeable>
            )}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <MaterialIcons name="archive" size={40} color={colors.outlineVariant} />
                <Text style={styles.emptyText}>No archived chats</Text>
                <Text style={styles.emptySubtext}>
                  Chats you archive will show up here
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, height: 64,
    borderBottomWidth: 1, borderBottomColor: 'rgba(190,200,203,0.3)',
  },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.onSurface },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  listContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },

  conversationCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.white, borderRadius: 18, padding: 12,
    marginBottom: 12, gap: 12,
    shadowColor: '#0b1c30', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, shadowRadius: 10, elevation: 2,
  },
  conversationAvatarWrap: { width: 56, height: 56 },
  conversationAvatar: { width: 56, height: 56, borderRadius: 14 },
  conversationBody: { flex: 1, gap: 4 },
  conversationTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  conversationName: { fontSize: 16, fontWeight: '700', color: colors.onSurface, flexShrink: 1 },
  conversationTime: { fontSize: 12, color: colors.placeholder, marginLeft: 8 },
  conversationMessage: { fontSize: 14, color: colors.onSurfaceVariant },

  swipeRow: { width: 110, marginBottom: 12 },
  swipeAction: {
    flex: 1, backgroundColor: colors.primaryContainer, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', gap: 4, marginLeft: 6,
  },
  swipeActionLabel: { fontSize: 12, fontWeight: '700', color: colors.white },

  emptyWrap: { alignItems: 'center', paddingVertical: 80, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '700', color: colors.onSurfaceVariant },
  emptySubtext: { fontSize: 13, color: colors.placeholder, textAlign: 'center', paddingHorizontal: 40 },
});
