import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { COLORS, FONT_FAMILY, MONO_FONT } from '../config/gameConfig';
import { VoltageSimulator } from '../systems/VoltageSimulator';
import type { LevelConfig, SimulationSnapshot } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class PotentiometerDial {
  private dialGfx: Phaser.GameObjects.Graphics;
  private barGfx: Phaser.GameObjects.Graphics;
  private effectiveText: Phaser.GameObjects.Text;
  private setpointText: Phaser.GameObjects.Text;
  private bandText: Phaser.GameObjects.Text;
  private dragZone: Phaser.GameObjects.Zone;
  private buttons: CyberButton[] = [];
  private isDragging = false;
  private readonly cx = 86;
  private readonly cy = 606;
  private readonly radius = 44;

  constructor(
    scene: Phaser.Scene,
    private readonly level: LevelConfig,
    private readonly onSetVoltage: (volts: number) => void,
    private readonly onNudgeVoltage: (delta: number) => void
  ) {
    this.dialGfx = scene.add.graphics().setDepth(14);
    this.barGfx = scene.add.graphics().setDepth(14);

    this.effectiveText = scene.add
      .text(154, 536, '215.0 V', {
        fontFamily: MONO_FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#34d399'
      })
      .setDepth(15);

    this.setpointText = scene.add
      .text(154, 566, 'SET: 215V | DRIFT: +0V', {
        fontFamily: MONO_FONT,
        fontSize: '11px',
        color: '#94a3b8'
      })
      .setDepth(15);

    this.bandText = scene.add
      .text(154, 584, 'BAND: OPTIMAL', {
        fontFamily: FONT_FAMILY,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#34d399'
      })
      .setDepth(15);

    scene.add
      .text(this.cx, 666, 'DRAG / SCROLL / [Q][E]', {
        fontFamily: FONT_FAMILY,
        fontSize: '9px',
        color: '#64748b'
      })
      .setOrigin(0.5)
      .setDepth(15);

    // Mini step buttons
    const steps: Array<{ x: number; label: string; delta: number }> = [
      { x: 172, label: '-5V', delta: -5 },
      { x: 216, label: '-1V', delta: -1 },
      { x: 260, label: '+1V', delta: 1 },
      { x: 304, label: '+5V', delta: 5 }
    ];
    for (const s of steps) {
      const b = new CyberButton(scene, s.x, 680, {
        width: 40,
        height: 24,
        label: s.label,
        fontSize: 11,
        onClick: () => this.onNudgeVoltage(s.delta)
      });
      b.setDepth(16);
      this.buttons.push(b);
    }

    this.dragZone = scene.add
      .zone(this.cx, this.cy, 108, 108)
      .setDepth(16)
      .setInteractive({ useHandCursor: true });

    this.dragZone.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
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

    this.dragZone.on('wheel', (_ptr: Phaser.Input.Pointer, _dx: number, dy: number) => {
      soundEngine.playDialTick();
      this.onNudgeVoltage(dy < 0 ? 3 : -3);
    });
  }

  private updateFromPointer(ptr: Phaser.Input.Pointer): void {
    const angle = Phaser.Math.Angle.Between(this.cx, this.cy, ptr.x, ptr.y);
    // Map angle from [-135deg .. +135deg] around top (-90deg)
    let rel = Phaser.Math.RadToDeg(angle) + 90;
    if (rel > 180) rel -= 360;
    const clampedDeg = Phaser.Math.Clamp(rel, -135, 135);
    const t = (clampedDeg + 135) / 270;
    const volts =
      VoltageSimulator.MIN_SETPOINT +
      t * (VoltageSimulator.MAX_SETPOINT - VoltageSimulator.MIN_SETPOINT);
    this.onSetVoltage(Math.round(volts));
  }

  update(snap: SimulationSnapshot): void {
    const minV = VoltageSimulator.MIN_SETPOINT;
    const maxV = VoltageSimulator.MAX_SETPOINT;
    const normSet = (snap.setpointV - minV) / (maxV - minV);
    const dialAngle = Phaser.Math.DegToRad(-225 + normSet * 270);

    const g = this.dialGfx;
    g.clear();

    // Outer track arc
    g.lineStyle(6, 0x1e293b, 1);
    g.beginPath();
    g.arc(this.cx, this.cy, this.radius, Phaser.Math.DegToRad(135), Phaser.Math.DegToRad(405));
    g.strokePath();

    // Active arc
    const bandColor =
      snap.voltageBand === 'optimal'
        ? COLORS.emerald
        : snap.voltageBand === 'safe'
          ? COLORS.cyan
          : snap.voltageBand === 'undervoltage'
            ? COLORS.amber
            : COLORS.crimson;

    g.lineStyle(6, bandColor, 0.95);
    g.beginPath();
    g.arc(this.cx, this.cy, this.radius, Phaser.Math.DegToRad(135), dialAngle + Math.PI * 2);
    g.strokePath();

    // Knob body
    g.fillStyle(0x0f1f3a, 1);
    g.fillCircle(this.cx, this.cy, this.radius - 10);
    g.lineStyle(2, 0x38bdf8, 0.75);
    g.strokeCircle(this.cx, this.cy, this.radius - 10);

    // Indicator pointer line
    const px = this.cx + Math.cos(dialAngle) * (this.radius - 14);
    const py = this.cy + Math.sin(dialAngle) * (this.radius - 14);
    g.lineStyle(3, COLORS.white, 1);
    g.lineBetween(this.cx, this.cy, px, py);

    // Horizontal voltage meter bar (x = 154..332, y = 612..628)
    const bx = 154;
    const by = 614;
    const bw = 176;
    const bh = 16;
    const bg = this.barGfx;
    bg.clear();
    bg.fillStyle(0x091122, 1);
    bg.fillRoundedRect(bx, by, bw, bh, 4);

    // Draw safe & optimal zones on bar
    const toX = (v: number) => bx + Phaser.Math.Clamp((v - 120) / 160, 0, 1) * bw;
    const safeX1 = toX(this.level.safeVoltageMin);
    const safeX2 = toX(this.level.safeVoltageMax);
    const optX1 = toX(this.level.optimalVoltageMin);
    const optX2 = toX(this.level.optimalVoltageMax);

    bg.fillStyle(COLORS.cyan, 0.28);
    bg.fillRect(safeX1, by + 2, safeX2 - safeX1, bh - 4);
    bg.fillStyle(COLORS.emerald, 0.52);
    bg.fillRect(optX1, by + 2, optX2 - optX1, bh - 4);

    bg.lineStyle(1, 0x334155, 1);
    bg.strokeRoundedRect(bx, by, bw, bh, 4);

    // Live effective voltage needle
    const needleX = toX(snap.effectiveVoltageV);
    bg.lineStyle(3, COLORS.white, 1);
    bg.lineBetween(needleX, by - 3, needleX, by + bh + 3);

    const colorHex =
      snap.voltageBand === 'optimal'
        ? '#34d399'
        : snap.voltageBand === 'safe'
          ? '#22d3ee'
          : snap.voltageBand === 'undervoltage'
            ? '#fbbf24'
            : '#f87171';

    this.effectiveText.setText(`${snap.effectiveVoltageV.toFixed(1)} V`).setColor(colorHex);
    const driftSign = snap.driftV >= 0 ? '+' : '';
    this.setpointText.setText(
      `SET ${Math.round(snap.setpointV)}V | DRIFT ${driftSign}${Math.round(snap.driftV)}V`
    );
    this.bandText.setText(`BAND: ${snap.voltageBand.toUpperCase()}`).setColor(colorHex);
  }

  destroy(): void {
    this.dialGfx.destroy();
    this.barGfx.destroy();
    this.effectiveText.destroy();
    this.setpointText.destroy();
    this.bandText.destroy();
    this.dragZone.destroy();
    for (const b of this.buttons) b.destroy();
  }
}
