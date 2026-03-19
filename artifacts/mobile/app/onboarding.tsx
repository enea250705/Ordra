import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import { useCreateHealthCheckup } from '@/hooks/useOrdra';
import Colors from '@/constants/colors';

const LIFE_SITUATIONS = [
  { key: 'rentHome', label: 'Rent home', icon: 'home-outline' },
  { key: 'ownHome', label: 'Own home', icon: 'home' },
  { key: 'haveCar', label: 'Have a car', icon: 'car-outline' },
  { key: 'employed', label: 'Employed', icon: 'briefcase-outline' },
  { key: 'selfEmployed', label: 'Self-employed', icon: 'business-outline' },
  { key: 'haveChildren', label: 'Have children', icon: 'people-outline' },
  { key: 'expat', label: 'Expat', icon: 'airplane-outline' },
  { key: 'manageOthers', label: "Manage someone's docs", icon: 'person-add-outline' },
];

const DEFAULT_CHECKUPS = [
  { type: 'GP / Doctor', icon: 'medical-outline' },
  { type: 'Dentist', icon: 'fitness-outline' },
  { type: 'Optician', icon: 'eye-outline' },
  { type: 'Dermatologist', icon: 'body-outline' },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const [situation, setSituation] = useState<Record<string, boolean>>({});
  const [checkupDates, setCheckupDates] = useState<Record<string, string>>({});
  const { userProfile, updateProfile } = useAuth();
  const createCheckup = useCreateHealthCheckup();
  const insets = useSafeAreaInsets();

  const toggleSituation = (key: string) => {
    Haptics.selectionAsync();
    setSituation(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNext = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 1) {
      await updateProfile({ lifeSituation: situation });
    }
    if (step < 2) {
      setStep(s => s + 1);
    } else {
      // Final step — save checkups and finish
      for (const c of DEFAULT_CHECKUPS) {
        const lastVisitDate = checkupDates[c.type] || undefined;
        await createCheckup.mutateAsync({ checkupType: c.type, lastVisitDate });
      }
      await updateProfile({ onboardingComplete: true });
      router.replace('/(tabs)');
    }
  };

  const steps = [
    { title: 'Welcome to Ordra', subtitle: `Hi ${userProfile?.fullName?.split(' ')[0] ?? 'there'}! Let's set up your life in 2 minutes.` },
    { title: 'Your life situation', subtitle: 'Select everything that applies to you.' },
    { title: 'Health checkups', subtitle: 'When did you last visit these specialists?' },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      {/* Progress */}
      <View style={styles.progressRow}>
        {steps.map((_, i) => (
          <View key={i} style={[styles.progressDot, i === step && styles.progressDotActive, i < step && styles.progressDotDone]} />
        ))}
      </View>

      <Text style={styles.stepTitle}>{steps[step].title}</Text>
      <Text style={styles.stepSubtitle}>{steps[step].subtitle}</Text>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <View style={styles.grid}>
            {LIFE_SITUATIONS.map(s => (
              <TouchableOpacity
                key={s.key}
                style={[styles.chip, situation[s.key] && styles.chipActive]}
                onPress={() => toggleSituation(s.key)}
                activeOpacity={0.8}
              >
                <Ionicons name={s.icon as any} size={20} color={situation[s.key] ? '#fff' : Colors.textSecondary} />
                <Text style={[styles.chipText, situation[s.key] && styles.chipTextActive]}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 2 && (
          <View style={styles.checkupList}>
            {DEFAULT_CHECKUPS.map(c => (
              <View key={c.type} style={styles.checkupItem}>
                <View style={styles.checkupIcon}>
                  <Ionicons name={c.icon as any} size={20} color={Colors.primary} />
                </View>
                <View style={styles.checkupInfo}>
                  <Text style={styles.checkupName}>{c.type}</Text>
                  <TextInput
                    style={styles.dateInput}
                    value={checkupDates[c.type] ?? ''}
                    onChangeText={t => setCheckupDates(prev => ({ ...prev, [c.type]: t }))}
                    placeholder="YYYY-MM-DD (optional)"
                    placeholderTextColor={Colors.textSecondary}
                    keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {step === 0 && (
          <View style={styles.welcomeIllustration}>
            <View style={styles.bigLogo}>
              <View style={styles.bigLogoSquare} />
            </View>
            <Text style={styles.welcomeDesc}>
              Ordra keeps your documents, contracts, and health in one secure place — with AI that explains everything in plain language.
            </Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity style={styles.nextBtn} onPress={handleNext} activeOpacity={0.85}>
        <Text style={styles.nextBtnText}>{step === 2 ? "Done — take me to Ordra" : "Continue"}</Text>
        <Ionicons name={step === 2 ? 'checkmark' : 'arrow-forward'} size={18} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24, gap: 8 },
  progressRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  progressDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  progressDotActive: { backgroundColor: Colors.primary, width: 24 },
  progressDotDone: { backgroundColor: Colors.primary + '66' },
  stepTitle: { fontSize: 26, fontFamily: 'Inter_700Bold', color: Colors.textPrimary, marginBottom: 4 },
  stepSubtitle: { fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginBottom: 16 },
  scroll: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 16 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  checkupList: { gap: 12, paddingBottom: 16 },
  checkupItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.card, borderRadius: 12,
    padding: 14, borderWidth: 1, borderColor: Colors.border,
  },
  checkupIcon: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: Colors.primary + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  checkupInfo: { flex: 1, gap: 6 },
  checkupName: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  dateInput: {
    fontSize: 13, color: Colors.textPrimary, fontFamily: 'Inter_400Regular',
    borderBottomWidth: 1, borderBottomColor: Colors.border, paddingVertical: 4,
  },
  welcomeIllustration: { alignItems: 'center', paddingVertical: 32, gap: 20 },
  bigLogo: {
    width: 100, height: 100, borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  bigLogoSquare: { width: 44, height: 44, backgroundColor: '#fff', borderRadius: 8 },
  welcomeDesc: {
    fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.textSecondary,
    textAlign: 'center', lineHeight: 24,
  },
  nextBtn: {
    backgroundColor: Colors.primary, borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12,
  },
  nextBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
