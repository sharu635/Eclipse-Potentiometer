import type { LevelConfig } from '../types/network';
import { createAdvancedBlueprint } from './networkLayouts';

const layout = createAdvancedBlueprint({
  startOverloadedNode: 'RLY_A1'
});

export const level4: LevelConfig = {
  id: 4,
  name: 'Energy Crisis',
  codeName: 'PHASE IV // SOLAR STARVATION',
  subtitle: 'Conserve Capacitor Charge Under Simultaneous Faults',
  description:
    'Eclipse occlusion exceeds 85%, starving solar collector regeneration. Disable unnecessary bypass nodes to cut standby drain and triage simultaneous grid faults.',
  durationSec: 105,
  safeVoltageMin: 194,
  safeVoltageMax: 236,
  optimalVoltageMin: 205,
  optimalVoltageMax: 225,
  initialSetpointV: 214,
  driftAmplitudeV: 16,
  driftFrequencyHz: 0.085,
  initialEnergy: 72,
  maxEnergy: 95,
  energyRegenPerSec: 2.6,
  motorARequiredKw: 48,
  motorBRequiredKw: 48,
  initialSplitA: 0.5,
  eclipseStartPct: 78,
  eclipseEndPct: 95,
  maxSimultaneousEmergencies: 2,
  requireBothMotorsAtFinish: true,
  nodes: layout.nodes,
  conduits: layout.conduits,
  scriptedEmergencies: [
    {
      triggerElapsedSec: 16,
      type: 'harmonic_drain',
      duration: 14,
      magnitude: 14,
      title: 'CORONAL HARMONIC DRAIN',
      description: 'Capacitor draining rapidly — avoid unnecessary switching!'
    },
    {
      triggerElapsedSec: 36,
      type: 'conduit_damage',
      targetId: 'C_A1_A2',
      duration: 18,
      magnitude: 20,
      title: 'UPPER RAIL ARC SEVER',
      description: 'Repair conduit or reroute via CROSS BRIDGE!'
    },
    {
      triggerElapsedSec: 39,
      type: 'voltage_sag',
      duration: 12,
      magnitude: 24,
      title: 'SIMULTANEOUS UMBRA DROP',
      description: 'Voltage dropping -24V during conduit fault — compensate now!'
    },
    {
      triggerElapsedSec: 72,
      type: 'motor_load_spike',
      targetId: 'B',
      duration: 13,
      magnitude: 20,
      title: 'CRYO PUMP CAVITATION',
      description: 'Motor B drawing heavy load — shift Power Split toward B (D key)!'
    }
  ],
  adaptiveEmergencyIntervalSec: 19,
  allowedAdaptiveTypes: ['harmonic_drain', 'conduit_damage', 'voltage_sag', 'node_overload'],
  hints: [
    'Turn OFF Cross Bridge / Aux Bypass when main rails are healthy to save energy.',
    'Damaged energized nodes leak -0.8 energy/sec — repair them promptly.'
  ]
};
