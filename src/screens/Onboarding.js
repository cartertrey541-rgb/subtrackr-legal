import React, { useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../lib/store';
import { ensurePermissions } from '../lib/notify';
import { Btn, colors } from '../components/ui';

const SLIDES = [
  {
    icon: 'cash-outline',
    title: 'See what you actually spend',
    body: 'SubTrackr adds up every subscription so the real number is right there — monthly and yearly, no surprises.',
  },
  {
    icon: 'notifications-outline',
    title: 'Never get blindsided by a renewal',
    body: 'A heads-up a few days before each charge. Cancel in time if you want, or just know it\'s coming.',
  },
  {
    icon: 'sparkles-outline',
    title: 'AI spots subs worth cancelling',
    body: 'Premium scans usage and price to flag what you can probably drop. Free trial included.',
  },
];

export default function Onboarding() {
  const { updateSettings } = useStore();
  const [step, setStep] = useState(0);

  const finish = async (askNotif) => {
    if (askNotif) await ensurePermissions();
    await updateSettings({ onboardedAt: new Date().toISOString() });
  };

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  return (
    <View style={styles.screen}>
      <View style={styles.body}>
        <View style={styles.iconWrap}>
          <Ionicons name={slide.icon} size={56} color={colors.accent} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.text}>{slide.body}</Text>
      </View>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === step && styles.dotOn]} />
        ))}
      </View>

      <View style={styles.actions}>
        {!isLast && (
          <>
            <Btn label="Next" onPress={() => setStep(step + 1)} />
            <Btn label="Skip" variant="ghost" onPress={() => finish(false)} style={{ marginTop: 10 }} />
          </>
        )}
        {isLast && (
          <>
            <Btn label="Turn on reminders" onPress={() => finish(true)} />
            <Btn label="Not now" variant="ghost" onPress={() => finish(false)} style={{ marginTop: 10 }} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'space-between' },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  iconWrap: {
    width: 110, height: 110, borderRadius: 999,
    backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center',
    marginBottom: 32,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  text: { color: colors.dim, fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 320 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 24 },
  dot: {
    width: 8, height: 8, borderRadius: 999,
    backgroundColor: colors.border, marginHorizontal: 4,
  },
  dotOn: { backgroundColor: colors.accent, width: 20 },
  actions: { paddingBottom: 16 },
});
