export class SimulationClock {
  private readonly maxDt: number;
  private accumulator = 0;
  private readonly fixedStep: number;

  constructor(fixedStep = 1 / 60, maxDt = 0.05) {
    this.fixedStep = fixedStep;
    this.maxDt = maxDt;
  }

  /**
   * Advances simulation in clamped deterministic sub-steps to avoid frame-rate drift.
   */
  step(deltaMs: number, onTick: (dtSec: number) => void): void {
    const clampedSec = Math.min(Math.max(deltaMs / 1000, 0), this.maxDt);
    this.accumulator += clampedSec;

    while (this.accumulator >= this.fixedStep) {
      onTick(this.fixedStep);
      this.accumulator -= this.fixedStep;
    }
  }

  reset(): void {
    this.accumulator = 0;
  }
}
