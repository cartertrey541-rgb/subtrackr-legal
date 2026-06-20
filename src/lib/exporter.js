// CSV export for Premium users. Useful at tax time and for users
// who want to migrate elsewhere — we want to be a friendly app, not
// a roach motel.

import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { monthlyEquivalent } from './subscription';

function escape(v) {
  if (v == null) return '';
  const s = String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(rows, headers) {
  const head = headers.join(',');
  const body = rows.map(r => headers.map(h => escape(r[h])).join(',')).join('\n');
  return head + '\n' + body + '\n';
}

export async function exportSubscriptionsCsv(subs, settings) {
  const rows = subs.map(s => ({
    name: s.name,
    price: s.price.toFixed(2),
    currency: settings.currency || 'USD',
    cycle: s.cycle,
    monthlyEquivalent: monthlyEquivalent(s).toFixed(2),
    category: s.category,
    nextDue: s.nextDue ? s.nextDue.slice(0, 10) : '',
    active: s.active ? 'yes' : 'no',
    createdAt: s.createdAt ? s.createdAt.slice(0, 10) : '',
    notes: s.notes || '',
  }));

  const headers = [
    'name', 'price', 'currency', 'cycle', 'monthlyEquivalent',
    'category', 'nextDue', 'active', 'createdAt', 'notes',
  ];

  const csv = toCsv(rows, headers);
  const stamp = new Date().toISOString().slice(0, 10);
  const path = `${FileSystem.cacheDirectory}subtrackr-${stamp}.csv`;
  await FileSystem.writeAsStringAsync(path, csv, { encoding: FileSystem.EncodingType.UTF8 });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType: 'text/csv',
      dialogTitle: 'Export SubTrackr subscriptions',
      UTI: 'public.comma-separated-values-text',
    });
  }
  return path;
}
