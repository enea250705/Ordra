import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCreateContract, analyzeContract } from '@/hooks/useOrdra';
import Colors from '@/constants/colors';

const ANALYSIS_MESSAGES = [
  'Reading the terms...',
  'Looking for hidden clauses...',
  'Checking renewal traps...',
  'Checking for penalty fees...',
  'Reviewing liability clauses...',
  'Assessing overall risk...',
];

export default function AnalyzeContractScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'input' | 'analyzing' | 'done'>('input');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [msgIdx, setMsgIdx] = useState(0);
  const createContract = useCreateContract();

  useEffect(() => {
    if (step !== 'analyzing') return;
    const interval = setInterval(() => setMsgIdx(i => (i + 1) % ANALYSIS_MESSAGES.length), 1400);
    return () => clearInterval(interval);
  }, [step]);

  const handleAnalyze = async () => {
    if (!name.trim() || !text.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStep('analyzing');

    try {
      const contract = await createContract.mutateAsync({ name: name.trim() });
      await analyzeContract(contract.id, text.trim());
      setStep('done');
    } catch (e) {
      console.error(e);
      setStep('input');
    }
  };

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  if (step === 'analyzing') {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topPad }]}>
        <View style={styles.analyzeRing}>
          <Ionicons name="sparkles" size={32} color={Colors.warning} />
        </View>
        <Text style={styles.analyzeTitle}>AI is Reading Your Contract</Text>
        <Text style={styles.analyzeMsg}>{ANALYSIS_MESSAGES[msgIdx]}</Text>
        <View style={styles.dotsRow}>
          {[0, 1, 2].map(i => (
            <View key={i} style={[styles.dot, msgIdx % 3 === i && styles.dotActive]} />
          ))}
        </View>
        <Text style={styles.analyzeNote}>This usually takes 10–30 seconds</Text>
      </View>
    );
  }

  if (step === 'done') {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topPad }]}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
        </View>
        <Text style={styles.successTitle}>Analysis Complete</Text>
        <Text style={styles.successDesc}>AI has reviewed your contract and flagged any important clauses.</Text>
        <TouchableOpacity
          style={styles.viewBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.replace('/(tabs)/contracts'); }}
        >
          <Text style={styles.viewBtnText}>View Results</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => { router.back(); }}
        >
          <Text style={styles.secondaryBtnText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analyze Contract</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Info */}
        <View style={styles.infoCard}>
          <Ionicons name="sparkles-outline" size={20} color={Colors.warning} />
          <Text style={styles.infoText}>
            Paste any contract or legal document. AI will identify risky clauses, auto-renewal terms, penalty fees, and explain everything in plain language.
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Contract Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Gym Membership, Lease Agreement..."
            placeholderTextColor={Colors.textSecondary}
            autoFocus
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Contract Text *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={text}
            onChangeText={setText}
            placeholder="Paste your contract text here..."
            placeholderTextColor={Colors.textSecondary}
            multiline
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{text.length} characters</Text>
        </View>

        <TouchableOpacity
          style={[styles.analyzeBtn, (!name.trim() || !text.trim()) && styles.analyzeBtnDisabled]}
          onPress={handleAnalyze}
          disabled={!name.trim() || !text.trim()}
          activeOpacity={0.85}
        >
          <Ionicons name="sparkles" size={20} color="#fff" />
          <Text style={styles.analyzeBtnText}>Analyze with AI</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 20 },
  infoCard: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start',
    backgroundColor: Colors.warning + '22', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: Colors.warning + '44',
  },
  infoText: { flex: 1, fontSize: 13, color: Colors.textPrimary, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  field: { gap: 8 },
  label: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.textPrimary, fontFamily: 'Inter_400Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
  textArea: { height: 220, paddingTop: 14 },
  charCount: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'right' },
  analyzeBtn: {
    backgroundColor: Colors.warning, borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  analyzeBtnDisabled: { opacity: 0.5 },
  analyzeBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  analyzeRing: {
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: Colors.warning + '22', alignItems: 'center', justifyContent: 'center',
  },
  analyzeTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.textPrimary, textAlign: 'center' },
  analyzeMsg: { fontSize: 16, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  dotsRow: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  dotActive: { backgroundColor: Colors.warning },
  analyzeNote: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  successIcon: { marginBottom: 8 },
  successTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  successDesc: { fontSize: 15, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  viewBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 14, marginTop: 8, minWidth: 180, alignItems: 'center' },
  viewBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  secondaryBtn: { paddingVertical: 12, alignItems: 'center' },
  secondaryBtnText: { fontSize: 15, color: Colors.textSecondary, fontFamily: 'Inter_500Medium' },
});
