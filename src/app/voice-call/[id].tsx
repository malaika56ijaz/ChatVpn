import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Animated,
  Easing,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

const COLORS = {
  bg: "#0b1c30",
  primary: "#005f6e",
  primaryLight: "#007a8c",
  white: "#ffffff",
  red: "#e53935",
  surface: "rgba(255,255,255,0.10)",
  surfaceActive: "rgba(255,255,255,0.22)",
  textMuted: "rgba(255,255,255,0.55)",
  online: "#22c55e",
};

function useCallTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function ActionButton({ icon, label, active, onPress }: {
  icon: React.ComponentProps<typeof MaterialIcons>["name"];
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.actionBtn} activeOpacity={0.8} onPress={onPress}>
      <View style={[styles.actionBtnCircle, active && styles.actionBtnCircleActive]}>
        <MaterialIcons name={icon} size={26} color={active ? COLORS.primaryLight : COLORS.white} />
      </View>
      <Text style={styles.actionBtnLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function VoiceCallScreen() {
  const { calleeName, calleePhoto } = useLocalSearchParams<{
    id: string;
    calleeName?: string;
    calleePhoto?: string;
  }>();

  const timer = useCallTimer();
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [onHold, setOnHold] = useState(false);

  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.14,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const handleEndCall = () => router.back();

  const name = calleeName || "Unknown";
  const avatarUri =
    calleePhoto && calleePhoto.startsWith("http")
      ? calleePhoto
      : `https://ui-avatars.com/api/?background=007a8c&color=fff&name=${encodeURIComponent(name)}`;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      {/* VPN Badge */}
      <View style={styles.topBar}>
        <View style={styles.vpnBadge}>
          <MaterialIcons name="shield" size={14} color={COLORS.primaryLight} />
          <Text style={styles.vpnText}>VPN PROTECTED  ·  E2E ENCRYPTED</Text>
        </View>
      </View>

      {/* Avatar + name */}
      <View style={styles.avatarSection}>
        <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }] }]} />
        <View style={styles.avatarRing}>
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
        </View>
        <Text style={styles.calleeName}>{name}</Text>
        <View style={styles.qualityRow}>
          <View style={styles.qualityDot} />
          <Text style={styles.qualityText}>HD · Excellent</Text>
          <Text style={styles.timerText}>{timer}</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <ActionButton icon={muted ? "mic-off" : "mic"} label={muted ? "Unmute" : "Mute"} active={muted} onPress={() => setMuted((m) => !m)} />
        <ActionButton icon={speaker ? "volume-up" : "volume-off"} label={speaker ? "Speaker" : "Earpiece"} active={speaker} onPress={() => setSpeaker((s) => !s)} />
        <ActionButton icon="pause" label={onHold ? "Resume" : "Hold"} active={onHold} onPress={() => setOnHold((h) => !h)} />
        <ActionButton icon="dialpad" label="Keypad" active={false} onPress={() => {}} />
      </View>

      {/* End Call */}
      <View style={styles.endCallRow}>
        <TouchableOpacity style={styles.endCallBtn} activeOpacity={0.85} onPress={handleEndCall}>
          <MaterialIcons name="call-end" size={30} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.endCallLabel}>End Call</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: "center" },

  topBar: { width: "100%", alignItems: "center", paddingTop: 16, paddingBottom: 8 },
  vpnBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(0,122,140,0.15)",
    borderWidth: 1, borderColor: "rgba(0,122,140,0.3)",
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
  },
  vpnText: { fontSize: 11, fontWeight: "700", color: COLORS.primaryLight, letterSpacing: 0.6 },

  avatarSection: { flex: 1, alignItems: "center", justifyContent: "center" },
  pulseRing: {
    position: "absolute",
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: "rgba(0,122,140,0.12)",
  },
  avatarRing: {
    width: 160, height: 160, borderRadius: 80,
    borderWidth: 3, borderColor: COLORS.primaryLight,
    overflow: "hidden",
    shadowColor: COLORS.primaryLight,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4, shadowRadius: 20, elevation: 12,
    marginBottom: 24,
  },
  avatar: { width: "100%", height: "100%" },
  calleeName: {
    fontSize: 30, fontWeight: "800", color: COLORS.white,
    letterSpacing: -0.5, marginBottom: 10,
  },
  qualityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  qualityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.online },
  qualityText: { fontSize: 14, fontWeight: "600", color: COLORS.primaryLight },
  timerText: { fontSize: 14, fontWeight: "400", color: COLORS.textMuted },

  actionsRow: {
    flexDirection: "row", justifyContent: "space-evenly",
    width: "100%", paddingHorizontal: 20, paddingBottom: 32,
  },
  actionBtn: { alignItems: "center", gap: 8 },
  actionBtnCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.surface,
    alignItems: "center", justifyContent: "center",
  },
  actionBtnCircleActive: { backgroundColor: COLORS.surfaceActive },
  actionBtnLabel: { fontSize: 11, fontWeight: "600", color: COLORS.textMuted, letterSpacing: 0.3 },

  endCallRow: { alignItems: "center", gap: 8, marginBottom: 48 },
  endCallBtn: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.red,
    alignItems: "center", justifyContent: "center",
    shadowColor: COLORS.red,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45, shadowRadius: 16, elevation: 10,
  },
  endCallLabel: { fontSize: 12, fontWeight: "600", color: COLORS.textMuted, letterSpacing: 0.4 },
});