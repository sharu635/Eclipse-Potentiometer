import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, MONO_FONT } from '../config/gameConfig';
import type { ScoreBreakdown } from '../types/game';
import type { LevelConfig } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class LevelCompleteScene extends Phaser.Scene {
  private level!: LevelConfig;
  private score!: ScoreBreakdown;

  constructor() {
    super({ key: 'LevelCompleteScene' });
  }

  init(data: { level: LevelConfig; score: ScoreBreakdown }): void {
    this.level = data.level;
    this.score = data.score;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);

    const g = this.add.graphics();
    g.fillGradientStyle(0x040711, 0x040711, 0x0a2138, 0x0a2138, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    g.fillStyle(0x0b172c, 0.95);
    g.fillRoundedRect(GAME_WIDTH / 2 - 310, 74, 620, 560, 14);
    g.lineStyle(2, COLORS.emerald, 0.85);
    g.strokeRoundedRect(GAME_WIDTH / 2 - 310, 74, 620, 560, 14);

    this.add
      .text(GAME_WIDTH / 2, 118, `PHASE ${this.level.id} STABILIZED`, {
        fontFamily: FONT_FAMILY,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#34d399'
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 152, `${this.level.name.toUpperCase()} — OBSERVATORY TELEMETRY SECURED`, {
        fontFamily: FONT_FAMILY,
        fontSize: '13px',
        color: '#93c5fd'
      })
      .setOrigin(0.5);

    // Grade circle
    g.fillStyle(0x07261f, 1);
    g.fillCircle(GAME_WIDTH / 2, 232, 46);
    g.lineStyle(3, COLORS.amberBright, 1);
    g.strokeCircle(GAME_WIDTH / 2, 232, 46);

    this.add
      .text(GAME_WIDTH / 2, 232, this.score.grade, {
        fontFamily: FONT_FAMILY,
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(0.5);

    const rows = [
      ['Base Survival Bonus', this.score.baseSurvival],
      ['Voltage Precision Bonus', this.score.voltagePrecisionBonus],
      ['Motor Health Bonus', this.score.motorHealthBonus],
      ['Remaining Capacitor Energy', this.score.energyBonus],
      ['Emergencies Resolved', this.score.emergencyBonus]
    ];

    rows.forEach(([label, val], i) => {
      const y = 312 + i * 32;
      this.add.text(390, y, String(label), {
        fontFamily: FONT_FAMILY,
        fontSize: '15px',
        color: '#cbd5e1'
      });
      this.add
        .text(890, y, `+${val}`, {
          fontFamily: MONO_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#67e8f9'
        })
        .setOrigin(1, 0);
    });

    g.lineStyle(1, 0x334155, 1);
    g.lineBetween(390, 480, 890, 480);

    this.add.text(390, 494, 'TOTAL MISSION SCORE', {
      fontFamily: FONT_FAMILY,
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#f8fafc'
    });
    this.add
      .text(890, 494, String(this.score.total), {
        fontFamily: MONO_FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(1, 0);

    new CyberButton(this, GAME_WIDTH / 2 - 155, 574, {
      width: 240,
      height: 46,
      label: `NEXT: LEVEL ${this.level.id + 1}`,
      accent: COLORS.emerald,
      fontSize: 16,
      onClick: () => this.scene.start('PlayScene', { levelId: this.level.id + 1 })
    });

    new CyberButton(this, GAME_WIDTH / 2 + 155, 574, {
      width: 240,
      height: 46,
      label: 'LEVEL SELECT',
      accent: COLORS.cyan,
      fontSize: 15,
      onClick: () => this.scene.start('LevelSelectScene')
    });
  }
}
