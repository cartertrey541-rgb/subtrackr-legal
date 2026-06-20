import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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

  const hasSubs = subs.length > 0;
  const fiveYear = yearly * 5;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.h1}>Your subscriptions</Text>

      <Card>
        <Text style={styles.label}>Monthly spend</Text>
        <Text style={styles.big}>{formatMoney(monthly, settings.currency)}</Text>
        <Text style={styles.dim}>~{formatMoney(yearly, settings.currency)} / year</Text>
        {hasSubs && yearly >= 100 && (
          <View style={styles.callout}>
            <Ionicons name="trending-up-outline" size={16} color={colors.accent} />
            <Text style={styles.calloutText}>
              At this pace, that's {formatMoney(fiveYear, settings.currency)} over the next 5 years.
            </Text>
          </View>
        )}
      </Card>

      {!hasSubs && (
        <Card>
          <Text style={styles.name}>Get started</Text>
          <Text style={styles.dim}>
            Add your first subscription — tap "Subscriptions" below, then pick from the Quick add row at the top.
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Subscriptions')}
            style={styles.ctaButton}
          >
            <Text style={styles.ctaText}>Add a subscription</Text>
          </Pressable>
        </Card>
      )}

      <Text style={styles.h2}>Upcoming renewals</Text>
      {upcoming.length === 0 && hasSubs && (
        <Card><Text style={styles.dim}>Nothing due in the near term.</Text></Card>
      )}
      {!hasSubs && upcoming.length === 0 && (
        <Card><Text style={styles.dim}>No renewals to show yet.</Text></Card>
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

      {hasSubs && (
        <>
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
        </>
      )}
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
  callout: {
    flexDirection: 'row', alignItems: 'center', marginTop: 10,
    backgroundColor: 'rgba(34,211,238,0.08)', padding: 10, borderRadius: 8,
  },
  calloutText: { color: colors.text, fontSize: 13, marginLeft: 6, flex: 1 },
  ctaButton: {
    backgroundColor: colors.accent, padding: 12, borderRadius: 10,
    alignItems: 'center', marginTop: 14,
  },
  ctaText: { color: '#0f172a', fontSize: 15, fontWeight: '700' },
});
