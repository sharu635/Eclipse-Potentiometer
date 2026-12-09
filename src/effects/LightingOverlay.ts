import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';
import { saveManager } from '../systems/SaveManager';

export class LightingOverlay {
  private warningRect: Phaser.GameObjects.Rectangle;
  private totalityVignette: Phaser.GameObjects.Graphics;
  private pulsePhase = 0;

  constructor(scene: Phaser.Scene) {
    this.totalityVignette = scene.add.graphics().setDepth(35);
    this.warningRect = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.crimson, 0)
      .setDepth(36);
  }

  update(dt: number, totalityPct: number, hasCritical: boolean): void {
    this.pulsePhase += dt * 5.2;

    // Subtle atmospheric darkening as solar eclipse approaches totality
    const darkness = 0.05 + (totalityPct / 100) * 0.22;
    this.totalityVignette.clear();
    this.totalityVignette.lineStyle(42, 0x02050e, darkness);
    this.totalityVignette.strokeRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    if (hasCritical && !saveManager.getSettings().reducedFlash) {
      const alpha = 0.04 + (Math.sin(this.pulsePhase) * 0.5 + 0.5) * 0.09;
      this.warningRect.setAlpha(alpha);
    } else if (hasCritical) {
      this.warningRect.setAlpha(0.05);
    } else {
      this.warningRect.setAlpha(0);
    }
  }

  destroy(): void {
    this.totalityVignette.destroy();
    this.warningRect.destroy();
  }
}
