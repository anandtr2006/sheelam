import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { today } from './dates';
import { scheduleWidgetRefresh } from './store';

/** Today's key, updated at midnight and when the app comes back to the front. */
export function useToday(): string {
  const [key, setKey] = useState(today);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      timer = setTimeout(() => { setKey(today()); scheduleWidgetRefresh(); schedule(); }, next.getTime() - now.getTime());
    };
    schedule();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setKey(today()); });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []);
  return key;
}
