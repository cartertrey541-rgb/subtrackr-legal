import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermissions() {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('renewals', {
      name: 'Renewal reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  return status === 'granted';
}

export async function scheduleRenewalReminder(sub, leadDays = 3) {
  const fireAt = new Date(sub.nextDue);
  fireAt.setDate(fireAt.getDate() - leadDays);
  if (fireAt.getTime() < Date.now() + 60_000) return null;

  return Notifications.scheduleNotificationAsync({
    identifier: `renew-${sub.id}`,
    content: {
      title: `${sub.name} renews soon`,
      body: `Renews on ${new Date(sub.nextDue).toLocaleDateString()} for $${sub.price}.`,
      data: { subId: sub.id },
    },
    trigger: { date: fireAt, channelId: 'renewals' },
  });
}

export async function cancelRenewalReminder(subId) {
  try {
    await Notifications.cancelScheduledNotificationAsync(`renew-${subId}`);
  } catch {}
}

export async function rescheduleAll(subs, leadDays = 3) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const s of subs) {
    if (s.active) await scheduleRenewalReminder(s, leadDays);
  }
}
