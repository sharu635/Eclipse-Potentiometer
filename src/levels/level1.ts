import type { LevelConfig } from '../types/network';
import { createStandardBlueprint } from './networkLayouts';

const layout = createStandardBlueprint({
  bridgeActive: false,
  conduitA1Disconnected: true,
  conduitB1Disconnected: false
});

export const level1: LevelConfig = {
  id: 1,
  name: 'Initial Power',
  codeName: 'PHASE I // PENUMBRA ENTRY',
  subtitle: 'Establish Motor Feeds & Calibrate Bus Voltage',
  description:
    'The solar eclipse has begun. Connect the disconnected Motor A conduit, raise the potentiometer into the 200-230V optimal band, and keep both observatory drives online.',
  durationSec: 60,
  safeVoltageMin: 185,
  safeVoltageMax: 245,
  optimalVoltageMin: 200,
  optimalVoltageMax: 230,
  initialSetpointV: 172,
  driftAmplitudeV: 4,
  driftFrequencyHz: 0.04,
  initialEnergy: 100,
  maxEnergy: 120,
  energyRegenPerSec: 5.2,
  motorARequiredKw: 44,
  motorBRequiredKw: 44,
  initialSplitA: 0.5,
  eclipseStartPct: 12,
  eclipseEndPct: 32,
  maxSimultaneousEmergencies: 1,
  requireBothMotorsAtFinish: false,
  nodes: layout.nodes,
  conduits: layout.conduits,
  scriptedEmergencies: [
    {
      triggerElapsedSec: 22,
      type: 'voltage_sag',
      duration: 10,
      magnitude: 18,
      title: 'EARLY PENUMBRA DIP',
      description: 'Voltage dropping -18V — turn potentiometer clockwise (E) to stay green!'
    },
    {
      triggerElapsedSec: 42,
      type: 'voltage_surge',
      duration: 9,
      magnitude: 16,
      title: 'CORONAL FLARE PULSE',
      description: 'Mild +16V spike — dial potentiometer down (Q) until flare passes.'
    }
  ],
  adaptiveEmergencyIntervalSec: 30,
  allowedAdaptiveTypes: [],
  hints: [
    'Click the dashed conduit from SOLAR BUS to RELAY A1 to connect Motor A.',
    'Turn the Potentiometer dial (or press E) to bring voltage into 200-230V.',
    'Keep Power Split near 50/50 so both Motor A and Motor B receive >= 44 kW.'
  ]
};
