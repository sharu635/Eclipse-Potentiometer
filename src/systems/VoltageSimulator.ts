export type VoltageBand = 'optimal' | 'safe' | 'undervoltage' | 'overvoltage';

export interface VoltageConfig {
  initialSetpointV: number;
  safeMinV: number;
  safeMaxV: number;
  optimalMinV: number;
  optimalMaxV: number;
  driftAmplitudeV: number;
  driftFrequencyHz: number;
}

export class VoltageSimulator {
  static readonly MIN_SETPOINT = 120;
  static readonly MAX_SETPOINT = 280;

  private setpointV: number;
  private driftV = 0;
  private lineDropV = 0;
  private boostV = 0;
  private effectiveVoltageV: number;
  private optimalTimeSec = 0;
  private totalTimeSec = 0;

  constructor(private readonly config: VoltageConfig) {
    this.setpointV = config.initialSetpointV;
    this.effectiveVoltageV = config.initialSetpointV;
  }

  getSetpoint(): number {
    return this.setpointV;
  }

  getDrift(): number {
    return this.driftV;
  }

  getLineDrop(): number {
    return this.lineDropV;
  }

  getBoost(): number {
    return this.boostV;
  }

  getEffectiveVoltage(): number {
    return this.effectiveVoltageV;
  }

  getOptimalRatio(): number {
    if (this.totalTimeSec <= 0) return 1;
    return Math.min(1, this.optimalTimeSec / this.totalTimeSec);
  }

  setSetpoint(volts: number): number {
    this.setpointV = Math.max(
      VoltageSimulator.MIN_SETPOINT,
      Math.min(VoltageSimulator.MAX_SETPOINT, Math.round(volts * 10) / 10)
    );
    return this.setpointV;
  }

  nudgeSetpoint(deltaV: number): number {
    return this.setSetpoint(this.setpointV + deltaV);
  }

  getBand(voltage = this.effectiveVoltageV): VoltageBand {
    if (voltage >= this.config.optimalMinV && voltage <= this.config.optimalMaxV) {
      return 'optimal';
    }
    if (voltage >= this.config.safeMinV && voltage <= this.config.safeMaxV) {
      return 'safe';
    }
    if (voltage < this.config.safeMinV) {
      return 'undervoltage';
    }
    return 'overvoltage';
  }

  /**
   * Returns 0 when inside safe band, >0 when overvolted (drives thermal stress on nodes).
   */
  getOvervoltageStress(): number {
    if (this.effectiveVoltageV <= this.config.safeMaxV) return 0;
    return Math.min(2, (this.effectiveVoltageV - this.config.safeMaxV) / 25);
  }

  tick(
    dt: number,
    elapsedSec: number,
    emergencyVoltageOffset: number,
    lineDropV: number,
    boostV: number,
    overloadedCount: number
  ): void {
    const wave =
      this.config.driftAmplitudeV *
      (0.7 * Math.sin(elapsedSec * this.config.driftFrequencyHz * Math.PI * 2) +
        0.3 * Math.sin(elapsedSec * this.config.driftFrequencyHz * 3.7 + 1.1));

    const jitter =
      overloadedCount > 0
        ? overloadedCount * 5.5 * Math.sin(elapsedSec * 9.5)
        : 0;

    this.driftV = wave + emergencyVoltageOffset + jitter;
    this.lineDropV = lineDropV;
    this.boostV = boostV;

    const raw = this.setpointV + this.driftV - this.lineDropV + this.boostV;
    this.effectiveVoltageV = Math.max(80, Math.min(320, raw));

    this.totalTimeSec += dt;
    if (this.getBand() === 'optimal') {
      this.optimalTimeSec += dt;
    }
  }
}
