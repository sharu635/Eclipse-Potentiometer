import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';
import { saveManager } from '../systems/SaveManager';
import { TextureGenerator } from '../utils/TextureGenerator';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);
    TextureGenerator.generateAll(this);
    saveManager.load();

    const bar = this.add.graphics();
    bar.fillStyle(0x0f172a, 1);
    bar.fillRoundedRect(GAME_WIDTH / 2 - 180, GAME_HEIGHT / 2 + 12, 360, 12, 6);
    bar.fillStyle(COLORS.cyan, 1);
    bar.fillRoundedRect(GAME_WIDTH / 2 - 178, GAME_HEIGHT / 2 + 14, 356, 8, 4);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 18, 'CALIBRATING POTENTIOMETER SYSTEMS', {
        fontFamily: FONT_FAMILY,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#e2f1ff'
      })
      .setOrigin(0.5);

    this.time.delayedCall(180, () => {
      this.scene.start('MainMenuScene');
    });
  }
}
