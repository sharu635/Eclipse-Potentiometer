import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { EclipseDome } from '../components/EclipseDome';
import { ObservatoryBackdrop } from '../components/ObservatoryBackdrop';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig';
import { saveManager } from '../systems/SaveManager';
import { CyberButton } from '../ui/CyberButton';

export class MainMenuScene extends Phaser.Scene {
  private backdrop?: ObservatoryBackdrop;
  private eclipse?: EclipseDome;
  private animTime = 0;

  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);
    this.backdrop = new ObservatoryBackdrop(this);
    this.eclipse = new EclipseDome(this, GAME_WIDTH / 2, 165, 62);

    this.input.once('pointerdown', () => {
      soundEngine.unlock();
      soundEngine.startMusic();
    });

    // Title plaque
    this.add
      .text(GAME_WIDTH / 2, 290, 'ECLIPSE POTENTIOMETER', {
        fontFamily: FONT_FAMILY,
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#e2f1ff',
        stroke: '#0ea5e9',
        strokeThickness: 2
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .text(GAME_WIDTH / 2, 336, 'AETHELGARD OBSERVATORY // ELECTRICAL SURVIVAL SIMULATION', {
        fontFamily: FONT_FAMILY,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fbbf24',
        letterSpacing: 2.2
      })
      .setOrigin(0.5)
      .setDepth(20);

    const save = saveManager.getData();
    const completedCount = Object.values(save.levels).filter((l) => l.completed).length;
    const totalBest = Object.values(save.levels).reduce((acc, l) => acc + l.bestScore, 0);

    this.add
      .text(
        GAME_WIDTH / 2,
        372,
        `CAMPAIGN PROGRESS: ${completedCount}/5 LEVELS CLEARED   |   TOTAL BEST SCORE: ${totalBest}`,
        {
          fontFamily: FONT_FAMILY,
          fontSize: '12px',
          color: '#94a3b8'
        }
      )
      .setOrigin(0.5)
      .setDepth(20);

    // Determine highest unlocked level
    let nextLevel = 1;
    for (let i = 1; i <= 5; i++) {
      if (save.levels[i]?.unlocked && !save.levels[i]?.completed) {
        nextLevel = i;
        break;
      }
      if (save.levels[i]?.unlocked) nextLevel = i;
    }

    const playBtn = new CyberButton(this, GAME_WIDTH / 2, 438, {
      width: 280,
      height: 50,
      label: completedCount === 0 && !save.tutorialSeen ? 'START MISSION (LVL 1)' : `CONTINUE (LEVEL ${nextLevel})`,
      accent: COLORS.emerald,
      fontSize: 18,
      onClick: () => {
        soundEngine.unlock();
        soundEngine.startMusic();
        if (!save.tutorialSeen && completedCount === 0) {
          this.scene.start('TutorialScene');
        } else {
          this.scene.start('PlayScene', { levelId: nextLevel });
        }
      }
    });
    playBtn.setDepth(22);

    const levelsBtn = new CyberButton(this, GAME_WIDTH / 2, 502, {
      width: 280,
      height: 44,
      label: 'LEVEL SELECT (1 - 5)',
      accent: COLORS.cyan,
      fontSize: 15,
      onClick: () => {
        soundEngine.unlock();
        this.scene.start('LevelSelectScene');
      }
    });
    levelsBtn.setDepth(22);

    const tutBtn = new CyberButton(this, GAME_WIDTH / 2 - 148, 566, {
      width: 268,
      height: 42,
      label: 'INSTRUCTIONS & BRIEFING',
      accent: COLORS.amber,
      fontSize: 14,
      onClick: () => {
        soundEngine.unlock();
        this.scene.start('TutorialScene');
      }
    });
    tutBtn.setDepth(22);

    const settingsBtn = new CyberButton(this, GAME_WIDTH / 2 + 148, 566, {
      width: 268,
      height: 42,
      label: 'AUDIO & SETTINGS',
      accent: COLORS.cyan,
      fontSize: 14,
      onClick: () => {
        soundEngine.unlock();
        this.scene.start('SettingsScene', { returnTo: 'MainMenuScene' });
      }
    });
    settingsBtn.setDepth(22);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 28, 'CONTROLS: CLICK NODES/CONDUITS  •  [Q/E] VOLTAGE  •  [A/D] MOTOR SPLIT  •  [F] CAPACITOR SURGE  •  [ESC] PAUSE', {
        fontFamily: FONT_FAMILY,
        fontSize: '11px',
        color: '#64748b'
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.backdrop?.destroy();
      this.eclipse?.destroy();
    });
  }

  update(_time: number, delta: number): void {
    this.animTime += delta / 1000;
    this.backdrop?.update(this.animTime);
    const totality = 50 + 38 * Math.sin(this.animTime * 0.45);
    this.eclipse?.update(this.animTime, totality, false);
  }
}
