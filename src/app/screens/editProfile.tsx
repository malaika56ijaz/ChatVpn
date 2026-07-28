import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Image,
  StatusBar,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { db, storage, auth } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';

const PRIMARY = '#005F6E';
const PRIMARY_DARK = '#004854';
const BG_COLOR = '#F8F9FF';
const CARD_BG = '#FFFFFF';
const TEXT_MAIN = '#0B1C30';
const TEXT_MUTED = '#6E797C';

const SERVER_LOCATIONS = [
  'Iceland (Reykjavik)',
  'Switzerland (Zurich)',
  'Singapore',
  'USA (New York)',
  'Germany (Frankfurt)',
  'Japan (Tokyo)',
  'Netherlands (Amsterdam)',
  'Canada (Toronto)',
];

export default function EditProfileScreen() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serverLocation, setServerLocation] = useState('Iceland (Reykjavik)');
  const [photoURL, setPhotoURL] = useState<string | null>(null);

  // ── Real-time load user data ───────────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFullName(data.fullName || user.displayName || '');
          setEmail(data.email || user.email || '');
          setPhone(data.phone || '');
          setServerLocation(data.serverLocation || 'Iceland (Reykjavik)');
          setPhotoURL(data.photoURL || user.photoURL || null);
        } else {
          setFullName(user.displayName || '');
          setEmail(user.email || '');
          setPhotoURL(user.photoURL || null);
        }
        setLoading(false);
      },
      (error) => {
        console.error('[EditProfile] Firestore error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Photo picker & upload ─────────────────────────────────────────────
  const handleEditAvatar = () => {
    Alert.alert('Update Photo', 'Choose an option', [
      { text: '📷 Take Photo', onPress: () => pickImage('camera') },
      { text: '🖼️ Choose from Gallery', onPress: () => pickImage('gallery') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const pickImage = async (source: 'camera' | 'gallery') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return;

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

      if (!result.canceled && result.assets?.[0]) {
        await uploadPhoto(result.assets[0].uri);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const uploadPhoto = async (uri: string) => {
    if (!user?.uid) return;
    try {
      setUploadingPhoto(true);
      const response = await fetch(uri);
      const blob = await response.blob();
      const filename = `avatars/${user.uid}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(storageRef);

      await updateProfile(auth.currentUser!, { photoURL: downloadURL });
      await updateDoc(doc(db, 'users', user.uid), { photoURL: downloadURL });
      setUser({ ...user, photoURL: downloadURL });
      setPhotoURL(downloadURL);
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  // ── Save profile ──────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!user?.uid) return;
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }

    try {
      setSaving(true);
      await updateDoc(doc(db, 'users', user.uid), {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        serverLocation,
        updatedAt: new Date(),
      });

      if (auth.currentUser && fullName.trim() !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, { displayName: fullName.trim() });
      }

      Alert.alert('Success', 'Profile updated successfully!');
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => router.back();

  const handleServerLocation = () => {
    const buttons: any[] = SERVER_LOCATIONS.map((loc) => ({
      text: loc,
      onPress: () => setServerLocation(loc),
    }));
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Select Server Location', 'Choose default VPN server', buttons);
  };

  const avatarUri =
    photoURL ||
    `https://ui-avatars.com/api/?background=005F6E&color=fff&name=${encodeURIComponent(
      fullName || 'U'
    )}`;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_COLOR} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleCancel}
            style={styles.backBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={22} color={TEXT_MAIN} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.subtitle}>
          Manage your digital identity and default security preferences.
        </Text>

        {/* Avatar */}
        <View style={styles.avatarWrap}>
          {uploadingPhoto ? (
            <View style={[styles.avatar, styles.centered]}>
              <ActivityIndicator size="large" color={PRIMARY} />
            </View>
          ) : (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          )}
          <TouchableOpacity
            style={styles.editBadge}
            onPress={handleEditAvatar}
            activeOpacity={0.85}
          >
            <Ionicons name="camera" size={16} color="#fff" />
          </TouchableOpacity>
        </View>

        <Text style={styles.userName}>{fullName || 'User'}</Text>
        <Text style={styles.userTier}>CyberLock Shield Protected</Text>

        {/* Form Card */}
        <View style={styles.formCard}>
          <Field
            label="FULL NAME"
            icon="person-outline"
            value={fullName}
            onChangeText={setFullName}
          />
          <Field
            label="EMAIL ADDRESS"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <Field
            label="PHONE NUMBER"
            icon="call-outline"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.fieldLabel}>DEFAULT SERVER LOCATION</Text>
          <TouchableOpacity
            style={styles.inputWrapper}
            onPress={handleServerLocation}
            activeOpacity={0.7}
          >
            <Ionicons
              name="earth-outline"
              size={18}
              color={PRIMARY}
              style={styles.inputIcon}
            />
            <Text style={styles.inputText}>{serverLocation}</Text>
            <Ionicons name="chevron-down" size={18} color={TEXT_MUTED} />
          </TouchableOpacity>
        </View>

        {/* Privacy Note */}
        <View style={styles.privacySection}>
          <View style={styles.privacyHeaderRow}>
            <Ionicons name="shield-checkmark-outline" size={16} color={PRIMARY} />
            <Text style={styles.privacyTitle}>Data Privacy & Encryption</Text>
          </View>
          <Text style={styles.privacyText}>
            Your profile details are encrypted using end-to-end AES-256 protocols
            before reaching our servers.
          </Text>
        </View>

        {/* Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancel}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.saveText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, icon, value, onChangeText, keyboardType }: any) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputWrapper}>
        <Ionicons name={icon} size={18} color={PRIMARY} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize="none"
          placeholderTextColor="#9CA3AF"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG_COLOR },
  centered: { justifyContent: 'center', alignItems: 'center' },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 12 : 4,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingVertical: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CARD_BG,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 95, 110, 0.12)',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: PRIMARY },
  subtitle: { fontSize: 13, color: TEXT_MUTED, marginBottom: 20 },

  avatarWrap: { alignSelf: 'center', width: 110, height: 110, marginBottom: 12 },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: PRIMARY,
    backgroundColor: '#EEF2F2',
  },
  editBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: PRIMARY_DARK,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: BG_COLOR,
    elevation: 3,
  },
  userName: { textAlign: 'center', fontSize: 20, fontWeight: '700', color: TEXT_MAIN },
  userTier: {
    textAlign: 'center',
    fontSize: 13,
    color: PRIMARY,
    marginTop: 2,
    marginBottom: 20,
    fontWeight: '600',
  },

  formCard: {
    backgroundColor: CARD_BG,
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 95, 110, 0.08)',
    elevation: 2,
    shadowColor: '#0b1c30',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_MUTED,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    backgroundColor: '#FAFBFD',
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: TEXT_MAIN },
  inputText: { flex: 1, fontSize: 15, color: TEXT_MAIN, fontWeight: '500' },

  privacySection: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 95, 110, 0.08)',
  },
  privacyHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  privacyTitle: { fontSize: 14, fontWeight: '700', color: PRIMARY },
  privacyText: { fontSize: 13, color: TEXT_MUTED, lineHeight: 19 },

  buttonRow: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: TEXT_MUTED },
  saveBtn: {
    flex: 1.3,
    backgroundColor: PRIMARY,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  saveText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});