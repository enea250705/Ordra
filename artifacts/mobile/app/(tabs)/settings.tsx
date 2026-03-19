import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import Colors from '@/constants/colors';

function SettingRow({ icon, label, value, onPress, destructive }: {
  icon: string; label: string; value?: string;
  onPress?: () => void; destructive?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7} disabled={!onPress}>
      <View style={[styles.rowIcon, destructive && styles.rowIconDestructive]}>
        <Ionicons name={icon as any} size={18} color={destructive ? Colors.danger : Colors.primary} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, destructive && styles.rowLabelDestructive]}>{label}</Text>
        {value && <Text style={styles.rowValue}>{value}</Text>}
      </View>
      {onPress && <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />}
    </TouchableOpacity>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { userProfile, signOut } = useAuth();
  const qc = useQueryClient();

  const handleSignOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          qc.clear();
          await signOut();
        },
      },
    ]);
  };

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 100 }
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Settings</Text>

      <Section title="Account">
        <SettingRow icon="person-outline" label="Name" value={userProfile?.fullName ?? '—'} />
        <View style={styles.divider} />
        <SettingRow icon="globe-outline" label="Country" value={userProfile?.country ?? 'Not set'} />
      </Section>

      <Section title="Privacy">
        <SettingRow
          icon="shield-outline"
          label="Privacy Policy"
          onPress={() => Haptics.selectionAsync()}
        />
        <View style={styles.divider} />
        <SettingRow
          icon="download-outline"
          label="Export My Data"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            Alert.alert('Export Data', 'Data export functionality coming soon.');
          }}
        />
      </Section>

      <Section title="About">
        <SettingRow icon="information-circle-outline" label="Version" value="1.0.0" />
        <View style={styles.divider} />
        <SettingRow icon="sparkles-outline" label="Powered by AI" value="GPT-5.2" />
      </Section>

      <Section title="Account Actions">
        <SettingRow
          icon="log-out-outline"
          label="Sign Out"
          onPress={handleSignOut}
          destructive
        />
      </Section>

      <View style={styles.footer}>
        <View style={styles.logoRow}>
          <View style={styles.logoBox}><View style={styles.logoSquare} /></View>
          <Text style={styles.logoText}>Ordra</Text>
        </View>
        <Text style={styles.footerText}>Everything in order.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, gap: 24 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  section: { gap: 8 },
  sectionTitle: {
    fontSize: 12, fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8,
    paddingHorizontal: 4,
  },
  sectionCard: {
    backgroundColor: Colors.card, borderRadius: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
  },
  rowIcon: {
    width: 34, height: 34, borderRadius: 9,
    backgroundColor: Colors.primary + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  rowIconDestructive: { backgroundColor: Colors.danger + '22' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, fontFamily: 'Inter_500Medium', color: Colors.textPrimary },
  rowLabelDestructive: { color: Colors.danger },
  rowValue: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: 14 },
  footer: { alignItems: 'center', gap: 8, paddingTop: 8 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoBox: {
    width: 28, height: 28, borderRadius: 7, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  logoSquare: { width: 12, height: 12, backgroundColor: '#fff', borderRadius: 2 },
  logoText: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  footerText: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
});
