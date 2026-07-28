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
  Platform,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { signOut, updateProfile } from 'firebase/auth';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { router } from 'expo-router';
import { updateSecurityScore } from '../../service/userService';
import * as ImagePicker from 'expo-image-picker';

const PRIMARY = '#005F6E';
const PRIMARY_DARK = '#004854';
const ACCENT = '#0B6B73';
const BG_COLOR = '#F8F9FF';
const CARD_BG = '#FFFFFF';
const TEXT_MAIN = '#0B1C30';
const TEXT_MUTED = '#6E797C';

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
          setProfileData(docSnap.data());
        } else {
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

  // ── Auto-update security score ──────────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) return;
    updateSecurityScore(user.uid).catch(() => {});
  }, [user?.uid]);

  // ── Navigation ──────────────────────────────────────────────────────────
  const handleEditProfile = () => router.push('/screens/editProfile');
  const handlePrivacySettings = () => router.push('/screens/privacyScreen');
  const handleAppSettings = () => router.push('/screens/appSetting');
  const handleHelpSupport = () => router.push('/screens/helpSupportScreen');

  // ── Photo Upload ────────────────────────────────────────────────────────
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
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Permission Denied', `Allow ${source} access in settings.`);
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.7,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.7,
            });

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
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateProfile(auth.currentUser!, { photoURL: '' });
            await updateDoc(doc(db, 'users', user.uid), { photoURL: null });
            setUser({ ...user, photoURL: null });
            await updateSecurityScore(user.uid);
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut(auth);
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  if (loadingProfile) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered]}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={{ marginTop: 12, color: TEXT_MUTED }}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  const displayName = profileData?.fullName || user?.displayName || 'User';
  const displayEmail = profileData?.email || user?.email || '';
  const displayAvatar =
    profileData?.photoURL ||
    user?.photoURL ||
    `https://ui-avatars.com/api/?background=005F6E&color=fff&name=${encodeURIComponent(
      displayName
    )}`;
  const displayPlan = profileData?.plan || 'CyberLock Shield Free';
  const displayPlanTag = profileData?.planTag || 'FREE PLAN';
  const displayBadge = profileData?.badge || 'FREE';
  const displayRenews = profileData?.renews || 'Upgrade to Pro';
  const displayScore = profileData?.securityScore || 75;
  const displayStatus = profileData?.status || 'online';
  const displayUsername = profileData?.username || '';
  const isPremium = displayBadge === 'PRO' || displayBadge === 'ENTERPRISE';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.topHeader}>
          <Text style={styles.headerTitle}>My Profile</Text>
        </View>

        {/* Avatar + Info */}
        <View style={styles.profileSection}>
          <View style={styles.avatarWrap}>
            {uploadingPhoto ? (
              <View style={[styles.avatar, styles.centered]}>
                <ActivityIndicator size="large" color={PRIMARY} />
              </View>
            ) : (
              <Image source={{ uri: displayAvatar }} style={styles.avatar} />
            )}
            <TouchableOpacity
              style={styles.editBadge}
              onPress={handleEditAvatar}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="camera" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          {displayUsername ? (
            <Text style={styles.username}>@{displayUsername}</Text>
          ) : null}
          <Text style={styles.email}>{displayEmail}</Text>
        </View>

        {/* Plan Card */}
        <View style={styles.card}>
          <View style={styles.planTopRow}>
            <View
              style={[
                styles.planPill,
                isPremium && { backgroundColor: '#EDE7FB' },
              ]}
            >
              <Text
                style={[
                  styles.planPillText,
                  isPremium && { color: '#7C5CE0' },
                ]}
              >
                {displayPlanTag}
              </Text>
            </View>
            <View
              style={[
                styles.proBadge,
                !isPremium && { backgroundColor: '#9CA3AF' },
              ]}
            >
              <Text style={styles.proBadgeText}>{displayBadge}</Text>
            </View>
          </View>

          <Text style={styles.planName}>{displayPlan}</Text>

          <View style={styles.planBottomRow}>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      displayStatus === 'online' ? '#22C55E' : '#9CA3AF',
                  },
                ]}
              />
              <Text style={styles.statusText}>
                {displayStatus === 'online' ? 'Active Protected' : 'Offline'}
              </Text>
            </View>
            <Text style={styles.renewsText}>{displayRenews}</Text>
          </View>
        </View>

        {/* Security Score Card */}
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.9}
          onPress={handlePrivacySettings}
        >
          <View style={styles.securityRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.securityTitle}>Security Score</Text>
              <Text style={styles.securitySubtitle}>
                {displayScore >= 90
                  ? 'Your VPN connection is highly encrypted.'
                  : displayScore >= 70
                  ? 'Good security protection active.'
                  : 'Enable more security features to boost score.'}
              </Text>
              <View style={styles.protectionRow}>
                <Ionicons name="shield-checkmark" size={16} color={PRIMARY} />
                <Text style={styles.protectionText}>
                  {displayScore >= 90
                    ? 'Excellent Protection'
                    : displayScore >= 70
                    ? 'Good Protection'
                    : 'Basic Protection'}
                </Text>
              </View>
            </View>
            <ScoreRing score={displayScore} />
          </View>
        </TouchableOpacity>

        {/* Settings List */}
        <View style={styles.listCard}>
          <Text style={styles.listHeader}>ACCOUNT SETTINGS</Text>
          <SettingsRow
            icon="person-outline"
            label="Edit Profile"
            onPress={handleEditProfile}
          />
          <SettingsRow
            icon="lock-closed-outline"
            label="Privacy Settings"
            onPress={handlePrivacySettings}
          />
          <SettingsRow
            icon="settings-outline"
            label="App Settings"
            onPress={handleAppSettings}
          />
          <SettingsRow
            icon="help-circle-outline"
            label="Help & Support"
            onPress={handleHelpSupport}
            isLast
          />
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.85}
        >
          <MaterialIcons name="logout" size={20} color="#fff" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────
function SettingsRow({ icon, label, onPress, isLast }: any) {
  return (
    <TouchableOpacity
      style={[styles.settingsRow, isLast && styles.noBorder]}
      onPress={onPress}
      activeOpacity={0.65}
    >
      <View style={styles.settingsIconWrap}>
        <Ionicons name={icon} size={18} color={PRIMARY_DARK} />
      </View>
      <Text style={styles.settingsLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#B0B5BD" />
    </TouchableOpacity>
  );
}

function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 90 ? PRIMARY : score >= 70 ? '#F59E0B' : '#EF4444';
  return (
    <View style={[styles.ringOuter, { borderColor: color }]}>
      <Text style={[styles.ringScore, { color }]}>{score}</Text>
      <Text style={styles.ringMax}>/ 100</Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG_COLOR },
  centered: { justifyContent: 'center', alignItems: 'center' },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 12 : 4,
    paddingBottom: 110,
  },

  topHeader: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: PRIMARY,
    letterSpacing: -0.3,
  },

  profileSection: { alignItems: 'center', marginTop: 8, marginBottom: 20 },
  avatarWrap: { position: 'relative', width: 120, height: 120, marginBottom: 14 },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: PRIMARY,
    backgroundColor: '#EEF2F2',
  },
  editBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PRIMARY_DARK,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: BG_COLOR,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  name: { fontSize: 22, fontWeight: '700', color: TEXT_MAIN },
  username: { fontSize: 14, color: PRIMARY, marginTop: 2, fontWeight: '600' },
  email: { fontSize: 14, color: TEXT_MUTED, marginTop: 4 },

  card: {
    backgroundColor: CARD_BG,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#0b1c30',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0, 95, 110, 0.08)',
  },
  planTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planPill: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  planPillText: {
    color: '#6B7280',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  proBadge: {
    backgroundColor: PRIMARY_DARK,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  proBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  planName: { fontSize: 20, fontWeight: '700', color: TEXT_MAIN, marginTop: 10 },
  planBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 14, color: '#374151', fontWeight: '500' },
  renewsText: { fontSize: 13, color: '#9CA3AF' },

  securityRow: { flexDirection: 'row', alignItems: 'center' },
  securityTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_MAIN,
    marginBottom: 6,
  },
  securitySubtitle: {
    fontSize: 13,
    color: TEXT_MUTED,
    marginBottom: 10,
    lineHeight: 18,
  },
  protectionRow: { flexDirection: 'row', alignItems: 'center' },
  protectionText: {
    fontSize: 13,
    fontWeight: '600',
    color: PRIMARY_DARK,
    marginLeft: 6,
  },

  ringOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFBFD',
  },
  ringScore: { fontSize: 22, fontWeight: '800' },
  ringMax: { fontSize: 11, color: '#9CA3AF', marginTop: -2 },

  listCard: {
    backgroundColor: CARD_BG,
    borderRadius: 18,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#0b1c30',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0, 95, 110, 0.08)',
  },
  listHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_MUTED,
    letterSpacing: 0.6,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 10,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
  },
  noBorder: { borderBottomWidth: 0 },
  settingsIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EBF4F5',
    alignItems: 'center',
    justify: 'center',
    marginRight: 14,
  },
  settingsLabel: { flex: 1, fontSize: 15, color: TEXT_MAIN, fontWeight: '600' },

  logoutButton: {
    backgroundColor: '#EF4444',
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    justify: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  logoutText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});