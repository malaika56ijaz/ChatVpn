import React, { useEffect } from 'react';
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
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import { useChatThread, Message } from '../../hooks/useChatThread';
import { chatStyles as styles, colors } from '../../components/chat/chatTheme';
import MessageBubble from '../../components/chat/MessageBubble';
import AudioRecorder from '../../components/AudioRecorder';

export default function ChatThreadScreen() {
  // `id` is the chat document's own Firestore id in the `chats` collection.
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
    handleCall,
    handleVideoCall,
    handleAttach,
    handleEmoji,
    handleMicOrSend,
  } = useChatThread(chatId);

  // Safety net: if this turns out to be a group chat (e.g. opened via an
  // old link), bounce to the dedicated group screen instead of rendering
  // the 1:1 layout for it.
  useEffect(() => {
    if (!loading && header.isGroup && chatId) {
      router.replace(`/chat/group/${chatId}`);
    }
  }, [loading, header.isGroup, chatId]);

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

  if (header.isGroup) {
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

        <View style={styles.headerAvatarWrap}>
          <Image source={{ uri: header.avatar }} style={styles.headerAvatar} />
          {header.online && <View style={styles.onlineDot} />}
        </View>

        <View style={styles.headerNameBlock}>
          <Text style={styles.headerName} numberOfLines={1}>
            {header.name}
          </Text>
          <Text style={styles.headerStatus}>{header.online ? 'ONLINE' : 'OFFLINE'}</Text>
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
            />
          )}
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
                <Text style={styles.typingText}>{header.name.split(' ')[0]} is typing...</Text>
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
              <MaterialIcons name={draft.trim() ? 'send' : 'mic'} size={22} color={colors.white} />
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}