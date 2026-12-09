import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, MONO_FONT } from '../config/gameConfig';
import type { FailureReason } from '../types/game';
import type { LevelConfig } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class GameOverScene extends Phaser.Scene {
  private level!: LevelConfig;
  private reason: FailureReason | null = null;
  private elapsedSec = 0;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: { level: LevelConfig; reason: FailureReason | null; elapsedSec: number }): void {
    this.level = data.level;
    this.reason = data.reason;
    this.elapsedSec = data.elapsedSec;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);

    const g = this.add.graphics();
    g.fillGradientStyle(0x140409, 0x140409, 0x050814, 0x050814, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    g.fillStyle(0x160a14, 0.94);
    g.fillRoundedRect(GAME_WIDTH / 2 - 300, 120, 600, 470, 14);
    g.lineStyle(2, COLORS.crimson, 0.85);
    g.strokeRoundedRect(GAME_WIDTH / 2 - 300, 120, 600, 470, 14);

    this.add
      .text(GAME_WIDTH / 2, 174, this.reason?.title ?? 'OBSERVATORY GRID FAILURE', {
        fontFamily: FONT_FAMILY,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#f87171'
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        222,
        `LEVEL ${this.level.id}: ${this.level.name.toUpperCase()}  •  SURVIVED ${this.elapsedSec.toFixed(1)}s / ${this.level.durationSec}s`,
        {
          fontFamily: MONO_FONT,
          fontSize: '13px',
          color: '#fbbf24'
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        290,
        this.reason?.detail ?? 'Critical electrical instability forced an emergency observatory shutdown.',
        {
          fontFamily: FONT_FAMILY,
          fontSize: '16px',
          color: '#e2f1ff',
          align: 'center',
          wordWrap: { width: 520 }
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        368,
        'RECOVERY TIP: Watch red pulsing nodes, repair severed conduits early, and keep Capacitor Surge [F] ready for simultaneous faults.',
        {
          fontFamily: FONT_FAMILY,
          fontSize: '13px',
          color: '#94a3b8',
          align: 'center',
          wordWrap: { width: 500 }
        }
      )
      .setOrigin(0.5);

    new CyberButton(this, GAME_WIDTH / 2 - 140, 472, {
      width: 220,
      height: 48,
      label: 'RETRY LEVEL',
      accent: COLORS.emerald,
      fontSize: 16,
      onClick: () => this.scene.start('PlayScene', { levelId: this.level.id })
    });

    new CyberButton(this, GAME_WIDTH / 2 + 140, 472, {
      width: 220,
      height: 48,
      label: 'LEVEL SELECT',
      accent: COLORS.cyan,
      fontSize: 15,
      onClick: () => this.scene.start('LevelSelectScene')
    });

    new CyberButton(this, GAME_WIDTH / 2, 538, {
      width: 220,
      height: 40,
      label: 'MAIN MENU',
      accent: COLORS.slateLight,
      fontSize: 14,
      onClick: () => this.scene.start('MainMenuScene')
    });
  }
}
