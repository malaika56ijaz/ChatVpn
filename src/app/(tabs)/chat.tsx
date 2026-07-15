import React, { useState, useMemo } from 'react';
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
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

// ---------------------------------------------
// Design tokens (kept consistent with the rest of the app)
// ---------------------------------------------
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
};

// ---------------------------------------------
// Mock data — replace `avatar` URIs and swap this for your real
// connections/conversations data source (API, Firestore, etc.)
// ---------------------------------------------
const STORIES = [
  {
    id: 'sarah',
    name: 'Sarah Chen',
    avatar: 'https://i.pravatar.cc/150?img=47',
    online: true,
  },
  {
    id: 'marcus',
    name: 'Marcus Thorne',
    avatar: 'https://i.pravatar.cc/150?img=68',
    online: true,
  },
  {
    id: 'elena',
    name: 'Elena Rodriguez',
    avatar: 'https://i.pravatar.cc/150?img=32',
    online: false,
  },
];

const CONVERSATIONS = [
  {
    id: 'sarah',
    name: 'Sarah Chen',
    avatar: 'https://i.pravatar.cc/150?img=47',
    lastMessage: 'The encrypted bridge is now a...',
    time: '12:45 PM',
    unreadCount: 3,
    online: true,
  },
  {
    id: 'marcus',
    name: 'Marcus Thorne',
    avatar: 'https://i.pravatar.cc/150?img=68',
    lastMessage: 'Can you review the latency rep...',
    time: 'Yesterday',
    read: true,
    online: true,
  },
  {
    id: 'elena',
    name: 'Elena Rodriguez',
    avatar: 'https://i.pravatar.cc/150?img=32',
    lastMessage: 'The new protocol update is im...',
    time: 'Tue',
    unreadCount: 1,
    online: false,
  },
  {
    id: 'alex',
    name: 'Alex Rivera',
    avatar: 'https://i.pravatar.cc/150?img=25',
    lastMessage: 'Lunch tomorrow to discuss the...',
    time: 'Mon',
    online: true,
  },
];

export default function ChatsScreen() {
  const [query, setQuery] = useState('');

  const filteredConversations = useMemo(() => {
    if (!query.trim()) return CONVERSATIONS;
    const q = query.toLowerCase();
    return CONVERSATIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [query]);

  const openProfile = () => router.push('/profile');
  const openStory = (id: string) => router.push(`/chat/[id]`);
  const openConversation = (id: string) => router.push(`/chat/[id]`);
  const openNewChat = () => router.push('/chats/new');

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* ---------------- Header ---------------- */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialIcons name="lock" size={22} color={colors.primary} />
          <Text style={styles.headerTitle}>ChatVPN</Text>
        </View>
        <TouchableOpacity onPress={openProfile} activeOpacity={0.8}>
          <Image
            source={{ uri: 'https://i.pravatar.cc/150?img=44' }}
            style={styles.headerAvatar}
          />
        </TouchableOpacity>
      </View>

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
                placeholder="Search chats and tunnels..."
                placeholderTextColor={colors.placeholder}
                value={query}
                onChangeText={setQuery}
              />
            </View>

            {/* Connections / stories */}
            <Text style={styles.sectionTitle}>Connections</Text>
            <FlatList
              data={STORIES}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.storiesRow}
              ListHeaderComponent={
                <TouchableOpacity
                  style={styles.storyItem}
                  activeOpacity={0.8}
                  onPress={openNewChat}
                >
                  <View style={styles.addStoryCircle}>
                    <MaterialIcons name="add" size={26} color={colors.primary} />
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
                  onPress={() => openStory(item.id)}
                >
                  <View style={styles.storyAvatarWrap}>
                    <Image source={{ uri: item.avatar }} style={styles.storyAvatar} />
                    {item.online && <View style={styles.onlineDot} />}
                  </View>
                  <Text style={styles.storyLabel} numberOfLines={1}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />

            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Messages</Text>
          </>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.conversationCard}
            activeOpacity={0.85}
            onPress={() => openConversation(item.id)}
          >
            <View style={styles.conversationAvatarWrap}>
              <Image source={{ uri: item.avatar }} style={styles.conversationAvatar} />
              {item.online && <View style={styles.onlineDotSmall} />}
            </View>

            <View style={styles.conversationBody}>
              <View style={styles.conversationTopRow}>
                <Text style={styles.conversationName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.conversationTime}>{item.time}</Text>
              </View>
              <View style={styles.conversationBottomRow}>
                <Text style={styles.conversationMessage} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
                {item.unreadCount ? (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
                  </View>
                ) : item.read ? (
                  <MaterialIcons name="done-all" size={16} color={colors.primary} />
                ) : null}
              </View>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* Floating new-chat button */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.9} onPress={openNewChat}>
        <MaterialIcons name="chat-bubble-outline" size={24} color={colors.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },

  // Header
  header: {
    height: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    backgroundColor: colors.white,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.primary, marginLeft: 8 },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.primaryContainer,
  },

  // List
  listContent: { paddingHorizontal: 16, paddingBottom: 100 },

  // Search
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.searchBg,
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 48,
    gap: 10,
    marginTop: 16,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.onSurface },

  // Section title
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
    marginTop: 24,
    marginBottom: 12,
  },

  // Stories
  storiesRow: { gap: 16, paddingRight: 8 },
  storyItem: { alignItems: 'center', width: 68 },
  addStoryCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: colors.primaryContainer,
    borderStyle: 'dashed',
    backgroundColor: 'rgba(0,122,140,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatarWrap: { width: 60, height: 60 },
  storyAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: colors.primaryContainer,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.background,
  },
  storyLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurface,
    marginTop: 6,
    textAlign: 'center',
  },

  // Conversation cards
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  conversationAvatarWrap: { width: 56, height: 56 },
  conversationAvatar: { width: 56, height: 56, borderRadius: 14 },
  onlineDotSmall: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.white,
  },
  conversationBody: { flex: 1, gap: 4 },
  conversationTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  conversationName: { fontSize: 16, fontWeight: '700', color: colors.onSurface, flexShrink: 1 },
  conversationTime: { fontSize: 12, color: colors.placeholder, marginLeft: 8 },
  conversationBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  conversationMessage: { fontSize: 14, color: colors.onSurfaceVariant, flex: 1, marginRight: 8 },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: { fontSize: 12, fontWeight: '700', color: colors.white },

  // FAB
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryContainer,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
});