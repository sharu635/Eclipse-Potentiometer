import Phaser from 'phaser';
import { COLORS, FONT_FAMILY } from '../config/gameConfig';
import { soundEngine } from '../audio/SoundEngine';

export interface CyberButtonOptions {
  width: number;
  height: number;
  label: string;
  accent?: number;
  fontSize?: number;
  onClick: () => void;
}

export class CyberButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private textObj: Phaser.GameObjects.Text;
  private accent: number;
  private btnWidth: number;
  private btnHeight: number;
  private isEnabled = true;

  constructor(scene: Phaser.Scene, x: number, y: number, opts: CyberButtonOptions) {
    super(scene, x, y);
    this.accent = opts.accent ?? COLORS.cyan;
    this.btnWidth = opts.width;
    this.btnHeight = opts.height;

    this.bg = scene.add.graphics();
    this.drawBg(false);

    this.textObj = scene.add
      .text(0, 0, opts.label, {
        fontFamily: FONT_FAMILY,
        fontSize: `${opts.fontSize ?? 16}px`,
        fontStyle: 'bold',
        color: '#e2f1ff',
        align: 'center'
      })
      .setOrigin(0.5);

    this.add([this.bg, this.textObj]);
    this.setSize(this.btnWidth, this.btnHeight);
    this.setInteractive({ useHandCursor: true });

    this.on('pointerover', () => {
      if (!this.isEnabled) return;
      this.drawBg(true);
      this.setScale(1.03);
    });

    this.on('pointerout', () => {
      this.drawBg(false);
      this.setScale(1);
    });

    this.on('pointerdown', () => {
      if (!this.isEnabled) return;
      soundEngine.playSwitch();
      this.setScale(0.97);
      opts.onClick();
    });

    this.on('pointerup', () => {
      if (!this.isEnabled) return;
      this.setScale(1.03);
    });

    scene.add.existing(this);
  }

  setLabel(label: string): void {
    this.textObj.setText(label);
  }

  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    this.setAlpha(enabled ? 1 : 0.45);
    if (this.input) {
      this.input.cursor = enabled ? 'pointer' : 'default';
    }
    this.drawBg(false);
  }

  private drawBg(hovered: boolean): void {
    const w = this.btnWidth;
    const h = this.btnHeight;
    const hw = w / 2;
    const hh = h / 2;
    const cut = 10;

    this.bg.clear();
    this.bg.fillStyle(hovered ? 0x13284a : 0x0b172e, hovered ? 0.96 : 0.9);
    this.bg.lineStyle(hovered ? 2.5 : 1.5, this.isEnabled ? this.accent : COLORS.slate, hovered ? 1 : 0.8);

    this.bg.beginPath();
    this.bg.moveTo(-hw + cut, -hh);
    this.bg.lineTo(hw, -hh);
    this.bg.lineTo(hw, hh - cut);
    this.bg.lineTo(hw - cut, hh);
    this.bg.lineTo(-hw, hh);
    this.bg.lineTo(-hw, -hh + cut);
    this.bg.closePath();
    this.bg.fillPath();
    this.bg.strokePath();
  }
}
