import { describe, expect, it } from 'vitest';
import { ACTION_COSTS } from '../src/config/gameConfig';
import { level1 } from '../src/levels/level1';
import { level2 } from '../src/levels/level2';
import { level3 } from '../src/levels/level3';
import { level4 } from '../src/levels/level4';
import { level5 } from '../src/levels/level5';
import { GameStateManager } from '../src/systems/GameStateManager';
import type { LevelConfig } from '../src/types/network';

function runActiveEngineerSimulation(level: LevelConfig): GameStateManager {
  const gsm = new GameStateManager(level);
  const maxSteps = (level.durationSec + 8) * 20;

  for (let i = 0; i < maxSteps; i++) {
    const snap = gsm.getSnapshot();
    for (const n of snap.nodes) {
      if (n.state === 'overloaded' || n.state === 'damaged') {
        gsm.clickNode(n.id);
      }
    }
    for (const c of snap.conduits) {
      if (c.state === 'damaged' || c.state === 'disconnected') {
        gsm.clickConduit(c.id);
      }
    }

    const midOptimal = (level.optimalVoltageMin + level.optimalVoltageMax) / 2;
    if (snap.effectiveVoltageV < midOptimal - 4) gsm.nudgeVoltage(2.5);
    else if (snap.effectiveVoltageV > midOptimal + 4) gsm.nudgeVoltage(-2.5);

    if (snap.motorA.overloadSpikeKw > 0) gsm.setPowerSplit(0.62);
    else if (snap.motorB.overloadSpikeKw > 0) gsm.setPowerSplit(0.38);
    else gsm.setPowerSplit(0.5);

    if (snap.motorA.status === 'STALLED') gsm.restartMotor('A');
    if (snap.motorB.status === 'STALLED') gsm.restartMotor('B');

    gsm.tick(1 / 20);
    if (gsm.getOutcome() !== 'playing') break;
  }

  return gsm;
}

describe('Eclipse Potentiometer – Core Electrical & Survival Simulation', () => {
  it('routes power to Motor A once disconnected conduit C_BUS_A1 is connected in Level 1', () => {
    const gsm = new GameStateManager(level1);
    const initial = gsm.getSnapshot();
    expect(initial.pathFactorA).toBe(0);
    expect(initial.pathFactorB).toBe(1);

    const res = gsm.clickConduit('C_BUS_A1');
    expect(res).toBe('toggled');

    const after = gsm.getSnapshot();
    expect(after.pathFactorA).toBe(1);
    expect(after.energy).toBe(level1.initialEnergy - ACTION_COSTS.toggleConduit);
  });

  it('reroutes power through Cross Bridge when primary rail conduit is damaged in Level 3', () => {
    const gsm = new GameStateManager(level3);
    // C_A1_A2 starts damaged (0.5 path factor)
    expect(gsm.getSnapshot().pathFactorA).toBe(0.5);

    // Enabling BRG_CORE restores full 1.0 path via RLY_B1 -> BRG_CORE -> RLY_A2
    const res = gsm.clickNode('BRG_CORE');
    expect(res).toBe('toggled');
    expect(gsm.getSnapshot().pathFactorA).toBe(1);

    // Repairing C_A1_A2 restores direct line
    const rep = gsm.clickConduit('C_A1_A2');
    expect(rep).toBe('repaired');
    expect(gsm.getSnapshot().conduits.find((c) => c.id === 'C_A1_A2')?.state).toBe('connected');
  });

  it('vents overloaded nodes and prevents meltdown when clicked', () => {
    const gsm = new GameStateManager(level5);
    const overloadedBefore = gsm.getSnapshot().nodes.find((n) => n.id === 'RLY_A2');
    expect(overloadedBefore?.state).toBe('overloaded');

    const res = gsm.clickNode('RLY_A2');
    expect(res).toBe('reset');

    const after = gsm.getSnapshot().nodes.find((n) => n.id === 'RLY_A2');
    expect(after?.state).toBe('active');
  });

  it('responds to potentiometer setpoint and power distribution split changes', () => {
    const gsm = new GameStateManager(level1);
    gsm.clickConduit('C_BUS_A1');
    gsm.setVoltageSetpoint(215);
    gsm.setPowerSplit(0.65);
    gsm.tick(0.5);

    const snap = gsm.getSnapshot();
    expect(snap.setpointV).toBe(215);
    expect(snap.splitA).toBe(0.65);
    expect(snap.motorA.receivedPowerKw).toBeGreaterThan(snap.motorB.receivedPowerKw);
  });

  it('triggers Capacitor Surge boost and deducts 18 energy', () => {
    const gsm = new GameStateManager(level1);
    const beforeEnergy = gsm.getSnapshot().energy;
    const ok = gsm.triggerSurge();
    expect(ok).toBe(true);
    expect(gsm.getSnapshot().energy).toBe(beforeEnergy - ACTION_COSTS.capacitorSurge);
    expect(gsm.getSnapshot().surgeActiveTimer).toBeGreaterThan(4.5);
  });

  it('wins Level 1 cleanly when player connects Motor A and holds optimal voltage', () => {
    const gsm = new GameStateManager(level1);
    gsm.clickConduit('C_BUS_A1');
    gsm.setVoltageSetpoint(215);

    for (let i = 0; i < 62 * 30; i++) {
      // Gently counter any scripted sag/surge
      const snap = gsm.getSnapshot();
      if (snap.effectiveVoltageV < 208) gsm.nudgeVoltage(2);
      else if (snap.effectiveVoltageV > 222) gsm.nudgeVoltage(-2);
      gsm.tick(1 / 30);
      if (gsm.getOutcome() !== 'playing') break;
    }

    expect(gsm.getOutcome()).toBe('won');
    expect(gsm.getSnapshot().scorePreview.total).toBeGreaterThan(2500);
  });

  it('triggers dual motor collapse defeat if both motors remain unpowered and stalled', () => {
    const gsm = new GameStateManager(level1);
    // Disconnect Motor B too and drop voltage to minimum
    gsm.clickConduit('C_BUS_B1');
    gsm.setVoltageSetpoint(120);

    for (let i = 0; i < 40 * 30; i++) {
      gsm.tick(1 / 30);
      if (gsm.getOutcome() !== 'playing') break;
    }

    expect(gsm.getOutcome()).toBe('lost');
    expect(gsm.getSnapshot().failureReason?.code).toBe('dual_motor_collapse');
  });

  it('stalls and restarts a motor when power path and energy are restored', () => {
    const gsm = new GameStateManager(level1);
    // Starve Motor A (C_BUS_A1 starts disconnected)
    for (let i = 0; i < 15 * 30; i++) {
      gsm.tick(1 / 30);
      if (gsm.getSnapshot().motorA.status === 'STALLED') break;
    }
    expect(gsm.getSnapshot().motorA.status).toBe('STALLED');

    // Reconnect Motor A, set healthy voltage, and restart Motor A
    gsm.clickConduit('C_BUS_A1');
    gsm.setVoltageSetpoint(215);
    const restarted = gsm.restartMotor('A');
    expect(restarted).toBe(true);
    expect(gsm.getSnapshot().motorA.status).toBe('NOMINAL');
  });

  it('completes Levels 2, 3, 4, and 5 under active player management (balancing verification)', () => {
    for (const lvl of [level2, level3, level4, level5]) {
      const gsm = runActiveEngineerSimulation(lvl);
      expect(gsm.getOutcome()).toBe('won');
      expect(gsm.getSnapshot().scorePreview.total).toBeGreaterThan(2000);
    }
  });

  it('triggers single motor meltdown defeat after 14s stall without restart', () => {
    const gsm = new GameStateManager(level1);
    // Motor A starts disconnected; wait >14s after stall without reconnecting
    for (let i = 0; i < 32 * 20; i++) {
      gsm.tick(1 / 20);
      if (gsm.getOutcome() !== 'playing') break;
    }
    expect(gsm.getOutcome()).toBe('lost');
    expect(gsm.getSnapshot().failureReason?.code).toBe('motor_meltdown');
  });
});
