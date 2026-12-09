import { describe, expect, it } from 'vitest';
import { LEVELS, getLevelById } from '../src/levels/levelRegistry';
import { GameStateManager } from '../src/systems/GameStateManager';

describe('Campaign Levels 1-5 Integrity & Progression', () => {
  it('defines exactly 5 distinct ordered levels', () => {
    expect(LEVELS).toHaveLength(5);
    expect(LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5]);
    const names = new Set(LEVELS.map((l) => l.name));
    expect(names.size).toBe(5);
  });

  it('progressively tightens safe voltage bands and increases survival duration', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].durationSec).toBeGreaterThan(LEVELS[i - 1].durationSec);
      const prevSpan = LEVELS[i - 1].safeVoltageMax - LEVELS[i - 1].safeVoltageMin;
      const curSpan = LEVELS[i].safeVoltageMax - LEVELS[i].safeVoltageMin;
      expect(curSpan).toBeLessThanOrEqual(prevSpan);
    }
  });

  it('validates every level graph references existing node IDs and reaches both motors', () => {
    for (const lvl of LEVELS) {
      const nodeIds = new Set(lvl.nodes.map((n) => n.id));
      for (const c of lvl.conduits) {
        expect(nodeIds.has(c.from)).toBe(true);
        expect(nodeIds.has(c.to)).toBe(true);
      }

      const gsm = new GameStateManager(lvl);
      const snap = gsm.getSnapshot();
      expect(snap.motorA.id).toBe('A');
      expect(snap.motorB.id).toBe('B');
      expect(snap.nodes.some((n) => n.motorTarget === 'A')).toBe(true);
      expect(snap.nodes.some((n) => n.motorTarget === 'B')).toBe(true);
    }
  });

  it('falls back safely via getLevelById for unknown IDs', () => {
    expect(getLevelById(3).id).toBe(3);
    expect(getLevelById(99).id).toBe(1);
  });
});
