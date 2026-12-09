import Phaser from 'phaser';
import { ACTION_COSTS, COLORS, FONT_FAMILY, MONO_FONT } from '../config/gameConfig';
import type { ElectricalNodeRuntime } from '../types/network';

export class ElectricalNodeSprite extends Phaser.GameObjects.Container {
  private ring: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private statusText: Phaser.GameObjects.Text;
  private hintText: Phaser.GameObjects.Text;
  private pulsePhase = 0;
  private lastNode: ElectricalNodeRuntime;

  constructor(
    scene: Phaser.Scene,
    initial: ElectricalNodeRuntime,
    onSelect: (nodeId: string) => void
  ) {
    super(scene, initial.x, initial.y);
    this.lastNode = initial;
    this.setDepth(20);

    this.ring = scene.add.graphics();
    this.labelText = scene.add
      .text(0, -34, initial.label, {
        fontFamily: FONT_FAMILY,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#e2f1ff'
      })
      .setOrigin(0.5);

    this.statusText = scene.add
      .text(0, 0, 'ACT', {
        fontFamily: MONO_FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e2f1ff'
      })
      .setOrigin(0.5);

    this.hintText = scene.add
      .text(0, 34, '', {
        fontFamily: FONT_FAMILY,
        fontSize: '10px',
        color: '#fde68a',
        backgroundColor: '#060d1c'
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.add([this.ring, this.labelText, this.statusText, this.hintText]);
    this.setSize(56, 56);
    this.setInteractive({ useHandCursor: initial.kind !== 'source' });

    this.on('pointerover', () => {
      if (this.lastNode.kind === 'source') return;
      this.hintText.setVisible(true);
      this.setScale(1.08);
    });

    this.on('pointerout', () => {
      this.hintText.setVisible(false);
      this.setScale(1);
    });

    this.on('pointerdown', () => {
      onSelect(this.lastNode.id);
    });

    scene.add.existing(this);
    this.updateState(initial, 0);
  }

  updateState(node: ElectricalNodeRuntime, dt: number): void {
    this.lastNode = node;
    this.pulsePhase += dt * 6;

    const g = this.ring;
    g.clear();

    let strokeColor: number = COLORS.cyan;
    let fillColor = 0x0b1d36;
    let shortTag = 'ON';
    let hint = `TOGGLE (${ACTION_COSTS.toggleNode}E)`;

    if (node.kind === 'source') {
      strokeColor = COLORS.amberBright;
      fillColor = 0x2a1b08;
      shortTag = 'BUS';
      hint = 'MAIN SOURCE';
    } else if (node.state === 'inactive') {
      strokeColor = COLORS.slate;
      fillColor = 0x0f172a;
      shortTag = 'OFF';
      hint = `ENABLE (${ACTION_COSTS.toggleNode}E)`;
    } else if (node.state === 'damaged') {
      strokeColor = COLORS.amber;
      fillColor = 0x331d07;
      shortTag = 'DMG';
      hint = `REPAIR (${ACTION_COSTS.repairElement}E)`;
    } else if (node.state === 'overloaded') {
      strokeColor = COLORS.crimson;
      fillColor = 0x3b0b12;
      shortTag = `${Math.round(node.heat)}%`;
      hint = `VENT/RESET (${ACTION_COSTS.resetOverload}E)`;
    } else if (!node.energized) {
      strokeColor = 0x38bdf8;
      fillColor = 0x0a1628;
      shortTag = 'IDLE';
    } else if (node.kind === 'motor_terminal') {
      strokeColor = COLORS.emerald;
      fillColor = 0x082920;
      shortTag = node.motorTarget === 'A' ? 'M-A' : 'M-B';
    }

    const radius = node.kind === 'source' ? 24 : 20;

    // Pulsing aura for overloaded/energized nodes
    if (node.state === 'overloaded') {
      const pulse = 0.35 + 0.35 * Math.sin(this.pulsePhase * 1.8);
      g.fillStyle(COLORS.crimson, pulse);
      g.fillCircle(0, 0, radius + 10);
    } else if (node.energized && node.state === 'active') {
      g.fillStyle(strokeColor, 0.16);
      g.fillCircle(0, 0, radius + 7);
    }

    g.fillStyle(fillColor, 0.96);
    g.fillCircle(0, 0, radius);
    g.lineStyle(2.5, strokeColor, 1);
    g.strokeCircle(0, 0, radius);

    // Thermal arc if heat > 30
    if (node.heat > 30 && node.kind !== 'source') {
      const pct = Math.min(1, node.heat / 100);
      g.lineStyle(3, node.state === 'overloaded' ? COLORS.crimsonBright : COLORS.amber, 0.95);
      g.beginPath();
      g.arc(0, 0, radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      g.strokePath();
    }

    this.statusText.setText(shortTag);
    this.hintText.setText(hint);
  }
}
