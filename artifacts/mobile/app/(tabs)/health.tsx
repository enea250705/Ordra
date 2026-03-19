import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, Modal, TextInput, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  useHealthCheckups, useCreateHealthCheckup, useUpdateHealthCheckup, useDeleteHealthCheckup,
  getCheckupStatus, HealthCheckup,
} from '@/hooks/useOrdra';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { StatusBadge } from '@/components/ui/StatusBadge';
import Colors from '@/constants/colors';

const CHECKUP_ICONS: Record<string, string> = {
  'GP / Doctor': 'medical',
  'Dentist': 'happy',
  'Optician': 'eye',
  'Dermatologist': 'body',
};

function CheckupCard({ checkup, onVisit }: { checkup: HealthCheckup; onVisit: (c: HealthCheckup) => void }) {
  const status = getCheckupStatus(checkup);
  const deleteCheckup = useDeleteHealthCheckup();

  const nextDueDate = useMemo(() => {
    if (!checkup.lastVisitDate) return null;
    const d = new Date(checkup.lastVisitDate);
    d.setMonth(d.getMonth() + (checkup.recommendedIntervalMonths ?? 12));
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }, [checkup]);

  const lastVisitDisplay = checkup.lastVisitDate
    ? new Date(checkup.lastVisitDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Never';

  const iconName = CHECKUP_ICONS[checkup.checkupType] ?? 'medical-outline';

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.iconBox}>
          <Ionicons name={iconName as any} size={22} color={Colors.success} />
        </View>
        <View style={styles.cardMain}>
          <View style={styles.cardHeader}>
            <Text style={styles.checkupName}>{checkup.checkupType}</Text>
            <StatusBadge status={status} />
          </View>
          <Text style={styles.lastVisit}>Last visit: {lastVisitDisplay}</Text>
          {nextDueDate && <Text style={styles.nextDue}>Next due: {nextDueDate}</Text>}
        </View>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.visitBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onVisit(checkup); }}
          activeOpacity={0.8}
        >
          <Ionicons name="checkmark" size={16} color={Colors.primary} />
          <Text style={styles.visitBtnText}>Mark as Visited</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            Alert.alert('Delete', `Remove ${checkup.checkupType}?`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteCheckup.mutate(checkup.id) },
            ]);
          }}
        >
          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function HealthScreen() {
  const insets = useSafeAreaInsets();
  const { data: checkups = [], isLoading, refetch } = useHealthCheckups();
  const createCheckup = useCreateHealthCheckup();
  const updateCheckup = useUpdateHealthCheckup();

  const [visitModal, setVisitModal] = useState<HealthCheckup | null>(null);
  const [visitDate, setVisitDate] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [newType, setNewType] = useState('');
  const [newDate, setNewDate] = useState('');

  const score = useMemo(() => {
    if (checkups.length === 0) return 0;
    const upToDate = checkups.filter(c => getCheckupStatus(c) === 'ok').length;
    return Math.round((upToDate / checkups.length) * 100);
  }, [checkups]);

  const handleMarkVisited = async () => {
    if (!visitModal || !visitDate.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updateCheckup.mutateAsync({ id: visitModal.id, lastVisitDate: visitDate.trim() });
    setVisitModal(null);
    setVisitDate('');
  };

  const handleAdd = async () => {
    if (!newType.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await createCheckup.mutateAsync({
      checkupType: newType.trim(),
      lastVisitDate: newDate.trim() || undefined,
    });
    setAddModal(false);
    setNewType('');
    setNewDate('');
  };

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const statusCounts = {
    ok: checkups.filter(c => getCheckupStatus(c) === 'ok').length,
    dueSoon: checkups.filter(c => getCheckupStatus(c) === 'due-soon').length,
    overdue: checkups.filter(c => getCheckupStatus(c) === 'overdue').length,
  };

  return (
    <View style={[styles.container, { paddingTop: topPad + 16 }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Health</Text>
          <Text style={styles.subtitle}>{checkups.length} checkups tracked</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setAddModal(true); }}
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
        {/* Score */}
        <View style={styles.scoreCard}>
          <ScoreRing score={score} size={100} label={`${statusCounts.ok} of ${checkups.length} current`} />
          <View style={styles.scoreStats}>
            <View style={styles.statItem}>
              <View style={[styles.statDot, { backgroundColor: Colors.success }]} />
              <Text style={styles.statLabel}>{statusCounts.ok} Up to date</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statDot, { backgroundColor: Colors.warning }]} />
              <Text style={styles.statLabel}>{statusCounts.dueSoon} Due soon</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statDot, { backgroundColor: Colors.danger }]} />
              <Text style={styles.statLabel}>{statusCounts.overdue} Overdue</Text>
            </View>
          </View>
        </View>

        {checkups.length === 0 && !isLoading ? (
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={56} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No checkups tracked</Text>
            <Text style={styles.emptyDesc}>Add your health checkups to stay on top of your wellbeing</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setAddModal(true)}>
              <Text style={styles.emptyBtnText}>Add Checkup</Text>
            </TouchableOpacity>
          </View>
        ) : (
          checkups.map(c => (
            <CheckupCard key={c.id} checkup={c} onVisit={(ck) => { setVisitModal(ck); setVisitDate(ck.lastVisitDate ?? ''); }} />
          ))
        )}
      </ScrollView>

      {/* Mark Visited Modal */}
      <Modal visible={!!visitModal} transparent animationType="slide" onRequestClose={() => setVisitModal(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Mark as Visited</Text>
            <Text style={styles.modalSubtitle}>{visitModal?.checkupType}</Text>
            <TextInput
              style={styles.input}
              value={visitDate}
              onChangeText={setVisitDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.textSecondary}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setVisitModal(null)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleMarkVisited}>
                <Text style={styles.confirmText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Specialist Modal */}
      <Modal visible={addModal} transparent animationType="slide" onRequestClose={() => setAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add Specialist</Text>
            <TextInput
              style={styles.input}
              value={newType}
              onChangeText={setNewType}
              placeholder="e.g. Cardiologist"
              placeholderTextColor={Colors.textSecondary}
              autoFocus
            />
            <TextInput
              style={styles.input}
              value={newDate}
              onChangeText={setNewDate}
              placeholder="Last visit YYYY-MM-DD (optional)"
              placeholderTextColor={Colors.textSecondary}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, !newType.trim() && styles.disabledBtn]} onPress={handleAdd} disabled={!newType.trim()}>
                <Text style={styles.confirmText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, marginBottom: 16 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: 2 },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, gap: 12 },
  scoreCard: {
    flexDirection: 'row', alignItems: 'center', gap: 20,
    backgroundColor: Colors.card, borderRadius: 14,
    padding: 20, borderWidth: 1, borderColor: Colors.border, marginBottom: 4,
  },
  scoreStats: { flex: 1, gap: 8 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statDot: { width: 8, height: 8, borderRadius: 4 },
  statLabel: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.card, borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: Colors.border, gap: 12,
  },
  cardTop: { flexDirection: 'row', gap: 12 },
  iconBox: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Colors.success + '22', alignItems: 'center', justifyContent: 'center',
  },
  cardMain: { flex: 1, gap: 4 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkupName: { flex: 1, fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  lastVisit: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  nextDue: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  cardActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  visitBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.primary + '22', borderRadius: 10, paddingVertical: 9,
    borderWidth: 1, borderColor: Colors.primary + '44',
  },
  visitBtnText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  deleteBtn: {
    width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.danger + '22', borderWidth: 1, borderColor: Colors.danger + '44',
  },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', textAlign: 'center', paddingHorizontal: 20 },
  emptyBtn: { backgroundColor: Colors.success, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, gap: 14,
  },
  modalTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  modalSubtitle: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular', marginTop: -8 },
  input: {
    backgroundColor: Colors.background, borderRadius: 12, padding: 14,
    fontSize: 15, color: Colors.textPrimary, fontFamily: 'Inter_400Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  cancelText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary },
  confirmBtn: {
    flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  confirmText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  disabledBtn: { opacity: 0.4 },
});
