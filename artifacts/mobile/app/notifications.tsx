import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAlerts, useMarkAlertRead, useMarkAllAlertsRead, Alert } from '@/hooks/useOrdra';
import Colors from '@/constants/colors';

const ALERT_ICONS: Record<string, string> = {
  expiry: 'time-outline',
  overdue: 'warning-outline',
  renewal: 'refresh-outline',
  health: 'heart-outline',
};

const ALERT_COLORS: Record<string, string> = {
  expiry: Colors.warning,
  overdue: Colors.danger,
  renewal: Colors.primary,
  health: Colors.success,
};

function AlertRow({ alert }: { alert: Alert }) {
  const markRead = useMarkAlertRead();
  const color = ALERT_COLORS[alert.alertType ?? ''] ?? Colors.primary;
  const icon = ALERT_ICONS[alert.alertType ?? ''] ?? 'notifications-outline';

  return (
    <TouchableOpacity
      style={[styles.alertRow, !alert.isRead && styles.alertRowUnread]}
      onPress={() => {
        Haptics.selectionAsync();
        if (!alert.isRead) markRead.mutate(alert.id);
      }}
      activeOpacity={0.7}
    >
      <View style={[styles.alertLeft, { borderLeftColor: color }]}>
        <View style={[styles.alertIcon, { backgroundColor: color + '22' }]}>
          <Ionicons name={icon as any} size={18} color={color} />
        </View>
        <View style={styles.alertContent}>
          <Text style={styles.alertMessage}>{alert.message ?? 'Notification'}</Text>
          {alert.createdAt && (
            <Text style={styles.alertDate}>
              {new Date(alert.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
            </Text>
          )}
        </View>
        {!alert.isRead && <View style={styles.unreadDot} />}
      </View>
    </TouchableOpacity>
  );
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { data: alerts = [], isLoading } = useAlerts();
  const markAll = useMarkAllAlertsRead();

  const sorted = [...alerts].sort((a, b) =>
    new Date(b.createdAt ?? '').getTime() - new Date(a.createdAt ?? '').getTime()
  );
  const unreadCount = alerts.filter(a => !a.isRead).length;

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); markAll.mutate(); }}
          >
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {alerts.length === 0 && !isLoading ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={56} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No notifications</Text>
            <Text style={styles.emptyDesc}>You're all caught up!</Text>
          </View>
        ) : (
          sorted.map(a => <AlertRow key={a.id} alert={a} />)
        )}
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
  title: { flex: 1, fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.textPrimary },
  markAllText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  alertRow: {
    backgroundColor: Colors.card, borderRadius: 12,
    borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  alertRowUnread: { borderColor: Colors.primary + '44' },
  alertLeft: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderLeftWidth: 3, borderLeftColor: 'transparent',
  },
  alertIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  alertContent: { flex: 1, gap: 2 },
  alertMessage: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.textPrimary, lineHeight: 20 },
  alertDate: { fontSize: 12, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.textPrimary },
  emptyDesc: { fontSize: 14, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
});
