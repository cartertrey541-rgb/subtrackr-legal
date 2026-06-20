// Shown the first time a Premium user opens Insights, and surfaced again
// from Settings. Records consent in settings.aiConsentedAt so we only
// ship bill and subscription data to Anthropic after the user has explicitly opted in.

import React from 'react';
import { View, Text, ScrollView, Linking, StyleSheet } from 'react-native';
import { useStore } from '../lib/store';
import { Card, Btn, colors } from '../components/ui';

export default function AIConsent({ navigation }) {
  const { settings, updateSettings } = useStore();

  const accept = async () => {
    await updateSettings({ aiConsentedAt: new Date().toISOString() });
    navigation.goBack();
  };

  const decline = async () => {
    await updateSettings({ aiConsentedAt: null });
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Card>
        <Text style={styles.h2}>AI Recommendations</Text>
        <Text style={styles.p}>
          To generate savings recommendations, SubTrackr sends the following to
          Anthropic's Claude API:
        </Text>
        <Text style={styles.bullet}>{'\u2022'} Bill or subscription name, price, billing cycle, category</Text>
        <Text style={styles.bullet}>{'\u2022'} How recently you marked each optional subscription "used"</Text>
        <Text style={styles.bullet}>{'\u2022'} Your total monthly spend</Text>
        <Text style={[styles.p, { marginTop: 12 }]}>
          We do <Text style={{ fontWeight: '700' }}>not</Text> send your name, email, device
          ID, payment information, or anything in the Notes field.
        </Text>
        <Text style={[styles.p, { marginTop: 12 }]}>
          Per Anthropic's commercial terms, this data is not used to train their models.
        </Text>
      </Card>

      <Card>
        <Text style={styles.h2}>Important</Text>
        <Text style={styles.p}>
          AI recommendations are heuristic suggestions, <Text style={{ fontWeight: '700' }}>
          not financial advice</Text>. Always verify before cancelling, switching, or renegotiating.
        </Text>
      </Card>

      <Text
        style={styles.link}
        onPress={() => Linking.openURL('https://cartertrey541-rgb.github.io/subtrackr-legal/privacy.html')}
      >
        Read the full Privacy Policy {'\u2192'}
      </Text>
      <Text
        style={styles.link}
        onPress={() => Linking.openURL('https://cartertrey541-rgb.github.io/subtrackr-legal/terms.html')}
      >
        Read the Terms of Service {'\u2192'}
      </Text>

      <Btn label="I agree - enable AI recommendations" onPress={accept} style={{ marginTop: 18 }} />
      <Btn label="No thanks" variant="ghost" onPress={decline} style={{ marginTop: 10 }} />

      {settings.aiConsentedAt && (
        <Text style={[styles.dim, { marginTop: 16, textAlign: 'center' }]}>
          Consent given {new Date(settings.aiConsentedAt).toLocaleDateString()}
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  h2: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  p: { color: colors.text, fontSize: 14, lineHeight: 20 },
  bullet: { color: colors.text, fontSize: 14, lineHeight: 22, marginLeft: 4 },
  link: { color: colors.accent, fontSize: 14, marginTop: 12, textAlign: 'center' },
  dim: { color: colors.dim, fontSize: 12 },
});
