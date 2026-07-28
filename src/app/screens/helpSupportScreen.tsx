import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Constants from 'expo-constants';

export default function HelpSupportScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const faqs = [
    { id: 1, question: 'How to connect to a secure VPN?', answer: 'Open the VPN tab, select your preferred server location, and tap the connect button. Your connection will be encrypted within seconds.' },
    { id: 2, question: 'Billing and Subscription questions', answer: 'You can manage your subscription from the Profile screen. We support monthly and annual plans with secure payment processing.' },
    { id: 3, question: 'Can I use ChatVPN on multiple devices?', answer: 'Yes! Your ChatVPN account supports up to 5 simultaneous device connections across iOS, Android, and desktop platforms.' },
    { id: 4, question: 'Why is my connection slow?', answer: 'Try switching to a server closer to your location. You can also enable the "Optimize Speed" option in VPN settings for better performance.' },
    { id: 5, question: 'How do I enable Ghost Mode?', answer: 'Go to Privacy Settings and toggle on Ghost Mode. This will hide your typing status and online presence from other users.' },
    { id: 6, question: 'Is my chat data end-to-end encrypted?', answer: 'Yes. All messages are encrypted with AES-256 before leaving your device. We cannot read your messages even if we wanted to.' },
  ];

  const filteredFaqs = searchQuery.trim()
    ? faqs.filter((f) => f.question.toLowerCase().includes(searchQuery.toLowerCase()) || f.answer.toLowerCase().includes(searchQuery.toLowerCase()))
    : faqs;

  const toggleFaq = (id: number) => setExpandedFaq(expandedFaq === id ? null : id);

  const handleLiveChat = () => {
    Alert.alert('Live Chat', 'Connecting to support agent...', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open', onPress: () => Linking.openURL('mailto:support@chatvpn.com?subject=Live Chat Request') },
    ]);
  };

  const handleEmailSupport = () => {
    Linking.openURL('mailto:support@chatvpn.com?subject=Support Request');
  };

  const handleReportIssue = () => {
    Alert.alert('Report an Issue', 'Send bug report to support@chatvpn.com?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send Email', onPress: () => Linking.openURL('mailto:support@chatvpn.com?subject=Bug Report') },
    ]);
  };

  const openTerms = () => Linking.openURL('https://chatvpn.com/terms');
  const openPrivacy = () => Linking.openURL('https://chatvpn.com/privacy');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Help & Support</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.subtitle}>How can we help?</Text>

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#888" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for help topics..."
            placeholderTextColor="#aaa"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Support Options */}
        <View style={styles.supportCard}>
          <SupportOption icon="chatbubble-ellipses" color={ACCENT} bg="#E8F4F3" title="Live Chat" desc="Instant support from experts" onPress={handleLiveChat} />
          <View style={styles.supportDivider} />
          <SupportOption icon="mail" color="#7C3AED" bg="#F3E8FF" title="Contact Support" desc="Get a reply within 24 hours" onPress={handleEmailSupport} />
          <View style={styles.supportDivider} />
          <SupportOption icon="bug" color="#D32F2F" bg="#FFF5F5" title="Report an Issue" desc="Help us improve the app" onPress={handleReportIssue} />
        </View>

        {/* FAQ */}
        <Text style={styles.faqHeader}>Frequently Asked Questions</Text>
        {filteredFaqs.map((faq) => (
          <TouchableOpacity key={faq.id} style={styles.faqItem} onPress={() => toggleFaq(faq.id)} activeOpacity={0.8}>
            <View style={styles.faqRow}>
              <Text style={styles.faqQuestion}>{faq.question}</Text>
              <Ionicons name={expandedFaq === faq.id ? 'chevron-up' : 'chevron-down'} size={20} color="#888" />
            </View>
            {expandedFaq === faq.id && <Text style={styles.faqAnswer}>{faq.answer}</Text>}
          </TouchableOpacity>
        ))}

        {filteredFaqs.length === 0 && (
          <View style={styles.emptyWrap}>
            <Ionicons name="search-circle" size={40} color="#ccc" />
            <Text style={styles.emptyText}>No results found</Text>
          </View>
        )}

        {/* Banner */}
        <View style={styles.bannerCard}>
          <View style={styles.bannerHeader}>
            <Ionicons name="shield-checkmark" size={14} color={ACCENT} />
            <Text style={styles.bannerLabel}>Your Connection is Protected</Text>
          </View>
          <View style={styles.bannerShield}>
            <Ionicons name="shield" size={60} color={ACCENT} />
          </View>
          <Text style={styles.bannerTitle}>Active Security Shield</Text>
          <Text style={styles.bannerSubtitle}>Advanced VPN Protection</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.versionText}>Version {appVersion}</Text>
          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={openTerms}><Text style={styles.footerLink}>Terms of Service</Text></TouchableOpacity>
            <TouchableOpacity onPress={openPrivacy}><Text style={styles.footerLink}>Privacy Policy</Text></TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SupportOption({ icon, color, bg, title, desc, onPress }: any) {
  return (
    <TouchableOpacity style={styles.supportOption} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.supportIconBg, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.supportTitle, { color }]}>{title}</Text>
        <Text style={styles.supportDesc}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#ccc" />
    </TouchableOpacity>
  );
}

const ACCENT = '#0F6E6E';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginLeft: -10 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: ACCENT },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 16 },

  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 24, borderWidth: 1, borderColor: '#E0E0E0' },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: '#1a1a2e' },

  supportCard: { backgroundColor: '#fff', borderRadius: 20, marginBottom: 24, elevation: 2 },
  supportOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 16 },
  supportDivider: { height: 1, backgroundColor: '#F5F7FA', marginHorizontal: 16 },
  supportIconBg: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  supportTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  supportDesc: { fontSize: 13, color: '#888' },

  faqHeader: { fontSize: 16, fontWeight: '700', color: '#1a1a2e', marginBottom: 14 },
  faqItem: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10, elevation: 1 },
  faqRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  faqQuestion: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1a1a2e', paddingRight: 12, lineHeight: 22 },
  faqAnswer: { fontSize: 14, color: '#666', lineHeight: 20, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0' },

  emptyWrap: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: '#888', marginTop: 8 },

  bannerCard: { backgroundColor: '#E8F4F3', borderRadius: 20, padding: 20, marginTop: 10, marginBottom: 24, alignItems: 'center' },
  bannerHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  bannerLabel: { fontSize: 12, fontWeight: '600', color: ACCENT, marginLeft: 6 },
  bannerShield: { width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(0,109,119,0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  bannerTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  bannerSubtitle: { fontSize: 13, color: '#888' },

  footer: { alignItems: 'center', marginBottom: 20 },
  versionText: { fontSize: 13, color: '#888', marginBottom: 10 },
  footerLinks: { flexDirection: 'row', gap: 16 },
  footerLink: { fontSize: 13, color: ACCENT, fontWeight: '600' },
});