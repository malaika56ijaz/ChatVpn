import { useState, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { FlatList } from 'react-native';
import { router } from 'expo-router';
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
import { Audio } from '../utils/audioUtils';

import { db, auth, storage } from '../config/firebase';
import { sendPushNotification } from '../service/pushNotificationService';

// ---------------------------------------------
// Types
// ---------------------------------------------
export type Message = {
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

export type HeaderInfo = {
  name: string;
  avatar: string;
  online: boolean;
  isGroup: boolean;
  memberCount?: number;
  participants?: string[];
};

export const DEFAULT_AVATAR = 'https://i.pravatar.cc/150?img=1';

function formatTime(ts: Timestamp | null | undefined) {
  if (!ts) return '';
  return ts.toDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/**
 * All Firestore + messaging logic for a chat thread, shared between the
 * 1:1 screen (chat/[id].tsx) and the group screen (chat/group/[id].tsx).
 * The chat document's `isGroup` flag drives header/typing behavior
 * internally — callers don't need to pass a mode in.
 */
export function useChatThread(chatId: string | undefined) {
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

  // Guard: must be logged in and have a valid chat id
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

  // Subscribe to the chat doc, other user's profile, and messages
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
              participants,
            });
            setOtherUserId(null);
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
            const cached = otherUid ? data.participantInfo?.[otherUid] : null;
            if (cached) {
              setHeader((prev) =>
                prev.name === 'Loading...'
                  ? {
                      name: cached.fullName || 'Unknown Contact',
                      avatar: cached.photoURL || DEFAULT_AVATAR,
                      online: cached.status === 'online',
                      isGroup: false,
                    }
                  : prev
              );
            }
          }
        });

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
      updateDoc(doc(db, 'chats', chatId), { [`typing.${myUid}`]: false }).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.uid, chatId]);

  const markIncomingAsRead = async (cId: string, list: Message[], myUid: string) => {
    const unread = list.filter((m) => !m.fromMe && !m.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((m) => {
        batch.update(doc(db, 'chats', cId, 'messages', m.id), { read: true });
      });
      await batch.commit();

      await updateDoc(doc(db, 'chats', cId), {
        [`unreadCount.${myUid}`]: 0,
      }).catch(() => {});
    } catch (err) {
      console.log('[Chat] Failed to mark messages as read:', err);
    }
  };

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

  // For 1:1 chats: push to the other user. For groups: push to every
  // other participant. Both read from the same `header` state.
  const notifyRecipients = async (messagePreview: string) => {
    if (!chatId || !currentUser) return;
    try {
      const senderName = currentUser?.displayName || 'ChatVpn User';

      if (header.isGroup) {
        const targets = (header.participants || []).filter((uid) => uid !== currentUser.uid);
        await Promise.all(
          targets.map(async (uid) => {
            const recipientDoc = await getDoc(doc(db, 'users', uid));
            const pushToken = recipientDoc.exists() ? recipientDoc.data().pushToken : null;
            if (pushToken) {
              sendPushNotification(
                pushToken,
                `${senderName} (${header.name})`,
                messagePreview,
                { chatId }
              );
            }
          })
        );
      } else if (otherUserId) {
        const recipientDoc = await getDoc(doc(db, 'users', otherUserId));
        if (recipientDoc.exists()) {
          const pushToken = recipientDoc.data().pushToken;
          if (pushToken) {
            sendPushNotification(pushToken, senderName, messagePreview, { chatId });
          }
        }
      }
    } catch (err) {
      console.log('[Chat] Push notification send error:', err);
    }
  };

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

      notifyRecipients(text);
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    } catch (err) {
      console.error('[Chat] Failed to send message:', err);
      Alert.alert('Error', 'Message failed to send. Please try again.');
      setDraft(text);
    }
  };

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

      notifyRecipients('🎤 Sent you a voice message');
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    } catch (err) {
      console.error('[Chat] Failed to send voice recording:', err);
      Alert.alert('Error', 'Failed to upload voice message.');
    }
  };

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

  const handleCall = () =>
    router.push({
      pathname: '/voice-call/[id]',
      params: { id: chatId, calleeName: header.name, calleePhoto: header.avatar },
    });

  const handleVideoCall = () =>
    router.push({
      pathname: '/video-call/[id]',
      params: { id: chatId, calleeName: header.name, calleePhoto: header.avatar },
    });

  const handleAttach = () =>
    Alert.alert('Attach', 'Open camera / file / gallery picker here.');

  const handleEmoji = () => Alert.alert('Emoji picker', 'Open your emoji picker here.');

  const handleMicOrSend = () => {
    if (draft.trim()) {
      handleSend();
    } else {
      setIsRecordingVoice(true);
    }
  };

  return {
    currentUser,
    header,
    otherUserId,
    messages,
    draft,
    isTyping,
    playingVoiceId,
    isRecordingVoice,
    setIsRecordingVoice,
    loading,
    notFound,
    listRef,
    handleDraftChange,
    handleSend,
    handleVoiceRecordComplete,
    toggleVoicePlayback,
    handleBack,
    handleCall,
    handleVideoCall,
    handleAttach,
    handleEmoji,
    handleMicOrSend,
  };
}
