import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, StyleSheet, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons';
import { Btn, colors } from '../components/ui';

export default function AppLock({ children, enabled }) {
  const [unlocked, setUnlocked] = useState(!enabled);
  const [authenticating, setAuthenticating] = useState(false);

  const authenticate = useCallback(async () => {
    if (!enabled) {
      setUnlocked(true);
      return;
    }

    setAuthenticating(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock SubTrackr',
        promptSubtitle: 'Use your phone lock to protect your bills and subscriptions.',
        promptDescription: 'Use biometrics, PIN, pattern, or password.',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      setUnlocked(result.success);
    } catch (e) {
      Alert.alert('Unlock failed', e.message || 'Try again.');
      setUnlocked(false);
    } finally {
      setAuthenticating(false);
    }
  }, [enabled]);

  useEffect(() => {
    setUnlocked(!enabled);
    if (enabled) authenticate();
  }, [authenticate, enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setUnlocked(false);
        authenticate();
      }
    });
    return () => sub.remove();
  }, [authenticate, enabled]);

  if (!enabled || unlocked) return children;

  return (
    <View style={styles.screen}>
      <View style={styles.icon}>
        <Ionicons name="lock-closed" size={42} color={colors.accent} />
      </View>
      <Text style={styles.title}>SubTrackr is locked</Text>
      <Text style={styles.body}>Use your phone lock to open your bill and subscription tracker.</Text>
      {authenticating ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />
      ) : (
        <Btn label="Unlock" onPress={authenticate} style={{ marginTop: 20, minWidth: 180 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  icon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  body: { color: colors.dim, fontSize: 14, lineHeight: 20, marginTop: 8, textAlign: 'center' },
});
