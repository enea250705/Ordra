import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useDocuments, useDeleteDocument, getDaysUntilExpiry, AIFlag, KeyTerm } from '@/hooks/useOrdra';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { Card } from '@/components/ui/Card';
import Colors from '@/constants/colors';

const SEVERITY_COLOR: Record<string, string> = {
  high: Colors.danger,
  medium: Colors.warning,
  low: Colors.success,
};

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: docs = [] } = useDocuments();
  const deleteDoc = useDeleteDocument();

  const doc = useMemo(() => docs.find(d => d.id === id), [docs, id]);
  const flags: AIFlag[] = Array.isArray(doc?.aiFlags) ? (doc.aiFlags as AIFlag[]) : [];
  const keyTerms: KeyTerm[] = Array.isArray(doc?.aiKeyTerms) ? (doc.aiKeyTerms as KeyTerm[]) : [];
  const days = getDaysUntilExpiry(doc?.expiryDate);

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  if (!doc) {
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.notFound}>
          <Ionicons name="document-outline" size={48} color={Colors.textSecondary} />
          <Text style={styles.notFoundText}>Document not found</Text>
        </View>
      </View>
    );
  }

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Document', `Delete "${doc.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          deleteDoc.mutate(doc.id);
          router.back();
        }
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{doc.name}</Text>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Risk banner */}
        {doc.overallRisk && (
          <View style={[styles.riskBanner, { backgroundColor: SEVERITY_COLOR[doc.overallRisk] + '22', borderColor: SEVERITY_COLOR[doc.overallRisk] + '44' }]}>
            <RiskBadge risk={doc.overallRisk} />
            {doc.overallRisk === 'high' && <Text style={[styles.riskText, { color: Colors.danger }]}>Needs attention</Text>}
          </View>
        )}

        {/* Summary */}
        {doc.aiSummary && (
          <Card style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Ionicons name="sparkles-outline" size={16} color={Colors.primary} />
              <Text style={styles.summaryLabel}>AI Summary</Text>
            </View>
            <Text style={styles.summaryText}>{doc.aiSummary}</Text>
          </Card>
        )}

        {/* Key Dates */}
        <Card>
          <Text style={styles.cardTitle}>Key Dates</Text>
          <View style={styles.datesGrid}>
            {doc.expiryDate && (
              <View style={styles.dateItem}>
                <Text style={styles.dateLabel}>Expires</Text>
                <Text style={[styles.dateValue, days !== null && days < 30 ? { color: Colors.danger } : {}]}>
                  {new Date(doc.expiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
                {days !== null && (
                  <Text style={[styles.daysLeft, { color: days < 0 ? Colors.danger : days < 30 ? Colors.danger : days < 90 ? Colors.warning : Colors.success }]}>
                    {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today' : `${days}d left`}
                  </Text>
                )}
              </View>
            )}
            {doc.noticePeriodDays && (
              <View style={styles.dateItem}>
                <Text style={styles.dateLabel}>Notice Period</Text>
                <Text style={styles.dateValue}>{doc.noticePeriodDays} days</Text>
              </View>
            )}
            {doc.category && (
              <View style={styles.dateItem}>
                <Text style={styles.dateLabel}>Category</Text>
                <Text style={styles.dateValue}>{doc.category}</Text>
              </View>
            )}
          </View>
        </Card>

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
            <Text style={styles.sectionTitle}>
              {flags.length} Flag{flags.length > 1 ? 's' : ''} Found
            </Text>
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
            AI analysis is for informational purposes only. Always consult a qualified professional for legal or financial advice.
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
  headerTitle: { flex: 1, fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  deleteBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  riskBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 12, padding: 14, borderWidth: 1,
  },
  riskText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  summaryCard: { gap: 10 },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  summaryText: { fontSize: 15, color: Colors.textPrimary, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  cardTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', color: Colors.textPrimary, marginBottom: 12 },
  datesGrid: { gap: 12 },
  dateItem: { gap: 2 },
  dateLabel: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textTransform: 'uppercase', letterSpacing: 0.5 },
  dateValue: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  daysLeft: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  termRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 8, gap: 12 },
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
