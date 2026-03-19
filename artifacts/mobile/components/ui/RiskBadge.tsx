import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '@/constants/colors';

interface RiskBadgeProps {
  risk: string | null | undefined;
  size?: 'sm' | 'md';
}

export function RiskBadge({ risk, size = 'md' }: RiskBadgeProps) {
  const color = risk === 'high' ? Colors.danger : risk === 'medium' ? Colors.warning : Colors.success;
  const label = risk === 'high' ? 'High' : risk === 'medium' ? 'Medium' : 'Low';

  return (
    <View style={[styles.badge, { backgroundColor: color + '22', borderColor: color + '44' }, size === 'sm' && styles.sm]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }, size === 'sm' && styles.smText]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    gap: 5,
  },
  sm: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  smText: {
    fontSize: 10,
  },
});
