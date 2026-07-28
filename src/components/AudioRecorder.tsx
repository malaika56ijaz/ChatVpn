import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Audio } from '../utils/audioUtils';

interface AudioRecorderProps {
  onRecordingComplete: (audioUri: string, durationSeconds: number) => void;
  onCancel: () => void;
}

export default function AudioRecorder({
  onRecordingComplete,
  onCancel,
}: AudioRecorderProps) {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    startRecording();

    // Pulse animation for recording dot
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => {
      animation.stop();
      cleanupRecording();
    };
  }, []);

  const cleanupRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recording) {
      try {
        await recording.stopAndUnloadAsync();
      } catch (err) {
        // Ignore cleanup errors
      }
    }
  };

  const startRecording = async () => {
    try {
      if (!Audio) {
        Alert.alert(
          'Recording Unavailable',
          'Voice recording native module is not supported in this preview environment. Please test on a physical build or development client.'
        );
        onCancel();
        return;
      }

      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Microphone permission is needed to record voice messages.'
        );
        onCancel();
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setDurationSeconds(0);

      timerRef.current = setInterval(() => {
        setDurationSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('[AudioRecorder] Failed to start recording:', err);
      Alert.alert('Error', 'Failed to start microphone recording.');
      onCancel();
    }
  };

  const stopAndSendRecording = async () => {
    if (!recording) return;
    setIsUploading(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = recording.getURI();

      if (uri && durationSeconds > 0) {
        onRecordingComplete(uri, durationSeconds);
      } else {
        onCancel();
      }
    } catch (err) {
      console.error('[AudioRecorder] Error stopping recording:', err);
      Alert.alert('Error', 'Failed to save voice recording.');
      onCancel();
    } finally {
      setIsUploading(false);
    }
  };

  const cancelRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recording) {
      try {
        await recording.stopAndUnloadAsync();
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      } catch (err) {
        // Ignore
      }
    }
    onCancel();
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.cancelButton}
        onPress={cancelRecording}
        disabled={isUploading}
      >
        <MaterialIcons name="delete-outline" size={24} color="#ef4444" />
      </TouchableOpacity>

      <View style={styles.timerContainer}>
        <Animated.View
          style={[styles.recordingDot, { opacity: pulseAnim }]}
        />
        <Text style={styles.timerText}>{formatTimer(durationSeconds)}</Text>
      </View>

      <TouchableOpacity
        style={styles.sendButton}
        onPress={stopAndSendRecording}
        disabled={isUploading}
      >
        {isUploading ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <MaterialIcons name="send" size={20} color="#ffffff" />
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 95, 110, 0.2)',
  },
  cancelButton: {
    padding: 8,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ef4444',
    marginRight: 8,
  },
  timerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0b1c30',
    fontVariant: ['tabular-nums'],
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#005f6e',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
