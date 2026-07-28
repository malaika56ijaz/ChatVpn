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
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  doc,
  getDoc,
  onSnapshot,
  collection,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Audio } from '../../utils/audioUtils';

import { db, auth, storage } from '../../config/firebase';
import { sendPushNotification } from '../../service/pushNotificationService';
import AudioRecorder from '../../components/AudioRecorder';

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
// Types
// ---------------------------------------------
type Message = {
  id: string;
  type: 'text' | 'image' | 'voice';
  fromMe: boolean;
  senderId: string;
  text?: string;
  imageUri?: string;
  audioUrl?: string;
  fileName?: string;
  durationLabel?: string;
  time: string;
  read?: boolean;
  createdAt?: Timestamp | null;
};

type HeaderInfo = {
  name: string;
  avatar: string;
  online: boolean;
  isGroup: boolean;
  memberCount?: number;
};

const DEFAULT_AVATAR = 'https://i.pravatar.cc/150?img=1';

function formatTime(ts: Timestamp | null | undefined) {
  if (!ts) return '';
  return ts.toDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function ChatThreadScreen() {
  // `id` is the CHAT DOCUMENT'S OWN Firestore id in the `chats` collection —
  // the same id that new-contact.tsx / new-group.tsx / newchat.tsx already
  // pass via router.push(`/chat/${chatDoc.id}`). It is NOT a user uid.
  const { id: chatId } = useLocalSearchParams<{ id: string }>();
  const currentUser = auth.currentUser;

  const [header, setHeader] = useState<HeaderInfo>({
    name: 'Loading...',
    avatar: DEFAULT_AVATAR,
    online: false,
    isGroup: false,
  });
  const [otherUserId, setOtherUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const listRef = useRef<FlatList>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  // Unload audio sound on unmount
  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  // ---------------------------------------------
  // Guard: must be logged in and have a valid chat id
  // ---------------------------------------------
  useEffect(() => {
    if (!currentUser) {
      Alert.alert('Not signed in', 'Please log in again.');
      router.back();
      return;
    }
    if (!chatId) {
      Alert.alert('Error', 'No chat selected.');
      router.back();
      return;
    }
  }, [currentUser, chatId]);

  // ---------------------------------------------
  // Subscribe to the chat document itself: participants, group info,
  // typing flags, last-message metadata. All real-time via onSnapshot.
  // ---------------------------------------------
  useEffect(() => {
    if (!currentUser || !chatId) return;
    const myUid = currentUser.uid;

    let unsubChat: (() => void) | undefined;
    let unsubOtherUser: (() => void) | undefined;
    let unsubMessages: (() => void) | undefined;

    (async () => {
      try {
        const chatRef = doc(db, 'chats', chatId);
        const initialSnap = await getDoc(chatRef);

        if (!initialSnap.exists()) {
          // Don't silently create a new doc here — if the chat doesn't
          // exist, something upstream (newchat.tsx / new-group.tsx /
          // new-contact.tsx) failed to create it properly.
          setNotFound(true);
          setLoading(false);
          return;
        }

        unsubChat = onSnapshot(chatRef, (snap) => {
          const data = snap.data();
          if (!data) return;

          const isGroup = !!data.isGroup;
          const participants: string[] = data.participants || [];

          if (isGroup) {
            setHeader({
              name: data.groupName || 'Group',
              avatar: data.groupPhotoURL || DEFAULT_AVATAR,
              online: false,
              isGroup: true,
              memberCount: data.memberCount ?? participants.length,
            });
            setOtherUserId(null);
            // Group typing: show if ANY other participant is typing.
            const typingMap = data.typing || {};
            const someoneTyping = participants.some(
              (uid) => uid !== myUid && typingMap[uid]
            );
            setIsTyping(someoneTyping);
          } else {
            const otherUid = participants.find((uid) => uid !== myUid) || null;
            setOtherUserId(otherUid);
            if (data.typing && otherUid) {
              setIsTyping(!!data.typing[otherUid]);
            }
            // Prefer participantInfo cached on the chat doc as a fallback
            // while the live user-profile listener below spins up.
            const cached = otherUid ? data.participantInfo?.[otherUid] : null;
            if (cached && header.name === 'Loading...') {
              setHeader({
                name: cached.fullName || 'Unknown Contact',
                avatar: cached.photoURL || DEFAULT_AVATAR,
                online: cached.status === 'online',
                isGroup: false,
              });
            }
          }
        });

        // For 1:1 chats, also live-listen to the other user's own profile
        // doc so name/avatar/online-status update in real time even if the
        // cached participantInfo on the chat doc goes stale.
        const data = initialSnap.data();
        if (!data?.isGroup) {
          const participants: string[] = data?.participants || [];
          const otherUid = participants.find((uid) => uid !== myUid);
          if (otherUid) {
            const otherUserRef = doc(db, 'users', otherUid);
            unsubOtherUser = onSnapshot(otherUserRef, (uSnap) => {
              const uData = uSnap.data();
              if (uData) {
                setHeader({
                  name: uData.fullName || uData.displayName || 'Unknown Contact',
                  avatar: uData.photoURL || DEFAULT_AVATAR,
                  online: uData.status === 'online',
                  isGroup: false,
                });
              }
            });
          }
        }

        // Messages, ordered oldest -> newest.
        const messagesRef = collection(db, 'chats', chatId, 'messages');
        const messagesQuery = query(messagesRef, orderBy('createdAt', 'asc'));
        unsubMessages = onSnapshot(messagesQuery, (snap) => {
          const list: Message[] = snap.docs.map((d) => {
            const mData = d.data();
            const createdAt: Timestamp | null = mData.createdAt ?? null;
            return {
              id: d.id,
              type: mData.type || 'text',
              fromMe: mData.senderId === myUid,
              senderId: mData.senderId,
              text: mData.text,
              imageUri: mData.imageUri,
              audioUrl: mData.audioUrl,
              fileName: mData.fileName,
              durationLabel: mData.durationLabel,
              time: formatTime(createdAt),
              read: !!mData.read,
              createdAt,
            };
          });
          setMessages(list);
          setLoading(false);
          requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: false }));

          markIncomingAsRead(chatId, list, myUid);
        });
      } catch (err) {
        console.error('[Chat] Failed to initialize chat:', err);
        setLoading(false);
        Alert.alert('Error', 'Could not load this chat. Please check your connection.');
      }
    })();

    return () => {
      unsubMessages?.();
      unsubChat?.();
      unsubOtherUser?.();
      // Clear my typing flag when leaving the screen.
      updateDoc(doc(db, 'chats', chatId), { [`typing.${myUid}`]: false }).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.uid, chatId]);

  // ---------------------------------------------
  // Mark unread messages (sent by someone else) as read
  // ---------------------------------------------
  const markIncomingAsRead = async (cId: string, list: Message[], myUid: string) => {
    const unread = list.filter((m) => !m.fromMe && !m.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((m) => {
        batch.update(doc(db, 'chats', cId, 'messages', m.id), { read: true });
      });
      await batch.commit();

      // Reset my own unread counter on the chat doc too, if you're tracking
      // per-user unread counts there (new-group.tsx already writes this
      // shape: unreadCount: { [uid]: number }).
      await updateDoc(doc(db, 'chats', cId), {
        [`unreadCount.${myUid}`]: 0,
      }).catch(() => {});
    } catch (err) {
      console.log('[Chat] Failed to mark messages as read:', err);
    }
  };

  // ---------------------------------------------
  // Typing indicator — debounced update of my typing flag on the chat doc
  // ---------------------------------------------
  const handleDraftChange = (text: string) => {
    setDraft(text);
    if (!chatId || !currentUser) return;

    updateDoc(doc(db, 'chats', chatId), {
      [`typing.${currentUser.uid}`]: text.length > 0,
    }).catch(() => {});

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      updateDoc(doc(db, 'chats', chatId), {
        [`typing.${currentUser.uid}`]: false,
      }).catch(() => {});
    }, 3000);
  };

  // ---------------------------------------------
  // Push Notification Helper
  // ---------------------------------------------
  const notifyRecipient = async (messagePreview: string) => {
    if (!otherUserId || !chatId) return;
    try {
      const recipientDoc = await getDoc(doc(db, 'users', otherUserId));
      if (recipientDoc.exists()) {
        const pushToken = recipientDoc.data().pushToken;
        if (pushToken) {
          const senderName = currentUser?.displayName || 'ChatVpn User';
          sendPushNotification(pushToken, senderName, messagePreview, { chatId });
        }
      }
    } catch (err) {
      console.log('[Chat] Push notification send error:', err);
    }
  };

  // ---------------------------------------------
  // Send a text message
  // ---------------------------------------------
  const handleSend = async () => {
    if (!draft.trim() || !chatId || !currentUser) return;
    const text = draft.trim();
    setDraft('');

    try {
      const messagesRef = collection(db, 'chats', chatId, 'messages');
      await addDoc(messagesRef, {
        type: 'text',
        senderId: currentUser.uid,
        text,
        createdAt: serverTimestamp(),
        read: false,
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: text,
        lastMessageTime: serverTimestamp(),
        lastMessageSenderId: currentUser.uid,
        [`typing.${currentUser.uid}`]: false,
      });

      notifyRecipient(text);
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    } catch (err) {
      console.error('[Chat] Failed to send message:', err);
      Alert.alert('Error', 'Message failed to send. Please try again.');
      setDraft(text); // restore draft so the user doesn't lose it
    }
  };

  // ---------------------------------------------
  // Send a voice message
  // ---------------------------------------------
  const handleVoiceRecordComplete = async (audioUri: string, durationSeconds: number) => {
    setIsRecordingVoice(false);
    if (!chatId || !currentUser) return;

    try {
      const response = await fetch(audioUri);
      const blob = await response.blob();

      const filePath = `chat_audio/${chatId}/${Date.now()}_${currentUser.uid}.m4a`;
      const storageRef = ref(storage, filePath);
      await uploadBytes(storageRef, blob);
      const downloadUrl = await getDownloadURL(storageRef);

      const mins = Math.floor(durationSeconds / 60);
      const secs = durationSeconds % 60;
      const durationLabel = `${mins}:${secs.toString().padStart(2, '0')}`;

      const messagesRef = collection(db, 'chats', chatId, 'messages');
      await addDoc(messagesRef, {
        type: 'voice',
        senderId: currentUser.uid,
        audioUrl: downloadUrl,
        durationLabel,
        createdAt: serverTimestamp(),
        read: false,
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: '🎤 Voice message',
        lastMessageTime: serverTimestamp(),
        lastMessageSenderId: currentUser.uid,
        [`typing.${currentUser.uid}`]: false,
      });

      notifyRecipient('🎤 Sent you a voice message');
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    } catch (err) {
      console.error('[Chat] Failed to send voice recording:', err);
      Alert.alert('Error', 'Failed to upload voice message.');
    }
  };

  // ---------------------------------------------
  // Voice Audio Playback using expo-av
  // ---------------------------------------------
  const toggleVoicePlayback = async (item: Message) => {
    if (!Audio) {
      Alert.alert('Playback Unavailable', 'Audio playback is not supported in this preview environment.');
      return;
    }

    if (playingVoiceId === item.id) {
      if (soundRef.current) {
        await soundRef.current.pauseAsync().catch(() => {});
      }
      setPlayingVoiceId(null);
      return;
    }

    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }

      const audioUri = item.audioUrl || item.imageUri;
      if (!audioUri) {
        Alert.alert('Error', 'Audio file not found.');
        return;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true }
      );

      soundRef.current = sound;
      setPlayingVoiceId(item.id);

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingVoiceId(null);
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
        }
      });
    } catch (error) {
      console.error('[Chat] Failed to play voice audio:', error);
      Alert.alert('Error', 'Unable to play voice message.');
      setPlayingVoiceId(null);
    }
  };

  const handleBack = () => router.back();
  const handleCall = () => Alert.alert('Voice call', `Calling ${header.name}...`);
  const handleVideoCall = () => Alert.alert('Video call', `Starting video call with ${header.name}...`);
  const handleAttach = () =>
    Alert.alert(
      'Attach',
      'Open camera / file / gallery picker here.'
    );
  const handleEmoji = () => Alert.alert('Emoji picker', 'Open your emoji picker here.');
  const handleMicOrSend = () => {
    if (draft.trim()) {
      handleSend();
    } else {
      setIsRecordingVoice(true);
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
      <View
        style={[
          styles.bubbleWrap,
          item.fromMe ? styles.bubbleWrapRight : styles.bubbleWrapLeft,
        ]}
      >
        <View
          style={[
            styles.voiceBubble,
            item.fromMe && { backgroundColor: colors.bubbleSent },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.voicePlayButton,
              item.fromMe && { backgroundColor: 'rgba(255,255,255,0.2)' },
            ]}
            activeOpacity={0.8}
            onPress={() => toggleVoicePlayback(item)}
          >
            <MaterialIcons
              name={isPlaying ? 'pause' : 'play-arrow'}
              size={22}
              color={item.fromMe ? colors.white : colors.primary}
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
                    backgroundColor: item.fromMe
                      ? i < 4
                        ? '#ffffff'
                        : 'rgba(255,255,255,0.4)'
                      : i < 4
                      ? colors.waveActive
                      : colors.waveInactive,
                  },
                ]}
              />
            ))}
          </View>
          <Text
            style={[
              styles.voiceDuration,
              item.fromMe && { color: colors.white },
            ]}
          >
            {item.durationLabel || '0:00'}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (notFound) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered]}>
        <Text style={{ color: colors.onSurface, fontSize: 16, marginBottom: 12 }}>
          Chat not found.
        </Text>
        <TouchableOpacity
          onPress={handleBack}
          style={{
            backgroundColor: colors.primary,
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: colors.white, fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} hitSlop={10}>
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </TouchableOpacity>

        <View style={styles.headerAvatarWrap}>
          <Image source={{ uri: header.avatar }} style={styles.headerAvatar} />
          {header.online && !header.isGroup && <View style={styles.onlineDot} />}
        </View>

        <View style={styles.headerNameBlock}>
          <Text style={styles.headerName} numberOfLines={1}>
            {header.name}
          </Text>
          <Text style={styles.headerStatus}>
            {header.isGroup
              ? `${header.memberCount ?? ''} members`.trim()
              : header.online
              ? 'ONLINE'
              : 'OFFLINE'}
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
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                No messages yet. Say hi to {header.name.split(' ')[0]}!
              </Text>
            </View>
          }
          ListFooterComponent={
            isTyping ? (
              <View style={styles.typingRow}>
                <View style={styles.typingDots}>
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                </View>
                <Text style={styles.typingText}>
                  {header.isGroup ? 'Someone is' : `${header.name.split(' ')[0]} is`} typing...
                </Text>
              </View>
            ) : null
          }
        />

        {/* ---------------- Input bar ---------------- */}
        {isRecordingVoice ? (
          <View style={styles.inputBar}>
            <AudioRecorder
              onRecordingComplete={handleVoiceRecordComplete}
              onCancel={() => setIsRecordingVoice(false)}
            />
          </View>
        ) : (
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
                onChangeText={handleDraftChange}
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
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const WAVE_HEIGHTS = [10, 18, 26, 34, 20, 28, 16, 22, 12, 18];

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },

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

  messagesList: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, gap: 14, flexGrow: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyStateText: { color: colors.placeholder, fontSize: 14 },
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

  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, paddingLeft: 4 },
  typingDots: { flexDirection: 'row', gap: 3 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.placeholder },
  typingText: { fontSize: 13, fontStyle: 'italic', color: colors.onSurfaceVariant },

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