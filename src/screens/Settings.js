import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, Alert, Linking, StyleSheet, Pressable, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useStore } from '../lib/store';
import { initBilling, getActivePurchases, SKUS } from '../lib/billing';
import { ensurePermissions } from '../lib/notify';
import { exportSubscriptionsCsv } from '../lib/exporter';
import * as Notifications from 'expo-notifications';
import { Card, Btn, colors } from '../components/ui';

const PRIVACY_URL = 'https://cartertrey541-rgb.github.io/subtrackr-legal/privacy.html';
const TERMS_URL   = 'https://cartertrey541-rgb.github.io/subtrackr-legal/terms.html';
const SUPPORT_EMAIL = 'cartertrey541@gmail.com';

export default function Settings({ navigation }) {
  const { subs, settings, updateSettings } = useStore();
  const [restoring, setRestoring] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    if (!settings.premium) {
      navigation.getParent()?.navigate('Paywall');
      return;
    }
    if (subs.length === 0) {
      Alert.alert('Nothing to export', 'Add a subscription first.');
      return;
    }
    setExporting(true);
    try {
      await exportSubscriptionsCsv(subs, settings);
    } catch (e) {
      Alert.alert('Export failed', e.message || 'Try again later.');
    } finally {
      setExporting(false);
    }
  };

  const restore = async () => {
    setRestoring(true);
    try {
      await initBilling();
      const purchases = await getActivePurchases();
      const active = purchases.find(p => Object.values(SKUS).includes(p.productId || p.id));
      if (active) {
        await updateSettings({
          premium: true,
          activeSku: active.productId || active.id,
          purchaseToken: active.purchaseToken,
        });
        Alert.alert('Purchases restored', 'Your Premium subscription is active.');
      } else {
        Alert.alert('No purchases found', 'We could not find an active subscription on this Google account.');
      }
    } catch (e) {
      Alert.alert('Restore failed', e.message || 'Try again later.');
    } finally {
      setRestoring(false);
    }
  };

  const sendTestNotification = async () => {
    const ok = await ensurePermissions();
    if (!ok) {
      Alert.alert('Notifications off', 'Allow notifications in Android Settings to receive renewal reminders.');
      return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'SubTrackr test',
        body: "If you see this, renewal reminders will work the same way.",
      },
      trigger: { seconds: 2, channelId: 'renewals' },
    });
    Alert.alert('Sent', 'A test notification will appear in 2 seconds.');
  };

  const resetOnboarding = () => {
    Alert.alert('Reset onboarding?', 'You will see the welcome screen again on next launch.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => updateSettings({ onboardedAt: null }) },
    ]);
  };

  const toggleAppLock = async (value) => {
    if (!value) {
      await updateSettings({ appLockEnabled: false });
      return;
    }

    try {
      const level = await LocalAuthentication.getEnrolledLevelAsync();
      if (level === LocalAuthentication.SecurityLevel.NONE) {
        Alert.alert(
          'Phone lock required',
          'Set up a screen lock, fingerprint, or face unlock in Android Settings first.'
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable SubTrackr lock',
        promptSubtitle: 'Confirm with your phone lock.',
        promptDescription: 'SubTrackr will ask for this when the app opens.',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (!result.success) return;
      await updateSettings({ appLockEnabled: true });
      Alert.alert('App lock enabled', 'SubTrackr will ask for your phone lock when opened.');
    } catch (e) {
      Alert.alert('Could not enable app lock', e.message || 'Try again from Settings.');
    }
  };

  const emailSupport = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=SubTrackr%20feedback`).catch(() => {
      Alert.alert('No mail app', `Email us at ${SUPPORT_EMAIL}`);
    });
  };

  const open = (url) => Linking.openURL(url).catch(() => Alert.alert("Couldn't open link"));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Card>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>Premium</Text>
            <Text style={styles.dim}>
              {settings.premium
                ? `Active${settings.activeSku ? ` (${labelFor(settings.activeSku)})` : ''}`
                : 'Free plan — limited to 5 subscriptions'}
            </Text>
          </View>
        </View>
        {!settings.premium && (
          <Btn
            label="See Premium plans"
            onPress={() => navigation.getParent()?.navigate('Paywall')}
            style={{ marginTop: 12 }}
          />
        )}
        <Btn
          label={restoring ? 'Restoring…' : 'Restore purchases'}
          variant="ghost"
          onPress={restore}
          style={{ marginTop: 10 }}
        />
      </Card>

      <Card>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>App lock</Text>
            <Text style={styles.dim}>Unlock SubTrackr with your phone lock when the app opens.</Text>
          </View>
          <Switch
            value={!!settings.appLockEnabled}
            onValueChange={toggleAppLock}
            thumbColor={settings.appLockEnabled ? colors.accent : colors.dim}
            trackColor={{ false: colors.border, true: '#155e75' }}
          />
        </View>
      </Card>

      <Card>
        <Text style={styles.name}>Renewal reminders</Text>
        <Text style={styles.dim}>Choose how often we remind you before a charge.</Text>
        <View style={styles.reminderOptions}>
          {[
            ['three_days', '3 days before'],
            ['three_and_one_days', '3 + 1 days before'],
            ['full', '3 + 1 days + due date'],
          ].map(([value, label]) => (
            <Pressable
              key={value}
              onPress={() => updateSettings({ reminderSchedule: value })}
              style={[styles.reminderOption, settings.reminderSchedule === value && styles.reminderOptionSelected]}
            >
              <Text style={[styles.reminderOptionText, settings.reminderSchedule === value && styles.reminderOptionTextSelected]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Btn label="Send a test notification" variant="ghost" onPress={sendTestNotification} style={{ marginTop: 10 }} />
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
        <Text style={styles.name}>Export to CSV {settings.premium ? '' : '(Premium)'}</Text>
        <Text style={styles.dim}>
          Download all your subscriptions as a spreadsheet — handy for taxes or backup.
        </Text>
        <Btn
          label={exporting ? 'Preparing…' : 'Export'}
          variant={settings.premium ? 'primary' : 'ghost'}
          onPress={exportCsv}
          style={{ marginTop: 10 }}
        />
      </Card>

      <Card>
        <LinkRow icon="mail-outline"     label="Contact support"  onPress={emailSupport} />
        <LinkRow icon="shield-outline"   label="Privacy Policy"   onPress={() => open(PRIVACY_URL)} />
        <LinkRow icon="document-outline" label="Terms of Service" onPress={() => open(TERMS_URL)} />
        <LinkRow icon="star-outline"     label="Rate SubTrackr"   onPress={() =>
          open('market://details?id=com.ridgerunner.subtrackr')
        } />
      </Card>

      <Card>
        <Text style={styles.name}>Reset onboarding</Text>
        <Text style={styles.dim}>Show the welcome screens again next launch.</Text>
        <Btn label="Reset" variant="ghost" onPress={resetOnboarding} style={{ marginTop: 10 }} />
      </Card>

      <Card>
        <Text style={styles.name}>About</Text>
        <Text style={styles.dim}>SubTrackr v0.2.1 - local-first bill & subscription tracker.</Text>
        <Text style={styles.dim}>By RidgeRunnerGames.</Text>
      </Card>
    </ScrollView>
  );
}

function LinkRow({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={colors.dim} />
      <Text style={styles.linkText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.dim} />
    </Pressable>
  );
}

function labelFor(sku) {
  if (sku === SKUS.monthly) return 'Monthly';
  if (sku === SKUS.yearly) return 'Yearly';
  return sku;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { color: colors.text, fontSize: 15, fontWeight: '600' },
  dim: { color: colors.dim, fontSize: 13, marginTop: 2 },
  input: { backgroundColor: colors.bg, color: colors.text, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: colors.border, marginTop: 10 },
  reminderOptions: { marginTop: 12, gap: 8 },
  reminderOption: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 11 },
  reminderOptionSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  reminderOptionText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  reminderOptionTextSelected: { color: '#0f172a' },
  linkRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  linkText: { color: colors.text, fontSize: 15, flex: 1, marginLeft: 12 },
});
