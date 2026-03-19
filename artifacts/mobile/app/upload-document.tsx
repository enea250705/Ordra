import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCreateDocument, useUpdateDocument, analyzeDocument } from '@/hooks/useOrdra';
import Colors from '@/constants/colors';

const CATEGORIES = ['Identity', 'Finance', 'Property', 'Employment', 'Insurance', 'Medical', 'Other'];
const ANALYSIS_MESSAGES = [
  'Reading your document...',
  'Identifying key terms...',
  'Checking expiry dates...',
  'Looking for important clauses...',
  'Generating plain summary...',
];

export default function UploadDocumentScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'input' | 'analyzing' | 'done'>('input');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [text, setText] = useState('');
  const [analyzeMsg, setAnalyzeMsg] = useState(ANALYSIS_MESSAGES[0]);
  const [useAI, setUseAI] = useState(false);

  const createDoc = useCreateDocument();
  const updateDoc = useUpdateDocument();

  const handleSubmit = async () => {
    if (!name.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStep('analyzing');

    try {
      const doc = await createDoc.mutateAsync({
        name: name.trim(),
        category: category || 'Other',
        expiryDate: expiryDate || undefined,
      });

      if (useAI && text.trim() && doc?.id) {
        let msgIdx = 0;
        const interval = setInterval(() => {
          msgIdx = (msgIdx + 1) % ANALYSIS_MESSAGES.length;
          setAnalyzeMsg(ANALYSIS_MESSAGES[msgIdx]);
        }, 1500);

        await analyzeDocument(doc.id, text.trim(), category);
        clearInterval(interval);
      }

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
        <View style={styles.analyzeIcon}>
          <Ionicons name="sparkles" size={32} color={Colors.primary} />
        </View>
        <Text style={styles.analyzeTitle}>Analyzing Document</Text>
        <Text style={styles.analyzeMsg}>{analyzeMsg}</Text>
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (step === 'done') {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topPad }]}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
        </View>
        <Text style={styles.successTitle}>Document Saved</Text>
        <Text style={styles.successDesc}>
          {useAI ? 'Your document has been saved and analyzed by AI.' : 'Your document has been saved to your vault.'}
        </Text>
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }}
        >
          <Text style={styles.doneBtnText}>Back to Vault</Text>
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
        <Text style={styles.headerTitle}>Add Document</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.field}>
          <Text style={styles.label}>Document Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Passport, Car Insurance..."
            placeholderTextColor={Colors.textSecondary}
            autoFocus
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catContent}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat}
                style={[styles.catBtn, category === cat && styles.catBtnActive]}
                onPress={() => { Haptics.selectionAsync(); setCategory(cat === category ? '' : cat); }}
              >
                <Text style={[styles.catBtnText, category === cat && styles.catBtnTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Expiry Date (optional)</Text>
          <TextInput
            style={styles.input}
            value={expiryDate}
            onChangeText={setExpiryDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Colors.textSecondary}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'}
          />
        </View>

        {/* AI Analysis Toggle */}
        <TouchableOpacity
          style={[styles.aiToggle, useAI && styles.aiToggleActive]}
          onPress={() => { Haptics.selectionAsync(); setUseAI(!useAI); }}
          activeOpacity={0.8}
        >
          <View style={styles.aiToggleLeft}>
            <Ionicons name="sparkles-outline" size={20} color={useAI ? Colors.primary : Colors.textSecondary} />
            <View>
              <Text style={[styles.aiToggleTitle, useAI && styles.aiToggleTitleActive]}>AI Analysis</Text>
              <Text style={styles.aiToggleDesc}>Get a plain language summary and flag key terms</Text>
            </View>
          </View>
          <View style={[styles.toggle, useAI && styles.toggleActive]}>
            <View style={[styles.toggleThumb, useAI && styles.toggleThumbActive]} />
          </View>
        </TouchableOpacity>

        {useAI && (
          <View style={styles.field}>
            <Text style={styles.label}>Paste document text for AI analysis</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={text}
              onChangeText={setText}
              placeholder="Paste the text content of your document here..."
              placeholderTextColor={Colors.textSecondary}
              multiline
              textAlignVertical="top"
            />
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, !name.trim() && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={!name.trim()}
          activeOpacity={0.85}
        >
          <Ionicons name="save-outline" size={20} color="#fff" />
          <Text style={styles.submitBtnText}>Save Document</Text>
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
  field: { gap: 8 },
  label: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.textPrimary, fontFamily: 'Inter_400Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
  textArea: { height: 150, paddingTop: 14 },
  catScroll: { marginHorizontal: -4 },
  catContent: { gap: 8, paddingHorizontal: 4 },
  catBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card,
  },
  catBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textSecondary },
  catBtnTextActive: { color: '#fff' },
  aiToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.card, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: Colors.border, gap: 12,
  },
  aiToggleActive: { borderColor: Colors.primary },
  aiToggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  aiToggleTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary },
  aiToggleTitleActive: { color: Colors.primary },
  aiToggleDesc: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  toggle: {
    width: 44, height: 26, borderRadius: 13, backgroundColor: Colors.border,
    padding: 2, justifyContent: 'center',
  },
  toggleActive: { backgroundColor: Colors.primary },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
  toggleThumbActive: { alignSelf: 'flex-end' },
  submitBtn: {
    backgroundColor: Colors.primary, borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  analyzeIcon: {
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: Colors.primary + '22', alignItems: 'center', justifyContent: 'center',
  },
  analyzeTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  analyzeMsg: { fontSize: 15, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  successIcon: { marginBottom: 8 },
  successTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  successDesc: { fontSize: 15, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  doneBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 14, marginTop: 8 },
  doneBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
