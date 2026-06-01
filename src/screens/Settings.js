import React from 'react';
import { View, Text, ScrollView, Switch, TextInput, StyleSheet } from 'react-native';
import { useStore } from '../lib/store';
import { Card, Btn, colors } from '../components/ui';

export default function Settings() {
  const { settings, updateSettings } = useStore();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Card>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>Premium</Text>
            <Text style={styles.dim}>Unlocks AI recommendations and unlimited tracking.</Text>
          </View>
          <Switch
            value={settings.premium}
            onValueChange={v => updateSettings({ premium: v })}
            trackColor={{ true: colors.accent }}
          />
        </View>
      </Card>

      <Card>
        <Text style={styles.name}>Reminder lead time</Text>
        <Text style={styles.dim}>Days before renewal to notify you.</Text>
        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={String(settings.reminderLeadDays)}
          onChangeText={t => updateSettings({ reminderLeadDays: Number(t) || 0 })}
        />
      </Card>

      <Card>
        <Text style={styles.name}>Currency code</Text>
        <Text style={styles.dim}>ISO code, e.g. USD, EUR, GBP.</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="characters"
          value={settings.currency}
          onChangeText={t => updateSettings({ currency: t.toUpperCase().slice(0, 3) })}
        />
      </Card>

      <Card>
        <Text style={styles.name}>About</Text>
        <Text style={styles.dim}>SubTrackr v0.1.0 — local-first subscription tracker.</Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  dim: { color: colors.dim, fontSize: 13, marginTop: 2 },
  input: { backgroundColor: colors.bg, color: colors.text, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: colors.border, marginTop: 10 },
});
