import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

export const colors = {
  bg: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  text: '#f1f5f9',
  dim: '#94a3b8',
  accent: '#22d3ee',
  warn: '#f59e0b',
  danger: '#ef4444',
  ok: '#10b981',
};

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Btn({ label, onPress, variant = 'primary', style }) {
  const v = variant === 'primary' ? styles.btnPrimary
    : variant === 'danger' ? styles.btnDanger
    : styles.btnGhost;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.btn, v, pressed && { opacity: 0.7 }, style]}>
      <Text style={[styles.btnText, variant === 'ghost' && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ label, tone = 'default' }) {
  const bg = tone === 'warn' ? colors.warn : tone === 'ok' ? colors.ok : tone === 'danger' ? colors.danger : colors.border;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center' },
  btnPrimary: { backgroundColor: colors.accent },
  btnDanger: { backgroundColor: colors.danger },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  btnText: { color: '#0f172a', fontWeight: '600', fontSize: 15 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  pillText: { color: '#0f172a', fontSize: 11, fontWeight: '700' },
});
