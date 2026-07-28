import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  FlatList,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../config/firebase';

import { useChatThread, Message } from '../../../hooks/useChatThread';
import { chatStyles as styles, colors } from '../../../components/chat/chatTheme';
import MessageBubble from '../../../components/chat/MessageBubble';
import AudioRecorder from '../../../components/AudioRecorder';

export default function GroupChatThreadScreen() {
  const { id: chatId } = useLocalSearchParams<{ id: string }>();

  const {
    header,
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
    handleVoiceRecordComplete,
    toggleVoicePlayback,
    handleBack,
    handleAttach,
    handleEmoji,
    handleMicOrSend,
  } = useChatThread(chatId);

  // Map of uid -> display name, so message bubbles can show "Sender Name"
  // above each received message (WhatsApp-style group behavior).
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});

  // Safety net: if this turns out to be a 1:1 chat, bounce to the regular screen.
  useEffect(() => {
    if (!loading && !header.isGroup && chatId) {
      router.replace(`/chat/${chatId}`);
    }
  }, [loading, header.isGroup, chatId]);

  // Fetch display names for all participants once we know who they are.
  useEffect(() => {
    if (!header.participants || header.participants.length === 0) return;
    (async () => {
      const entries = await Promise.all(
        header.participants!.map(async (uid) => {
          try {
            const snap = await getDoc(doc(db, 'users', uid));
            const data = snap.data();
            return [uid, data?.fullName || data?.displayName || 'Member'] as const;
          } catch {
            return [uid, 'Member'] as const;
          }
        })
      );
      setMemberNames(Object.fromEntries(entries));
    })();
  }, [header.participants]);

  const handleGroupCall = () =>
    Alert.alert(
      'Group call',
      'Conference calling is not yet supported — this will start a group voice call in a future update.'
    );

  const handleGroupVideoCall = () =>
    Alert.alert(
      'Group video call',
      'Conference video calling is not yet supported — this will start a group video call in a future update.'
    );

  const handleGroupInfo = () =>
    Alert.alert(
      header.name,
      `${header.memberCount ?? header.participants?.length ?? 0} members`
    );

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
          Group not found.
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

  if (!header.isGroup) {
    // Redirecting — render nothing to avoid a flash of the wrong layout.
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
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

        <TouchableOpacity onPress={handleGroupInfo} style={styles.headerAvatarWrap}>
          <Image source={{ uri: header.avatar }} style={styles.headerAvatar} />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleGroupInfo} style={styles.headerNameBlock}>
          <Text style={styles.headerName} numberOfLines={1}>
            {header.name}
          </Text>
          <Text style={styles.headerStatus}>
            {`${header.memberCount ?? header.participants?.length ?? 0} members`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleGroupCall} hitSlop={10} style={styles.headerIconBtn}>
          <MaterialIcons name="call" size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleGroupVideoCall} hitSlop={10} style={styles.headerIconBtn}>
          <MaterialIcons name="videocam" size={24} color={colors.onSurface} />
        </TouchableOpacity>
      </View>

      {/* Group info bar */}
      <TouchableOpacity style={styles.groupInfoBar} onPress={handleGroupInfo} activeOpacity={0.7}>
        <Text style={styles.groupInfoText}>
          <MaterialIcons name="group" size={13} /> Tap for group info & members
        </Text>
        <MaterialIcons name="chevron-right" size={16} color={colors.onSurfaceVariant} />
      </TouchableOpacity>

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
          <Text style={[styles.chipText, { color: colors.vpnChipText }]}>VPN PROTECTED</Text>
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
          renderItem={({ item }: { item: Message }) => (
            <MessageBubble
              item={item}
              isPlaying={playingVoiceId === item.id}
              onTogglePlay={toggleVoicePlayback}
              senderName={!item.fromMe ? memberNames[item.senderId] : undefined}
            />
          )}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No messages yet. Say hi to the group!</Text>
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
                <Text style={styles.typingText}>Someone is typing...</Text>
              </View>
            ) : null
          }
        />

        {/* Input bar */}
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
                placeholder="Message the group..."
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
              <MaterialIcons name={draft.trim() ? 'send' : 'mic'} size={22} color={colors.white} />
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}