import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';

export class ControlConsoleFrame {
  private graphics: Phaser.GameObjects.Graphics;
  private titles: Phaser.GameObjects.Text[] = [];

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(10);
    const g = this.graphics;

    // Console deck background
    g.fillStyle(0x060d1b, 0.96);
    g.fillRect(0, 486, GAME_WIDTH, GAME_HEIGHT - 486);
    g.lineStyle(2, COLORS.panelBorder, 1);
    g.lineBetween(0, 486, GAME_WIDTH, 486);

    const panels = [
      { x: 16, w: 330, title: 'POTENTIOMETER // BUS VOLTAGE', accent: COLORS.cyan },
      { x: 356, w: 340, title: 'POWER SPLIT & CAPACITOR BANK', accent: COLORS.amber },
      { x: 706, w: 272, title: 'MOTOR A // AZIMUTH DRIVE', accent: COLORS.cyan },
      { x: 988, w: 276, title: 'MOTOR B // CRYO DOME PUMP', accent: COLORS.teal }
    ];

    for (const p of panels) {
      g.fillStyle(COLORS.panelDark, 0.95);
      g.fillRoundedRect(p.x, 496, p.w, 210, 8);
      g.lineStyle(1.5, p.accent, 0.55);
      g.strokeRoundedRect(p.x, 496, p.w, 210, 8);

      // Header strip
      g.fillStyle(0x10223f, 0.9);
      g.fillRoundedRect(p.x + 2, 498, p.w - 4, 24, { tl: 6, tr: 6, bl: 0, br: 0 });

      const t = scene.add
        .text(p.x + 12, 510, p.title, {
          fontFamily: FONT_FAMILY,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#93c5fd',
          letterSpacing: 0.8
        })
        .setOrigin(0, 0.5)
        .setDepth(12);
      this.titles.push(t);
    }
  }

  destroy(): void {
    this.graphics.destroy();
    for (const t of this.titles) t.destroy();
  }
}
