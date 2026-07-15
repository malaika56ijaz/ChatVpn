import React, { useMemo, useState, useRef, useEffect } from 'react';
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
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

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
  divider: 'rgba(190,200,203,0.3)',
  online: '#22c55e',
  bubbleSent: '#0b6b73',
  bubbleReceived: '#ffffff',
  shieldChipBg: '#e3f3f0',
  shieldChipText: '#0b6b73',
  vpnChipBg: '#efe4fc',
  vpnChipText: '#712ae2',
  placeholder: '#8a94a6',
  waveActive: '#0b6b73',
  waveInactive: '#c9d0da',
};

// ---------------------------------------------
// Mock contact directory — replace with your real data source.
// Keyed by the same `id` used when navigating from the chats list.
// ---------------------------------------------
const CONTACTS: Record<string, { name: string; avatar: string; online: boolean }> = {
  sarah: { name: 'Sarah Chen', avatar: 'https://i.pravatar.cc/150?img=47', online: true },
  marcus: { name: 'Marcus Thorne', avatar: 'https://i.pravatar.cc/150?img=68', online: true },
  elena: { name: 'Elena Rodriguez', avatar: 'https://i.pravatar.cc/150?img=32', online: false },
  alex: { name: 'Alex Rivera', avatar: 'https://i.pravatar.cc/150?img=25', online: true },
};

type Message = {
  id: string;
  type: 'text' | 'image' | 'voice';
  fromMe: boolean;
  text?: string;
  imageUri?: string;
  fileName?: string;
  durationLabel?: string;
  time: string;
  read?: boolean;
};

const INITIAL_MESSAGES: Message[] = [
  {
    id: 'm1',
    type: 'text',
    fromMe: false,
    text: "The encrypted bridge is now active. I've sent the keys for the Tokyo tunnel.",
    time: '10:42 AM',
  },
  {
    id: 'm2',
    type: 'image',
    fromMe: false,
    imageUri:
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&q=80',
    fileName: 'Tokyo_Tunnel_v4.png',
    time: '10:42 AM',
  },
  {
    id: 'm3',
    type: 'text',
    fromMe: true,
    text: 'Received. Initializing the connection now.',
    time: '10:44 AM',
    read: true,
  },
  {
    id: 'm4',
    type: 'voice',
    fromMe: false,
    durationLabel: '0:45',
    time: '10:44 AM',
  },
];

export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const contact = (id && CONTACTS[id]) || {
    name: 'Unknown Contact',
    avatar: 'https://i.pravatar.cc/150?img=1',
    online: false,
  };

  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    // Simulate the other person's typing indicator disappearing after a bit.
    const t = setTimeout(() => setIsTyping(false), 4000);
    return () => clearTimeout(t);
  }, []);

  const handleSend = () => {
    if (!draft.trim()) return;
    const newMessage: Message = {
      id: `m${Date.now()}`,
      type: 'text',
      fromMe: true,
      text: draft.trim(),
      time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      read: false,
    };
    setMessages((prev) => [...prev, newMessage]);
    setDraft('');
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  };

  const toggleVoicePlayback = (messageId: string) => {
    setPlayingVoiceId((prev) => (prev === messageId ? null : messageId));
    // TODO: wire up expo-av (or similar) to actually play the audio file here.
  };

  const handleBack = () => router.back();
  const handleCall = () => Alert.alert('Voice call', `Calling ${contact.name}...`);
  const handleVideoCall = () => Alert.alert('Video call', `Starting video call with ${contact.name}...`);
  const handleAttach = () => Alert.alert('Attach', 'Open camera / file / gallery picker here.');
  const handleEmoji = () => Alert.alert('Emoji picker', 'Open your emoji picker here.');
  const handleMicOrSend = () => {
    if (draft.trim()) {
      handleSend();
    } else {
      Alert.alert('Voice message', 'Hold to record a voice message.');
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.type === 'text') {
      return (
        <View
          style={[
            styles.bubbleWrap,
            item.fromMe ? styles.bubbleWrapRight : styles.bubbleWrapLeft,
          ]}
        >
          <View
            style={[
              styles.bubble,
              item.fromMe ? styles.bubbleSent : styles.bubbleReceived,
            ]}
          >
            {!item.fromMe && (
              <MaterialIcons
                name="shield"
                size={16}
                color={colors.primary}
                style={styles.bubbleShieldIcon}
              />
            )}
            <Text style={[styles.bubbleText, item.fromMe && styles.bubbleTextSent]}>
              {item.text}
            </Text>
            <View style={styles.bubbleMetaRow}>
              <Text style={[styles.bubbleTime, item.fromMe && styles.bubbleTimeSent]}>
                {item.time}
              </Text>
              {item.fromMe && (
                <MaterialIcons
                  name="done-all"
                  size={14}
                  color={item.read ? '#7fe9e4' : 'rgba(255,255,255,0.6)'}
                  style={{ marginLeft: 4 }}
                />
              )}
            </View>
          </View>
        </View>
      );
    }

    if (item.type === 'image') {
      return (
        <View style={[styles.bubbleWrap, styles.bubbleWrapLeft]}>
          <View style={styles.imageBubble}>
            <Image source={{ uri: item.imageUri }} style={styles.imageBubbleImage} resizeMode="cover" />
            <View style={styles.imageBubbleFooter}>
              <Text style={styles.imageBubbleFileName} numberOfLines={1}>
                {item.fileName}
              </Text>
              <Text style={styles.bubbleTime}>{item.time}</Text>
            </View>
          </View>
        </View>
      );
    }

    // voice message
    const isPlaying = playingVoiceId === item.id;
    return (
      <View style={[styles.bubbleWrap, styles.bubbleWrapLeft]}>
        <View style={styles.voiceBubble}>
          <TouchableOpacity
            style={styles.voicePlayButton}
            activeOpacity={0.8}
            onPress={() => toggleVoicePlayback(item.id)}
          >
            <MaterialIcons
              name={isPlaying ? 'pause' : 'play-arrow'}
              size={22}
              color={colors.primary}
            />
          </TouchableOpacity>
          <View style={styles.waveformRow}>
            {WAVE_HEIGHTS.map((h, i) => (
              <View
                key={i}
                style={[
                  styles.waveBar,
                  {
                    height: h,
                    backgroundColor: i < 4 ? colors.waveActive : colors.waveInactive,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={styles.voiceDuration}>{item.durationLabel}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* ---------------- Header ---------------- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} hitSlop={10}>
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </TouchableOpacity>

        <View style={styles.headerAvatarWrap}>
          <Image source={{ uri: contact.avatar }} style={styles.headerAvatar} />
          {contact.online && <View style={styles.onlineDot} />}
        </View>

        <View style={styles.headerNameBlock}>
          <Text style={styles.headerName} numberOfLines={1}>
            {contact.name}
          </Text>
          <Text style={styles.headerStatus}>
            {contact.online ? 'ONLINE' : 'OFFLINE'}
          </Text>
        </View>

        <TouchableOpacity onPress={handleCall} hitSlop={10} style={styles.headerIconBtn}>
          <MaterialIcons name="call" size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleVideoCall} hitSlop={10} style={styles.headerIconBtn}>
          <MaterialIcons name="videocam" size={24} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      {/* Security chips */}
      <View style={styles.chipsRow}>
        <View style={[styles.chip, { backgroundColor: colors.shieldChipBg }]}>
          <MaterialIcons name="shield" size={14} color={colors.shieldChipText} />
          <Text style={[styles.chipText, { color: colors.shieldChipText }]}>
            SHIELD: E2E ENCRYPTED
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: colors.vpnChipBg }]}>
          <MaterialIcons name="vpn-lock" size={14} color={colors.vpnChipText} />
          <Text style={[styles.chipText, { color: colors.vpnChipText }]}>
            VPN PROTECTED
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListFooterComponent={
            isTyping ? (
              <View style={styles.typingRow}>
                <View style={styles.typingDots}>
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                </View>
                <Text style={styles.typingText}>{contact.name.split(' ')[0]} is typing...</Text>
              </View>
            ) : null
          }
        />

        {/* Reaction bubble example (static, matches screenshot) */}
        <TouchableOpacity style={styles.reactionBubble} activeOpacity={0.8}>
          <Text style={{ fontSize: 16 }}>👍</Text>
        </TouchableOpacity>

        {/* ---------------- Input bar ---------------- */}
        <View style={styles.inputBar}>
          <TouchableOpacity style={styles.attachButton} onPress={handleAttach} hitSlop={8}>
            <MaterialIcons name="add" size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>

          <View style={styles.inputWrap}>
            <TextInput
              style={styles.textInput}
              placeholder="Secure message..."
              placeholderTextColor={colors.placeholder}
              value={draft}
              onChangeText={setDraft}
              multiline
            />
            <TouchableOpacity onPress={handleEmoji} hitSlop={8}>
              <MaterialIcons name="emoji-emotions" size={22} color={colors.placeholder} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.micButton} onPress={handleMicOrSend} activeOpacity={0.85}>
            <MaterialIcons
              name={draft.trim() ? 'send' : 'mic'}
              size={22}
              color={colors.white}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const WAVE_HEIGHTS = [10, 18, 26, 34, 20, 28, 16, 22, 12, 18];

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: colors.background,
  },
  headerAvatarWrap: { width: 44, height: 44 },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.primaryContainer,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.background,
  },
  headerNameBlock: { flex: 1 },
  headerName: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  headerStatus: { fontSize: 12, fontWeight: '600', color: colors.primary, marginTop: 2 },
  headerIconBtn: { marginLeft: 4 },

  // Security chips
  chipsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  chipText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },

  // Messages
  messagesList: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, gap: 14 },
  bubbleWrap: { maxWidth: '82%' },
  bubbleWrapLeft: { alignSelf: 'flex-start' },
  bubbleWrapRight: { alignSelf: 'flex-end' },
  bubble: {
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  bubbleReceived: { backgroundColor: colors.bubbleReceived, borderTopLeftRadius: 4 },
  bubbleSent: { backgroundColor: colors.bubbleSent, borderTopRightRadius: 4 },
  bubbleShieldIcon: { marginBottom: 6 },
  bubbleText: { fontSize: 15, lineHeight: 21, color: colors.onSurface },
  bubbleTextSent: { color: colors.white },
  bubbleMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 8 },
  bubbleTime: { fontSize: 11, color: colors.placeholder },
  bubbleTimeSent: { color: 'rgba(255,255,255,0.75)' },

  // Image bubble
  imageBubble: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    overflow: 'hidden',
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  imageBubbleImage: { width: 260, height: 160, backgroundColor: '#dfe4ee' },
  imageBubbleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  imageBubbleFileName: { fontSize: 13, fontWeight: '600', color: colors.primary, flex: 1, marginRight: 8 },

  // Voice bubble
  voiceBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  voicePlayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e7edf2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveformRow: { flexDirection: 'row', alignItems: 'center', gap: 3, flex: 1 },
  waveBar: { width: 3, borderRadius: 2 },
  voiceDuration: { fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant },

  // Typing indicator
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, paddingLeft: 4 },
  typingDots: { flexDirection: 'row', gap: 3 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.placeholder },
  typingText: { fontSize: 13, fontStyle: 'italic', color: colors.onSurfaceVariant },

  // Reaction bubble
  reactionBubble: {
    position: 'absolute',
    right: 20,
    bottom: 84,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.background,
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e7ebf2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 4,
    minHeight: 44,
    gap: 8,
  },
  textInput: { flex: 1, fontSize: 15, color: colors.onSurface, maxHeight: 100 },
  micButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
});