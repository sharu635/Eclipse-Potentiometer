import { ACTION_COSTS } from '../config/gameConfig';
import type { MotorState, MotorStatus } from '../types/network';
import { eventBus } from '../utils/EventBus';
import type { EnergyManager } from './EnergyManager';
import type { VoltageBand } from './VoltageSimulator';

export class MotorSimulator {
  private motors: { A: MotorState; B: MotorState };

  constructor(motorARequiredKw: number, motorBRequiredKw: number) {
    this.motors = {
      A: {
        id: 'A',
        name: 'Motor A',
        subtitle: 'Azimuth Array Drive',
        requiredPowerKw: motorARequiredKw,
        receivedPowerKw: motorARequiredKw,
        rpm: 2100,
        targetRpm: 2100,
        stability: 92,
        thermal: 22,
        status: 'NOMINAL',
        stalledTimer: 0,
        overloadSpikeKw: 0
      },
      B: {
        id: 'B',
        name: 'Motor B',
        subtitle: 'Dome & Cryo Pump',
        requiredPowerKw: motorBRequiredKw,
        receivedPowerKw: motorBRequiredKw,
        rpm: 2050,
        targetRpm: 2050,
        stability: 92,
        thermal: 22,
        status: 'NOMINAL',
        stalledTimer: 0,
        overloadSpikeKw: 0
      }
    };
  }

  getMotor(id: 'A' | 'B'): MotorState {
    return { ...this.motors[id] };
  }

  setSpikeLoad(id: 'A' | 'B', extraKw: number): void {
    this.motors[id].overloadSpikeKw = Math.max(0, extraKw);
  }

  restartMotor(id: 'A' | 'B', energy: EnergyManager, pathFactor: number): boolean {
    const motor = this.motors[id];
    if (motor.status !== 'STALLED') return false;
    if (pathFactor <= 0.1) return false;
    if (!energy.spend(ACTION_COSTS.restartMotor)) {
      eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.restartMotor });
      return false;
    }

    motor.stability = 48;
    motor.thermal = Math.min(motor.thermal, 55);
    motor.rpm = 1200;
    motor.stalledTimer = 0;
    motor.status = 'NOMINAL';
    eventBus.emit('motor:restarted', { motorId: id });
    return true;
  }

  tick(
    dt: number,
    powerAKw: number,
    powerBKw: number,
    voltageBand: VoltageBand
  ): void {
    this.stepMotor(this.motors.A, powerAKw, voltageBand, dt);
    this.stepMotor(this.motors.B, powerBKw, voltageBand, dt);
  }

  private stepMotor(
    motor: MotorState,
    receivedKw: number,
    voltageBand: VoltageBand,
    dt: number
  ): void {
    motor.receivedPowerKw = receivedKw;

    if (motor.status === 'STALLED') {
      motor.rpm = Math.max(0, motor.rpm - 900 * dt);
      motor.thermal = Math.max(15, motor.thermal - 12 * dt);
      motor.stalledTimer += dt;
      return;
    }

    const effectiveReq = motor.requiredPowerKw + motor.overloadSpikeKw;
    const ratio = effectiveReq > 0 ? receivedKw / effectiveReq : 1;

    // Target RPM scales with power ratio
    motor.targetRpm = Math.max(0, Math.min(3400, 2100 * ratio));
    motor.rpm += (motor.targetRpm - motor.rpm) * Math.min(1, dt * 4.5);

    let nextStatus: MotorStatus = 'NOMINAL';

    if (voltageBand === 'undervoltage' || ratio < 0.82) {
      nextStatus = 'UNDERVOLT';
      const deficit = Math.max(0.1, 0.88 - ratio) + (voltageBand === 'undervoltage' ? 0.22 : 0);
      motor.stability = Math.max(0, motor.stability - deficit * 15 * dt);
      motor.thermal = Math.max(15, motor.thermal - 5 * dt);
    } else if (voltageBand === 'overvoltage' || ratio > 1.28) {
      nextStatus = 'OVERLOAD';
      const excess = Math.max(0.15, ratio - 1.2) + (voltageBand === 'overvoltage' ? 0.3 : 0);
      motor.thermal = Math.min(100, motor.thermal + excess * 18 * dt);
      if (motor.thermal >= 78) {
        motor.stability = Math.max(0, motor.stability - (motor.thermal - 72) * 0.45 * dt);
      }
    } else {
      // Healthy range
      const healRate = voltageBand === 'optimal' ? 5.0 : 2.8;
      motor.stability = Math.min(100, motor.stability + healRate * dt);
      motor.thermal = Math.max(18, motor.thermal - 6.5 * dt);
    }

    if (motor.stability <= 0) {
      motor.stability = 0;
      motor.status = 'STALLED';
      motor.stalledTimer = 0;
      eventBus.emit('motor:stalled', { motorId: motor.id });
      return;
    }

    if (motor.stability < 30 || motor.thermal >= 88) {
      nextStatus = 'CRITICAL';
    }

    motor.status = nextStatus;
  }
}
