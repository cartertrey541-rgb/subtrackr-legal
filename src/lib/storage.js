import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  SUBS: 'subtrackr.subscriptions.v1',
  SETTINGS: 'subtrackr.settings.v1',
  USAGE: 'subtrackr.usage.v1',
};

const DEFAULT_SETTINGS = {
  premium: false,
  reminderLeadDays: 3,
  reminderSchedule: 'three_days',
  currency: 'USD',
  appLockEnabled: false,
};

export async function loadSubscriptions() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SUBS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('loadSubscriptions failed', e);
    return [];
  }
}

export async function saveSubscriptions(list) {
  await AsyncStorage.setItem(KEYS.SUBS, JSON.stringify(list));
}

export async function loadSettings() {
  const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
}

export async function saveSettings(s) {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(s));
}

export async function logUsage(subId) {
  const raw = await AsyncStorage.getItem(KEYS.USAGE);
  const map = raw ? JSON.parse(raw) : {};
  map[subId] = (map[subId] || 0) + 1;
  map[`${subId}.lastUsed`] = new Date().toISOString();
  await AsyncStorage.setItem(KEYS.USAGE, JSON.stringify(map));
}

export async function loadUsage() {
  const raw = await AsyncStorage.getItem(KEYS.USAGE);
  return raw ? JSON.parse(raw) : {};
}
