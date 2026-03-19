import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, Alert, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useContracts, useDeleteContract, Contract } from '@/hooks/useOrdra';
import { RiskBadge } from '@/components/ui/RiskBadge';
import Colors from '@/constants/colors';

function ContractCard({ contract }: { contract: Contract }) {
  const flagCount = Array.isArray(contract.aiFlags) ? contract.aiFlags.length : 0;
  const deleteContract = useDeleteContract();

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Contract', `Delete "${contract.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteContract.mutate(contract.id) },
    ]);
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/contract/[id]', params: { id: contract.id } })}
      activeOpacity={0.8}
    >
      <View style={styles.cardIcon}>
        <Ionicons name="document-text-outline" size={22} color={Colors.warning} />
      </View>
      <View style={styles.cardInfo}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardName} numberOfLines={1}>{contract.name}</Text>
          {contract.overallRisk && <RiskBadge risk={contract.overallRisk} size="sm" />}
        </View>
        {flagCount > 0 && (
          <View style={styles.flagsRow}>
            <Ionicons name="warning-outline" size={12} color={Colors.warning} />
            <Text style={styles.flagsText}>{flagCount} clause{flagCount > 1 ? 's' : ''} flagged</Text>
          </View>
        )}
        {contract.aiSummary && (
          <Text style={styles.summary} numberOfLines={2}>{contract.aiSummary}</Text>
        )}
        {!contract.aiSummary && (
          <Text style={styles.noAnalysis}>Not analyzed yet</Text>
        )}
      </View>
      <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
        <Feather name="trash-2" size={16} color={Colors.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function ContractsScreen() {
  const insets = useSafeAreaInsets();
  const { data: contracts = [], isLoading, refetch } = useContracts();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad + 16 }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Contracts</Text>
          <Text style={styles.subtitle}>{contracts.length} analyzed</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/analyze-contract' as any); }}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.primary} />}
      >
        {contracts.length === 0 && !isLoading ? (
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={56} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No contracts yet</Text>
            <Text style={styles.emptyDesc}>Paste a contract and AI will explain it in plain language</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/analyze-contract' as any)}>
              <Text style={styles.emptyBtnText}>Analyze a Contract</Text>
            </TouchableOpacity>
          </View>
        ) : (
          contracts.map(c => <ContractCard key={c.id} contract={c} />)
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, marginBottom: 16 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, gap: 12 },
  card: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: Colors.card, borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: Colors.border,
  },
  cardIcon: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: Colors.warning + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 6 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName: { flex: 1, fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  flagsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flagsText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: Colors.warning },
  summary: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  noAnalysis: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', fontStyle: 'italic' },
  deleteBtn: { padding: 4 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center', paddingHorizontal: 20 },
  emptyBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
