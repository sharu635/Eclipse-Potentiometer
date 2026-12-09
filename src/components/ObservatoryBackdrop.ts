import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';

interface Star {
  sprite: Phaser.GameObjects.Image;
  baseAlpha: number;
  speed: number;
  phase: number;
}

export class ObservatoryBackdrop {
  private stars: Star[] = [];
  private bgGraphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.bgGraphics = scene.add.graphics().setDepth(0);
    this.drawStaticEnvironment();
    this.spawnStars(scene);
  }

  private drawStaticEnvironment(): void {
    const g = this.bgGraphics;

    // Deep space observatory gradient backdrop
    g.fillGradientStyle(0x030712, 0x030712, 0x0b162c, 0x0b162c, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle cosmic nebula glow around the eclipse window
    g.fillStyle(0x0f2547, 0.35);
    g.fillEllipse(GAME_WIDTH / 2, 155, 760, 260);
    g.fillStyle(0x1e1b4b, 0.22);
    g.fillEllipse(GAME_WIDTH / 2, 145, 420, 170);

    // Distant mountain / observatory horizon silhouette
    g.fillStyle(0x060d1c, 0.92);
    g.beginPath();
    g.moveTo(0, 238);
    g.lineTo(140, 212);
    g.lineTo(290, 226);
    g.lineTo(440, 204);
    g.lineTo(640, 224);
    g.lineTo(840, 202);
    g.lineTo(1010, 220);
    g.lineTo(1160, 206);
    g.lineTo(GAME_WIDTH, 228);
    g.lineTo(GAME_WIDTH, 490);
    g.lineTo(0, 490);
    g.closePath();
    g.fillPath();

    // Panoramic observatory dome structural ribs
    g.lineStyle(3, 0x162947, 0.85);
    g.strokeEllipse(GAME_WIDTH / 2, 260, 1180, 440);
    g.lineStyle(1.5, COLORS.cyan, 0.16);
    g.strokeEllipse(GAME_WIDTH / 2, 260, 1172, 432);

    // Holographic schematic bay backdrop (y = 232..480)
    g.fillStyle(0x071020, 0.86);
    g.fillRoundedRect(32, 232, GAME_WIDTH - 64, 246, 12);
    g.lineStyle(1.5, 0x1d3b5f, 0.85);
    g.strokeRoundedRect(32, 232, GAME_WIDTH - 64, 246, 12);

    // Subtle schematic grid inside electrical bay
    g.lineStyle(1, COLORS.cyan, 0.06);
    for (let x = 64; x < GAME_WIDTH - 48; x += 40) {
      g.lineBetween(x, 236, x, 474);
    }
    for (let y = 248; y < 474; y += 36) {
      g.lineBetween(36, y, GAME_WIDTH - 36, y);
    }
  }

  private spawnStars(scene: Phaser.Scene): void {
    for (let i = 0; i < 65; i++) {
      const x = 40 + ((i * 197) % (GAME_WIDTH - 80));
      const y = 58 + ((i * 89) % 162);
      const scale = 0.25 + (i % 4) * 0.16;
      const baseAlpha = 0.35 + (i % 5) * 0.13;
      const sprite = scene.add
        .image(x, y, 'star_dot')
        .setScale(scale)
        .setAlpha(baseAlpha)
        .setDepth(1);
      this.stars.push({
        sprite,
        baseAlpha,
        speed: 1.2 + (i % 5) * 0.45,
        phase: i * 0.7
      });
    }
  }

  update(timeSec: number): void {
    for (const s of this.stars) {
      s.sprite.setAlpha(s.baseAlpha * (0.6 + 0.4 * Math.sin(timeSec * s.speed + s.phase)));
    }
  }

  destroy(): void {
    this.bgGraphics.destroy();
    for (const s of this.stars) {
      s.sprite.destroy();
    }
  }
}
