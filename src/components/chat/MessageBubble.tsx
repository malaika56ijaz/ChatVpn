import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { chatStyles as styles, colors, WAVE_HEIGHTS } from './chatTheme';
import type { Message } from '../../hooks/useChatThread';

type Props = {
  item: Message;
  isPlaying: boolean;
  onTogglePlay: (item: Message) => void;
  /** Pass in group chats to show "Sender Name" above received bubbles. Omit for 1:1 chats. */
  senderName?: string;
};

export default function MessageBubble({ item, isPlaying, onTogglePlay, senderName }: Props) {
  if (item.type === 'text') {
    return (
      <View
        style={[styles.bubbleWrap, item.fromMe ? styles.bubbleWrapRight : styles.bubbleWrapLeft]}
      >
        <View style={[styles.bubble, item.fromMe ? styles.bubbleSent : styles.bubbleReceived]}>
          {!item.fromMe && senderName && (
            <Text style={styles.bubbleSenderName}>{senderName}</Text>
          )}
          {!item.fromMe && (
            <MaterialIcons
              name="shield"
              size={16}
              color={colors.primary}
              style={styles.bubbleShieldIcon}
            />
          )}
          <Text style={[styles.bubbleText, item.fromMe && styles.bubbleTextSent]}>{item.text}</Text>
          <View style={styles.bubbleMetaRow}>
            <Text style={[styles.bubbleTime, item.fromMe && styles.bubbleTimeSent]}>{item.time}</Text>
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
      <View style={[styles.bubbleWrap, item.fromMe ? styles.bubbleWrapRight : styles.bubbleWrapLeft]}>
        <View style={styles.imageBubble}>
          {!item.fromMe && senderName && (
            <Text style={[styles.bubbleSenderName, { marginLeft: 12, marginTop: 8 }]}>
              {senderName}
            </Text>
          )}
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
  return (
    <View style={[styles.bubbleWrap, item.fromMe ? styles.bubbleWrapRight : styles.bubbleWrapLeft]}>
      <View style={[styles.voiceBubble, item.fromMe && { backgroundColor: colors.bubbleSent }]}>
        <TouchableOpacity
          style={[styles.voicePlayButton, item.fromMe && { backgroundColor: 'rgba(255,255,255,0.2)' }]}
          activeOpacity={0.8}
          onPress={() => onTogglePlay(item)}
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
        <Text style={[styles.voiceDuration, item.fromMe && { color: colors.white }]}>
          {item.durationLabel || '0:00'}
        </Text>
      </View>
    </View>
  );
}
