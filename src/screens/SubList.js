import React from 'react';
import { View, Text, FlatList, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useStore } from '../lib/store';
import { daysUntil, formatMoney } from '../lib/subscription';
import { PRESETS } from '../lib/presets';
import { FREE_LIMIT, freeSlotsRemaining } from '../lib/limits';
import { Card, Btn, Pill, colors } from '../components/ui';

export default function SubList({ navigation }) {
  const { subs, settings, logUsage, updateSettings } = useStore();
  const slotsLeft = freeSlotsRemaining(subs, settings);
  const showCapBanner = !settings.premium;
  const atCap = showCapBanner && slotsLeft === 0;

  const CapBanner = () => {
    if (!showCapBanner) return null;
    return (
      <Card style={{ borderColor: atCap ? colors.warn : colors.border }}>
        <Text style={styles.name}>
          {atCap
            ? "You've hit the free limit (" + FREE_LIMIT + " subscriptions)"
            : subs.length + " of " + FREE_LIMIT + " free subscriptions used"}
        </Text>
        <Text style={styles.dim}>
          Upgrade to Premium for unlimited tracking and AI recommendations.
        </Text>
        <Btn
          label="Upgrade to Premium"
          onPress={() => navigation.getParent()?.getParent()?.navigate('Paywall')}
          style={{ marginTop: 10 }}
        />
      </Card>
    );
  };

  const QuickAdd = () => (
    <Card>
      <Text style={styles.quickHead}>Quick add</Text>
      <Text style={styles.dim}>Tap a service to pre-fill the form.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
        {PRESETS.map(p => (
          <Pressable
            key={p.name}
            onPress={() => navigation.navigate('AddEdit', { preset: p })}
            style={styles.preset}
          >
            <Text style={styles.presetName}>{p.name}</Text>
            <Text style={styles.presetPrice}>${p.price}/mo</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Card>
  );

  const Header = () => (
    <>
      <CapBanner />
      <QuickAdd />
    </>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={[...subs].sort((a, b) => new Date(a.nextDue) - new Date(b.nextDue))}
        keyExtractor={s => s.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListHeaderComponent={<Header />}
        ListEmptyComponent={
          <Card><Text style={styles.dim}>No subscriptions yet. Tap a Quick add above or "Add subscription" below.</Text></Card>
        }
        renderItem={({ item }) => {
          const d = daysUntil(item.nextDue);
          const tone = d <= 3 ? 'danger' : d <= 7 ? 'warn' : 'default';
          return (
            <Pressable onPress={() => navigation.navigate('AddEdit', { id: item.id })}>
              <Card>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.dim}>{item.category} · {formatMoney(item.price, settings.currency)} / {item.cycle}</Text>
                    <Text style={styles.dim}>Next: {new Date(item.nextDue).toLocaleDateString()}</Text>
                  </View>
                  <Pill label={d <= 0 ? 'due' : d + 'd'} tone={tone} />
                </View>
                <View style={[styles.row, { marginTop: 12 }]}>
                  <Btn variant="ghost" label="Used today" onPress={() => logUsage(item.id)} style={{ flex: 1, marginRight: 6 }} />
                  <Btn label="Edit" onPress={() => navigation.navigate('AddEdit', { id: item.id })} style={{ flex: 1, marginLeft: 6 }} />
                </View>
              </Card>
            </Pressable>
          );
        }}
      />
      <View style={styles.fabRow}>
        <Btn label="+ Add subscription" onPress={() => navigation.navigate('AddEdit')} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  dim: { color: colors.dim, fontSize: 13, marginTop: 2 },
  fabRow: { position: 'absolute', left: 16, right: 16, bottom: 24 },
  quickHead: { color: colors.text, fontSize: 15, fontWeight: '700' },
  preset: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginRight: 8,
    minWidth: 110,
  },
  presetName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  presetPrice: { color: colors.dim, fontSize: 12, marginTop: 2 },
});
