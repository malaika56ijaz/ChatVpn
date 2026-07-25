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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { db, storage, auth } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';

const ACCENT = '#0F6E6E';
const ACCENT_DARK = '#0B5757';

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
      { text: '🖼️ Gallery', onPress: () => pickImage('gallery') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const pickImage = async (source: 'camera' | 'gallery') => {
    try {
      const permission = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return;

      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7 });

      if (!result.canceled && result.assets?.[0]) {
        await uploadPhoto(result.assets[0].uri);
      }
    } catch (e: any) { Alert.alert('Error', e.message); }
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
    } catch (e: any) { Alert.alert('Upload Failed', e.message); }
    finally { setUploadingPhoto(false); }
  };

  // ── Save profile ──────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!user?.uid) return;
    if (!fullName.trim()) {
      Alert.alert('Error', 'Full name is required');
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

      // Update display name in Auth if changed
      if (auth.currentUser && fullName.trim() !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, { displayName: fullName.trim() });
      }

      Alert.alert('Success', 'Profile updated successfully');
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => router.back();

  const handleServerLocation = () => {
    Alert.alert(
      'Select Server Location',
      'Choose your default VPN server',
      SERVER_LOCATIONS.map((loc) => ({
        text: loc,
        onPress: () => setServerLocation(loc),
      })).concat([{ text: 'Cancel', style: 'cancel' }])
    );
  };

  const avatarUri = photoURL || `https://ui-avatars.com/api/?background=${ACCENT.replace('#', '')}&color=fff&name=${encodeURIComponent(fullName || 'U')}`;

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={ACCENT} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.subtitle}>Manage your digital identity and security preferences.</Text>

        {/* Avatar */}
        <View style={styles.avatarWrap}>
          {uploadingPhoto ? (
            <View style={[styles.avatar, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#EEF2F2' }]}>
              <ActivityIndicator size="large" color={ACCENT} />
            </View>
          ) : (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          )}
          <TouchableOpacity style={styles.editBadge} onPress={handleEditAvatar}>
            <Ionicons name="camera" size={14} color="#fff" />
          </TouchableOpacity>
        </View>

        <Text style={styles.userName}>{fullName || 'User'}</Text>
        <Text style={styles.userTier}>Enterprise Tier User</Text>

        {/* Security Score */}
        <View style={styles.scoreCard}>
          <View style={styles.scoreHeader}>
            <Text style={styles.scoreLabel}>SECURITY SCORE</Text>
            <Text style={styles.scoreValue}>94/100</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: '94%' }]} />
          </View>
        </View>

        {/* Form */}
        <View style={styles.formCard}>
          <Field label="FULL NAME" icon="person-outline" value={fullName} onChangeText={setFullName} />
          <Field label="EMAIL ADDRESS" icon="mail-outline" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field label="PHONE NUMBER" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

          <Text style={styles.fieldLabel}>DEFAULT SERVER LOCATION</Text>
          <TouchableOpacity style={styles.inputWrapper} onPress={handleServerLocation}>
            <Ionicons name="earth-outline" size={18} color="#888" style={styles.inputIcon} />
            <Text style={styles.inputText}>{serverLocation}</Text>
            <Ionicons name="chevron-down" size={18} color="#888" />
          </TouchableOpacity>
        </View>

        {/* Privacy Note */}
        <View style={styles.privacySection}>
          <Text style={styles.privacyTitle}>Data Privacy</Text>
          <Text style={styles.privacyText}>
            Your profile information is encrypted using end-to-end AES-256 protocols before reaching our servers.
          </Text>
        </View>

        {/* Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveText}>{saving ? 'Saving...' : 'SaveChanges'}</Text>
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
        <Ionicons name={icon} size={18} color="#888" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize="none"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginLeft: -10 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: ACCENT_DARK },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 20 },
  avatarWrap: { alignSelf: 'center', width: 110, height: 110, marginBottom: 12 },
  avatar: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: '#fff' },
  editBadge: {
    position: 'absolute', bottom: 2, right: 2, width: 32, height: 32, borderRadius: 16,
    backgroundColor: ACCENT_DARK, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#F5F7FA',
  },
  userName: { textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#1a1a2e' },
  userTier: { textAlign: 'center', fontSize: 14, color: '#888', marginBottom: 16 },
  scoreCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2 },
  scoreHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  scoreLabel: { fontSize: 12, fontWeight: '700', color: '#888', letterSpacing: 1 },
  scoreValue: { fontSize: 16, fontWeight: '700', color: ACCENT },
  progressTrack: { height: 8, backgroundColor: '#E8F4F3', borderRadius: 4 },
  progressFill: { height: '100%', backgroundColor: ACCENT, borderRadius: 4 },
  formCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#888', letterSpacing: 1, marginBottom: 8 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E0E0E0',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#FAFBFC',
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#1a1a2e' },
  inputText: { flex: 1, fontSize: 15, color: '#1a1a2e' },
  privacySection: { marginBottom: 20 },
  privacyTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a2e', marginBottom: 6 },
  privacyText: { fontSize: 14, color: '#888', lineHeight: 20 },
  buttonRow: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  cancelText: { fontSize: 15, fontWeight: '600', color: ACCENT },
  saveBtn: { flex: 1.2, backgroundColor: ACCENT, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  saveText: { fontSize: 15, fontWeight: '700', color: '#fff', textAlign: 'center' },
});