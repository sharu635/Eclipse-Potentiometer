import type { LevelConfig } from '../types/network';
import { createAdvancedBlueprint } from './networkLayouts';

const layout = createAdvancedBlueprint({
  startDamagedConduit: 'C_B1_B2',
  startOverloadedNode: 'RLY_A2'
});

export const level5: LevelConfig = {
  id: 5,
  name: 'Eclipse Emergency',
  codeName: 'PHASE V // TOTALITY CLIMAX',
  subtitle: 'Stabilize the Entire Observatory Network Through Totality',
  description:
    '100% Solar Totality! Severe coronal interference unleashes cascading overloads, voltage swings, and dual motor demands. Both drives must finish online!',
  durationSec: 120,
  safeVoltageMin: 196,
  safeVoltageMax: 234,
  optimalVoltageMin: 206,
  optimalVoltageMax: 224,
  initialSetpointV: 215,
  driftAmplitudeV: 23,
  driftFrequencyHz: 0.095,
  initialEnergy: 85,
  maxEnergy: 100,
  energyRegenPerSec: 3.2,
  motorARequiredKw: 49,
  motorBRequiredKw: 49,
  initialSplitA: 0.5,
  eclipseStartPct: 92,
  eclipseEndPct: 100,
  maxSimultaneousEmergencies: 3,
  requireBothMotorsAtFinish: true,
  nodes: layout.nodes,
  conduits: layout.conduits,
  scriptedEmergencies: [
    {
      triggerElapsedSec: 14,
      type: 'voltage_surge',
      duration: 12,
      magnitude: 28,
      title: 'DIAMOND RING CORONAL SURGE',
      description: 'Extreme +28V spike! Pull potentiometer down aggressively!'
    },
    {
      triggerElapsedSec: 38,
      type: 'node_overload',
      targetId: 'RLY_B1',
      duration: 16,
      magnitude: 24,
      title: 'LOWER RAIL THERMAL CRITICAL',
      description: 'Vent RELAY B1 and engage AUX BYPASS if Motor B drops!'
    },
    {
      triggerElapsedSec: 60,
      type: 'motor_load_spike',
      targetId: 'A',
      duration: 14,
      magnitude: 20,
      title: 'TOTALITY GIMBAL LOCK',
      description: 'Motor A torque surge — shift Power Split toward A!'
    },
    {
      triggerElapsedSec: 88,
      type: 'voltage_sag',
      duration: 14,
      magnitude: 28,
      title: 'PEAK TOTALITY COLLAPSE',
      description: 'Severe -28V drop — raise voltage and use Capacitor Surge [F]!'
    },
    {
      triggerElapsedSec: 94,
      type: 'conduit_damage',
      targetId: 'C_A2_MA',
      duration: 16,
      magnitude: 22,
      title: 'FINAL TELEMETRY ARC FAULT',
      description: 'Repair Motor A feed or route through AUX BYPASS to finish!'
    }
  ],
  adaptiveEmergencyIntervalSec: 17,
  allowedAdaptiveTypes: [
    'voltage_surge',
    'voltage_sag',
    'node_overload',
    'conduit_damage',
    'motor_load_spike',
    'harmonic_drain'
  ],
  hints: [
    'Use [F] Capacitor Surge (+28 kW & +14V for 5s) during simultaneous emergencies.',
    'Both Motor A and Motor B must be online when the 120s totality timer hits 00:00!'
  ]
};
