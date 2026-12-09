export type Grade = 'S' | 'A' | 'B' | 'C';

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number;   // 0..1
  muted: boolean;
  reducedFlash: boolean;
  screenShake: boolean;
}

export interface LevelProgressRecord {
  unlocked: boolean;
  completed: boolean;
  bestScore: number;
  bestGrade: Grade | null;
  attempts: number;
}

export interface SaveData {
  version: number;
  tutorialSeen: boolean;
  settings: GameSettings;
  levels: Record<number, LevelProgressRecord>;
}

export interface ScoreBreakdown {
  baseSurvival: number;
  voltagePrecisionBonus: number;
  motorHealthBonus: number;
  energyBonus: number;
  emergencyBonus: number;
  total: number;
  grade: Grade;
}

export type GameOutcome = 'playing' | 'won' | 'lost';

export interface FailureReason {
  code: 'dual_motor_collapse' | 'motor_meltdown' | 'grid_blackout';
  title: string;
  detail: string;
}
