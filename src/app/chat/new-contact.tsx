import React, { useState, useEffect, useRef } from 'react';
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
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { db, storage } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';

// ─── theme ────────────────────────────────────────────────────────────────────
const C = {
  primary:          '#005f6e',
  primaryDark:      '#004a56',
  primaryContainer: '#007a8c',
  bg:               '#f8f9ff',
  surface:          '#ffffff',
  onSurface:        '#0b1c30',
  outline:          '#6e797c',
  success:          '#22c55e',
  successBg:        '#f0fdf4',
  error:            '#ef4444',
  errorBg:          '#fef2f2',
  warning:          '#f59e0b',
  warningBg:        '#fffbeb',
  inverseSurface:   '#213145',
  inverseOnSurface: '#eaf1ff',
  tertiaryContainer:'#666e85',
  border:           'rgba(110,121,124,0.25)',
};

// ─── search mode tabs ─────────────────────────────────────────────────────────
type SearchMode = 'phone' | 'username' | 'email';

const MODES: { key: SearchMode; label: string; icon: string; placeholder: string }[] = [
  { key: 'phone',    label: 'Phone',    icon: 'phone',            placeholder: '+92 300 1234567' },
  { key: 'username', label: 'Username', icon: 'alternate-email',  placeholder: '@secure_handle'  },
  { key: 'email',    label: 'Email',    icon: 'mail-outline',     placeholder: 'user@example.com'},
];

// ─── verification status ──────────────────────────────────────────────────────
type VerifyStatus = 'idle' | 'searching' | 'found' | 'not_found' | 'error';

export default function CreateContactScreen() {
  const { user } = useAuth();

  // ── search ──
  const [mode,         setMode]         = useState<SearchMode>('phone');
  const [searchValue,  setSearchValue]  = useState('');
  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>('idle');
  const [foundUser,    setFoundUser]    = useState<any>(null);

  // ── contact form ──
  const [name,      setName]      = useState('');
  const [note,      setNote]      = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  // ── ui ──
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSaving,     setIsSaving]     = useState(false);
  const [isSaved,      setIsSaved]      = useState(false);
  const [showToast,    setShowToast]    = useState(false);

  // ── animation for found card ──
  const cardAnim = useRef(new Animated.Value(0)).current;

  // ── reset when mode changes ───────────────────────────────────────────
  useEffect(() => {
    setSearchValue('');
    setFoundUser(null);
    setVerifyStatus('idle');
    setName('');
  }, [mode]);

  // ── debounced search ──────────────────────────────────────────────────
  useEffect(() => {
    if (!searchValue.trim() || searchValue.length < 3) {
      setFoundUser(null);
      setVerifyStatus('idle');
      return;
    }

    const timer = setTimeout(() => searchUser(), 600);
    return () => clearTimeout(timer);
  }, [searchValue, mode]);

  // ── animate card in/out ───────────────────────────────────────────────
  useEffect(() => {
    Animated.spring(cardAnim, {
      toValue: verifyStatus === 'found' ? 1 : 0,
      useNativeDriver: true,
      friction: 8,
      tension: 100,
    }).start();
  }, [verifyStatus]);

  // ── search logic ──────────────────────────────────────────────────────
  const searchUser = async () => {
    if (!searchValue.trim()) return;
    setVerifyStatus('searching');
    setFoundUser(null);

    try {
      let snap: any = { empty: true };

      if (mode === 'phone') {
        // Normalize phone — remove spaces, dashes
        const normalized = searchValue.replace(/[\s\-\(\)]/g, '');
        snap = await getDocs(
          query(collection(db, 'users'), where('phone', '==', normalized), limit(1))
        );
      } else if (mode === 'username') {
        const clean = searchValue.toLowerCase().replace('@', '').trim();
        snap = await getDocs(
          query(collection(db, 'users'), where('usernameLower', '==', clean), limit(1))
        );
      } else if (mode === 'email') {
        snap = await getDocs(
          query(collection(db, 'users'), where('email', '==', searchValue.toLowerCase().trim()), limit(1))
        );
      }

      if (!snap.empty) {
        const d    = snap.docs[0];
        const data = d.data();

        // Don't show yourself
        if (d.id === user?.uid) {
          setVerifyStatus('not_found');
          return;
        }

        setFoundUser({
          uid:      d.id,
          fullName: data.fullName || '',
          username: data.username || '',
          email:    data.email    || '',
          phone:    data.phone    || '',
          photoURL: data.photoURL || '',
          status:   data.status   || 'offline',
        });
        setName(data.fullName || '');
        setVerifyStatus('found');
      } else {
        setVerifyStatus('not_found');
      }
    } catch (e: any) {
      console.error('[CreateContact] search error:', e);
      setVerifyStatus('error');
    }
  };

  // ── pick avatar ───────────────────────────────────────────────────────
  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission needed', 'Allow access to photos.'); return; }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7, allowsEditing: true, aspect: [1, 1],
    });
    if (!result.canceled && result.assets?.[0]) setAvatarUri(result.assets[0].uri);
  };

  // ── upload avatar ─────────────────────────────────────────────────────
  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarUri || !user?.uid) return null;
    try {
      const blob = await (await fetch(avatarUri)).blob();
      const r    = ref(storage, `contacts/${user.uid}_${Date.now()}.jpg`);
      await uploadBytes(r, blob);
      return await getDownloadURL(r);
    } catch (e) { return null; }
  };

  // ── save contact ──────────────────────────────────────────────────────
  const handleSaveContact = async () => {
    if (!user?.uid)    { Alert.alert('Error', 'You must be logged in.'); return; }
    if (!name.trim())  { Alert.alert('Error', 'Please enter a contact name.'); return; }
    if (isSaving || isSaved) return;

    // Must verify before saving
    if (searchValue.trim() && verifyStatus !== 'found') {
      Alert.alert(
        'Verify First',
        'Please wait for verification to complete or clear the search field.'
      );
      return;
    }

    setIsSaving(true);

    try {
      const uploadedPhoto = await uploadAvatar();

      // ── unlinked contact ──
      if (!foundUser) {
        await addDoc(collection(db, 'users', user.uid, 'contacts'), {
          fullName: name.trim(),
          username: null,
          email:    null,
          phone:    null,
          photoURL: uploadedPhoto || null,
          note:     note.trim() || null,
          linked:   false,
          addedAt:  serverTimestamp(),
        });
        triggerSuccess();
        return;
      }

      // ── linked contact ──

      // Check duplicate
      const contactRef = doc(db, 'users', user.uid, 'contacts', foundUser.uid);
      if ((await getDoc(contactRef)).exists()) {
        Alert.alert('Already Added', 'This contact is already in your list.');
        setIsSaving(false);
        return;
      }

      // Save contact
      await setDoc(contactRef, {
        uid:          foundUser.uid,
        fullName:     name.trim(),
        originalName: foundUser.fullName,
        username:     foundUser.username,
        email:        foundUser.email,
        phone:        foundUser.phone,
        photoURL:     uploadedPhoto || foundUser.photoURL || null,
        note:         note.trim() || null,
        status:       foundUser.status || 'offline',
        linked:       true,
        addedAt:      serverTimestamp(),
      });

      // Mutual connections
      await setDoc(doc(db, 'users', user.uid,       'connections', foundUser.uid), { connectedAt: serverTimestamp() }, { merge: true });
      await setDoc(doc(db, 'users', foundUser.uid,  'connections', user.uid),      { connectedAt: serverTimestamp() }, { merge: true });

      // Create conversation
      const members        = [user.uid, foundUser.uid].sort();
      const conversationId = members.join('_');
      await setDoc(
        doc(db, 'conversations', conversationId),
        { members, createdAt: serverTimestamp(), lastMessage: '', lastMessageTime: serverTimestamp(), lastSender: '' },
        { merge: true }
      );

      triggerSuccess();
    } catch (e: any) {
      console.error('[CreateContact] save error:', e);
      Alert.alert('Error', e.message || 'Failed to save contact.');
      setIsSaving(false);
    }
  };

  const triggerSuccess = () => {
    setIsSaving(false);
    setIsSaved(true);
    setShowToast(true);
    setTimeout(() => { setShowToast(false); router.back(); }, 2200);
  };

  // ── verify status UI ──────────────────────────────────────────────────
  const renderVerifyBanner = () => {
    if (verifyStatus === 'idle' || searchValue.length < 3) return null;

    const configs = {
      searching: { bg: '#f1f5f9', icon: null,           color: C.outline,  text: 'Searching ChatVPN...' },
      found:     { bg: C.successBg, icon: 'check-circle', color: C.success, text: `${foundUser?.fullName} is on ChatVPN ✓` },
      not_found: { bg: C.errorBg,   icon: 'cancel',       color: C.error,   text: mode === 'phone' ? 'This number is not on ChatVPN' : 'No user found with this ' + mode },
      error:     { bg: C.warningBg, icon: 'warning',      color: C.warning, text: 'Search failed. Check connection.' },
    };

    const cfg = configs[verifyStatus];
    if (!cfg) return null;

    return (
      <View style={[styles.verifyBanner, { backgroundColor: cfg.bg }]}>
        {verifyStatus === 'searching'
          ? <ActivityIndicator size="small" color={C.outline} />
          : <MaterialIcons name={cfg.icon as any} size={18} color={cfg.color} />
        }
        <Text style={[styles.verifyBannerText, { color: cfg.color }]}>{cfg.text}</Text>
      </View>
    );
  };

  // ── render ────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

     

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ── Avatar ── */}
          <TouchableOpacity onPress={handlePickAvatar} activeOpacity={0.8} style={styles.avatarWrap}>
            {avatarUri || foundUser?.photoURL ? (
              <Image source={{ uri: avatarUri || foundUser?.photoURL }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <MaterialIcons name="person" size={44} color={C.outline} />
              </View>
            )}
            <View style={styles.cameraBadge}>
              <MaterialIcons name="photo-camera" size={15} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Tap to add photo</Text>

          {/* ── Search Mode Tabs ── */}
          <View style={styles.modeTabRow}>
            {MODES.map(m => (
              <TouchableOpacity
                key={m.key}
                style={[styles.modeTab, mode === m.key && styles.modeTabActive]}
                onPress={() => setMode(m.key)}
                activeOpacity={0.8}
              >
                <MaterialIcons
                  name={m.icon as any}
                  size={16}
                  color={mode === m.key ? '#fff' : C.outline}
                />
                <Text style={[styles.modeTabText, mode === m.key && styles.modeTabTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Search Field ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              {mode === 'phone'
                ? 'Phone Number'
                : mode === 'username'
                ? 'Username'
                : 'Email Address'}
            </Text>

            <View style={[
              styles.inputRow,
              focusedField === 'search' && styles.inputRowFocused,
              verifyStatus === 'found'     && styles.inputRowSuccess,
              verifyStatus === 'not_found' && styles.inputRowError,
            ]}>
              <MaterialIcons
                name={MODES.find(m => m.key === mode)!.icon as any}
                size={20}
                color={
                  verifyStatus === 'found'     ? C.success :
                  verifyStatus === 'not_found' ? C.error   : C.outline
                }
              />
              <TextInput
                style={styles.input}
                placeholder={MODES.find(m => m.key === mode)!.placeholder}
                placeholderTextColor={C.outline}
                value={searchValue}
                onChangeText={setSearchValue}
                onFocus={() => setFocusedField('search')}
                onBlur={() => setFocusedField(null)}
                keyboardType={mode === 'phone' ? 'phone-pad' : mode === 'email' ? 'email-address' : 'default'}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {/* clear button */}
              {searchValue.length > 0 && (
                <TouchableOpacity
                  onPress={() => { setSearchValue(''); setFoundUser(null); setVerifyStatus('idle'); }}
                  hitSlop={10}
                >
                  <MaterialIcons name="close" size={18} color={C.outline} />
                </TouchableOpacity>
              )}
            </View>

            {/* Verify Banner */}
            {renderVerifyBanner()}

            {/* Found User Card */}
            {verifyStatus === 'found' && foundUser && (
              <Animated.View style={[
                styles.foundCard,
                {
                  opacity: cardAnim,
                  transform: [{ translateY: cardAnim.interpolate({ inputRange: [0,1], outputRange: [10,0] }) }]
                }
              ]}>
                <View style={styles.foundAvatarWrap}>
                  {foundUser.photoURL
                    ? <Image source={{ uri: foundUser.photoURL }} style={styles.foundAvatar} />
                    : (
                      <View style={[styles.foundAvatar, { backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' }]}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: C.primaryContainer }}>
                          {foundUser.fullName?.[0]?.toUpperCase() || '?'}
                        </Text>
                      </View>
                    )
                  }
                  <View style={[
                    styles.onlineDot,
                    { backgroundColor: foundUser.status === 'online' ? C.success : C.outline }
                  ]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.foundName}>{foundUser.fullName}</Text>
                  <Text style={styles.foundSub}>
                    {foundUser.username ? `@${foundUser.username}` : foundUser.email}
                  </Text>
                </View>
                <View style={styles.verifiedBadge}>
                  <MaterialIcons name="verified" size={16} color={C.primaryContainer} />
                  <Text style={styles.verifiedText}>On ChatVPN</Text>
                </View>
              </Animated.View>
            )}
          </View>

          {/* ── Contact Name ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Contact Name</Text>
            <View style={[styles.inputRow, focusedField === 'name' && styles.inputRowFocused]}>
              <MaterialIcons name="person-outline" size={20} color={C.outline} />
              <TextInput
                style={styles.input}
                placeholder="How you want to save this contact"
                placeholderTextColor={C.outline}
                value={name}
                onChangeText={setName}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          {/* ── Note ── */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Note (Optional)</Text>
            <View style={[styles.inputRow, styles.inputRowMulti, focusedField === 'note' && styles.inputRowFocused]}>
              <MaterialIcons name="notes" size={20} color={C.outline} style={{ marginTop: 2 }} />
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Why you added this person..."
                placeholderTextColor={C.outline}
                value={note}
                onChangeText={setNote}
                onFocus={() => setFocusedField('note')}
                onBlur={() => setFocusedField(null)}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>

          {/* ── Info box ── */}
          <View style={styles.infoBox}>
            <MaterialIcons name="info-outline" size={16} color={C.primaryContainer} />
            <Text style={styles.infoText}>
              {mode === 'phone'
                ? 'We check if this number is registered on ChatVPN — just like WhatsApp.'
                : mode === 'username'
                ? 'Enter their @username to find and verify their ChatVPN account.'
                : 'Enter their email address to find their ChatVPN account.'}
            </Text>
          </View>

          {/* ── Save Button ── */}
          <TouchableOpacity
            style={[
              styles.saveBtn,
              isSaved   && styles.saveBtnDone,
              isSaving  && styles.saveBtnLoading,
              (!name.trim() || (searchValue.trim() && verifyStatus === 'not_found')) && styles.saveBtnDisabled,
            ]}
            onPress={handleSaveContact}
            disabled={isSaving || isSaved}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <><ActivityIndicator color="#fff" size="small" /><Text style={styles.saveBtnText}>Saving...</Text></>
            ) : isSaved ? (
              <Text style={styles.saveBtnText}>✓ Contact Saved</Text>
            ) : (
              <Text style={styles.saveBtnText}>
                {verifyStatus === 'found' ? '➕ Add Verified Contact' : '➕ Add Contact'}
              </Text>
            )}
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Toast */}
      {showToast && (
        <View style={styles.toastWrap}>
          <View style={styles.toast}>
            <MaterialIcons name="check-circle" size={22} color="#fff" />
            <Text style={styles.toastText}>Contact saved to your vault ✓</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// ─── styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },


  scrollContent: { padding: 20, paddingBottom: 120 },

  // avatar
  avatarWrap: {
    alignSelf: 'center', width: 100, height: 100,
    marginBottom: 8, marginTop: 38,
  },
  avatar:            { width: 96, height: 96, borderRadius: 48 },
  avatarPlaceholder: { backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: C.primaryContainer,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: C.bg,
  },
  avatarHint: { textAlign: 'center', fontSize: 12, color: C.outline, marginBottom: 24 },

  // mode tabs
  modeTabRow: {
    flexDirection: 'row', gap: 8,
    marginBottom: 24,
  },
  modeTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 12,
    backgroundColor: C.surface,
    borderWidth: 1, borderColor: C.border,
  },
  modeTabActive:     { backgroundColor: C.primaryContainer, borderColor: C.primaryContainer },
  modeTabText:       { fontSize: 13, fontWeight: '600', color: C.outline },
  modeTabTextActive: { color: '#fff' },

  // sections
  section:      { marginBottom: 20 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', letterSpacing: 1,
    color: C.outline, textTransform: 'uppercase',
    marginBottom: 8, marginLeft: 4,
  },

  // input
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface,
    borderWidth: 1.5, borderColor: C.border,
    borderRadius: 14, paddingHorizontal: 14,
    height: 54, gap: 10,
  },
  inputRowMulti:   { height: 100, alignItems: 'flex-start', paddingTop: 14 },
  inputRowFocused: { borderColor: C.primaryContainer },
  inputRowSuccess: { borderColor: C.success, backgroundColor: C.successBg },
  inputRowError:   { borderColor: C.error,   backgroundColor: C.errorBg   },
  input:           { flex: 1, fontSize: 15, color: C.onSurface },

  // verify banner
  verifyBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 10, padding: 10, marginTop: 8,
  },
  verifyBannerText: { fontSize: 13, fontWeight: '600', flex: 1 },

  // found user card
  foundCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.surface,
    borderRadius: 14, padding: 14, marginTop: 10,
    borderWidth: 1.5, borderColor: C.success,
    shadowColor: C.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12, shadowRadius: 8, elevation: 2,
  },
  foundAvatarWrap: { position: 'relative' },
  foundAvatar:     { width: 48, height: 48, borderRadius: 24 },
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: 12, height: 12, borderRadius: 6,
    borderWidth: 2, borderColor: C.surface,
  },
  foundName:    { fontSize: 15, fontWeight: '700', color: C.onSurface },
  foundSub:     { fontSize: 12, color: C.outline, marginTop: 2 },
  verifiedBadge:{ flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { fontSize: 11, fontWeight: '700', color: C.primaryContainer },

  // info box
  infoBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    backgroundColor: '#e6f4f4', borderRadius: 12, padding: 12, marginBottom: 24,
  },
  infoText: { flex: 1, fontSize: 12, color: C.primaryContainer, lineHeight: 18 },

  // save button
  saveBtn: {
    height: 58, borderRadius: 16,
    backgroundColor: C.primaryContainer,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  saveBtnLoading:  { opacity: 0.8 },
  saveBtnDone:     { backgroundColor: C.tertiaryContainer },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText:     { color: '#fff', fontSize: 17, fontWeight: '700' },

  // toast
  toastWrap: { position: 'absolute', bottom: 36, left: 0, right: 0, alignItems: 'center', zIndex: 99 },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: C.inverseSurface,
    paddingHorizontal: 24, paddingVertical: 14,
    borderRadius: 9999,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 16, elevation: 8,
  },
  toastText: { color: C.inverseOnSurface, fontSize: 13, fontWeight: '600' },
});