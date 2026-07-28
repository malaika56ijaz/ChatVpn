import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Image,
  ImageBackground,
  StatusBar,
  Dimensions,
  Alert,
  ActivityIndicator,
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
  onSnapshot,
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
  surfaceVariant: '#d3e4fe',
  onPrimary: '#ffffff',
  success: '#22c55e',
};

interface ContactUser {
  uid: string;
  fullName: string;
  username?: string;
  email: string;
  photoURL?: string;
  status?: 'online' | 'offline';
  selected: boolean;
}

export default function CreateGroupScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupAvatar, setGroupAvatar] = useState<string | null>(null);
  const [contacts, setContacts] = useState<ContactUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // ── Real-time: Load user's contacts from Firestore ──────────────────────
  useEffect(() => {
    if (!user?.uid) return;

    setLoading(true);

    // Real-time listener for user's contacts
    const contactsQuery = query(
      collection(db, 'users', user.uid, 'contacts'),
      orderBy('addedAt', 'desc'),
      limit(50)
    );

    // Fallback: if the user has no entries in `contacts`, load from
    // `connections` instead. Triggered directly from the snapshot callback
    // (rather than a separate effect keyed on `loading`) because `loading`
    // flips to false the instant this callback runs — a dependent effect
    // would always see loading=false and never fire.
    const loadConnectionsFallback = async () => {
      try {
        const connectionsQuery = query(
          collection(db, 'users', user.uid, 'connections'),
          limit(50)
        );
        const snap = await getDocs(connectionsQuery);

        const connectionUids = snap.docs.map((d) => d.id);
        if (connectionUids.length === 0) return;

        const usersData: ContactUser[] = [];
        for (const uid of connectionUids) {
          const userDoc = await getDoc(doc(db, 'users', uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            usersData.push({
              uid: userDoc.id,
              fullName: data.fullName ?? 'Unknown',
              username: data.username,
              email: data.email,
              photoURL: data.photoURL,
              status: data.status ?? 'offline',
              selected: false,
            });
          }
        }

        if (usersData.length > 0) setContacts(usersData);
      } catch (error) {
        console.error('[CreateGroup] connections error:', error);
      }
    };

    const unsubscribe = onSnapshot(
      contactsQuery,
      (snapshot) => {
        const contactsData: ContactUser[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            uid: data.uid,
            fullName: data.fullName ?? 'Unknown',
            username: data.username,
            email: data.email,
            photoURL: data.photoURL,
            status: data.status ?? 'offline',
            selected: false,
          };
        });

        setContacts(contactsData);
        setLoading(false);

        if (contactsData.length === 0) {
          loadConnectionsFallback();
        }
      },
      (error) => {
        console.error('[CreateGroup] contacts listener error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // ── Toggle contact selection ────────────────────────────────────────────
  const handleToggleContact = (uid: string) => {
    setContacts((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, selected: !item.selected } : item))
    );
  };

  // ── Computed values ───────────────────────────────────────────────────
  const selectedCount = useMemo(() => contacts.filter((c) => c.selected).length, [contacts]);

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return contacts;
    const q = searchQuery.toLowerCase();
    return contacts.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.username?.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [contacts, searchQuery]);

  // ── Pick group avatar ───────────────────────────────────────────────────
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
        setGroupAvatar(result.assets[0].uri);
      }
    } catch (error) {
      console.error('[CreateGroup] pick avatar error:', error);
    }
  };

  // ── Upload group avatar ─────────────────────────────────────────────────
  const uploadGroupAvatar = async (): Promise<string | null> => {
    if (!groupAvatar || !user?.uid) return null;

    try {
      const response = await fetch(groupAvatar);
      const blob = await response.blob();
      const filename = `groups/${user.uid}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error('[CreateGroup] upload error:', error);
      return null;
    }
  };

  // ── Create group ────────────────────────────────────────────────────────
  const handleCreateGroup = async () => {
    if (!user?.uid) {
      Alert.alert('Error', 'You must be logged in.');
      return;
    }

    if (!groupName.trim()) {
      Alert.alert('Error', 'Please enter a group name.');
      return;
    }

    if (selectedCount < 2) {
      Alert.alert('Error', 'Please select at least 2 members.');
      return;
    }

    if (creating) return;

    setCreating(true);

    try {
      const selectedMembers = contacts.filter((c) => c.selected);
      const memberUids = selectedMembers.map((m) => m.uid);
      const allParticipants = [user.uid, ...memberUids];

      // Get current user data
      const currentUserDoc = await getDoc(doc(db, 'users', user.uid));
      const currentUserData = currentUserDoc.data();

      // Build participant info
      const participantInfo: Record<string, any> = {
        [user.uid]: {
          fullName: currentUserData?.fullName ?? 'You',
          photoURL: currentUserData?.photoURL ?? null,
          status: currentUserData?.status ?? 'online',
          role: 'admin',
        },
      };

      selectedMembers.forEach((member) => {
        participantInfo[member.uid] = {
          fullName: member.fullName,
          photoURL: member.photoURL ?? null,
          status: member.status ?? 'offline',
          role: 'member',
        };
      });

      // Upload group avatar
      const groupPhotoURL = await uploadGroupAvatar();

      // Create group chat — this doc is the source of truth for who's in
      // the group, and Firestore rules can check membership against it for
      // the per-user subcollection writes below.
      const unreadCount: Record<string, number> = {};
      allParticipants.forEach((uid) => {
        unreadCount[uid] = 0;
      });

      const newGroup = await addDoc(collection(db, "chats"), {
          participants: allParticipants,
          participantInfo,

          groupName: groupName.trim(),
          groupPhotoURL,

          createdBy: user.uid,

          admins: [user.uid],

          memberCount: allParticipants.length,

          roles: {
              [user.uid]: "admin",
              ...Object.fromEntries(
                  memberUids.map(uid => [uid, "member"])
              )
          },

          unreadCount,

          lastMessage: `${currentUserData?.fullName ?? "Someone"} created the group`,
          lastMessageTime: serverTimestamp(),
          lastMessageSenderId: user.uid,

          createdAt: serverTimestamp(),

          isGroup: true,

          settings: {
              onlyAdminsCanEdit: false,
              disappearingMessages: false,
          }
      });

      await updateDoc(newGroup, { id: newGroup.id });

      // ── Fan out per-user subcollection writes ──────────────────────────
      // Writing into another participant's `users/{uid}/groups` and
      // `users/{uid}/userChats` subcollections needs a Firestore rule that
      // allows it (see firestore.rules — the rule checks that the writer
      // is listed in `chats/{groupId}.participants`, which is now true for
      // everyone since the chat doc above was just created).
      //
      // We still guard each individual write in its own try/catch and run
      // them all (via allSettled) instead of a plain for-loop, so that:
      //   1. One participant's write failing doesn't stop the others.
      //   2. YOUR OWN entries always get written even if a rule/permission
      //      issue blocks writes for other members — this is what fixes
      //      "the group doesn't show up" for the group's creator.
      const groupDocResults = await Promise.allSettled(
        allParticipants.map((uid) =>
          setDoc(doc(db, 'users', uid, 'groups', newGroup.id), {
            groupId: newGroup.id,
            groupName: groupName.trim(),
            groupPhotoURL,
            joinedAt: serverTimestamp(),
            role: uid === user.uid ? 'admin' : 'member',
          })
        )
      );

      const userChatsResults = await Promise.allSettled(
        allParticipants.map((uid) =>
          setDoc(doc(db, 'users', uid, 'userChats', newGroup.id), {
            chatId: newGroup.id,
            isGroup: true,
            groupName: groupName.trim(),
            groupPhotoURL,
            lastMessage: '',
            lastMessageTime: serverTimestamp(),
            unreadCount: 0,
          })
        )
      );

      // Log (but don't alert on) any individual fan-out failures — useful
      // while confirming the Firestore rules are deployed correctly.
      [...groupDocResults, ...userChatsResults].forEach((result, i) => {
        if (result.status === 'rejected') {
          console.warn(
            '[CreateGroup] per-user subcollection write failed for participant',
            allParticipants[i % allParticipants.length],
            result.reason?.message || result.reason
          );
        }
      });

      await addDoc(
        collection(db, 'chats', newGroup.id, 'activities'),
        {
          type: 'group_created',
          performedBy: user.uid,
          createdAt: serverTimestamp(),
        }
      );

      // Add system message
      await addDoc(collection(db, 'chats', newGroup.id, 'messages'), {
        type: 'system',
        text: `${currentUserData?.fullName ?? 'Someone'} created the group "${groupName.trim()}"`,
        senderId: 'system',
        createdAt: serverTimestamp(),
      });

      // Navigate immediately — don't gate this behind an Alert button tap,
      // since dismissing the alert (back button / tap outside) previously
      // meant the user never actually reached the group screen.
      router.replace(`/chat/group/${newGroup.id}`);
    } catch (error: any) {
      console.error('[CreateGroup] create error:', error);
      Alert.alert('Error', error.message || 'Failed to create group.');
    } finally {
      setCreating(false);
    }
  };

  const goBack = () => router.back();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Group Identity Section */}
          <View style={styles.identitySection}>
            <TouchableOpacity style={styles.avatarPickerContainer} onPress={handlePickAvatar}>
              {groupAvatar ? (
                <Image source={{ uri: groupAvatar }} style={styles.avatarImage} />
              ) : (
                <ImageBackground
                  source={{ uri: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=400&q=80' }}
                  style={styles.avatarImageBackground}
                  imageStyle={{ opacity: 0.4 }}
                >
                  <MaterialIcons name="photo-camera" size={36} color="#bec8cb" />
                </ImageBackground>
              )}
              <View style={styles.avatarEditBadge}>
                <MaterialIcons name="edit" size={12} color={COLORS.surface} />
              </View>
            </TouchableOpacity>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Group Identity</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter secure group name..."
                  placeholderTextColor="#bec8cb"
                  value={groupName}
                  onChangeText={setGroupName}
                />
                <MaterialIcons name="shield" size={20} color="rgba(110,121,124,0.5)" />
              </View>
            </View>
          </View>

          {/* Members Section */}
          <View style={styles.membersSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Add Members</Text>
              <View style={styles.pillBadge}>
                <Text style={styles.pillBadgeText}>{selectedCount} Selected</Text>
              </View>
            </View>

            {/* Search */}
            <View style={styles.searchWrapper}>
              <MaterialIcons name="search" size={20} color={COLORS.outline} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search contacts..."
                placeholderTextColor={COLORS.outline}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="none"
              />
            </View>

            {/* Contacts List */}
            <View style={styles.contactsList}>
              {filteredContacts.length === 0 ? (
                <View style={styles.emptyWrap}>
                  <MaterialIcons name="person-off" size={40} color={COLORS.outline} />
                  <Text style={styles.emptyText}>
                    {searchQuery ? 'No contacts found' : 'No contacts yet. Add contacts first.'}
                  </Text>
                </View>
              ) : (
                filteredContacts.map((contact) => (
                  <TouchableOpacity
                    key={contact.uid}
                    activeOpacity={0.7}
                    onPress={() => handleToggleContact(contact.uid)}
                    style={[styles.contactItem, contact.selected && styles.contactItemSelected]}
                  >
                    {contact.selected && <View style={styles.selectionIndicator} />}

                    {contact.photoURL ? (
                      <Image source={{ uri: contact.photoURL }} style={styles.contactAvatar} />
                    ) : (
                      <View style={[styles.contactAvatar, { backgroundColor: COLORS.surfaceContainerLow, alignItems: 'center', justifyContent: 'center' }]}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.primary }}>
                          {contact.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.contactDetails}>
                      <Text style={styles.contactName}>{contact.fullName}</Text>
                      <Text style={styles.contactHandle}>
                        {contact.username ? `@${contact.username}` : contact.email}
                      </Text>
                    </View>

                    {contact.selected ? (
                      <View style={styles.checkboxChecked}>
                        <MaterialIcons name="check" size={14} color={COLORS.onPrimary} />
                      </View>
                    ) : (
                      <View style={styles.checkboxUnchecked} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>
        </ScrollView>
      )}

      {/* FAB */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          style={[styles.fabButton, selectedCount < 2 && styles.fabButtonDisabled]}
          activeOpacity={0.85}
          onPress={handleCreateGroup}
          disabled={selectedCount < 2 || creating}
        >
          {creating ? (
            <ActivityIndicator size="small" color={COLORS.onPrimary} />
          ) : (
            <>
              <MaterialIcons name="groups" size={22} color={COLORS.onPrimary} />
              <Text style={styles.fabText}>Create Group</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 140, alignItems: 'center' },

  identitySection: { width: '100%', maxWidth: 672, alignItems: 'center', marginBottom: 40,marginTop:30, },
  avatarPickerContainer: { width: 96, height: 96, borderRadius: 48, marginBottom: 24, position: 'relative' },
  avatarImage: { width: 96, height: 96, borderRadius: 48 },
  avatarImageBackground: {
    width: '100%',
    height: '100%',
    borderRadius: 48,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 2,
    borderColor: 'rgba(203, 219, 245, 0.5)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    padding: 6,
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  fieldGroup: { width: '100%' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: COLORS.onSurfaceVariant, marginLeft: 4, marginBottom: 8 },
  inputWrapper: {
    width: '100%',
    height: 56,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(203, 219, 245, 0.5)',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  input: { flex: 1, height: '100%', fontSize: 16, color: COLORS.onSurface },

  membersSection: { width: '100%', maxWidth: 672 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 16 },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '600', color: COLORS.onSurface },
  pillBadge: { backgroundColor: 'rgba(0, 95, 110, 0.1)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9999 },
  pillBadgeText: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: COLORS.primary },

  searchWrapper: {
    width: '100%',
    height: 48,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchInput: { flex: 1, height: '100%', fontSize: 14, color: COLORS.onSurface },

  contactsList: { width: '100%' },
  emptyWrap: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 14, color: COLORS.outline },

  contactItem: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 4,
    backgroundColor: 'transparent',
    position: 'relative',
  },
  contactItemSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(203, 219, 245, 0.5)',
    shadowColor: '#0b1c30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  selectionIndicator: {
    width: 4,
    backgroundColor: '#007a8c',
    borderRadius: 4,
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
  },
  contactAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.surfaceVariant },
  contactDetails: { flex: 1, marginLeft: 16, justifyContent: 'center' },
  contactName: { fontSize: 16, fontWeight: '600', color: COLORS.onSurface, lineHeight: 20 },
  contactHandle: { fontSize: 14, color: COLORS.onSurfaceVariant, marginTop: 2 },
  checkboxUnchecked: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#bec8cb' },
  checkboxChecked: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fabContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
  fabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 9999,
    shadowColor: '#007a8c',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 6,
  },
  fabButtonDisabled: { backgroundColor: '#bec8cb', shadowOpacity: 0 },
  fabText: { color: COLORS.onPrimary, fontSize: 18, fontWeight: '600', marginLeft: 12 },
});