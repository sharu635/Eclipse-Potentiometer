import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_WIDTH } from '../config/gameConfig';
import type { LevelConfig, SimulationSnapshot } from '../types/network';

export class AlertBanner {
  private bg: Phaser.GameObjects.Graphics;
  private text: Phaser.GameObjects.Text;
  private toastTimer = 0;
  private toastMessage = '';

  constructor(
    scene: Phaser.Scene,
    private readonly level: LevelConfig
  ) {
    this.bg = scene.add.graphics().setDepth(32);
    this.text = scene.add
      .text(GAME_WIDTH / 2, 74, '', {
        fontFamily: FONT_FAMILY,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef3c7',
        align: 'center'
      })
      .setOrigin(0.5)
      .setDepth(33);
  }

  showToast(msg: string, durationSec = 2.2): void {
    this.toastMessage = msg;
    this.toastTimer = durationSec;
  }

  update(snap: SimulationSnapshot, dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
    }

    const g = this.bg;
    g.clear();

    if (snap.meltdownCountdownSec !== null) {
      this.drawBar(COLORS.crimson, `CRITICAL FAILURE IN ${snap.meltdownCountdownSec.toFixed(1)}s — RESTART STALLED MOTOR OR RESTORE POWER!`);
      return;
    }

    if (snap.blackoutCountdownSec !== null) {
      this.drawBar(COLORS.crimson, `BLACKOUT IN ${snap.blackoutCountdownSec.toFixed(1)}s — CONSERVE ENERGY & REPAIR LEAKS!`);
      return;
    }

    if (this.toastTimer > 0) {
      this.drawBar(COLORS.amber, this.toastMessage);
      return;
    }

    if (snap.activeEmergencies.length > 0) {
      const top = snap.activeEmergencies[0];
      const col = top.severity === 'critical' ? COLORS.crimson : COLORS.amber;
      const extra = snap.activeEmergencies.length > 1 ? ` (+${snap.activeEmergencies.length - 1} more)` : '';
      this.drawBar(col, `⚠ ${top.title}${extra}: ${top.description} (${Math.ceil(top.remainingTime)}s)`);
      return;
    }

    // Cycle calm level hints when no emergency is active
    if (this.level.hints.length > 0) {
      const idx = Math.floor(snap.elapsedSec / 9) % this.level.hints.length;
      this.drawBar(0x164e63, `TIP: ${this.level.hints[idx]}`, 0.55);
    } else {
      this.text.setText('');
    }
  }

  private drawBar(color: number, msg: string, alpha = 0.88): void {
    const g = this.bg;
    g.fillStyle(0x070d1c, alpha);
    g.fillRoundedRect(304, 58, GAME_WIDTH - 608, 28, 6);
    g.lineStyle(1.5, color, 0.9);
    g.strokeRoundedRect(304, 58, GAME_WIDTH - 608, 28, 6);
    this.text.setPosition(GAME_WIDTH / 2, 72);
    this.text.setText(msg);
  }

  destroy(): void {
    this.bg.destroy();
    this.text.destroy();
  }
}
