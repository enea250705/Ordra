import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useContracts, useDeleteContract, AIFlag, KeyTerm } from '@/hooks/useOrdra';
import { Card } from '@/components/ui/Card';
import Colors from '@/constants/colors';

const SEVERITY_COLOR: Record<string, string> = {
  high: Colors.danger,
  medium: Colors.warning,
  low: Colors.success,
};

export default function ContractDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: contracts = [] } = useContracts();
  const deleteContract = useDeleteContract();

  const contract = useMemo(() => contracts.find(c => c.id === id), [contracts, id]);
  const flags: AIFlag[] = Array.isArray(contract?.aiFlags) ? (contract.aiFlags as AIFlag[]) : [];
  const keyTerms: KeyTerm[] = Array.isArray(contract?.aiKeyTerms) ? (contract.aiKeyTerms as KeyTerm[]) : [];

  const riskColor = contract?.overallRisk ? SEVERITY_COLOR[contract.overallRisk] : Colors.textSecondary;
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  if (!contract) {
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.notFound}>
          <Ionicons name="document-text-outline" size={48} color={Colors.textSecondary} />
          <Text style={styles.notFoundText}>Contract not found</Text>
        </View>
      </View>
    );
  }

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Contract', `Delete "${contract.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deleteContract.mutate(contract.id); router.back(); } },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtnBox} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{contract.name}</Text>
        <TouchableOpacity style={styles.backBtnBox} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Risk banner */}
        {contract.overallRisk && (
          <View style={[styles.riskBanner, { backgroundColor: riskColor + '22' }]}>
            <Ionicons name="shield-outline" size={20} color={riskColor} />
            <View>
              <Text style={[styles.riskLevel, { color: riskColor }]}>
                {contract.overallRisk.charAt(0).toUpperCase() + contract.overallRisk.slice(1)} Risk
              </Text>
            </View>
          </View>
        )}

        {/* Summary */}
        {contract.aiSummary ? (
          <Card style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Ionicons name="sparkles-outline" size={16} color={Colors.primary} />
              <Text style={styles.summaryLabel}>Plain Language Summary</Text>
            </View>
            <Text style={styles.summaryText}>{contract.aiSummary}</Text>
          </Card>
        ) : (
          <Card>
            <Text style={styles.noAnalysis}>No AI analysis available. Re-analyze this contract to see a summary.</Text>
          </Card>
        )}

        {/* Key Terms */}
        {keyTerms.length > 0 && (
          <Card>
            <Text style={styles.cardTitle}>Key Terms</Text>
            {keyTerms.map((term, i) => (
              <View key={i}>
                <View style={styles.termRow}>
                  <Text style={styles.termLabel}>{term.label}</Text>
                  <Text style={styles.termValue}>{term.value}</Text>
                </View>
                {i < keyTerms.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </Card>
        )}

        {/* Flags */}
        {flags.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{flags.length} Clause{flags.length > 1 ? 's' : ''} Flagged</Text>
            {flags.map((flag, i) => (
              <View key={i} style={[styles.flagCard, { borderLeftColor: SEVERITY_COLOR[flag.severity] }]}>
                <View style={styles.flagHeader}>
                  <Text style={[styles.flagTitle, { color: SEVERITY_COLOR[flag.severity] }]}>{flag.title}</Text>
                  <View style={[styles.severityBadge, { backgroundColor: SEVERITY_COLOR[flag.severity] + '22' }]}>
                    <Text style={[styles.severityText, { color: SEVERITY_COLOR[flag.severity] }]}>{flag.severity}</Text>
                  </View>
                </View>
                {flag.quote && (
                  <View style={styles.quoteBox}>
                    <Text style={styles.quoteText}>"{flag.quote}"</Text>
                  </View>
                )}
                <Text style={styles.flagExplanation}>{flag.explanation}</Text>
              </View>
            ))}
          </View>
        )}

        {/* AI Disclaimer */}
        <View style={styles.disclaimer}>
          <Ionicons name="information-circle-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.disclaimerText}>
            AI analysis is for informational purposes only and does not constitute legal advice. Always consult a qualified solicitor or legal professional before signing any contract.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backBtnBox: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  riskBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 12, padding: 16,
  },
  riskLevel: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  summaryCard: { gap: 10 },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  summaryText: { fontSize: 15, color: Colors.textPrimary, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  noAnalysis: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', fontStyle: 'italic' },
  cardTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', color: Colors.textPrimary, marginBottom: 12 },
  termRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  termLabel: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', flex: 1 },
  termValue: { fontSize: 14, color: Colors.textPrimary, fontFamily: 'Inter_600SemiBold', flex: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: Colors.border },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  flagCard: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 3, gap: 10,
  },
  flagHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flagTitle: { flex: 1, fontSize: 14, fontFamily: 'Inter_700Bold' },
  severityBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  severityText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textTransform: 'capitalize' },
  quoteBox: {
    backgroundColor: Colors.background, borderRadius: 8, padding: 10,
    borderLeftWidth: 2, borderLeftColor: Colors.border,
  },
  quoteText: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', fontStyle: 'italic', lineHeight: 18 },
  flagExplanation: { fontSize: 13, color: Colors.textPrimary, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  disclaimer: {
    flexDirection: 'row', gap: 6, alignItems: 'flex-start',
    backgroundColor: Colors.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  disclaimerText: { flex: 1, fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  notFoundText: { fontSize: 16, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
});
