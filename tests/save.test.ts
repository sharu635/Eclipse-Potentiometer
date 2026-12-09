import { describe, expect, it } from 'vitest';
import { SaveManager, type StorageAdapter } from '../src/systems/SaveManager';
import { ScoringSystem } from '../src/systems/ScoringSystem';

function createMemoryStorage(): StorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    }
  };
}

describe('SaveManager & ScoringSystem', () => {
  it('initializes with only Level 1 unlocked and persists victory unlocks', () => {
    const storage = createMemoryStorage();
    const mgr = new SaveManager(storage);

    expect(mgr.getData().levels[1].unlocked).toBe(true);
    expect(mgr.getData().levels[2].unlocked).toBe(false);

    mgr.recordVictory(1, 3850, 'A');

    // Reload from same storage adapter
    const reloaded = new SaveManager(storage);
    const data = reloaded.getData();
    expect(data.levels[1].completed).toBe(true);
    expect(data.levels[1].bestScore).toBe(3850);
    expect(data.levels[1].bestGrade).toBe('A');
    expect(data.levels[2].unlocked).toBe(true);
  });

  it('preserves higher best score and higher grade across replays', () => {
    const mgr = new SaveManager(createMemoryStorage());
    mgr.recordVictory(1, 4200, 'S');
    mgr.recordVictory(1, 3100, 'B');

    const rec = mgr.getData().levels[1];
    expect(rec.bestScore).toBe(4200);
    expect(rec.bestGrade).toBe('S');
  });

  it('persists audio and accessibility settings and resets cleanly', () => {
    const storage = createMemoryStorage();
    const mgr = new SaveManager(storage);
    mgr.updateSettings({ musicVolume: 0.2, muted: true, reducedFlash: true });

    const reloaded = new SaveManager(storage);
    expect(reloaded.getSettings().musicVolume).toBe(0.2);
    expect(reloaded.getSettings().muted).toBe(true);
    expect(reloaded.getSettings().reducedFlash).toBe(true);

    reloaded.resetAll();
    expect(reloaded.getData().levels[2].unlocked).toBe(false);
    expect(reloaded.getSettings().muted).toBe(false);
  });

  it('computes accurate multi-factor score breakdowns and grades', () => {
    const s = ScoringSystem.compute(3, 0.95, 95, 92, 70, 3);
    expect(s.baseSurvival).toBe(3000);
    expect(s.emergencyBonus).toBe(750);
    expect(s.grade).toBe('S');
  });
});
