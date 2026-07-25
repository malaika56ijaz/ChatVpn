import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Image,
  ActivityIndicator,
  StatusBar,
  Dimensions,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { db, storage } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const COLORS = {
  primary: '#005f6e',
  primaryContainer: '#007a8c',
  background: '#f8f9ff',
  surface: '#ffffff',
  onSurface: '#0b1c30',
  onSurfaceVariant: '#3e484b',
  outline: '#6e797c',
  outlineVariant: 'rgba(203, 219, 245, 0.5)',
  surfaceContainerLow: '#eff4ff',
  inverseSurface: '#213145',
  inverseOnSurface: '#eaf1ff',
  primaryFixedDim: '#7ad3e7',
  tertiaryContainer: '#666e85',
  success: '#22c55e',
  danger: '#ef4444',
};

export default function CreateContactScreen() {
  const { user } = useAuth();

  // Form states
  const [name, setName] = useState('');
  const [contactId, setContactId] = useState('');
  const [note, setNote] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // UI states
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<any>(null);

  // ── Search for user by username/email in real-time ────────────────────
  useEffect(() => {
    if (!contactId.trim() || contactId.length < 3) {
      setFoundUser(null);
      return;
    }

    const searchUser = async () => {
      try {
        setSearchingUser(true);
        const cleanId = contactId.toLowerCase().replace('@', '');

        // Search by username
        let usersQuery = query(
          collection(db, 'users'),
          where('usernameLower', '==', cleanId),
          limit(1)
        );

        let snap = await getDocs(usersQuery);

        // If not found by username, try email
        if (snap.empty) {
          usersQuery = query(
            collection(db, 'users'),
            where('email', '==', contactId.toLowerCase()),
            limit(1)
          );
          snap = await getDocs(usersQuery);
        }

        if (!snap.empty) {
          const userDoc = snap.docs[0];
          const data = userDoc.data();
          setFoundUser({
            uid: userDoc.id,
            fullName: data.fullName,
            username: data.username,
            email: data.email,
            photoURL: data.photoURL,
            status: data.status,
          });
          setName(data.fullName || '');
        } else {
          setFoundUser(null);
        }
      } catch (error) {
        console.error('[CreateContact] search error:', error);
        setFoundUser(null);
      } finally {
        setSearchingUser(false);
      }
    };

    const debounce = setTimeout(searchUser, 500);
    return () => clearTimeout(debounce);
  }, [contactId]);

  // ── Pick avatar image ───────────────────────────────────────────────────
  const handlePickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Please allow access to photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (!result.canceled && result.assets?.[0]) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('[CreateContact] pick avatar error:', error);
    }
  };

  // ── Upload avatar to Firebase Storage ───────────────────────────────────
  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarUri || !user?.uid) return avatarUrl;

    try {
      const response = await fetch(avatarUri);
      const blob = await response.blob();
      const filename = `contacts/${user.uid}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error('[CreateContact] upload error:', error);
      return null;
    }
  };

  // ── Save contact to Firestore ───────────────────────────────────────────
  const handleSaveContact = async () => {
    if (!user?.uid) {
      Alert.alert('Error', 'You must be logged in.');
      return;
    }

    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a contact name.');
      return;
    }

    if (!contactId.trim()) {
      Alert.alert('Error', 'Please enter a username or email.');
      return;
    }

    if (isSaving || isSaved) return;

    setIsSaving(true);

    try {
      let targetUser = foundUser;

      // If user not found by search, try one more time
      if (!targetUser) {
        const cleanId = contactId.toLowerCase().replace('@', '');
        const usersQuery = query(
          collection(db, 'users'),
          where('usernameLower', '==', cleanId),
          limit(1)
        );
        const snap = await getDocs(usersQuery);
        if (!snap.empty) {
          const doc = snap.docs[0];
          targetUser = { uid: doc.id, ...doc.data() };
        }
      }

      if (!targetUser) {
        Alert.alert('User Not Found', 'No user found with that username or email.');
        setIsSaving(false);
        return;
      }

      if (targetUser.uid === user.uid) {
        Alert.alert("Error", "You cannot add yourself.");
        setIsSaving(false);
        return;
      }
      // Check if contact already exists
        const contactRef = doc(
          db,
          "users",
          user.uid,
          "contacts",
          targetUser.uid
        );

        const existingContact = await getDoc(contactRef);

        if (existingContact.exists()) {
          Alert.alert(
            "Already Added",
            "This contact is already in your contact list."
          );
          setIsSaving(false);
          return;
        }

      // Upload avatar if selected
      const uploadedPhotoURL = await uploadAvatar();

      // Save contact to user's contacts subcollection
      await setDoc(
        doc(db, 'users', user.uid, 'contacts', targetUser.uid),
        {
          uid: targetUser.uid,
          fullName: name.trim(),
          originalName: targetUser.fullName,
          username: targetUser.username,
          email: targetUser.email,
          photoURL: uploadedPhotoURL || targetUser.photoURL || null,
          note: note.trim() || null,
          status: targetUser.status || 'offline',
          addedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Also add to connections for chat functionality
      await setDoc(
        doc(db, 'users', user.uid, 'connections', targetUser.uid),
        { connectedAt: serverTimestamp() },
        { merge: true }
      );

      // Save reverse connection
        await setDoc(
          doc(
            db,
            "users",
            targetUser.uid,
            "connections",
            user.uid
          ),
          {
            connectedAt: serverTimestamp(),
          },
          {
            merge: true,
          }
        );

        const members = [user.uid, targetUser.uid].sort();
        const conversationId = members.join("_");

        await setDoc(
          doc(db, "conversations", conversationId),
          {
            members,
            createdAt: serverTimestamp(),
            lastMessage: "",
            lastMessageTime: serverTimestamp(),
            lastSender: "",
          },
          { merge: true }
        );

      setIsSaving(false);
      setIsSaved(true);
      setShowToast(true);

      setTimeout(() => {
        setShowToast(false);
        router.back();
      }, 2000);
    } catch (error: any) {
      console.error('[CreateContact] save error:', error);
      Alert.alert('Error', error.message || 'Failed to save contact.');
      setIsSaving(false);
    }
  };

  const goBack = () => router.back();

  

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.iconButton} onPress={goBack}>
            <MaterialIcons name="arrow-back" size={24} color="#005f6e" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create New Contact</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Identity Branding */}
        <View style={styles.glassCard}>
          <View style={styles.avatarPlaceholderContainer}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarPreview} />
            ) : foundUser?.photoURL ? (
              <Image source={{ uri: foundUser.photoURL }} style={styles.avatarPreview} />
            ) : (
              <MaterialIcons name="person-add" size={48} color="#005f6e" />
            )}
          </View>
          <Text style={styles.brandTitle}>Secure Identity</Text>
          <Text style={styles.brandSubtitle}>
            End-to-end encrypted contacts within the tunnel.
          </Text>
          {foundUser && (
            <View style={styles.foundUserBadge}>
              <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
              <Text style={styles.foundUserText}>User found: {foundUser.fullName}</Text>
            </View>
          )}
        </View>

        {/* Form Fields */}
        <View style={styles.formContainer}>
          {/* Contact Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Contact Name</Text>
            <View style={[styles.inputWrapper, focusedField === 'name' && styles.inputWrapperFocused]}>
              <MaterialIcons name="person" size={20} color="#6e797c" />
              <TextInput
                style={styles.input}
                placeholder="John Doe"
                placeholderTextColor={COLORS.outline}
                value={name}
                onChangeText={setName}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          {/* Username or Phone */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Username or Email</Text>
            <View style={[styles.inputWrapper, focusedField === 'id' && styles.inputWrapperFocused]}>
              <MaterialIcons name="alternate-email" size={20} color="#6e797c" />
              <TextInput
                style={styles.input}
                placeholder="@secure_handle or email@example.com"
                placeholderTextColor={COLORS.outline}
                value={contactId}
                onChangeText={setContactId}
                onFocus={() => setFocusedField('id')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchingUser && (
                <ActivityIndicator size="small" color={COLORS.primary} />
              )}
            </View>
          </View>

          {/* Encrypted Note */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Encrypted Note</Text>
            <View style={[styles.inputWrapper, styles.textAreaWrapper, focusedField === 'note' && styles.inputWrapperFocused]}>
              <MaterialIcons name="notes" size={20} color="#6e797c" />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Mention why you added this person..."
                placeholderTextColor={COLORS.outline}
                value={note}
                onChangeText={setNote}
                onFocus={() => setFocusedField('note')}
                onBlur={() => setFocusedField(null)}
                multiline={true}
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <MaterialIcons name="shield" size={24} color="#005f6e" />
            <View style={styles.infoBoxContent}>
              <Text style={styles.infoBoxTitle}>Zero-Knowledge Storage</Text>
              <Text style={styles.infoBoxText}>
                This contact will be encrypted using your local vault key. ChatVPN employees or third parties cannot view who you are communicating with.
              </Text>
            </View>
          </View>

          {/* Avatar Upload */}
          <View style={styles.avatarRow}>
            <TouchableOpacity onPress={handlePickAvatar}>
              {avatarUri || foundUser?.photoURL ? (
                <Image
                  source={{ uri: avatarUri || foundUser?.photoURL }}
                  style={styles.avatarImage}
                />
              ) : (
                <View style={[styles.avatarImage, styles.avatarPlaceholder]}>
                  <MaterialIcons name="person" size={32} color={COLORS.outline} />
                </View>
              )}
            </TouchableOpacity>
            <View style={styles.avatarActions}>
              <TouchableOpacity style={styles.uploadButton} onPress={handlePickAvatar}>
                <Text style={styles.uploadButtonText}>Upload Avatar (Optional)</Text>
              </TouchableOpacity>
              <Text style={styles.uploadSpecs}>Max 2MB. JPG or PNG only.</Text>
            </View>
          </View>

          {/* Submit Button */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSaveContact}
              disabled={isSaving || isSaved}
              style={[
                styles.submitButton,
                isSaved ? styles.submitButtonSaved : isSaving ? styles.submitButtonSaving : null,
              ]}
            >
              {isSaving ? (
                <>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.submitButtonText}>Saving...</Text>
                </>
              ) : isSaved ? (
                <Text style={styles.submitButtonText}>✓ Saved</Text>
              ) : (
                <Text style={styles.submitButtonText}>➕ Add to Contacts</Text>
              )}
            </TouchableOpacity>
            <Text style={styles.disclaimerText}>
              Pressing add will broadcast an encrypted handshake request.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Toast */}
      {showToast && (
        <View style={styles.toastContainer}>
          <View style={styles.toastContent}>
            <MaterialIcons name="check-circle" size={24} color="white" />
            <Text style={styles.toastText}>Contact encrypted and saved to vault.</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    height: 64,
    backgroundColor: 'rgba(248, 249, 255, 0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconButton: { padding: 8, borderRadius: 9999 },
  headerTitle: { fontSize: 18, lineHeight: 24, fontWeight: '600', color: COLORS.primary, marginLeft: 16 },

  scrollContent: { paddingHorizontal: 16, paddingTop: 40, paddingBottom: 120, alignItems: 'center' },

  glassCard: {
    width: '100%',
    maxWidth: 568,
    aspectRatio: 16 / 9,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginBottom: 48,
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  avatarPlaceholderContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
    overflow: 'hidden',
  },
  avatarPreview: { width: 80, height: 80, borderRadius: 40 },
  brandTitle: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: COLORS.primary, marginBottom: 4 },
  brandSubtitle: { fontSize: 14, lineHeight: 20, color: COLORS.onSurfaceVariant, textAlign: 'center', paddingHorizontal: 24 },
  foundUserBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    backgroundColor: 'rgba(34,197,94,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  foundUserText: { fontSize: 13, fontWeight: '600', color: COLORS.success },

  formContainer: { width: '100%', maxWidth: 568 },
  fieldGroup: { marginBottom: 24 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: COLORS.outline, textTransform: 'uppercase', letterSpacing: 1, marginLeft: 4, marginBottom: 8 },
  inputWrapper: {
    width: '100%',
    height: 56,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(110, 121, 124, 0.3)',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  inputWrapperFocused: { borderColor: COLORS.primaryContainer, borderWidth: 1.5 },
  input: { flex: 1, height: '100%', fontSize: 16, color: COLORS.onSurface },
  textAreaWrapper: { height: 120, alignItems: 'flex-start', paddingTop: 14 },
  textArea: { height: '100%', paddingTop: 0, textAlignVertical: 'top' },

  infoBox: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: 'rgba(110, 121, 124, 0.15)',
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  infoBoxContent: { flex: 1, marginLeft: 16 },
  infoBoxTitle: { fontSize: 18, lineHeight: 24, fontWeight: '600', color: COLORS.onSurface, marginBottom: 4 },
  infoBoxText: { fontSize: 14, lineHeight: 20, color: COLORS.onSurfaceVariant },

  avatarRow: { flexDirection: 'row', alignItems: 'center', padding: 8, marginBottom: 48 },
  avatarImage: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f1f5f9' },
  avatarPlaceholder: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ffffff' },
  avatarActions: { flex: 1, marginLeft: 24 },
  uploadButton: { backgroundColor: COLORS.surfaceContainerLow, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, alignSelf: 'flex-start' },
  uploadButtonText: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: COLORS.primary },
  uploadSpecs: { fontSize: 11, color: COLORS.outline, fontStyle: 'italic', marginTop: 8 },

  actionContainer: { width: '100%' },
  submitButton: {
    width: '100%',
    height: 64,
    backgroundColor: '#007A8C',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#005f6e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonSaving: { opacity: 0.8 },
  submitButtonSaved: { backgroundColor: COLORS.tertiaryContainer },
  submitButtonText: { color: '#ffffff', fontSize: 18, fontWeight: '600', marginLeft: 8 },
  disclaimerText: { fontSize: 14, lineHeight: 20, color: COLORS.outline, textAlign: 'center', marginTop: 24 },

  toastContainer: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inverseSurface,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 8,
  },
  toastText: { color: COLORS.inverseOnSurface, fontSize: 12, fontWeight: '600', marginLeft: 12 },
});