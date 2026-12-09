import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, MONO_FONT } from '../config/gameConfig';
import { PowerDistributor } from '../systems/PowerDistributor';
import type { SimulationSnapshot } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class PowerBalanceSlider {
  private gfx: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private hitZone: Phaser.GameObjects.Zone;
  private buttons: CyberButton[] = [];
  private isDragging = false;
  private readonly x = 378;
  private readonly y = 556;
  private readonly w = 294;

  constructor(
    scene: Phaser.Scene,
    private readonly onSetSplit: (splitA: number) => void
  ) {
    this.gfx = scene.add.graphics().setDepth(14);
    this.labelText = scene.add
      .text(378, 532, 'MOTOR SPLIT: 50% A  |  50% B   [A / D]', {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde68a'
      })
      .setDepth(15);

    this.hitZone = scene.add
      .zone(this.x + this.w / 2, this.y + 4, this.w + 16, 26)
      .setDepth(16)
      .setInteractive({ useHandCursor: true });

    this.hitZone.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      this.isDragging = true;
      this.updateFromPointer(ptr);
    });
    scene.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (this.isDragging && ptr.isDown) {
        this.updateFromPointer(ptr);
      }
    });
    scene.input.on('pointerup', () => {
      this.isDragging = false;
    });

    const presets: Array<{ x: number; label: string; ratio: number }> = [
      { x: 425, label: '65/35', ratio: 0.65 },
      { x: 526, label: '50/50', ratio: 0.5 },
      { x: 627, label: '35/65', ratio: 0.35 }
    ];
    for (const p of presets) {
      const b = new CyberButton(scene, p.x, 586, {
        width: 72,
        height: 22,
        label: p.label,
        accent: COLORS.amber,
        fontSize: 11,
        onClick: () => this.onSetSplit(p.ratio)
      });
      b.setDepth(16);
      this.buttons.push(b);
    }

    void FONT_FAMILY;
  }

  private updateFromPointer(ptr: Phaser.Input.Pointer): void {
    const t = Phaser.Math.Clamp((ptr.x - this.x) / this.w, 0, 1);
    const ratio =
      PowerDistributor.MIN_SPLIT +
      t * (PowerDistributor.MAX_SPLIT - PowerDistributor.MIN_SPLIT);
    this.onSetSplit(ratio);
  }

  update(snap: SimulationSnapshot): void {
    const pctA = Math.round(snap.splitA * 100);
    const pctB = 100 - pctA;
    this.labelText.setText(`MOTOR SPLIT: ${pctA}% A  |  ${pctB}% B   [A / D]`);

    const g = this.gfx;
    g.clear();

    // Track background
    g.fillStyle(0x091122, 1);
    g.fillRoundedRect(this.x, this.y, this.w, 10, 5);

    const t =
      (snap.splitA - PowerDistributor.MIN_SPLIT) /
      (PowerDistributor.MAX_SPLIT - PowerDistributor.MIN_SPLIT);
    const handleX = this.x + t * this.w;

    // Motor A fill (left) & Motor B fill (right)
    g.fillStyle(COLORS.cyan, 0.7);
    g.fillRoundedRect(this.x, this.y, Math.max(4, handleX - this.x), 10, 5);
    g.fillStyle(COLORS.teal, 0.7);
    g.fillRoundedRect(handleX, this.y, Math.max(4, this.x + this.w - handleX), 10, 5);

    // Handle thumb
    g.fillStyle(COLORS.white, 1);
    g.fillRoundedRect(handleX - 6, this.y - 4, 12, 18, 3);
    g.lineStyle(1.5, COLORS.amberBright, 1);
    g.strokeRoundedRect(handleX - 6, this.y - 4, 12, 18, 3);
  }

  destroy(): void {
    this.gfx.destroy();
    this.labelText.destroy();
    this.hitZone.destroy();
    for (const b of this.buttons) b.destroy();
  }
}
