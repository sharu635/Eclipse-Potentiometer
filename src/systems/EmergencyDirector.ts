import type {
  ActiveEmergency,
  EmergencyType,
  LevelConfig,
  ScheduledEmergencyRule
} from '../types/network';
import { eventBus } from '../utils/EventBus';
import type { ElectricalNetwork } from './ElectricalNetwork';
import type { MotorSimulator } from './MotorSimulator';

export class EmergencyDirector {
  private active: ActiveEmergency[] = [];
  private firedScripted = new Set<number>();
  private adaptiveCooldown: number;
  private nextId = 1;
  private resolvedCount = 0;

  constructor(private readonly level: LevelConfig) {
    this.adaptiveCooldown = level.adaptiveEmergencyIntervalSec;
  }

  getActive(): ActiveEmergency[] {
    return this.active.map((e) => ({ ...e }));
  }

  getResolvedCount(): number {
    return this.resolvedCount;
  }

  getTotalVoltageOffset(): number {
    return this.active.reduce((sum, e) => sum + e.voltageOffset, 0);
  }

  getTotalDrainPerSec(): number {
    return this.active.reduce((sum, e) => sum + e.drainPerSec, 0);
  }

  tick(
    dt: number,
    elapsedSec: number,
    network: ElectricalNetwork,
    motors: MotorSimulator
  ): void {
    // 1. Trigger scripted emergencies
    this.level.scriptedEmergencies.forEach((rule, index) => {
      if (!this.firedScripted.has(index) && elapsedSec >= rule.triggerElapsedSec) {
        this.firedScripted.add(index);
        this.spawnFromRule(rule, network, motors);
      }
    });

    // 2. Adaptive emergency spawning when below concurrency cap
    if (this.level.allowedAdaptiveTypes.length > 0) {
      this.adaptiveCooldown -= dt;
      if (
        this.adaptiveCooldown <= 0 &&
        this.active.length < this.level.maxSimultaneousEmergencies
      ) {
        this.adaptiveCooldown = this.level.adaptiveEmergencyIntervalSec;
        this.spawnAdaptive(elapsedSec, network, motors);
      }
    }

    // 3. Update active emergencies & detect resolution
    const remaining: ActiveEmergency[] = [];
    for (const em of this.active) {
      em.remainingTime -= dt;

      // Check player-driven resolution for physical faults
      if (em.type === 'node_overload' && em.targetId) {
        const node = network.getNode(em.targetId);
        if (node && node.state === 'active') {
          this.markResolved(em);
          continue;
        }
      }
      if (em.type === 'conduit_damage' && em.targetId) {
        const conduit = network.getConduit(em.targetId);
        if (conduit && conduit.state === 'connected') {
          this.markResolved(em);
          continue;
        }
      }

      if (em.remainingTime <= 0) {
        // Timed wave or spike completed
        if (em.type === 'motor_load_spike' && (em.targetId === 'A' || em.targetId === 'B')) {
          motors.setSpikeLoad(em.targetId, 0);
        }
        this.markResolved(em);
      } else {
        remaining.push(em);
      }
    }
    this.active = remaining;
  }

  private markResolved(em: ActiveEmergency): void {
    em.resolved = true;
    this.resolvedCount++;
    eventBus.emit('emergency:resolved', { id: em.id });
  }

  private spawnFromRule(
    rule: ScheduledEmergencyRule,
    network: ElectricalNetwork,
    motors: MotorSimulator
  ): void {
    this.createEmergency(
      rule.type,
      rule.title,
      rule.description,
      rule.duration,
      rule.magnitude,
      rule.targetId,
      network,
      motors
    );
  }

  private spawnAdaptive(
    elapsedSec: number,
    network: ElectricalNetwork,
    motors: MotorSimulator
  ): void {
    const types = this.level.allowedAdaptiveTypes;
    const pickIndex = Math.floor((elapsedSec * 7 + this.nextId * 3) % types.length);
    const type = types[pickIndex];

    const magnitude = 18 + this.level.id * 3;
    const titles: Record<EmergencyType, [string, string]> = {
      voltage_surge: ['CORONAL VOLTAGE SURGE', 'Solar flare spiking bus voltage — dial potentiometer down!'],
      voltage_sag: ['UMBRAL VOLTAGE SAG', 'Eclipse shadow dropping grid voltage — dial potentiometer up!'],
      node_overload: ['RELAY THERMAL OVERLOAD', 'Click the pulsing red node to vent & reset before meltdown!'],
      conduit_damage: ['CONDUIT ARC FAULT', 'Click the sparking orange conduit to repair power path!'],
      motor_load_spike: ['DRIVE TORQUE SPIKE', 'Motor load surging — shift Power Split Slider toward affected motor!'],
      harmonic_drain: ['CAPACITOR HARMONIC DRAIN', 'Coronal interference draining charge — watch action costs!']
    };

    const [title, description] = titles[type];
    this.createEmergency(type, title, description, 12, magnitude, undefined, network, motors);
  }

  private createEmergency(
    type: EmergencyType,
    title: string,
    description: string,
    duration: number,
    magnitude: number,
    explicitTarget: string | undefined,
    network: ElectricalNetwork,
    motors: MotorSimulator
  ): void {
    const id = `em-${this.nextId++}`;
    let targetId = explicitTarget;
    let voltageOffset = 0;
    let drainPerSec = 0;
    let severity: 'warning' | 'critical' = 'warning';

    if (type === 'voltage_surge') {
      voltageOffset = Math.abs(magnitude);
      severity = magnitude >= 26 ? 'critical' : 'warning';
    } else if (type === 'voltage_sag') {
      voltageOffset = -Math.abs(magnitude);
      severity = magnitude >= 26 ? 'critical' : 'warning';
    } else if (type === 'harmonic_drain') {
      drainPerSec = Math.max(1.2, magnitude * 0.12);
    } else if (type === 'node_overload') {
      severity = 'critical';
      const nodes = network
        .getNodes()
        .filter((n) => n.kind !== 'source' && n.state === 'active');
      if (!targetId && nodes.length > 0) {
        targetId = nodes[(this.nextId + nodes.length) % nodes.length].id;
      }
      if (targetId) {
        const node = network.getNode(targetId);
        if (node && node.kind !== 'source') {
          network.setNodeState(targetId, 'overloaded');
          eventBus.emit('node:overloaded', { id: targetId });
        }
      }
    } else if (type === 'conduit_damage') {
      severity = 'critical';
      const conduits = network
        .getConduits()
        .filter((c) => c.state === 'connected');
      if (!targetId && conduits.length > 0) {
        targetId = conduits[(this.nextId + conduits.length) % conduits.length].id;
      }
      if (targetId) {
        const c = network.getConduit(targetId);
        if (c) {
          c.state = 'damaged';
          eventBus.emit('conduit:damaged', { id: targetId });
        }
      }
    } else if (type === 'motor_load_spike') {
      const mId: 'A' | 'B' = targetId === 'B' ? 'B' : 'A';
      targetId = mId;
      motors.setSpikeLoad(mId, Math.min(20, Math.max(10, magnitude * 0.6)));
    }

    this.active.push({
      id,
      type,
      title,
      description,
      severity,
      targetId,
      remainingTime: duration,
      totalDuration: duration,
      voltageOffset,
      drainPerSec,
      resolved: false
    });

    eventBus.emit('emergency:started', { id, title, severity });
  }
}
