// Lightweight global store using React context — keeps the UI in sync
// without pulling in Redux/Zustand for a prototype.

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  loadSubscriptions, saveSubscriptions,
  loadSettings, saveSettings,
  loadUsage, logUsage as logUsageRaw,
} from './storage';
import { addCycle } from './subscription';
import { rescheduleAll, ensurePermissions } from './notify';

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [subs, setSubs] = useState([]);
  const [settings, setSettings] = useState({ premium: false, reminderLeadDays: 3, currency: 'USD' });
  const [usage, setUsage] = useState({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const [s, st, u] = await Promise.all([loadSubscriptions(), loadSettings(), loadUsage()]);
      setSubs(s);
      setSettings(st);
      setUsage(u);
      setReady(true);
      ensurePermissions().then(ok => { if (ok) rescheduleAll(s, st.reminderLeadDays); });
    })();
  }, []);

  const persistSubs = useCallback(async next => {
    setSubs(next);
    await saveSubscriptions(next);
    await rescheduleAll(next, settings.reminderLeadDays);
  }, [settings.reminderLeadDays]);

  const addSub = useCallback(async sub => {
    await persistSubs([...subs, sub]);
  }, [subs, persistSubs]);

  const updateSub = useCallback(async (id, patch) => {
    await persistSubs(subs.map(s => s.id === id ? { ...s, ...patch } : s));
  }, [subs, persistSubs]);

  const deleteSub = useCallback(async id => {
    await persistSubs(subs.filter(s => s.id !== id));
  }, [subs, persistSubs]);

  const markRenewed = useCallback(async id => {
    const sub = subs.find(s => s.id === id);
    if (!sub) return;
    await persistSubs(subs.map(s =>
      s.id === id ? { ...s, nextDue: addCycle(s.nextDue, s.cycle) } : s
    ));
  }, [subs, persistSubs]);

  const logUsage = useCallback(async id => {
    await logUsageRaw(id);
    setUsage(await loadUsage());
  }, []);

  const updateSettings = useCallback(async patch => {
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(next);
    await rescheduleAll(subs, next.reminderLeadDays);
  }, [settings, subs]);

  return (
    <Ctx.Provider value={{
      ready, subs, settings, usage,
      addSub, updateSub, deleteSub, markRenewed, logUsage, updateSettings,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);
