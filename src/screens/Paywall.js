import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet, Alert, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../lib/store';
import {
  initBilling, fetchSubscriptions, readSubscriptionDetails,
  purchaseSubscription, attachPurchaseListeners, finishPurchase,
  SKUS,
} from '../lib/billing';
import { Card, Btn, colors } from '../components/ui';
import { FREE_LIMIT } from '../lib/limits';

export default function Paywall({ navigation }) {
  const { updateSettings } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(null);
  const [error, setError] = useState(null);

  // Fetch live product info from Play.
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await initBilling();
      const raw = await fetchSubscriptions();
      const parsed = raw.map(readSubscriptionDetails);
      setProducts(parsed);
      if (parsed.length === 0) {
        setError('Products not available yet. Make sure your build is uploaded and the subscription products are active in Play Console.');
      }
    } catch (e) {
      setError(e.message || 'Could not load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Listen for purchase events.
  useEffect(() => {
    const detach = attachPurchaseListeners({
      onPurchase: async (purchase) => {
        // Save premium state immediately and acknowledge the purchase
        // so Google doesn't auto-refund it within 3 days.
        await updateSettings({
          premium: true,
          activeSku: purchase.productId,
          purchaseToken: purchase.purchaseToken,
          purchaseTime: purchase.transactionDate || Date.now(),
        });
        await finishPurchase(purchase);
        setBuying(null);
        Alert.alert('Welcome to Premium', 'Your subscription is active. Enjoy unlimited tracking and AI recommendations.');
        navigation.goBack();
      },
      onError: (err) => {
        setBuying(null);
        // User-cancelled is not really an error — silently dismiss.
        if (err?.code === 'E_USER_CANCELLED') return;
        Alert.alert('Purchase failed', err?.message || 'Something went wrong. Try again.');
      },
    });
    return detach;
  }, [navigation, updateSettings]);

  const buy = async (product) => {
    if (!product?.offerToken) {
      Alert.alert('Not available', 'This product has no active offer in Play Console.');
      return;
    }
    setBuying(product.productId);
    try {
      await purchaseSubscription(product.productId, product.offerToken);
    } catch (e) {
      setBuying(null);
      if (e?.code !== 'E_USER_CANCELLED') {
        Alert.alert('Purchase failed', e?.message || 'Something went wrong.');
      }
    }
  };

  // Sort yearly first so it's the visual hero.
  const sorted = [...products].sort((a, b) => {
    const ay = a.productId === SKUS.yearly ? -1 : 0;
    const by = b.productId === SKUS.yearly ? -1 : 0;
    return ay - by;
  });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
      <View style={styles.heroIcon}>
        <Ionicons name="sparkles" size={48} color={colors.accent} />
      </View>
      <Text style={styles.h1}>SubTrackr Premium</Text>
      <Text style={styles.tagline}>
        Unlimited tracking, AI savings recommendations, advanced analytics.
      </Text>

      <Card>
        <Bullet text={`Unlimited subscriptions (free plan: ${FREE_LIMIT})`} />
        <Bullet text="AI-powered savings recommendations" />
        <Bullet text="Advanced category breakdowns" />
        <Bullet text="Priority email support" />
        <Bullet text="Cancel anytime in Google Play" />
      </Card>

      {loading && (
        <Card>
          <ActivityIndicator color={colors.accent} />
          <Text style={[styles.dim, { textAlign: 'center', marginTop: 10 }]}>
            Loading plans…
          </Text>
        </Card>
      )}

      {error && (
        <Card style={{ borderColor: colors.warn }}>
          <Text style={[styles.dim, { color: colors.warn }]}>{error}</Text>
          <Btn label="Retry" variant="ghost" onPress={load} style={{ marginTop: 10 }} />
        </Card>
      )}

      {!loading && sorted.map(p => (
        <Pressable
          key={p.productId}
          onPress={() => buy(p)}
          disabled={buying === p.productId}
        >
          <Card style={p.productId === SKUS.yearly ? styles.heroCard : null}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.planTitle}>{labelFor(p.productId)}</Text>
                <Text style={styles.dim}>{p.title || p.description}</Text>
              </View>
              <Text style={styles.price}>{p.priceFormatted || '—'}</Text>
            </View>
            {p.productId === SKUS.yearly && (
              <Text style={[styles.dim, { color: colors.ok, marginTop: 6 }]}>
                Best value — save ~48% vs. monthly
              </Text>
            )}
            <Btn
              label={buying === p.productId ? 'Opening Google Play…' : `Subscribe ${labelFor(p.productId).toLowerCase()}`}
              onPress={() => buy(p)}
              style={{ marginTop: 12 }}
            />
          </Card>
        </Pressable>
      ))}

      <Text style={[styles.dim, { textAlign: 'center', marginTop: 20, fontSize: 12 }]}>
        Subscriptions auto-renew through Google Play. Cancel anytime in Play Store → Subscriptions. Refunds handled per Google's policy.
      </Text>

    </ScrollView>
  );
}

function labelFor(productId) {
  if (productId === SKUS.monthly) return 'Monthly';
  if (productId === SKUS.yearly) return 'Yearly';
  return 'Plan';
}

function Bullet({ text }) {
  return (
    <View style={styles.bulletRow}>
      <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  heroIcon: {
    alignSelf: 'center', width: 80, height: 80, borderRadius: 999,
    backgroundColor: '#1e293b', justifyContent: 'center', alignItems: 'center',
    marginTop: 12, marginBottom: 16,
  },
  h1: { color: colors.text, fontSize: 26, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  tagline: { color: colors.dim, fontSize: 14, textAlign: 'center', marginBottom: 20, paddingHorizontal: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  price: { color: colors.text, fontSize: 20, fontWeight: '700' },
  dim: { color: colors.dim, fontSize: 13, marginTop: 2 },
  heroCard: { borderColor: colors.accent, borderWidth: 2 },
  bulletRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  bulletText: { color: colors.text, fontSize: 14, marginLeft: 8 },
});
