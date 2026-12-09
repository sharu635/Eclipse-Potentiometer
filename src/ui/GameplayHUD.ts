import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { COLORS, FONT_FAMILY, GAME_WIDTH, MONO_FONT } from '../config/gameConfig';
import { saveManager } from '../systems/SaveManager';
import type { LevelConfig, SimulationSnapshot } from '../types/network';
import { CyberButton } from '../ui/CyberButton';

export class GameplayHUD {
  private bg: Phaser.GameObjects.Graphics;
  private levelText: Phaser.GameObjects.Text;
  private timerText: Phaser.GameObjects.Text;
  private scoreText: Phaser.GameObjects.Text;
  private muteBtn: CyberButton;
  private pauseBtn: CyberButton;

  constructor(
    scene: Phaser.Scene,
    level: LevelConfig,
    onPause: () => void
  ) {
    this.bg = scene.add.graphics().setDepth(30);
    this.bg.fillStyle(0x050b18, 0.94);
    this.bg.fillRect(0, 0, GAME_WIDTH, 54);
    this.bg.lineStyle(1.5, COLORS.panelBorder, 1);
    this.bg.lineBetween(0, 54, GAME_WIDTH, 54);

    this.levelText = scene.add
      .text(18, 27, `LVL ${level.id}: ${level.name.toUpperCase()}  |  ${level.codeName}`, {
        fontFamily: FONT_FAMILY,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#67e8f9'
      })
      .setOrigin(0, 0.5)
      .setDepth(31);

    this.timerText = scene.add
      .text(GAME_WIDTH / 2, 27, 'SURVIVE 01:00', {
        fontFamily: MONO_FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f8fafc'
      })
      .setOrigin(0.5)
      .setDepth(31);

    this.scoreText = scene.add
      .text(975, 27, 'SCORE: 0', {
        fontFamily: MONO_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(1, 0.5)
      .setDepth(31);

    const isMuted = saveManager.getSettings().muted;
    this.muteBtn = new CyberButton(scene, 1066, 27, {
      width: 96,
      height: 32,
      label: isMuted ? 'SOUND: OFF' : 'SOUND: ON',
      fontSize: 11,
      onClick: () => {
        const next = !saveManager.getSettings().muted;
        saveManager.updateSettings({ muted: next });
        soundEngine.syncVolumes();
        this.muteBtn.setLabel(next ? 'SOUND: OFF' : 'SOUND: ON');
      }
    });
    this.muteBtn.setDepth(31);

    this.pauseBtn = new CyberButton(scene, 1188, 27, {
      width: 120,
      height: 32,
      label: 'PAUSE [ESC]',
      accent: COLORS.amber,
      fontSize: 11,
      onClick: onPause
    });
    this.pauseBtn.setDepth(31);
  }

  update(snap: SimulationSnapshot): void {
    const secs = Math.ceil(snap.remainingSec);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');

    if (snap.remainingSec <= 0 && snap.overtimeSec > 0) {
      this.timerText.setText('STABILIZE BOTH MOTORS!').setColor('#f87171');
    } else {
      this.timerText
        .setText(`SURVIVE ${mm}:${ss}`)
        .setColor(secs <= 10 ? '#fbbf24' : '#f8fafc');
    }

    this.scoreText.setText(`SCORE: ${snap.scorePreview.total}`);
  }

  destroy(): void {
    this.bg.destroy();
    this.levelText.destroy();
    this.timerText.destroy();
    this.scoreText.destroy();
    this.muteBtn.destroy();
    this.pauseBtn.destroy();
  }
}
