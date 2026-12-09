import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'INITIALIZING AETHELGARD OBSERVATORY...', {
        fontFamily: FONT_FAMILY,
        fontSize: '16px',
        color: '#67e8f9'
      })
      .setOrigin(0.5);

    this.scene.start('PreloadScene');
  }
}
