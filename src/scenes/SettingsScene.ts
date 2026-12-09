import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, MONO_FONT } from '../config/gameConfig';
import { saveManager } from '../systems/SaveManager';
import { CyberButton } from '../ui/CyberButton';

export class SettingsScene extends Phaser.Scene {
  private returnTo = 'MainMenuScene';
  private musicText!: Phaser.GameObjects.Text;
  private sfxText!: Phaser.GameObjects.Text;
  private muteBtn!: CyberButton;
  private shakeBtn!: CyberButton;
  private flashBtn!: CyberButton;
  private resetBtn!: CyberButton;
  private resetConfirm = false;

  constructor() {
    super({ key: 'SettingsScene' });
  }

  init(data?: { returnTo?: string }): void {
    this.returnTo = data?.returnTo ?? 'MainMenuScene';
    this.resetConfirm = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);

    const g = this.add.graphics();
    g.fillStyle(0x040711, 0.96);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    g.fillStyle(0x0b172c, 0.96);
    g.fillRoundedRect(GAME_WIDTH / 2 - 320, 72, 640, 560, 12);
    g.lineStyle(2, COLORS.cyan, 0.7);
    g.strokeRoundedRect(GAME_WIDTH / 2 - 320, 72, 640, 560, 12);

    this.add
      .text(GAME_WIDTH / 2, 114, 'AUDIO & SYSTEM SETTINGS', {
        fontFamily: FONT_FAMILY,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#67e8f9'
      })
      .setOrigin(0.5);

    const s = saveManager.getSettings();

    // Music Volume row
    this.add.text(380, 184, 'MUSIC VOLUME', {
      fontFamily: FONT_FAMILY,
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#e2f1ff'
    });
    this.musicText = this.add.text(720, 184, `${Math.round(s.musicVolume * 100)}%`, {
      fontFamily: MONO_FONT,
      fontSize: '15px',
      color: '#34d399'
    });
    new CyberButton(this, 635, 192, {
      width: 48,
      height: 32,
      label: '-',
      onClick: () => this.adjustMusic(-0.1)
    });
    new CyberButton(this, 835, 192, {
      width: 48,
      height: 32,
      label: '+',
      onClick: () => this.adjustMusic(0.1)
    });

    // SFX Volume row
    this.add.text(380, 250, 'SFX VOLUME', {
      fontFamily: FONT_FAMILY,
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#e2f1ff'
    });
    this.sfxText = this.add.text(720, 250, `${Math.round(s.sfxVolume * 100)}%`, {
      fontFamily: MONO_FONT,
      fontSize: '15px',
      color: '#34d399'
    });
    new CyberButton(this, 635, 258, {
      width: 48,
      height: 32,
      label: '-',
      onClick: () => this.adjustSfx(-0.1)
    });
    new CyberButton(this, 835, 258, {
      width: 48,
      height: 32,
      label: '+',
      onClick: () => this.adjustSfx(0.1)
    });

    this.muteBtn = new CyberButton(this, GAME_WIDTH / 2, 330, {
      width: 340,
      height: 42,
      label: s.muted ? 'MASTER AUDIO: MUTED' : 'MASTER AUDIO: ENABLED',
      accent: s.muted ? COLORS.crimson : COLORS.emerald,
      onClick: () => {
        const cur = saveManager.getSettings();
        const next = saveManager.updateSettings({ muted: !cur.muted });
        soundEngine.syncVolumes();
        this.muteBtn.setLabel(next.muted ? 'MASTER AUDIO: MUTED' : 'MASTER AUDIO: ENABLED');
      }
    });

    this.shakeBtn = new CyberButton(this, GAME_WIDTH / 2, 390, {
      width: 340,
      height: 42,
      label: `SCREEN SHAKE: ${s.screenShake ? 'ON' : 'OFF'}`,
      onClick: () => {
        const cur = saveManager.getSettings();
        const next = saveManager.updateSettings({ screenShake: !cur.screenShake });
        this.shakeBtn.setLabel(`SCREEN SHAKE: ${next.screenShake ? 'ON' : 'OFF'}`);
      }
    });

    this.flashBtn = new CyberButton(this, GAME_WIDTH / 2, 450, {
      width: 340,
      height: 42,
      label: `REDUCED FLASH: ${s.reducedFlash ? 'ON' : 'OFF'}`,
      onClick: () => {
        const cur = saveManager.getSettings();
        const next = saveManager.updateSettings({ reducedFlash: !cur.reducedFlash });
        this.flashBtn.setLabel(`REDUCED FLASH: ${next.reducedFlash ? 'ON' : 'OFF'}`);
      }
    });

    this.resetBtn = new CyberButton(this, GAME_WIDTH / 2, 514, {
      width: 340,
      height: 40,
      label: 'RESET CAMPAIGN PROGRESS',
      accent: COLORS.crimson,
      fontSize: 13,
      onClick: () => {
        if (!this.resetConfirm) {
          this.resetConfirm = true;
          this.resetBtn.setLabel('CLICK AGAIN TO CONFIRM RESET');
        } else {
          saveManager.resetAll();
          soundEngine.syncVolumes();
          this.resetConfirm = false;
          this.resetBtn.setLabel('CAMPAIGN RESET COMPLETE');
        }
      }
    });

    new CyberButton(this, GAME_WIDTH / 2, 586, {
      width: 240,
      height: 44,
      label: 'SAVE & RETURN',
      accent: COLORS.emerald,
      onClick: () => {
        if (this.returnTo === 'PauseScene') {
          this.scene.stop();
          this.scene.resume('PauseScene');
        } else {
          this.scene.start(this.returnTo);
        }
      }
    });
  }

  private adjustMusic(delta: number): void {
    const cur = saveManager.getSettings();
    const val = Math.max(0, Math.min(1, Math.round((cur.musicVolume + delta) * 10) / 10));
    saveManager.updateSettings({ musicVolume: val });
    soundEngine.syncVolumes();
    this.musicText.setText(`${Math.round(val * 100)}%`);
  }

  private adjustSfx(delta: number): void {
    const cur = saveManager.getSettings();
    const val = Math.max(0, Math.min(1, Math.round((cur.sfxVolume + delta) * 10) / 10));
    saveManager.updateSettings({ sfxVolume: val });
    soundEngine.syncVolumes();
    soundEngine.playSwitch();
    this.sfxText.setText(`${Math.round(val * 100)}%`);
  }
}
