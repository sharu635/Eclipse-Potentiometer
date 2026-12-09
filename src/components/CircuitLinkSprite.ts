import Phaser from 'phaser';
import { ACTION_COSTS, COLORS, FONT_FAMILY } from '../config/gameConfig';
import type { ConduitRuntime, ElectricalNodeRuntime } from '../types/network';

export class CircuitLinkSprite {
  private graphics: Phaser.GameObjects.Graphics;
  private hitZone: Phaser.GameObjects.Zone;
  private hintText: Phaser.GameObjects.Text;
  private pulseDots: Phaser.GameObjects.Image[] = [];
  private flowOffset = 0;
  private x1: number;
  private y1: number;
  private x2: number;
  private y2: number;
  private lastConduit: ConduitRuntime;

  constructor(
    scene: Phaser.Scene,
    initial: ConduitRuntime,
    fromNode: ElectricalNodeRuntime,
    toNode: ElectricalNodeRuntime,
    onSelect: (conduitId: string) => void
  ) {
    this.lastConduit = initial;
    this.x1 = fromNode.x;
    this.y1 = fromNode.y;
    this.x2 = toNode.x;
    this.y2 = toNode.y;

    this.graphics = scene.add.graphics().setDepth(14);

    const mx = (this.x1 + this.x2) / 2;
    const my = (this.y1 + this.y2) / 2;

    for (let i = 0; i < 3; i++) {
      const dot = scene.add
        .image(mx, my, 'glow_particle')
        .setScale(0.38)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(15);
      this.pulseDots.push(dot);
    }

    this.hintText = scene.add
      .text(mx, my - 16, '', {
        fontFamily: FONT_FAMILY,
        fontSize: '10px',
        color: '#fde68a',
        backgroundColor: '#060d1c'
      })
      .setOrigin(0.5)
      .setDepth(26)
      .setVisible(false);

    this.hitZone = scene.add
      .zone(mx, my, 46, 32)
      .setDepth(18)
      .setInteractive({ useHandCursor: true });

    this.hitZone.on('pointerover', () => {
      this.hintText.setVisible(true);
    });
    this.hitZone.on('pointerout', () => {
      this.hintText.setVisible(false);
    });
    this.hitZone.on('pointerdown', () => {
      onSelect(this.lastConduit.id);
    });

    this.updateState(initial, 0);
  }

  getMidpoint(): { x: number; y: number } {
    return { x: (this.x1 + this.x2) / 2, y: (this.y1 + this.y2) / 2 };
  }

  updateState(conduit: ConduitRuntime, dt: number): void {
    this.lastConduit = conduit;
    const g = this.graphics;
    g.clear();

    const mx = (this.x1 + this.x2) / 2;
    const my = (this.y1 + this.y2) / 2;

    if (conduit.state === 'disconnected') {
      g.lineStyle(2.5, COLORS.slate, 0.55);
      this.drawDashedLine(g, this.x1, this.y1, this.x2, this.y2, 10, 8);
      // Breaker symbol in midpoint
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(mx, my, 7);
      g.lineStyle(2, COLORS.slateLight, 0.85);
      g.strokeCircle(mx, my, 7);
      this.hintText.setText(`CONNECT (${ACTION_COSTS.toggleConduit}E)`);
      for (const dot of this.pulseDots) dot.setVisible(false);
      return;
    }

    if (conduit.state === 'damaged') {
      g.lineStyle(3.5, COLORS.amber, 0.85);
      this.drawDashedLine(g, this.x1, this.y1, this.x2, this.y2, 14, 5);
      g.fillStyle(0x451a03, 1);
      g.fillCircle(mx, my, 8);
      g.lineStyle(2, COLORS.crimsonBright, 1);
      g.strokeCircle(mx, my, 8);
      this.hintText.setText(`REPAIR (${ACTION_COSTS.repairElement}E)`);
    } else {
      const color = conduit.energized ? COLORS.cyan : 0x1e3a5f;
      const alpha = conduit.energized ? 0.9 : 0.5;
      if (conduit.energized) {
        g.lineStyle(7, COLORS.cyan, 0.16);
        g.lineBetween(this.x1, this.y1, this.x2, this.y2);
      }
      g.lineStyle(3, color, alpha);
      g.lineBetween(this.x1, this.y1, this.x2, this.y2);

      // Small breaker pill
      g.fillStyle(conduit.energized ? 0x0e7490 : 0x0f172a, 1);
      g.fillCircle(mx, my, 6);
      g.lineStyle(1.5, color, 0.9);
      g.strokeCircle(mx, my, 6);
      this.hintText.setText(`DISCONNECT (${ACTION_COSTS.toggleConduit}E)`);
    }

    // Animate energy particles along energized conduits
    if (conduit.energized && conduit.currentFlow > 0) {
      this.flowOffset = (this.flowOffset + dt * (0.65 + conduit.currentFlow * 0.5)) % 1;
      for (let i = 0; i < this.pulseDots.length; i++) {
        const t = (this.flowOffset + i / this.pulseDots.length) % 1;
        const px = Phaser.Math.Linear(this.x1, this.x2, t);
        const py = Phaser.Math.Linear(this.y1, this.y2, t);
        const dot = this.pulseDots[i];
        dot.setVisible(true);
        dot.setPosition(px, py);
        dot.setTint(conduit.state === 'damaged' ? COLORS.amberBright : COLORS.cyanGlow);
      }
    } else {
      for (const dot of this.pulseDots) dot.setVisible(false);
    }
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dashLen: number,
    gapLen: number
  ): void {
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    if (dist <= 0) return;
    const dx = (x2 - x1) / dist;
    const dy = (y2 - y1) / dist;
    let d = 0;
    while (d < dist) {
      const end = Math.min(dist, d + dashLen);
      g.lineBetween(x1 + dx * d, y1 + dy * d, x1 + dx * end, y1 + dy * end);
      d += dashLen + gapLen;
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.hitZone.destroy();
    this.hintText.destroy();
    for (const d of this.pulseDots) d.destroy();
  }
}
