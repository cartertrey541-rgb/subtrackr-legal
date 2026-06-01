import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, Alert, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useStore } from '../lib/store';
import { CYCLES, CATEGORIES, makeSubscription, addCycle } from '../lib/subscription';
import { isOverFreeLimit, FREE_LIMIT } from '../lib/limits';
import { Btn, colors } from '../components/ui';

export default function AddEdit({ route, navigation }) {
  const { subs, settings, addSub, updateSub, deleteSub, markRenewed, updateSettings } = useStore();
  const editing = useMemo(() => subs.find(s => s.id === route?.params?.id), [route, subs]);
  const preset = route?.params?.preset;

  const [name, setName] = useState(editing?.name ?? preset?.name ?? '');
  const [price, setPrice] = useState(editing ? String(editing.price) : preset?.price != null ? String(preset.price) : '');
  const [cycle, setCycle] = useState(editing?.cycle ?? preset?.cycle ?? 'monthly');
  const [category, setCategory] = useState(editing?.category ?? preset?.category ?? 'Streaming');
  const [nextDue, setNextDue] = useState(editing?.nextDue ?? addCycle(new Date().toISOString(), 'monthly'));
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [showPicker, setShowPicker] = useState(false);

  const save = async () => {
    if (!name.trim() || !price) {
      Alert.alert('Missing info', 'Please enter a name and price.');
      return;
    }
    if (!editing && isOverFreeLimit(subs, settings)) {
      Alert.alert(
        'Free limit reached',
        'The free plan tracks up to ' + FREE_LIMIT + ' subscriptions. Upgrade to Premium for unlimited tracking, AI recommendations, and more.',
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Upgrade',
            onPress: async () => {
              await updateSettings({ premium: true });
              await save();
            },
          },
        ]
      );
      return;
    }
    if (editing) {
      await updateSub(editing.id, { name, price: Number(price), cycle, category, nextDue, notes });
    } else {
      await addSub(makeSubscription({ name, price, cycle, category, nextDue, notes }));
    }
    navigation.goBack();
  };

  const remove = () => {
    Alert.alert('Delete?', 'Remove ' + editing.name + '?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteSub(editing.id); navigation.goBack(); } },
    ]);
  };

  const dueDateLabel = new Date(nextDue).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Netflix" placeholderTextColor={colors.dim} />

      <Text style={styles.label}>Price</Text>
      <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="15.99" placeholderTextColor={colors.dim} />

      <Text style={styles.label}>Billing cycle</Text>
      <View style={styles.chips}>
        {CYCLES.map(c => (
          <Pressable key={c} onPress={() => setCycle(c)} style={[styles.chip, cycle === c && styles.chipOn]}>
            <Text style={[styles.chipText, cycle === c && styles.chipTextOn]}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Category</Text>
      <View style={styles.chips}>
        {CATEGORIES.map(c => (
          <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipOn]}>
            <Text style={[styles.chipText, category === c && styles.chipTextOn]}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Next due</Text>
      <Pressable onPress={() => setShowPicker(true)} style={styles.input}>
        <Text style={{ color: colors.text, fontSize: 15 }}>{dueDateLabel}</Text>
      </Pressable>
      {showPicker && (
        <DateTimePicker
          value={new Date(nextDue)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, picked) => {
            setShowPicker(Platform.OS === 'ios');
            if (event.type === 'set' && picked) {
              setNextDue(picked.toISOString());
            }
          }}
        />
      )}

      <Text style={styles.label}>Notes</Text>
      <TextInput style={[styles.input, { height: 80 }]} value={notes} onChangeText={setNotes} multiline placeholderTextColor={colors.dim} />

      <Btn label={editing ? 'Save changes' : 'Add subscription'} onPress={save} style={{ marginTop: 16 }} />
      {editing && (
        <>
          <Btn label="Mark renewed (advance next due)" variant="ghost" onPress={() => markRenewed(editing.id)} style={{ marginTop: 10 }} />
          <Btn label="Delete" variant="danger" onPress={remove} style={{ marginTop: 10 }} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  label: { color: colors.dim, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.border, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.dim, fontSize: 13 },
  chipTextOn: { color: '#0f172a', fontWeight: '700' },
});
