import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';
import { CyberButton } from '../ui/CyberButton';

export class PauseScene extends Phaser.Scene {
  private levelId = 1;

  constructor() {
    super({ key: 'PauseScene' });
  }

  init(data?: { levelId?: number }): void {
    this.levelId = data?.levelId ?? 1;
  }

  create(): void {
    const g = this.add.graphics();
    g.fillStyle(0x020612, 0.78);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    g.fillStyle(0x0b172c, 0.96);
    g.fillRoundedRect(GAME_WIDTH / 2 - 210, 150, 420, 410, 12);
    g.lineStyle(2, COLORS.cyan, 0.8);
    g.strokeRoundedRect(GAME_WIDTH / 2 - 210, 150, 420, 410, 12);

    this.add
      .text(GAME_WIDTH / 2, 196, 'SIMULATION PAUSED', {
        fontFamily: FONT_FAMILY,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#67e8f9'
      })
      .setOrigin(0.5);

    new CyberButton(this, GAME_WIDTH / 2, 272, {
      width: 260,
      height: 46,
      label: 'RESUME MISSION',
      accent: COLORS.emerald,
      onClick: () => {
        this.scene.stop();
        this.scene.resume('PlayScene');
      }
    });

    new CyberButton(this, GAME_WIDTH / 2, 334, {
      width: 260,
      height: 44,
      label: 'RESTART LEVEL',
      accent: COLORS.amber,
      onClick: () => {
        this.scene.stop('PlayScene');
        this.scene.stop();
        this.scene.start('PlayScene', { levelId: this.levelId });
      }
    });

    new CyberButton(this, GAME_WIDTH / 2, 396, {
      width: 260,
      height: 44,
      label: 'AUDIO & SETTINGS',
      accent: COLORS.cyan,
      onClick: () => {
        this.scene.pause();
        this.scene.launch('SettingsScene', { returnTo: 'PauseScene' });
      }
    });

    new CyberButton(this, GAME_WIDTH / 2, 468, {
      width: 260,
      height: 44,
      label: 'ABORT TO MAIN MENU',
      accent: COLORS.crimson,
      onClick: () => {
        this.scene.stop('PlayScene');
        this.scene.stop();
        this.scene.start('MainMenuScene');
      }
    });

    this.input.keyboard?.once('keydown-ESC', () => {
      this.scene.stop();
      this.scene.resume('PlayScene');
    });
  }
}
