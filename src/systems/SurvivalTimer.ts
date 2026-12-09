export class SurvivalTimer {
  private elapsedSec = 0;
  private overtimeSec = 0;

  constructor(
    private readonly durationSec: number,
    private readonly eclipseStartPct: number,
    private readonly eclipseEndPct: number
  ) {}

  getElapsed(): number {
    return this.elapsedSec;
  }

  getRemaining(): number {
    return Math.max(0, this.durationSec - this.elapsedSec);
  }

  getOvertime(): number {
    return this.overtimeSec;
  }

  isTimerComplete(): boolean {
    return this.elapsedSec >= this.durationSec;
  }

  getEclipseTotalityPct(): number {
    const progress = Math.min(1, Math.max(0, this.elapsedSec / Math.max(1, this.durationSec)));
    return this.eclipseStartPct + (this.eclipseEndPct - this.eclipseStartPct) * progress;
  }

  tick(dt: number): void {
    if (this.elapsedSec < this.durationSec) {
      this.elapsedSec = Math.min(this.durationSec, this.elapsedSec + dt);
    } else {
      this.overtimeSec += dt;
    }
  }
}
