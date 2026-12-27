import { AppData, DayLog } from '../types';
import { createInitialData } from '../data/demoData';

const STORAGE_KEY = 'chernomorets-lifeos-v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !parsed.days || !parsed.goals || !parsed.skills) {
      return createInitialData();
    }
    return parsed;
  } catch {
    return createInitialData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function ensureDay(data: AppData, dateKey: string): DayLog {
  if (data.days[dateKey]) return data.days[dateKey];
  return {
    date: dateKey,
    meals: [],
    waterExtraMl: 0,
    workout: { status: 'pending', title: '', exercises: [] },
    skillLogs: [],
    activities: [],
    subjective: {},
    sleep: {},
  };
}

/** Optional Telegram WebApp helper */
export function getTelegramWebApp(): any | null {
  if (typeof window === 'undefined') return null;
  const tg = (window as any).Telegram?.WebApp;
  return tg && tg.initData !== undefined ? tg : null;
}

export function initTelegramWebApp() {
  const tg = getTelegramWebApp();
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    if (tg.setHeaderColor) tg.setHeaderColor('#060A14');
    if (tg.setBackgroundColor) tg.setBackgroundColor('#060A14');
  } catch {
    // ignore
  }
}

export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning' = 'light') {
  const tg = getTelegramWebApp();
  if (!tg?.HapticFeedback) return;
  try {
    if (type === 'success' || type === 'warning') {
      tg.HapticFeedback.notificationOccurred(type);
    } else {
      tg.HapticFeedback.impactOccurred(type);
    }
  } catch {
    // ignore
  }
}

/** Optional remote LLM/FastAPI quick-parse hook */
export async function remoteParseIfConfigured(
  apiUrl: string,
  text: string,
  dateKey: string
): Promise<any | null> {
  if (!apiUrl?.trim()) return null;
  try {
    const clean = apiUrl.replace(/\/$/, '');
    const res = await fetch(`${clean}/api/quick-parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, date: dateKey }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
