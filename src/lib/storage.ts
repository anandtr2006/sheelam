import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppState } from './types';
import { emptyState, parseBackup } from './habits';
import { today } from './dates';

const KEY = 'sheelam.state.v1';

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return emptyState();
    return parseBackup(JSON.parse(raw), today());
  } catch (e) {
    console.warn('Could not read saved habits, starting fresh', e);
    return emptyState();
  }
}

export async function saveState(state: AppState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}
