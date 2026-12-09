import type { LevelConfig } from '../types/network';
import { createAdvancedBlueprint } from './networkLayouts';

const layout = createAdvancedBlueprint({
  startDamagedConduit: 'C_A1_A2'
});

export const level3: LevelConfig = {
  id: 3,
  name: 'Circuit Overload',
  codeName: 'PHASE III // THERMAL FAULT',
  subtitle: 'Isolate Overloaded Relays & Reroute Through Bridges',
  description:
    'A primary conduit starts damaged. Activate Cross Bridge or Aux Bypass relays to maintain motor feed while repairing severed lines and venting overloaded nodes.',
  durationSec: 90,
  safeVoltageMin: 192,
  safeVoltageMax: 238,
  optimalVoltageMin: 204,
  optimalVoltageMax: 226,
  initialSetpointV: 218,
  driftAmplitudeV: 14,
  driftFrequencyHz: 0.08,
  initialEnergy: 95,
  maxEnergy: 105,
  energyRegenPerSec: 4.0,
  motorARequiredKw: 47,
  motorBRequiredKw: 47,
  initialSplitA: 0.5,
  eclipseStartPct: 58,
  eclipseEndPct: 78,
  maxSimultaneousEmergencies: 2,
  requireBothMotorsAtFinish: true,
  nodes: layout.nodes,
  conduits: layout.conduits,
  scriptedEmergencies: [
    {
      triggerElapsedSec: 12,
      type: 'node_overload',
      targetId: 'RLY_B1',
      duration: 16,
      magnitude: 20,
      title: 'RELAY B1 OVERLOAD',
      description: 'Click pulsing red RELAY B1 to vent & reset before it burns out!'
    },
    {
      triggerElapsedSec: 34,
      type: 'conduit_damage',
      targetId: 'C_B2_MB',
      duration: 16,
      magnitude: 20,
      title: 'CONDUIT B2-MB ARC FAULT',
      description: 'Repair C_B2_MB or activate AUX BYPASS to keep Motor B alive!'
    },
    {
      triggerElapsedSec: 58,
      type: 'node_overload',
      targetId: 'RLY_A2',
      duration: 15,
      magnitude: 22,
      title: 'RELAY A2 THERMAL SPIKE',
      description: 'Vent RELAY A2 immediately and watch bus voltage!'
    }
  ],
  adaptiveEmergencyIntervalSec: 20,
  allowedAdaptiveTypes: ['node_overload', 'conduit_damage', 'voltage_surge'],
  hints: [
    'Click CROSS BRIDGE or AUX BYPASS to route around a damaged relay.',
    'Leaving an overloaded node active heats it to 100% and severs its conduit!'
  ]
};
