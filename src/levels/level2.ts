import type { LevelConfig } from '../types/network';
import { createStandardBlueprint } from './networkLayouts';

const layout = createStandardBlueprint({ bridgeActive: false });

export const level2: LevelConfig = {
  id: 2,
  name: 'Voltage Instability',
  codeName: 'PHASE II // CORONAL WAVE',
  subtitle: 'Counter Continuous Eclipse Voltage Oscillations',
  description:
    'Magnetic turbulence induces strong sinusoidal voltage waves and sudden torque spikes. Ride the potentiometer smoothly and rebalance motor power split on demand.',
  durationSec: 75,
  safeVoltageMin: 190,
  safeVoltageMax: 240,
  optimalVoltageMin: 202,
  optimalVoltageMax: 228,
  initialSetpointV: 215,
  driftAmplitudeV: 18,
  driftFrequencyHz: 0.07,
  initialEnergy: 95,
  maxEnergy: 110,
  energyRegenPerSec: 4.4,
  motorARequiredKw: 46,
  motorBRequiredKw: 46,
  initialSplitA: 0.5,
  eclipseStartPct: 32,
  eclipseEndPct: 58,
  maxSimultaneousEmergencies: 1,
  requireBothMotorsAtFinish: false,
  nodes: layout.nodes,
  conduits: layout.conduits,
  scriptedEmergencies: [
    {
      triggerElapsedSec: 15,
      type: 'voltage_surge',
      duration: 11,
      magnitude: 22,
      title: 'SOLAR PROMINENCE SURGE',
      description: 'Bus voltage surging +22V! Lower potentiometer immediately.'
    },
    {
      triggerElapsedSec: 36,
      type: 'motor_load_spike',
      targetId: 'A',
      duration: 12,
      magnitude: 18,
      title: 'AZIMUTH TRACKING RESISTANCE',
      description: 'Motor A torque demand spiked — shift Power Split toward A (A key)!'
    },
    {
      triggerElapsedSec: 56,
      type: 'voltage_sag',
      duration: 11,
      magnitude: 24,
      title: 'DEEP UMBRA VOLTAGE SAG',
      description: 'Grid sagging -24V — raise potentiometer or fire Capacitor Surge [F]!'
    }
  ],
  adaptiveEmergencyIntervalSec: 24,
  allowedAdaptiveTypes: ['voltage_surge', 'voltage_sag', 'motor_load_spike'],
  hints: [
    'Watch the cyan waveform: counteract continuous sine-wave drift with Q / E.',
    'When Motor A or B spikes in demand, slide Power Split toward the strained motor.'
  ]
};
