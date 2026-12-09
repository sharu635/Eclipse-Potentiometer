import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';
import { saveManager } from '../systems/SaveManager';
import { CyberButton } from '../ui/CyberButton';

export class TutorialScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TutorialScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);
    saveManager.markTutorialSeen();

    const g = this.add.graphics();
    g.fillGradientStyle(0x040711, 0x040711, 0x0b1830, 0x0b1830, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add
      .text(GAME_WIDTH / 2, 46, 'CHIEF ENGINEER BRIEFING // HOW TO SURVIVE', {
        fontFamily: FONT_FAMILY,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#67e8f9'
      })
      .setOrigin(0.5);

    const cards = [
      {
        x: 68,
        y: 96,
        title: '1. ELECTRICAL NETWORK',
        color: COLORS.cyan,
        body: [
          '• Power flows from SOLAR BUS through Relays & Bridges to TERM A and TERM B.',
          '• Click any CONDUIT to Connect / Disconnect (2E) or Repair severed lines (8E).',
          '• Click any RELAY / BRIDGE to Toggle (2E), Repair (8E), or Vent Overload (6E).',
          '• Use CROSS BRIDGE or AUX BYPASS to route around failed primary nodes!'
        ]
      },
      {
        x: 656,
        y: 96,
        title: '2. POTENTIOMETER & VOLTAGE',
        color: COLORS.emerald,
        body: [
          '• Drag the Rotary Dial, scroll wheel, click +/- buttons, or press [Q] / [E].',
          '• Keep Effective Voltage inside the green OPTIMAL / SAFE window (~200-230V).',
          '• Eclipse waves and flares push voltage up or down—counter-steer early!',
          '• Overvoltage heats relays into OVERLOAD; undervoltage starves both motors.'
        ]
      },
      {
        x: 68,
        y: 356,
        title: '3. DUAL MOTORS & POWER SPLIT',
        color: COLORS.amber,
        body: [
          '• Motor A (Azimuth) & Motor B (Cryo Dome) both need steady kW to hold stability.',
          '• Slide the Power Split fader (or press [A] / [D]) to favor a strained motor.',
          '• If Stability drops to 0%, the motor STALLS. Restore its path & click RESTART (10E).',
          '• Do not leave motors stalled—dual collapse or 14s meltdown ends the mission!'
        ]
      },
      {
        x: 656,
        y: 356,
        title: '4. CAPACITOR ENERGY & SURGE',
        color: COLORS.crimsonBright,
        body: [
          '• Every switch, vent, and repair costs Capacitor Energy (E).',
          '• Solar trickle recharges energy, but weakens as Eclipse Totality nears 100%.',
          '• Damaged energized nodes leak energy—repair them or isolate their branch.',
          '• Press [F] for CAPACITOR SURGE (18E): +28kW & +14V emergency boost for 5s!'
        ]
      }
    ];

    for (const c of cards) {
      g.fillStyle(0x0b172c, 0.94);
      g.fillRoundedRect(c.x, c.y, 556, 232, 10);
      g.lineStyle(1.5, c.color, 0.75);
      g.strokeRoundedRect(c.x, c.y, 556, 232, 10);

      this.add.text(c.x + 22, c.y + 20, c.title, {
        fontFamily: FONT_FAMILY,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#f8fafc'
      });

      this.add.text(c.x + 22, c.y + 56, c.body.join('\n\n'), {
        fontFamily: FONT_FAMILY,
        fontSize: '13px',
        color: '#cbd5e1',
        wordWrap: { width: 512 },
        lineSpacing: 2
      });
    }

    new CyberButton(this, GAME_WIDTH / 2 - 140, GAME_HEIGHT - 56, {
      width: 240,
      height: 46,
      label: 'LAUNCH LEVEL 1',
      accent: COLORS.emerald,
      fontSize: 16,
      onClick: () => {
        soundEngine.unlock();
        soundEngine.startMusic();
        this.scene.start('PlayScene', { levelId: 1 });
      }
    });

    new CyberButton(this, GAME_WIDTH / 2 + 140, GAME_HEIGHT - 56, {
      width: 240,
      height: 46,
      label: 'MAIN MENU',
      accent: COLORS.cyan,
      fontSize: 15,
      onClick: () => this.scene.start('MainMenuScene')
    });
  }
}
