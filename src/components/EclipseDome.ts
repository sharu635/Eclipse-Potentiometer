import Phaser from 'phaser';
import { FONT_FAMILY } from '../config/gameConfig';

export class EclipseDome {
  private graphics: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private cx: number;
  private cy: number;
  private radius: number;

  constructor(scene: Phaser.Scene, cx = 640, cy = 148, radius = 52) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
    this.graphics = scene.add.graphics().setDepth(4);
    this.label = scene.add
      .text(cx, cy + radius + 18, 'ECLIPSE OCCLUSION: 0%', {
        fontFamily: FONT_FAMILY,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fbbf24',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(5);
  }

  update(timeSec: number, totalityPct: number, showLabel = true): void {
    const g = this.graphics;
    g.clear();

    const pct = Math.max(0, Math.min(100, totalityPct));
    const pulse = 1 + 0.06 * Math.sin(timeSec * 3.1);

    // Outer solar corona glow (expands near totality!)
    const coronaBoost = 1 + (pct / 100) * 0.45;
    g.fillStyle(0xff6b2b, 0.11);
    g.fillCircle(this.cx, this.cy, this.radius * 2.1 * pulse * coronaBoost);
    g.fillStyle(0xf59e0b, 0.19);
    g.fillCircle(this.cx, this.cy, this.radius * 1.55 * pulse * coronaBoost);
    g.fillStyle(0xfef08a, 0.34);
    g.fillCircle(this.cx, this.cy, this.radius * 1.18 * pulse);

    // Solar flares
    g.lineStyle(2, 0xfb923c, 0.45);
    for (let i = 0; i < 8; i++) {
      const angle = timeSec * 0.25 + (i * Math.PI) / 4;
      const r1 = this.radius * 1.02;
      const r2 = this.radius * (1.35 + 0.2 * Math.sin(timeSec * 2 + i));
      g.lineBetween(
        this.cx + Math.cos(angle) * r1,
        this.cy + Math.sin(angle) * r1,
        this.cx + Math.cos(angle) * r2,
        this.cy + Math.sin(angle) * r2
      );
    }

    // Photosphere sun disc
    g.fillStyle(0xfde047, 1);
    g.fillCircle(this.cx, this.cy, this.radius);

    // Drifting lunar shadow disc
    const offset = ((100 - pct) / 100) * (this.radius * 1.65);
    const moonX = this.cx - offset;
    const moonY = this.cy - offset * 0.14;
    g.fillStyle(0x030712, 1);
    g.fillCircle(moonX, moonY, this.radius * 0.99);

    // Diamond-ring rim highlight
    g.lineStyle(2, 0xfef9c3, 0.85);
    g.strokeCircle(this.cx, this.cy, this.radius);

    if (pct >= 94) {
      const flareAlpha = 0.5 + 0.4 * Math.sin(timeSec * 7);
      g.fillStyle(0xffffff, flareAlpha);
      g.fillCircle(this.cx + this.radius * 0.72, this.cy - this.radius * 0.68, 5);
    }

    this.label.setVisible(showLabel);
    if (showLabel) {
      this.label.setText(`SOLAR ECLIPSE TOTALITY: ${Math.round(pct)}%`);
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.label.destroy();
  }
}
