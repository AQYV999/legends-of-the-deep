import { SAVE_BACKUP_STORAGE_KEY, SAVE_STORAGE_KEY, parseSaveDataWithRecovery } from './simulation';
import type { SaveDataV1 } from './types';

export type SaveSlotId = 1 | 2 | 3;

export const SAVE_SLOT_IDS: SaveSlotId[] = [1, 2, 3];
export const ACTIVE_SAVE_SLOT_KEY = 'legends_of_the_deep_active_slot_v1';

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  hasData: boolean;
  recoveredFromBackup: boolean;
  corrupted: boolean;
  captainName: string | null;
  level: number | null;
  rankTitle: string | null;
  gold: number | null;
  islandsCharted: number | null;
  savedAt: number | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function getSaveSlotStorageKeys(slotId: SaveSlotId): {
  primaryKey: string;
  backupKey: string;
} {
  // Slot 1 preserves 100% compatibility with V1–V16 local saves
  if (slotId === 1) {
    return {
      primaryKey: SAVE_STORAGE_KEY,
      backupKey: SAVE_BACKUP_STORAGE_KEY,
    };
  }
  return {
    primaryKey: `legends_of_the_deep_save_slot_${slotId}`,
    backupKey: `legends_of_the_deep_save_slot_${slotId}_backup`,
  };
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

export function getActiveSaveSlot(storage: StorageLike | null = getDefaultStorage()): SaveSlotId {
  try {
    const raw = storage?.getItem(ACTIVE_SAVE_SLOT_KEY);
    if (raw === '2') return 2;
    if (raw === '3') return 3;
    return 1;
  } catch {
    return 1;
  }
}

export function setActiveSaveSlot(
  slotId: SaveSlotId,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  try {
    storage?.setItem(ACTIVE_SAVE_SLOT_KEY, String(slotId));
  } catch {
    // Ignore storage restriction cleanly
  }
}

export function readSaveSlot(
  slotId: SaveSlotId,
  storage: StorageLike | null = getDefaultStorage(),
): {
  data: SaveDataV1 | null;
  recoveredFromBackup: boolean;
  hadAnyRawData: boolean;
} {
  if (!storage) {
    return { data: null, recoveredFromBackup: false, hadAnyRawData: false };
  }
  try {
    const { primaryKey, backupKey } = getSaveSlotStorageKeys(slotId);
    const primaryRaw = storage.getItem(primaryKey);
    const backupRaw = storage.getItem(backupKey);
    const hadAnyRawData = Boolean(primaryRaw || backupRaw);
    const parsed = parseSaveDataWithRecovery(primaryRaw, backupRaw);
    return {
      data: parsed.save,
      recoveredFromBackup: parsed.recoveredFromBackup,
      hadAnyRawData,
    };
  } catch {
    return { data: null, recoveredFromBackup: false, hadAnyRawData: false };
  }
}

/**
 * Safely writes a save payload to the specified slot with rolling backup protection.
 * Never overwrites a valid backup with corrupt or empty data.
 */
export function writeSaveSlot(
  slotId: SaveSlotId,
  payload: SaveDataV1,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const serialized = JSON.stringify(payload);
    // Validate round-trip before touching storage
    if (!serialized || serialized.length < 20) return false;
    const { primaryKey, backupKey } = getSaveSlotStorageKeys(slotId);
    const existingPrimary = storage.getItem(primaryKey);
    if (existingPrimary && existingPrimary.length > 20) {
      // Only promote previous primary to backup if it parses cleanly
      const prevCheck = parseSaveDataWithRecovery(existingPrimary, null);
      if (prevCheck.save) {
        storage.setItem(backupKey, existingPrimary);
      }
    }
    storage.setItem(primaryKey, serialized);
    return true;
  } catch {
    return false;
  }
}

export function clearSaveSlot(
  slotId: SaveSlotId,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    const { primaryKey, backupKey } = getSaveSlotStorageKeys(slotId);
    storage.removeItem(primaryKey);
    storage.removeItem(backupKey);
  } catch {
    // Ignore storage error cleanly
  }
}

export function listSaveSlotSummaries(
  storage: StorageLike | null = getDefaultStorage(),
): SaveSlotSummary[] {
  return SAVE_SLOT_IDS.map((slotId) => {
    const res = readSaveSlot(slotId, storage);
    if (!res.data) {
      return {
        slotId,
        hasData: false,
        recoveredFromBackup: false,
        corrupted: res.hadAnyRawData,
        captainName: null,
        level: null,
        rankTitle: null,
        gold: null,
        islandsCharted: null,
        savedAt: null,
      };
    }
    return {
      slotId,
      hasData: true,
      recoveredFromBackup: res.recoveredFromBackup,
      corrupted: false,
      captainName: res.data.progression.society?.profile?.captainName ?? 'Captain',
      level: res.data.progression.level,
      rankTitle: res.data.progression.rankTitle,
      gold: res.data.progression.gold,
      islandsCharted: res.data.progression.discoveredIslands?.length ?? 1,
      savedAt: res.data.savedAt,
    };
  });
}

export function hasAnySavedVoyage(storage: StorageLike | null = getDefaultStorage()): boolean {
  return listSaveSlotSummaries(storage).some((s) => s.hasData);
}
