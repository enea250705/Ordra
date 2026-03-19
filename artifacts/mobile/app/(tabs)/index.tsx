import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/context/AuthContext';
import { useDocuments, useContracts, useHealthCheckups, useAlerts, calculateLifeScore, getDaysUntilExpiry, getCheckupStatus } from '@/hooks/useOrdra';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { Card } from '@/components/ui/Card';
import Colors from '@/constants/colors';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getDaysColor(days: number | null) {
  if (days === null) return Colors.textSecondary;
  if (days < 30) return Colors.danger;
  if (days < 90) return Colors.warning;
  return Colors.success;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { userProfile } = useAuth();
  const { data: docs = [], isLoading: docsLoading, refetch: refetchDocs } = useDocuments();
  const { data: contractsData = [], isLoading: contractsLoading, refetch: refetchContracts } = useContracts();
  const { data: checkups = [], isLoading: checkupsLoading, refetch: refetchCheckups } = useHealthCheckups();
  const { data: alerts = [], refetch: refetchAlerts } = useAlerts();

  const isLoading = docsLoading || contractsLoading || checkupsLoading;
  const unreadAlerts = alerts.filter(a => !a.isRead).length;

  const score = useMemo(
    () => calculateLifeScore(docs, contractsData, checkups),
    [docs, contractsData, checkups]
  );

  const upcomingDeadlines = useMemo(() => {
    const now = new Date();
    const items: { name: string; days: number | null; type: string; id: string }[] = [];
    for (const doc of docs) {
      const days = getDaysUntilExpiry(doc.expiryDate);
      if (days !== null && days >= 0 && days < 365) {
        items.push({ name: doc.name, days, type: 'doc', id: doc.id });
      }
    }
    return items.sort((a, b) => (a.days ?? 999) - (b.days ?? 999)).slice(0, 5);
  }, [docs]);

  const overdueCheckups = checkups.filter(c => getCheckupStatus(c) === 'overdue').length;
  const expiringSoon = docs.filter(d => { const days = getDaysUntilExpiry(d.expiryDate); return days !== null && days < 30; }).length;
  const flaggedContracts = contractsData.filter(c => c.overallRisk === 'high').length;

  const refresh = async () => {
    await Promise.all([refetchDocs(), refetchContracts(), refetchCheckups(), refetchAlerts()]);
  };

  const firstName = userProfile?.fullName?.split(' ')[0] ?? 'there';

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : 0;

  return (
    <ScrollView
      style={[styles.container]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={Colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()},</Text>
          <Text style={styles.name}>{firstName}</Text>
        </View>
        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => { Haptics.selectionAsync(); router.push('/notifications' as any); }}
        >
          <Ionicons name="notifications-outline" size={24} color={Colors.textPrimary} />
          {unreadAlerts > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadAlerts > 9 ? '9+' : unreadAlerts}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Life Score Card */}
      <Card style={styles.scoreCard}>
        <View style={styles.scoreRow}>
          <ScoreRing score={score} size={110} />
          <View style={styles.scoreInfo}>
            <Text style={styles.scoreTitle}>Life Score</Text>
            <Text style={styles.scoreDesc}>
              {score >= 80
                ? 'Your life is well organized'
                : score >= 50
                ? 'Your life needs attention'
                : 'Urgent action needed'}
            </Text>
            <View style={styles.scoreBreakdown}>
              <View style={styles.breakdownItem}>
                <View style={[styles.breakdownDot, { backgroundColor: Colors.primary }]} />
                <Text style={styles.breakdownLabel}>Docs 40%</Text>
              </View>
              <View style={styles.breakdownItem}>
                <View style={[styles.breakdownDot, { backgroundColor: Colors.success }]} />
                <Text style={styles.breakdownLabel}>Health 35%</Text>
              </View>
              <View style={styles.breakdownItem}>
                <View style={[styles.breakdownDot, { backgroundColor: Colors.warning }]} />
                <Text style={styles.breakdownLabel}>Contracts 25%</Text>
              </View>
            </View>
          </View>
        </View>
      </Card>

      {/* Status Row */}
      <View style={styles.statusRow}>
        {[
          { label: 'Documents', count: docs.length, badge: expiringSoon > 0 ? `${expiringSoon} expiring` : null, icon: 'folder-outline', onPress: () => router.push('/(tabs)/vault') },
          { label: 'Contracts', count: contractsData.length, badge: flaggedContracts > 0 ? `${flaggedContracts} flagged` : null, icon: 'document-text-outline', onPress: () => router.push('/(tabs)/contracts') },
          { label: 'Health', count: checkups.length, badge: overdueCheckups > 0 ? `${overdueCheckups} overdue` : null, icon: 'heart-outline', onPress: () => router.push('/(tabs)/health') },
        ].map(s => (
          <TouchableOpacity key={s.label} style={styles.statusCard} onPress={s.onPress} activeOpacity={0.8}>
            <Ionicons name={s.icon as any} size={22} color={Colors.primary} />
            <Text style={styles.statusCount}>{s.count}</Text>
            <Text style={styles.statusLabel}>{s.label}</Text>
            {s.badge && (
              <View style={styles.statusBadge}>
                <Text style={styles.statusBadgeText}>{s.badge}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Upcoming Deadlines */}
      {upcomingDeadlines.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
          <Card>
            {upcomingDeadlines.map((item, i) => (
              <View key={item.id}>
                <TouchableOpacity
                  style={styles.deadlineRow}
                  onPress={() => router.push({ pathname: '/document/[id]', params: { id: item.id } })}
                  activeOpacity={0.7}
                >
                  <View style={styles.deadlineLeft}>
                    <Feather name="file" size={16} color={Colors.textSecondary} />
                    <Text style={styles.deadlineName} numberOfLines={1}>{item.name}</Text>
                  </View>
                  <Text style={[styles.deadlineDays, { color: getDaysColor(item.days) }]}>
                    {item.days === 0 ? 'Today' : item.days === 1 ? '1 day' : `${item.days} days`}
                  </Text>
                </TouchableOpacity>
                {i < upcomingDeadlines.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </Card>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/upload-document' as any); }}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIcon, { backgroundColor: Colors.primary + '22' }]}>
              <Ionicons name="cloud-upload-outline" size={22} color={Colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Upload Doc</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/analyze-contract' as any); }}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIcon, { backgroundColor: Colors.warning + '22' }]}>
              <Ionicons name="document-text-outline" size={22} color={Colors.warning} />
            </View>
            <Text style={styles.actionLabel}>Analyze Contract</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/(tabs)/health'); }}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIcon, { backgroundColor: Colors.success + '22' }]}>
              <Ionicons name="heart-outline" size={22} color={Colors.success} />
            </View>
            <Text style={styles.actionLabel}>Update Health</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 15, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  name: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.textPrimary, marginTop: -2 },
  bellBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  badge: {
    position: 'absolute', top: -2, right: -2,
    backgroundColor: Colors.danger, borderRadius: 10,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontFamily: 'Inter_700Bold' },
  scoreCard: {},
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  scoreInfo: { flex: 1, gap: 4 },
  scoreTitle: { fontSize: 13, color: Colors.textSecondary, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.5 },
  scoreDesc: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary, lineHeight: 20 },
  scoreBreakdown: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  breakdownItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  breakdownDot: { width: 6, height: 6, borderRadius: 3 },
  breakdownLabel: { fontSize: 10, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  statusRow: { flexDirection: 'row', gap: 10 },
  statusCard: {
    flex: 1, backgroundColor: Colors.card, borderRadius: 14,
    padding: 14, alignItems: 'center', gap: 4,
    borderWidth: 1, borderColor: Colors.border,
  },
  statusCount: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  statusLabel: { fontSize: 11, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  statusBadge: {
    backgroundColor: Colors.danger + '22', borderRadius: 8,
    paddingHorizontal: 6, paddingVertical: 2, marginTop: 4,
  },
  statusBadgeText: { fontSize: 9, color: Colors.danger, fontFamily: 'Inter_600SemiBold' },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  deadlineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  deadlineLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  deadlineName: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.textPrimary, flex: 1 },
  deadlineDays: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  divider: { height: 1, backgroundColor: Colors.border },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1, backgroundColor: Colors.card, borderRadius: 14,
    padding: 14, alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: Colors.border,
  },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.textPrimary, textAlign: 'center' },
});
