import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useDocuments, useDeleteDocument, getDaysUntilExpiry, Document } from '@/hooks/useOrdra';
import { RiskBadge } from '@/components/ui/RiskBadge';
import Colors from '@/constants/colors';

const CATEGORIES = ['All', 'Identity', 'Finance', 'Property', 'Employment', 'Insurance', 'Medical', 'Other'];

function getDaysColor(days: number | null) {
  if (days === null) return Colors.textSecondary;
  if (days < 0) return Colors.danger;
  if (days < 30) return Colors.danger;
  if (days < 90) return Colors.warning;
  return Colors.success;
}

function DocCard({ doc }: { doc: Document }) {
  const days = getDaysUntilExpiry(doc.expiryDate);
  const flagCount = Array.isArray(doc.aiFlags) ? doc.aiFlags.length : 0;
  const deleteDoc = useDeleteDocument();

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Document', `Delete "${doc.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteDoc.mutate(doc.id),
      },
    ]);
  };

  return (
    <TouchableOpacity
      style={styles.docCard}
      onPress={() => router.push({ pathname: '/document/[id]', params: { id: doc.id } })}
      activeOpacity={0.8}
    >
      <View style={styles.docIcon}>
        <Ionicons name="document-outline" size={22} color={Colors.primary} />
      </View>
      <View style={styles.docInfo}>
        <View style={styles.docHeader}>
          <Text style={styles.docName} numberOfLines={1}>{doc.name}</Text>
          {doc.overallRisk && <RiskBadge risk={doc.overallRisk} size="sm" />}
        </View>
        <View style={styles.docMeta}>
          {doc.category && (
            <View style={styles.catChip}>
              <Text style={styles.catText}>{doc.category}</Text>
            </View>
          )}
          {days !== null && (
            <Text style={[styles.expiryText, { color: getDaysColor(days) }]}>
              {days < 0 ? `Expired ${Math.abs(days)}d ago` : days === 0 ? 'Expires today' : `${days}d left`}
            </Text>
          )}
          {flagCount > 0 && (
            <View style={styles.flagsBadge}>
              <Ionicons name="warning-outline" size={11} color={Colors.warning} />
              <Text style={styles.flagsText}>{flagCount} flag{flagCount > 1 ? 's' : ''}</Text>
            </View>
          )}
        </View>
        {doc.aiSummary && (
          <Text style={styles.docSummary} numberOfLines={2}>{doc.aiSummary}</Text>
        )}
      </View>
      <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
        <Feather name="trash-2" size={16} color={Colors.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function VaultScreen() {
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState('All');
  const { data: docs = [], isLoading, refetch } = useDocuments();

  const filtered = useMemo(() =>
    activeCategory === 'All' ? docs : docs.filter(d => d.category === activeCategory),
    [docs, activeCategory]
  );

  const grouped = useMemo(() => {
    const groups: Record<string, Document[]> = {};
    for (const doc of filtered) {
      const cat = doc.category ?? 'Uncategorized';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(doc);
    }
    return groups;
  }, [filtered]);

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad + 16 }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Document Vault</Text>
          <Text style={styles.subtitle}>{docs.length} document{docs.length !== 1 ? 's' : ''}</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/upload-document' as any); }}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Category filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catScroll}
        contentContainerStyle={styles.catContent}
      >
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.catBtn, activeCategory === cat && styles.catBtnActive]}
            onPress={() => { Haptics.selectionAsync(); setActiveCategory(cat); }}
          >
            <Text style={[styles.catBtnText, activeCategory === cat && styles.catBtnTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.primary} />}
      >
        {docs.length === 0 && !isLoading ? (
          <View style={styles.empty}>
            <Ionicons name="folder-open-outline" size={56} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No documents yet</Text>
            <Text style={styles.emptyDesc}>Upload your first document to get started</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/upload-document' as any)}>
              <Text style={styles.emptyBtnText}>Upload Document</Text>
            </TouchableOpacity>
          </View>
        ) : (
          Object.keys(grouped).map(group => (
            <View key={group} style={styles.group}>
              <Text style={styles.groupTitle}>{group}</Text>
              {grouped[group].map(doc => <DocCard key={doc.id} doc={doc} />)}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, marginBottom: 12 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  addBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  catScroll: { flexGrow: 0 },
  catContent: { paddingHorizontal: 20, gap: 8 },
  catBtn: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card,
  },
  catBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textSecondary },
  catBtnTextActive: { color: '#fff' },
  scroll: { flex: 1, marginTop: 14 },
  scrollContent: { paddingHorizontal: 20, gap: 20 },
  group: { gap: 10 },
  groupTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  docCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: Colors.card, borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: Colors.border,
  },
  docIcon: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: Colors.primary + '22',
    alignItems: 'center', justifyContent: 'center',
  },
  docInfo: { flex: 1, gap: 6 },
  docHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  docName: { flex: 1, fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  docMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  catChip: {
    backgroundColor: Colors.primary + '22', borderRadius: 6,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  catText: { fontSize: 10, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  expiryText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  flagsBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: Colors.warning + '22', borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  flagsText: { fontSize: 10, fontFamily: 'Inter_600SemiBold', color: Colors.warning },
  docSummary: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  deleteBtn: { padding: 4 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  emptyBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
