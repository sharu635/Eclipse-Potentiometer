import type { FailureReason, GameOutcome, ScoreBreakdown } from './game';

export type NodeKind = 'source' | 'relay' | 'bridge' | 'capacitor' | 'motor_terminal';

export type NodeState = 'active' | 'inactive' | 'damaged' | 'overloaded';

export interface ElectricalNodeConfig {
  id: string;
  label: string;
  kind: NodeKind;
  x: number; // normalized or schematic canvas coordinates (0..1280)
  y: number;
  initialState: NodeState;
  essential?: boolean;
  motorTarget?: 'A' | 'B';
}

export interface ElectricalNodeRuntime extends ElectricalNodeConfig {
  state: NodeState;
  energized: boolean;
  heat: number;       // 0..100
  loadFactor: number; // 0..1.5
  cooldownTimer: number;
}

export type ConduitState = 'connected' | 'disconnected' | 'damaged';

export interface ConduitConfig {
  id: string;
  from: string;
  to: string;
  initialState: ConduitState;
  capacity?: number;
}

export interface ConduitRuntime extends ConduitConfig {
  state: ConduitState;
  energized: boolean;
  currentFlow: number; // 0..1.5 visual flow rate
}

export type MotorStatus = 'NOMINAL' | 'UNDERVOLT' | 'OVERLOAD' | 'CRITICAL' | 'STALLED';

export interface MotorState {
  id: 'A' | 'B';
  name: string;
  subtitle: string;
  requiredPowerKw: number;
  receivedPowerKw: number;
  rpm: number;
  targetRpm: number;
  stability: number;   // 0..100
  thermal: number;     // 0..100
  status: MotorStatus;
  stalledTimer: number;
  overloadSpikeKw: number;
}

export type EmergencyType =
  | 'voltage_surge'
  | 'voltage_sag'
  | 'node_overload'
  | 'conduit_damage'
  | 'motor_load_spike'
  | 'harmonic_drain';

export interface ActiveEmergency {
  id: string;
  type: EmergencyType;
  title: string;
  description: string;
  severity: 'warning' | 'critical';
  targetId?: string;
  remainingTime: number;
  totalDuration: number;
  voltageOffset: number;
  drainPerSec: number;
  resolved: boolean;
}

export interface ScheduledEmergencyRule {
  triggerElapsedSec: number;
  type: EmergencyType;
  targetId?: string;
  duration: number;
  magnitude: number;
  title: string;
  description: string;
}

export interface LevelObjective {
  id: string;
  label: string;
  completed: boolean;
}

export interface LevelConfig {
  id: number;
  name: string;
  codeName: string;
  subtitle: string;
  description: string;
  durationSec: number;
  safeVoltageMin: number;
  safeVoltageMax: number;
  optimalVoltageMin: number;
  optimalVoltageMax: number;
  initialSetpointV: number;
  driftAmplitudeV: number;
  driftFrequencyHz: number;
  initialEnergy: number;
  maxEnergy: number;
  energyRegenPerSec: number;
  motorARequiredKw: number;
  motorBRequiredKw: number;
  initialSplitA: number; // 0.2..0.8
  eclipseStartPct: number;
  eclipseEndPct: number;
  maxSimultaneousEmergencies: number;
  requireBothMotorsAtFinish: boolean;
  nodes: ElectricalNodeConfig[];
  conduits: ConduitConfig[];
  scriptedEmergencies: ScheduledEmergencyRule[];
  adaptiveEmergencyIntervalSec: number;
  allowedAdaptiveTypes: EmergencyType[];
  hints: string[];
}

export interface SimulationSnapshot {
  levelId: number;
  levelName: string;
  outcome: GameOutcome;
  failureReason: FailureReason | null;
  elapsedSec: number;
  remainingSec: number;
  overtimeSec: number;
  eclipseTotalityPct: number;
  setpointV: number;
  driftV: number;
  lineDropV: number;
  boostV: number;
  effectiveVoltageV: number;
  voltageBand: 'optimal' | 'safe' | 'undervoltage' | 'overvoltage';
  splitA: number;
  totalAvailableKw: number;
  pathFactorA: number;
  pathFactorB: number;
  motorA: MotorState;
  motorB: MotorState;
  energy: number;
  maxEnergy: number;
  netEnergyRate: number;
  surgeActiveTimer: number;
  nodes: ElectricalNodeRuntime[];
  conduits: ConduitRuntime[];
  activeEmergencies: ActiveEmergency[];
  emergenciesResolved: number;
  objectives: LevelObjective[];
  meltdownCountdownSec: number | null;
  blackoutCountdownSec: number | null;
  scorePreview: ScoreBreakdown;
}
