import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useStore } from '../lib/store';
import { totalMonthly, totalYearly, daysUntil, groupByCategory, formatMoney } from '../lib/subscription';
import { Card, Pill, colors } from '../components/ui';

export default function Dashboard({ navigation }) {
  const { subs, settings } = useStore();
  const monthly = useMemo(() => totalMonthly(subs), [subs]);
  const yearly = useMemo(() => totalYearly(subs), [subs]);
  const upcoming = useMemo(() =>
    [...subs]
      .filter(s => s.active)
      .sort((a, b) => new Date(a.nextDue) - new Date(b.nextDue))
      .slice(0, 5),
  [subs]);
  const byCat = useMemo(() => groupByCategory(subs), [subs]);
  const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.h1}>Your subscriptions</Text>

      <Card>
        <Text style={styles.label}>Monthly spend</Text>
        <Text style={styles.big}>{formatMoney(monthly, settings.currency)}</Text>
        <Text style={styles.dim}>~{formatMoney(yearly, settings.currency)} / year</Text>
      </Card>

      <Text style={styles.h2}>Upcoming renewals</Text>
      {upcoming.length === 0 && (
        <Card><Text style={styles.dim}>No subscriptions yet. Tap “Add” to start tracking.</Text></Card>
      )}
      {upcoming.map(s => {
        const d = daysUntil(s.nextDue);
        const tone = d <= 3 ? 'danger' : d <= 7 ? 'warn' : 'default';
        return (
          <Card key={s.id}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{s.name}</Text>
                <Text style={styles.dim}>{s.category} · {formatMoney(s.price, settings.currency)} / {s.cycle}</Text>
              </View>
              <Pill label={d <= 0 ? 'due' : `${d}d`} tone={tone} />
            </View>
          </Card>
        );
      })}

      <Text style={styles.h2}>Top categories</Text>
      {top.length === 0 && <Card><Text style={styles.dim}>Add a subscription to see breakdowns.</Text></Card>}
      {top.map(([cat, amount]) => (
        <Card key={cat}>
          <View style={styles.row}>
            <Text style={styles.name}>{cat}</Text>
            <Text style={styles.name}>{formatMoney(amount, settings.currency)}/mo</Text>
          </View>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${Math.min(100, (amount / monthly) * 100)}%` }]} />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  h1: { color: colors.text, fontSize: 24, fontWeight: '700', marginBottom: 12 },
  h2: { color: colors.text, fontSize: 18, fontWeight: '600', marginTop: 16, marginBottom: 8 },
  label: { color: colors.dim, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  big: { color: colors.text, fontSize: 36, fontWeight: '700', marginVertical: 4 },
  dim: { color: colors.dim, fontSize: 13 },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barTrack: { height: 6, backgroundColor: colors.border, borderRadius: 999, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: colors.accent },
});
