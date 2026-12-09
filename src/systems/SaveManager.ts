import type { GameSettings, Grade, LevelProgressRecord, SaveData } from '../types/game';

const STORAGE_KEY = 'eclipse_potentiometer_save_v1';
const SAVE_VERSION = 1;

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallback = new Map<string, string>();

function resolveStorage(): StorageAdapter {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => {
      memoryFallback.set(k, v);
    },
    removeItem: (k) => {
      memoryFallback.delete(k);
    }
  };
}

const GRADE_RANK: Record<Grade, number> = { S: 4, A: 3, B: 2, C: 1 };

export function createDefaultSave(): SaveData {
  const levels: Record<number, LevelProgressRecord> = {};
  for (let i = 1; i <= 5; i++) {
    levels[i] = {
      unlocked: i === 1,
      completed: false,
      bestScore: 0,
      bestGrade: null,
      attempts: 0
    };
  }
  return {
    version: SAVE_VERSION,
    tutorialSeen: false,
    settings: {
      musicVolume: 0.45,
      sfxVolume: 0.7,
      muted: false,
      reducedFlash: false,
      screenShake: true
    },
    levels
  };
}

export class SaveManager {
  private data: SaveData;
  private readonly storage: StorageAdapter;

  constructor(storage?: StorageAdapter) {
    this.storage = storage ?? resolveStorage();
    this.data = this.load();
  }

  load(): SaveData {
    const fallback = createDefaultSave();
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (!parsed || parsed.version !== SAVE_VERSION) return fallback;

      const merged: SaveData = {
        version: SAVE_VERSION,
        tutorialSeen: Boolean(parsed.tutorialSeen),
        settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
        levels: { ...fallback.levels }
      };

      for (let i = 1; i <= 5; i++) {
        if (parsed.levels && parsed.levels[i]) {
          merged.levels[i] = { ...fallback.levels[i], ...parsed.levels[i] };
        }
      }
      merged.levels[1].unlocked = true;
      return merged;
    } catch {
      return fallback;
    }
  }

  save(): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors
    }
  }

  getData(): SaveData {
    return structuredClone(this.data);
  }

  getSettings(): GameSettings {
    return { ...this.data.settings };
  }

  updateSettings(patch: Partial<GameSettings>): GameSettings {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
    return this.getSettings();
  }

  markTutorialSeen(): void {
    this.data.tutorialSeen = true;
    this.save();
  }

  recordAttempt(levelId: number): void {
    if (!this.data.levels[levelId]) return;
    this.data.levels[levelId].attempts += 1;
    this.save();
  }

  recordVictory(levelId: number, score: number, grade: Grade): void {
    const current = this.data.levels[levelId];
    if (!current) return;

    current.completed = true;
    current.bestScore = Math.max(current.bestScore, score);
    if (!current.bestGrade || GRADE_RANK[grade] > GRADE_RANK[current.bestGrade]) {
      current.bestGrade = grade;
    }
    if (this.data.levels[levelId + 1]) {
      this.data.levels[levelId + 1].unlocked = true;
    }
    this.save();
  }

  resetAll(): SaveData {
    this.data = createDefaultSave();
    this.save();
    return this.getData();
  }
}

export const saveManager = new SaveManager();
