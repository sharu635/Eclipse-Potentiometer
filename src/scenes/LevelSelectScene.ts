import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, MONO_FONT } from '../config/gameConfig';
import { LEVELS } from '../levels/levelRegistry';
import { saveManager } from '../systems/SaveManager';
import { CyberButton } from '../ui/CyberButton';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelSelectScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);

    const g = this.add.graphics();
    g.fillGradientStyle(0x040711, 0x040711, 0x0c1932, 0x0c1932, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add
      .text(GAME_WIDTH / 2, 48, 'OBSERVATORY CAMPAIGN // SELECT PHASE', {
        fontFamily: FONT_FAMILY,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#e2f1ff'
      })
      .setOrigin(0.5);

    const save = saveManager.getData();

    LEVELS.forEach((lvl, idx) => {
      const y = 122 + idx * 104;
      const rec = save.levels[lvl.id];
      const unlocked = rec?.unlocked ?? lvl.id === 1;

      g.fillStyle(unlocked ? 0x0c1930 : 0x080f1d, 0.94);
      g.fillRoundedRect(90, y - 38, GAME_WIDTH - 180, 88, 10);
      g.lineStyle(1.5, unlocked ? COLORS.cyan : COLORS.slate, unlocked ? 0.7 : 0.4);
      g.strokeRoundedRect(90, y - 38, GAME_WIDTH - 180, 88, 10);

      this.add.text(118, y - 24, `LEVEL ${lvl.id}: ${lvl.name.toUpperCase()}`, {
        fontFamily: FONT_FAMILY,
        fontSize: '18px',
        fontStyle: 'bold',
        color: unlocked ? '#67e8f9' : '#64748b'
      });

      this.add.text(118, y + 2, `${lvl.codeName}  •  ${lvl.durationSec}s  •  SAFE ${lvl.safeVoltageMin}-${lvl.safeVoltageMax}V`, {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        color: unlocked ? '#fbbf24' : '#475569'
      });

      this.add.text(118, y + 22, lvl.subtitle, {
        fontFamily: FONT_FAMILY,
        fontSize: '12px',
        color: unlocked ? '#cbd5e1' : '#475569'
      });

      const scoreStr = rec?.completed
        ? `BEST: ${rec.bestScore}  [${rec.bestGrade ?? 'C'}]`
        : unlocked
          ? 'READY TO LAUNCH'
          : 'LOCKED';

      this.add
        .text(940, y, scoreStr, {
          fontFamily: MONO_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: rec?.completed ? '#34d399' : unlocked ? '#e2f1ff' : '#475569'
        })
        .setOrigin(1, 0.5);

      const btn = new CyberButton(this, 1085, y, {
        width: 170,
        height: 44,
        label: unlocked ? 'LAUNCH' : 'LOCKED',
        accent: unlocked ? COLORS.emerald : COLORS.slate,
        fontSize: 15,
        onClick: () => {
          if (!unlocked) return;
          soundEngine.unlock();
          soundEngine.startMusic();
          this.scene.start('PlayScene', { levelId: lvl.id });
        }
      });
      btn.setEnabled(unlocked);
    });

    new CyberButton(this, GAME_WIDTH / 2, GAME_HEIGHT - 44, {
      width: 220,
      height: 42,
      label: 'BACK TO MAIN MENU',
      accent: COLORS.cyan,
      fontSize: 14,
      onClick: () => this.scene.start('MainMenuScene')
    });
  }
}
