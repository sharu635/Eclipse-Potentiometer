export interface DistributionOutput {
  totalAvailableKw: number;
  powerAKw: number;
  powerBKw: number;
}

export class PowerDistributor {
  static readonly MIN_SPLIT = 0.2;
  static readonly MAX_SPLIT = 0.8;

  private splitA: number;

  constructor(initialSplitA = 0.5) {
    this.splitA = this.clampSplit(initialSplitA);
  }

  getSplitA(): number {
    return this.splitA;
  }

  setSplitA(ratio: number): number {
    this.splitA = this.clampSplit(ratio);
    return this.splitA;
  }

  nudgeSplitA(delta: number): number {
    return this.setSplitA(this.splitA + delta);
  }

  private clampSplit(ratio: number): number {
    return Math.max(
      PowerDistributor.MIN_SPLIT,
      Math.min(PowerDistributor.MAX_SPLIT, Math.round(ratio * 100) / 100)
    );
  }

  compute(
    effectiveVoltageV: number,
    pathFactorA: number,
    pathFactorB: number,
    surgeBonusKw: number
  ): DistributionOutput {
    // At 215V nominal, totalAvailableKw = 100 kW (50 kW per motor at 50/50 split)
    const voltageRatio = Math.max(0.15, effectiveVoltageV / 215);
    const totalAvailableKw = 100 * voltageRatio + surgeBonusKw;

    const powerAKw = totalAvailableKw * this.splitA * pathFactorA * 2 * 0.5;
    // Wait: at 50/50 split (0.5) and pathFactor=1, 100 * 0.5 = 50 kW per motor!
    // Let's keep clean direct split: totalAvailableKw * splitA * pathFactorA
    const rawAKw = totalAvailableKw * this.splitA * pathFactorA;
    const rawBKw = totalAvailableKw * (1 - this.splitA) * pathFactorB;

    void powerAKw;

    return {
      totalAvailableKw,
      powerAKw: rawAKw,
      powerBKw: rawBKw
    };
  }
}
