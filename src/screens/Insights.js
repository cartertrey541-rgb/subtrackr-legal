import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet, RefreshControl } from 'react-native';
import { useStore } from '../lib/store';
import { fetchAIRecommendations } from '../lib/aiRecommender';
import { recommend as fallbackRecommend } from '../lib/recommender';
import { totalMonthly, formatMoney, groupByCategory } from '../lib/subscription';
import { FREE_LIMIT } from '../lib/limits';
import { Card, Btn, Pill, colors } from '../components/ui';

export default function Insights({ navigation }) {
  const { subs, usage, settings } = useStore();
  const monthly = totalMonthly(subs);
  const byCat = groupByCategory(subs);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [usedFallback, setUsedFallback] = useState(false);

  const load = useCallback(async () => {
    if (!settings.premium) return;
    setLoading(true);
    setError(null);
    setUsedFallback(false);
    try {
      const result = await fetchAIRecommendations({ subs, usage });
      setAiResult(result);
    } catch (e) {
      // Fall back to the rule-based recommender so the user still sees something.
      const local = fallbackRecommend({ subs, usage });
      setAiResult({
        recommendations: local.map(r => ({
          name: r.name,
          action: r.action || (r.severity >= 3 ? 'cancel' : 'review'),
          reason: r.reason,
          monthlySavings: r.monthlySavings,
          confidence: r.severity >= 3 ? 'high' : 'medium',
        })),
        summary: 'Offline mode: AI unavailable, showing rule-based suggestions.',
      });
      setUsedFallback(true);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [subs, usage, settings.premium]);

  useEffect(() => {
    if (settings.premium) load();
  }, [settings.premium]); // eslint-disable-line

  if (!settings.premium) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
        <Card>
          <Text style={styles.h2}>AI Insights (Premium)</Text>
          <Text style={styles.dim}>
            Get smart recommendations on which subscriptions to cancel or bills to review based on your
            usage, price, and patterns — powered by Claude.
          </Text>
        </Card>
        <Card>
          <Text style={styles.name}>Premium unlocks</Text>
          <Text style={styles.dim}>• AI-powered savings recommendations</Text>
          <Text style={styles.dim}>• Unlimited subscriptions (free plan: {FREE_LIMIT})</Text>
          <Text style={styles.dim}>• Advanced analytics & category breakdowns</Text>
          <Text style={styles.dim}>• CSV import & exports (coming soon)</Text>
          <Text style={styles.dim}>• Multi-device sync (planned)</Text>
          <Btn
            label="See Premium plans"
            onPress={() => navigation.getParent()?.navigate('Paywall')}
            style={{ marginTop: 14 }}
          />
        </Card>
      </ScrollView>
    );
  }

  const recs = aiResult?.recommendations || [];
  const totalSavings = recs.reduce((s, r) => s + (Number(r.monthlySavings) || 0), 0);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
    >
      <Card>
        <Text style={styles.label}>Potential monthly savings</Text>
        <Text style={styles.big}>
          {formatMoney(totalSavings, settings.currency)}
        </Text>
        <Text style={styles.dim}>
          Out of {formatMoney(monthly, settings.currency)} / month total
        </Text>
        {aiResult?.summary ? (
          <Text style={[styles.dim, { marginTop: 8, fontStyle: 'italic' }]}>
            {aiResult.summary}
          </Text>
        ) : null}
        {usedFallback && (
          <Text style={[styles.dim, { marginTop: 6, color: colors.warn }]}>
            AI offline — showing offline recommendations.
          </Text>
        )}
      </Card>

      <View style={styles.row}>
        <Text style={styles.h2}>Recommendations</Text>
        <Btn label={loading ? 'Loading…' : 'Refresh'} variant="ghost" onPress={load} />
      </View>

      {loading && !aiResult && (
        <Card>
          <ActivityIndicator color={colors.accent} />
          <Text style={[styles.dim, { textAlign: 'center', marginTop: 10 }]}>
            Asking Claude…
          </Text>
        </Card>
      )}

      {!loading && recs.length === 0 && (
        <Card>
          <Text style={styles.dim}>
            Nothing to flag. Tap "Used today" on items you actually use so the model
            can spot ones you don't.
          </Text>
        </Card>
      )}

      {recs.map((r, i) => (
        <Card key={r.name + i}>
          <View style={styles.row}>
            <Text style={styles.name}>{r.name}</Text>
            <Pill
              label={r.action === 'cancel' ? 'cancel' : 'review'}
              tone={r.action === 'cancel' ? 'danger' : 'warn'}
            />
          </View>
          <Text style={styles.dim}>{r.reason}</Text>
          <View style={[styles.row, { marginTop: 6 }]}>
            <Text style={styles.dim}>
              {r.action === 'cancel' ? 'Save' : 'Potential'} ~{formatMoney(Number(r.monthlySavings) || 0, settings.currency)}/mo
            </Text>
            <Text style={styles.dim}>confidence: {r.confidence || 'medium'}</Text>
          </View>
        </Card>
      ))}

      <Text style={styles.h2}>Category breakdown</Text>
      {Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([cat, amount]) => (
        <Card key={cat}>
          <View style={styles.row}>
            <Text style={styles.name}>{cat}</Text>
            <Text style={styles.name}>{formatMoney(amount, settings.currency)}/mo</Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  h2: { color: colors.text, fontSize: 18, fontWeight: '600', marginTop: 16, marginBottom: 8 },
  label: { color: colors.dim, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  big: { color: colors.text, fontSize: 32, fontWeight: '700', marginVertical: 4 },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  dim: { color: colors.dim, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
