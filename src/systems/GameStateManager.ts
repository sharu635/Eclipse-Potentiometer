import type { FailureReason, GameOutcome } from '../types/game';
import type { LevelConfig, LevelObjective, SimulationSnapshot } from '../types/network';
import { eventBus } from '../utils/EventBus';
import { ConnectionManager } from './ConnectionManager';
import { ElectricalNetwork } from './ElectricalNetwork';
import { EmergencyDirector } from './EmergencyDirector';
import { EnergyManager } from './EnergyManager';
import { FailureRecoverySystem } from './FailureRecoverySystem';
import { MotorSimulator } from './MotorSimulator';
import { NodeController } from './NodeController';
import { PowerDistributor } from './PowerDistributor';
import { ScoringSystem } from './ScoringSystem';
import { SurvivalTimer } from './SurvivalTimer';
import { VoltageSimulator } from './VoltageSimulator';

export class GameStateManager {
  readonly network: ElectricalNetwork;
  readonly energy: EnergyManager;
  readonly nodes: NodeController;
  readonly connections: ConnectionManager;
  readonly voltage: VoltageSimulator;
  readonly distributor: PowerDistributor;
  readonly motors: MotorSimulator;
  readonly timer: SurvivalTimer;
  readonly emergencies: EmergencyDirector;
  readonly failureRecovery: FailureRecoverySystem;

  private outcome: GameOutcome = 'playing';
  private failureReason: FailureReason | null = null;
  private meltdownCountdownSec: number | null = null;
  private blackoutCountdownSec: number | null = null;
  private lastPathFactorA = 0;
  private lastPathFactorB = 0;
  private lastTotalKw = 100;

  constructor(private readonly level: LevelConfig) {
    this.network = new ElectricalNetwork(level.nodes, level.conduits);
    this.energy = new EnergyManager(level.initialEnergy, level.maxEnergy, level.energyRegenPerSec);
    this.nodes = new NodeController(this.network, this.energy);
    this.connections = new ConnectionManager(this.network, this.energy);
    this.voltage = new VoltageSimulator({
      initialSetpointV: level.initialSetpointV,
      safeMinV: level.safeVoltageMin,
      safeMaxV: level.safeVoltageMax,
      optimalMinV: level.optimalVoltageMin,
      optimalMaxV: level.optimalVoltageMax,
      driftAmplitudeV: level.driftAmplitudeV,
      driftFrequencyHz: level.driftFrequencyHz
    });
    this.distributor = new PowerDistributor(level.initialSplitA);
    this.motors = new MotorSimulator(level.motorARequiredKw, level.motorBRequiredKw);
    this.timer = new SurvivalTimer(level.durationSec, level.eclipseStartPct, level.eclipseEndPct);
    this.emergencies = new EmergencyDirector(level);
    this.failureRecovery = new FailureRecoverySystem();

    // Run initial evaluation so snapshot is immediately consistent
    const evalNet = this.network.evaluate();
    this.lastPathFactorA = evalNet.pathFactorA;
    this.lastPathFactorB = evalNet.pathFactorB;
  }

  getLevel(): LevelConfig {
    return this.level;
  }

  getOutcome(): GameOutcome {
    return this.outcome;
  }

  setVoltageSetpoint(volts: number): number {
    const val = this.voltage.setSetpoint(volts);
    eventBus.emit('voltage:adjusted', { setpointV: val });
    return val;
  }

  nudgeVoltage(deltaV: number): number {
    return this.setVoltageSetpoint(this.voltage.getSetpoint() + deltaV);
  }

  setPowerSplit(splitA: number): number {
    const val = this.distributor.setSplitA(splitA);
    eventBus.emit('split:adjusted', { splitA: val });
    return val;
  }

  nudgePowerSplit(delta: number): number {
    return this.setPowerSplit(this.distributor.getSplitA() + delta);
  }

  clickNode(nodeId: string) {
    if (this.outcome !== 'playing') return 'blocked_source';
    const res = this.nodes.handlePrimaryAction(nodeId);
    const evalNet = this.network.evaluate();
    this.lastPathFactorA = evalNet.pathFactorA;
    this.lastPathFactorB = evalNet.pathFactorB;
    return res;
  }

  clickConduit(conduitId: string) {
    if (this.outcome !== 'playing') return 'not_found';
    const res = this.connections.handlePrimaryAction(conduitId);
    const evalNet = this.network.evaluate();
    this.lastPathFactorA = evalNet.pathFactorA;
    this.lastPathFactorB = evalNet.pathFactorB;
    return res;
  }

  restartMotor(motorId: 'A' | 'B'): boolean {
    if (this.outcome !== 'playing') return false;
    const pathFactor = motorId === 'A' ? this.lastPathFactorA : this.lastPathFactorB;
    return this.motors.restartMotor(motorId, this.energy, pathFactor);
  }

  triggerSurge(): boolean {
    if (this.outcome !== 'playing') return false;
    return this.energy.activateSurge();
  }

  tick(dt: number): void {
    if (this.outcome !== 'playing') return;

    this.timer.tick(dt);
    const elapsed = this.timer.getElapsed();
    const totality = this.timer.getEclipseTotalityPct();

    this.emergencies.tick(dt, elapsed, this.network, this.motors);

    const overstress = this.voltage.getOvervoltageStress();
    this.network.tickThermal(dt, overstress);
    const netEval = this.network.evaluate();

    this.lastPathFactorA = netEval.pathFactorA;
    this.lastPathFactorB = netEval.pathFactorB;

    const surgeActive = this.energy.getSurgeTimer() > 0;
    const boostV = surgeActive ? 14 : 0;
    const surgeBonusKw = surgeActive ? 28 : 0;

    this.voltage.tick(
      dt,
      elapsed,
      this.emergencies.getTotalVoltageOffset(),
      netEval.lineDropV,
      boostV,
      netEval.overloadedCount
    );

    const dist = this.distributor.compute(
      this.voltage.getEffectiveVoltage(),
      netEval.pathFactorA,
      netEval.pathFactorB,
      surgeBonusKw
    );
    this.lastTotalKw = dist.totalAvailableKw;

    this.motors.tick(dt, dist.powerAKw, dist.powerBKw, this.voltage.getBand());

    this.energy.tick(
      dt,
      totality,
      netEval.damagedEnergizedCount,
      netEval.activeAuxiliaryCount,
      this.emergencies.getTotalDrainPerSec()
    );

    const mA = this.motors.getMotor('A');
    const mB = this.motors.getMotor('B');
    const recovery = this.failureRecovery.evaluate(
      dt,
      mA,
      mB,
      this.energy.getEnergy(),
      this.timer.isTimerComplete(),
      this.level.requireBothMotorsAtFinish
    );

    this.meltdownCountdownSec = recovery.meltdownCountdownSec;
    this.blackoutCountdownSec = recovery.blackoutCountdownSec;

    if (recovery.outcome !== 'playing') {
      this.outcome = recovery.outcome;
      this.failureReason = recovery.failureReason;
      if (recovery.outcome === 'won') {
        eventBus.emit('game:won', { levelId: this.level.id });
      } else if (recovery.failureReason) {
        eventBus.emit('game:lost', {
          levelId: this.level.id,
          code: recovery.failureReason.code
        });
      }
    }
  }

  getSnapshot(): SimulationSnapshot {
    const mA = this.motors.getMotor('A');
    const mB = this.motors.getMotor('B');
    const band = this.voltage.getBand();
    const resolved = this.emergencies.getResolvedCount();

    const objectives: LevelObjective[] = [
      {
        id: 'power_paths',
        label: 'Route power to Motor A & Motor B',
        completed: this.lastPathFactorA >= 0.5 && this.lastPathFactorB >= 0.5
      },
      {
        id: 'safe_voltage',
        label: `Hold voltage within ${this.level.safeVoltageMin}-${this.level.safeVoltageMax}V`,
        completed: band === 'optimal' || band === 'safe'
      },
      {
        id: 'keep_motors',
        label: this.level.requireBothMotorsAtFinish
          ? 'Keep both motors online until totality ends'
          : 'Survive until the eclipse timer completes',
        completed: this.outcome === 'won'
      }
    ];

    return {
      levelId: this.level.id,
      levelName: this.level.name,
      outcome: this.outcome,
      failureReason: this.failureReason,
      elapsedSec: this.timer.getElapsed(),
      remainingSec: this.timer.getRemaining(),
      overtimeSec: this.timer.getOvertime(),
      eclipseTotalityPct: this.timer.getEclipseTotalityPct(),
      setpointV: this.voltage.getSetpoint(),
      driftV: this.voltage.getDrift(),
      lineDropV: this.voltage.getLineDrop(),
      boostV: this.voltage.getBoost(),
      effectiveVoltageV: this.voltage.getEffectiveVoltage(),
      voltageBand: band,
      splitA: this.distributor.getSplitA(),
      totalAvailableKw: this.lastTotalKw,
      pathFactorA: this.lastPathFactorA,
      pathFactorB: this.lastPathFactorB,
      motorA: mA,
      motorB: mB,
      energy: this.energy.getEnergy(),
      maxEnergy: this.energy.getMaxEnergy(),
      netEnergyRate: this.energy.getNetRate(),
      surgeActiveTimer: this.energy.getSurgeTimer(),
      nodes: this.network.getNodes(),
      conduits: this.network.getConduits(),
      activeEmergencies: this.emergencies.getActive(),
      emergenciesResolved: resolved,
      objectives,
      meltdownCountdownSec: this.meltdownCountdownSec,
      blackoutCountdownSec: this.blackoutCountdownSec,
      scorePreview: ScoringSystem.compute(
        this.level.id,
        this.voltage.getOptimalRatio(),
        mA.stability,
        mB.stability,
        this.energy.getEnergy(),
        resolved
      )
    };
  }
}
