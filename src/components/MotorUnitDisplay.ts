import Phaser from 'phaser';
import { ACTION_COSTS, COLORS, FONT_FAMILY, MONO_FONT } from '../config/gameConfig';
import type { MotorState } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class MotorUnitDisplay {
  private rotor: Phaser.GameObjects.Image;
  private barsGfx: Phaser.GameObjects.Graphics;
  private statusBadge: Phaser.GameObjects.Text;
  private statsText: Phaser.GameObjects.Text;
  private barLabelsText: Phaser.GameObjects.Text;
  private restartBtn: CyberButton;
  private readonly panelX: number;

  constructor(
    scene: Phaser.Scene,
    panelX: number,
    motorId: 'A' | 'B',
    onRestart: (motorId: 'A' | 'B') => void
  ) {
    this.panelX = panelX;

    this.rotor = scene.add
      .image(panelX + 52, 608, 'motor_rotor')
      .setScale(0.76)
      .setDepth(14);

    this.barsGfx = scene.add.graphics().setDepth(14);

    this.statusBadge = scene.add
      .text(panelX + 104, 530, 'NOMINAL', {
        fontFamily: FONT_FAMILY,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#34d399'
      })
      .setDepth(15);

    this.statsText = scene.add
      .text(panelX + 104, 548, '0 RPM\n0 / 45 kW', {
        fontFamily: MONO_FONT,
        fontSize: '11px',
        color: '#cbd5e1',
        lineSpacing: 2
      })
      .setDepth(15);

    this.barLabelsText = scene.add
      .text(panelX + 104, 584, 'STAB 92%\n\nTEMP 22%', {
        fontFamily: MONO_FONT,
        fontSize: '10px',
        color: '#94a3b8',
        lineSpacing: 4
      })
      .setDepth(15);

    this.restartBtn = new CyberButton(scene, panelX + 182, 682, {
      width: 150,
      height: 24,
      label: `RESTART (${ACTION_COSTS.restartMotor}E)`,
      accent: COLORS.crimsonBright,
      fontSize: 11,
      onClick: () => onRestart(motorId)
    });
    this.restartBtn.setDepth(16).setVisible(false);
  }

  update(motor: MotorState, dt: number, canAffordRestart: boolean, hasPath: boolean): void {
    // Rotate rotor proportionally to RPM
    const radPerSec = (motor.rpm / 60) * 0.28;
    this.rotor.rotation += radPerSec * dt;

    const statusColorMap: Record<MotorState['status'], string> = {
      NOMINAL: '#34d399',
      UNDERVOLT: '#fbbf24',
      OVERLOAD: '#fb923c',
      CRITICAL: '#f87171',
      STALLED: '#ef4444'
    };

    const tintMap: Record<MotorState['status'], number> = {
      NOMINAL: COLORS.white,
      UNDERVOLT: COLORS.amberBright,
      OVERLOAD: COLORS.coronaOrange,
      CRITICAL: COLORS.crimsonBright,
      STALLED: COLORS.slate
    };

    this.rotor.setTint(tintMap[motor.status]);
    this.statusBadge.setText(motor.status).setColor(statusColorMap[motor.status]);

    const req = Math.round(motor.requiredPowerKw + motor.overloadSpikeKw);
    const spikeTag = motor.overloadSpikeKw > 0 ? '!' : '';
    this.statsText.setText(
      `${Math.round(motor.rpm)} RPM\nPWR ${motor.receivedPowerKw.toFixed(0)}/${req}${spikeTag} kW`
    );

    const g = this.barsGfx;
    g.clear();
    const bx = this.panelX + 104;
    const bw = 154;

    this.barLabelsText.setText(
      `STABILITY ${Math.round(motor.stability)}%\n\nTHERMAL ${Math.round(motor.thermal)}%`
    );

    // Stability bar
    this.drawMeterBar(
      g,
      bx,
      598,
      bw,
      9,
      motor.stability / 100,
      motor.stability > 50 ? COLORS.emerald : motor.stability > 25 ? COLORS.amber : COLORS.crimson
    );

    // Thermal bar
    this.drawMeterBar(
      g,
      bx,
      636,
      bw,
      9,
      motor.thermal / 100,
      motor.thermal < 65 ? COLORS.cyan : motor.thermal < 85 ? COLORS.amber : COLORS.crimson
    );

    // Mini labels drawn cleanly inside graphics? Let's keep text concise using graphics + existing stats
    if (motor.status === 'STALLED') {
      this.restartBtn.setVisible(true);
      this.restartBtn.setEnabled(canAffordRestart && hasPath);
      this.restartBtn.setLabel(
        hasPath ? `RESTART (${ACTION_COSTS.restartMotor}E)` : 'NO POWER PATH'
      );
    } else {
      this.restartBtn.setVisible(false);
    }
  }

  private drawMeterBar(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    pct: number,
    color: number
  ): void {
    const clamped = Phaser.Math.Clamp(pct, 0, 1);
    g.fillStyle(0x091122, 1);
    g.fillRoundedRect(x, y, w, h, 3);
    g.fillStyle(color, 0.9);
    g.fillRoundedRect(x + 1, y + 1, Math.max(0, (w - 2) * clamped), h - 2, 2);
    g.lineStyle(1, 0x334155, 1);
    g.strokeRoundedRect(x, y, w, h, 3);
  }

  destroy(): void {
    this.rotor.destroy();
    this.barsGfx.destroy();
    this.statusBadge.destroy();
    this.statsText.destroy();
    this.barLabelsText.destroy();
    this.restartBtn.destroy();
  }
}
