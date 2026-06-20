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

export const REMINDER_SCHEDULES = {
  three_days: [3],
  three_and_one_days: [3, 1],
  full: [3, 1, 0],
};

function reminderDays(schedule) {
  if (Array.isArray(schedule)) return schedule;
  if (typeof schedule === 'number') return [schedule];
  return REMINDER_SCHEDULES[schedule] || REMINDER_SCHEDULES.three_days;
}

export async function scheduleRenewalReminders(sub, schedule = 'three_days') {
  const scheduled = [];
  for (const leadDays of reminderDays(schedule)) {
    const fireAt = new Date(sub.nextDue);
    fireAt.setDate(fireAt.getDate() - leadDays);
    if (fireAt.getTime() < Date.now() + 60_000) continue;

    const title = leadDays === 0 ? `${sub.name} renews today` : `${sub.name} renews soon`;
    const body = leadDays === 0
      ? `Due today for $${sub.price}.`
      : `Renews on ${new Date(sub.nextDue).toLocaleDateString()} for $${sub.price}.`;
    scheduled.push(Notifications.scheduleNotificationAsync({
      identifier: `renew-${sub.id}-${leadDays}`,
      content: { title, body, data: { subId: sub.id } },
      trigger: { date: fireAt, channelId: 'renewals' },
    }));
  }
  return Promise.all(scheduled);
}

export async function cancelRenewalReminder(subId) {
  await Promise.all([0, 1, 3].map(async leadDays => {
    try {
      await Notifications.cancelScheduledNotificationAsync(`renew-${subId}-${leadDays}`);
    } catch {}
  }));
}

export async function rescheduleAll(subs, schedule = 'three_days') {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const s of subs) {
    if (s.active) await scheduleRenewalReminders(s, schedule);
  }
}
