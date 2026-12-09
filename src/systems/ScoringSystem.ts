import type { Grade, ScoreBreakdown } from '../types/game';

export class ScoringSystem {
  static compute(
    levelId: number,
    optimalRatio: number,
    motorAStability: number,
    motorBStability: number,
    remainingEnergy: number,
    emergenciesResolved: number
  ): ScoreBreakdown {
    const baseSurvival = 1000 * levelId;
    const voltagePrecisionBonus = Math.round(Math.max(0, Math.min(1, optimalRatio)) * 1500);
    const motorHealthBonus = Math.round((motorAStability + motorBStability) * 10);
    const energyBonus = Math.round(Math.max(0, remainingEnergy) * 12);
    const emergencyBonus = emergenciesResolved * 250;

    const total =
      baseSurvival +
      voltagePrecisionBonus +
      motorHealthBonus +
      energyBonus +
      emergencyBonus;

    const referenceMax = baseSurvival + 1500 + 2000 + 1000 + Math.max(1, levelId) * 500;
    const ratio = total / referenceMax;

    let grade: Grade = 'C';
    if (ratio >= 0.86) grade = 'S';
    else if (ratio >= 0.72) grade = 'A';
    else if (ratio >= 0.56) grade = 'B';

    return {
      baseSurvival,
      voltagePrecisionBonus,
      motorHealthBonus,
      energyBonus,
      emergencyBonus,
      total,
      grade
    };
  }
}
