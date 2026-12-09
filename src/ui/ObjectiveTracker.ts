import Phaser from 'phaser';
import { COLORS, FONT_FAMILY } from '../config/gameConfig';
import type { SimulationSnapshot } from '../types/network';

export class ObjectiveTracker {
  private bg: Phaser.GameObjects.Graphics;
  private titleText: Phaser.GameObjects.Text;
  private text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.bg = scene.add.graphics().setDepth(28);
    this.bg.fillStyle(0x071022, 0.86);
    this.bg.fillRoundedRect(16, 62, 274, 88, 8);
    this.bg.lineStyle(1, COLORS.panelBorder, 0.9);
    this.bg.strokeRoundedRect(16, 62, 274, 88, 8);

    this.titleText = scene.add
      .text(28, 74, 'OBSERVATORY OBJECTIVES', {
        fontFamily: FONT_FAMILY,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#67e8f9',
        letterSpacing: 0.7
      })
      .setDepth(29);

    this.text = scene.add
      .text(28, 92, '', {
        fontFamily: FONT_FAMILY,
        fontSize: '11px',
        color: '#e2f1ff',
        lineSpacing: 5,
        wordWrap: { width: 252 }
      })
      .setDepth(29);
  }

  update(snap: SimulationSnapshot): void {
    const lines = snap.objectives.map((o) => `${o.completed ? '✔' : '○'} ${o.label}`);
    this.text.setText(lines.join('\n'));
  }

  destroy(): void {
    this.bg.destroy();
    this.titleText.destroy();
    this.text.destroy();
  }
}
