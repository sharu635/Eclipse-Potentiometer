import Phaser from 'phaser';
import { ACTION_COSTS, COLORS, MONO_FONT } from '../config/gameConfig';
import type { SimulationSnapshot } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class BatteryGauge {
  private gfx: Phaser.GameObjects.Graphics;
  private labelText: Phaser.GameObjects.Text;
  private rateText: Phaser.GameObjects.Text;
  private surgeBtn: CyberButton;
  private readonly x = 378;
  private readonly y = 636;
  private readonly w = 294;

  constructor(
    scene: Phaser.Scene,
    onSurge: () => void
  ) {
    this.gfx = scene.add.graphics().setDepth(14);

    this.labelText = scene.add
      .text(378, 616, 'CAPACITOR: 100 / 120 E', {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e2f1ff'
      })
      .setDepth(15);

    this.rateText = scene.add
      .text(672, 616, '+4.0/s', {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#34d399'
      })
      .setOrigin(1, 0)
      .setDepth(15);

    this.surgeBtn = new CyberButton(scene, 526, 680, {
      width: 286,
      height: 28,
      label: `CAPACITOR SURGE +28kW (${ACTION_COSTS.capacitorSurge}E) [F]`,
      accent: COLORS.amberBright,
      fontSize: 12,
      onClick: onSurge
    });
    this.surgeBtn.setDepth(16);
  }

  update(snap: SimulationSnapshot): void {
    const pct = Phaser.Math.Clamp(snap.energy / Math.max(1, snap.maxEnergy), 0, 1);
    const g = this.gfx;
    g.clear();

    g.fillStyle(0x091122, 1);
    g.fillRoundedRect(this.x, this.y, this.w, 16, 4);

    const barColor =
      pct > 0.45 ? COLORS.emerald : pct > 0.2 ? COLORS.amber : COLORS.crimson;
    g.fillStyle(barColor, 0.9);
    g.fillRoundedRect(this.x + 2, this.y + 2, (this.w - 4) * pct, 12, 3);

    g.lineStyle(1, 0x334155, 1);
    g.strokeRoundedRect(this.x, this.y, this.w, 16, 4);

    this.labelText.setText(
      `CAPACITOR: ${Math.floor(snap.energy)} / ${snap.maxEnergy} E`
    );
    const sign = snap.netEnergyRate >= 0 ? '+' : '';
    this.rateText
      .setText(`${sign}${snap.netEnergyRate.toFixed(1)}/s`)
      .setColor(snap.netEnergyRate >= 0 ? '#34d399' : '#f87171');

    if (snap.surgeActiveTimer > 0) {
      this.surgeBtn.setLabel(`SURGE ACTIVE (${snap.surgeActiveTimer.toFixed(1)}s)`);
      this.surgeBtn.setEnabled(false);
    } else {
      this.surgeBtn.setLabel(
        `CAPACITOR SURGE +28kW (${ACTION_COSTS.capacitorSurge}E) [F]`
      );
      this.surgeBtn.setEnabled(snap.energy >= ACTION_COSTS.capacitorSurge);
    }
  }

  destroy(): void {
    this.gfx.destroy();
    this.labelText.destroy();
    this.rateText.destroy();
    this.surgeBtn.destroy();
  }
}
