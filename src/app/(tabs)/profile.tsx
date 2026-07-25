import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { signOut, updateProfile } from "firebase/auth";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "@/config/firebase";
import { useAuth } from "@/context/AuthContext";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { router } from "expo-router";
import { updateUserStatus, updateSecurityScore } from "../../service/userService";
import * as ImagePicker from 'expo-image-picker';




const ACCENT = '#0F6E6E';
const ACCENT_DARK = '#0B5757';

export default function ProfileScreen() {
  const { user, setUser } = useAuth();
  const [profileData, setProfileData] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // ── Real-time Firestore listener ────────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) {
      setLoadingProfile(false);
      return;
    }

    setLoadingProfile(true);

    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setProfileData(data);
        } else {
          // Fallback to Auth data if Firestore doc missing
          setProfileData({
            fullName: user.displayName || 'User',
            email: user.email || '',
            photoURL: user.photoURL || null,
            status: 'online',
          });
        }
        setLoadingProfile(false);
      },
      (error) => {
        console.error('[ProfileScreen] Firestore error:', error);
        setLoadingProfile(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Auto-update security score on mount ────────────────────────────────
  useEffect(() => {
    if (!user?.uid) return;
    updateSecurityScore(user.uid).catch(() => {});
  }, [user?.uid]);

  // ==================== NAVIGATION ====================
  const handleEditProfile = () => router.push('/screens/editProfile');
  const handlePrivacySettings = () => router.push('/screens/privacyScreen');
  const handleAppSettings = () => router.push('/screens/appSetting');
  const handleHelpSupport = () => router.push('/screens/helpSupportScreen');

  // ==================== PHOTO UPLOAD ====================
  const handleEditAvatar = () => {
    Alert.alert('Update Profile Photo', 'Choose an option', [
      { text: '📷 Take Photo', onPress: () => pickImage('camera') },
      { text: '🖼️ Choose from Gallery', onPress: () => pickImage('gallery') },
      { text: '🗑️ Remove Photo', style: 'destructive', onPress: removePhoto },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const pickImage = async (source: 'camera' | 'gallery') => {
    try {
      const permission = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Permission Denied', `Allow ${source} access in settings.`);
        return;
      }

      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7 });

      if (result.canceled || !result.assets?.[0]) return;
      await uploadProfilePhoto(result.assets[0].uri);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to pick image.');
    }
  };

  const uploadProfilePhoto = async (imageUri: string) => {
    if (!user?.uid) return;
    try {
      setUploadingPhoto(true);
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const filename = `avatars/${user.uid}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);

      await updateProfile(auth.currentUser!, { photoURL: downloadURL });
      await updateDoc(doc(db, 'users', user.uid), { photoURL: downloadURL });
      setUser({ ...user, photoURL: downloadURL });

      // Recalculate score since photoURL changed
      await updateSecurityScore(user.uid);
      Alert.alert('Success', 'Profile photo updated!');
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removePhoto = async () => {
    if (!user?.uid) return;
    Alert.alert('Remove Photo?', '', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try {
            await updateProfile(auth.currentUser!, { photoURL: '' });
            await updateDoc(doc(db, 'users', user.uid), { photoURL: null });
            setUser({ ...user, photoURL: null });
            await updateSecurityScore(user.uid);
          } catch (e: any) { Alert.alert('Error', e.message); }
        },
      },
    ]);
  };

  // ==================== LOGOUT ====================
  const handleLogout = async () => {
  await signOut(auth);
  // no need to manually navigate — AuthContext's onAuthStateChanged
  // fires user=null, and this _layout.tsx effect auto-redirects to login
};

  // ==================== RENDER ====================
  if (loadingProfile) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={{ marginTop: 12, color: '#888' }}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  // Safe fallbacks for ALL fields
  const displayName = profileData?.fullName || user?.displayName || 'User';
  const displayEmail = profileData?.email || user?.email || '';
  const displayAvatar = profileData?.photoURL || user?.photoURL || `https://ui-avatars.com/api/?background=${ACCENT.replace('#', '')}&color=fff&name=${encodeURIComponent(displayName)}`;
  const displayPlan = profileData?.plan || 'CyberLock Free';
  const displayPlanTag = profileData?.planTag || 'FREE PLAN';
  const displayBadge = profileData?.badge || 'FREE';
  const displayRenews = profileData?.renews || 'Upgrade to Pro';
  const displayScore = profileData?.securityScore || 50;
  const displayStatus = profileData?.status || 'offline';
  const displayUsername = profileData?.username || '';
  const isPremium = displayBadge === 'PRO' || displayBadge === 'ENTERPRISE';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Avatar + Name */}
        <View style={styles.profileSection}>
          <View style={styles.avatarWrap}>
            {uploadingPhoto ? (
              <View style={[styles.avatar, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#EEF2F2' }]}>
                <ActivityIndicator size="large" color={ACCENT} />
              </View>
            ) : (
              <Image source={{ uri: displayAvatar }} style={styles.avatar} />
            )}
            <TouchableOpacity style={styles.editBadge} onPress={handleEditAvatar} activeOpacity={0.8}>
              <Ionicons name="camera" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          {displayUsername ? <Text style={styles.username}>@{displayUsername}</Text> : null}
          <Text style={styles.email}>{displayEmail}</Text>
        </View>

        {/* Plan Card */}
        <View style={styles.card}>
          <View style={styles.planTopRow}>
            <View style={[styles.planPill, isPremium && { backgroundColor: '#EDE7FB' }]}>
              <Text style={[styles.planPillText, isPremium && { color: '#7C5CE0' }]}>{displayPlanTag}</Text>
            </View>
            <View style={[styles.proBadge, !isPremium && { backgroundColor: '#9CA3AF' }]}>
              <Text style={styles.proBadgeText}>{displayBadge}</Text>
            </View>
          </View>
          <Text style={styles.planName}>{displayPlan}</Text>
          <View style={styles.planBottomRow}>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: displayStatus === 'online' ? '#22C55E' : '#9CA3AF' }]} />
              <Text style={styles.statusText}>{displayStatus === 'online' ? 'Active' : 'Offline'}</Text>
            </View>
            <Text style={styles.renewsText}>{displayRenews}</Text>
          </View>
        </View>

        {/* Security Score Card */}
        <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={handlePrivacySettings}>
          <View style={styles.securityRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.securityTitle}>Security Score</Text>
              <Text style={styles.securitySubtitle}>
                {displayScore >= 90 ? 'Your connection is highly encrypted.' :
                 displayScore >= 70 ? 'Good security, but can be improved.' :
                 'Enable more security features.'}
              </Text>
              <View style={styles.protectionRow}>
                <Ionicons name="shield-checkmark" size={16} color={ACCENT} />
                <Text style={styles.protectionText}>
                  {displayScore >= 90 ? 'Excellent Protection' : displayScore >= 70 ? 'Good Protection' : 'Basic Protection'}
                </Text>
              </View>
            </View>
            <ScoreRing score={displayScore} />
          </View>
        </TouchableOpacity>

        {/* Settings List */}
        <View style={styles.listCard}>
          <Text style={styles.listHeader}>ACCOUNT SETTINGS</Text>
          <SettingsRow icon="person-outline" label="Edit Profile" onPress={handleEditProfile} />
          <Divider />
          <SettingsRow icon="lock-closed-outline" label="Privacy Settings" onPress={handlePrivacySettings} />
          <Divider />
          <SettingsRow icon="settings-outline" label="App Settings" onPress={handleAppSettings} />
          <Divider />
          <SettingsRow icon="help-circle-outline" label="Help & Support" onPress={handleHelpSupport} isLast />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <MaterialIcons name="logout" size={22} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// Sub-components
function SettingsRow({ icon, label, onPress, isLast }: any) {
  return (
    <TouchableOpacity style={[styles.settingsRow, isLast && { borderBottomWidth: 0 }]} onPress={onPress} activeOpacity={0.6}>
      <View style={styles.settingsIconWrap}>
        <Ionicons name={icon} size={18} color={ACCENT_DARK} />
      </View>
      <Text style={styles.settingsLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#B0B5BD" />
    </TouchableOpacity>
  );
}

function Divider() { return <View style={styles.rowDivider} />; }

function ScoreRing({ score }: { score: number }) {
  const color = score >= 90 ? ACCENT_DARK : score >= 70 ? '#F59E0B' : '#EF4444';
  return (
    <View style={[styles.ringOuter, { borderColor: color }]}>
      <View style={styles.ringInner}>
        <Text style={[styles.ringScore, { color }]}>{score}</Text>
        <Text style={styles.ringMax}>/ 100</Text>
      </View>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F5F7FA' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  profileSection: { alignItems: 'center', marginTop: 10, marginBottom: 20 },
  avatarWrap: { width: 130, height: 130, marginBottom: 14 },
  avatar: { width: 130, height: 130, borderRadius: 65, borderWidth: 3, borderColor: ACCENT, backgroundColor: '#EEF2F2' },
  editBadge: {
    position: 'absolute', bottom: 4, right: 4, width: 36, height: 36, borderRadius: 18,
    backgroundColor: ACCENT_DARK, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#F5F7FA',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3,
  },
  name: { fontSize: 24, fontWeight: '700', color: '#1A1D24' },
  username: { fontSize: 14, color: ACCENT, marginTop: 2, fontWeight: '600' },
  email: { fontSize: 14, color: '#6B7280', marginTop: 4 },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 1,
  },
  planTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planPill: { backgroundColor: '#E5E7EB', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  planPillText: { color: '#6B7280', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  proBadge: { backgroundColor: ACCENT_DARK, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  proBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  planName: { fontSize: 20, fontWeight: '700', color: '#1A1D24', marginTop: 10 },
  planBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 14, color: '#374151' },
  renewsText: { fontSize: 13, color: '#9CA3AF' },

  securityRow: { flexDirection: 'row', alignItems: 'center' },
  securityTitle: { fontSize: 18, fontWeight: '700', color: '#1A1D24', marginBottom: 6 },
  securitySubtitle: { fontSize: 13, color: '#6B7280', marginBottom: 10, lineHeight: 18 },
  protectionRow: { flexDirection: 'row', alignItems: 'center' },
  protectionText: { fontSize: 13, fontWeight: '600', color: ACCENT_DARK, marginLeft: 6 },

  ringOuter: { width: 90, height: 90, borderRadius: 45, borderWidth: 6, borderRightColor: '#D9E2E2', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '20deg' }] },
  ringInner: { alignItems: 'center', transform: [{ rotate: '-20deg' }] },
  ringScore: { fontSize: 24, fontWeight: '700' },
  ringMax: { fontSize: 12, color: '#9CA3AF' },

  listCard: { backgroundColor: '#FFFFFF', borderRadius: 18, marginBottom: 16, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.03, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 1 },
  listHeader: { fontSize: 11, fontWeight: '700', color: '#9CA3AF', letterSpacing: 0.6, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 10 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F0F1F3' },
  settingsIconWrap: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#EEF2F2', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  settingsLabel: { flex: 1, fontSize: 15, color: '#1A1D24', fontWeight: '500' },
  rowDivider: { height: 0 },

  logoutButton: { backgroundColor: "#E53935", height: 54, borderRadius: 14, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10, marginTop: 25 },
  logoutText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});