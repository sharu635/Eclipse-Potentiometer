import Phaser from 'phaser';
import { EclipseDome } from '../components/EclipseDome';
import { ObservatoryBackdrop } from '../components/ObservatoryBackdrop';
import { COLORS, FONT_FAMILY, GAME_WIDTH, MONO_FONT } from '../config/gameConfig';
import { LEVELS } from '../levels/levelRegistry';
import { saveManager } from '../systems/SaveManager';
import type { ScoreBreakdown } from '../types/game';
import { CyberButton } from '../ui/CyberButton';

export class VictoryScene extends Phaser.Scene {
  private finalScore?: ScoreBreakdown;
  private backdrop?: ObservatoryBackdrop;
  private eclipse?: EclipseDome;
  private animTime = 0;

  constructor() {
    super({ key: 'VictoryScene' });
  }

  init(data?: { score?: ScoreBreakdown }): void {
    this.finalScore = data?.score;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);
    this.backdrop = new ObservatoryBackdrop(this);
    this.eclipse = new EclipseDome(this, GAME_WIDTH / 2, 138, 54);

    const g = this.add.graphics().setDepth(18);
    g.fillStyle(0x0b172c, 0.94);
    g.fillRoundedRect(GAME_WIDTH / 2 - 340, 236, 680, 410, 14);
    g.lineStyle(2, COLORS.amberBright, 0.9);
    g.strokeRoundedRect(GAME_WIDTH / 2 - 340, 236, 680, 410, 14);

    this.add
      .text(GAME_WIDTH / 2, 276, 'ECLIPSE SURVIVED // CAMPAIGN VICTORY', {
        fontFamily: FONT_FAMILY,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.add
      .text(
        GAME_WIDTH / 2,
        314,
        'Both Aethelgard Observatory drives remained online through 100% solar totality!',
        {
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          color: '#67e8f9'
        }
      )
      .setOrigin(0.5)
      .setDepth(20);

    const save = saveManager.getData();
    let campaignTotal = 0;

    LEVELS.forEach((lvl, i) => {
      const rec = save.levels[lvl.id];
      const best = rec?.bestScore ?? 0;
      campaignTotal += best;
      const y = 356 + i * 32;

      this.add
        .text(360, y, `Level ${lvl.id}: ${lvl.name}`, {
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          color: '#e2f1ff'
        })
        .setDepth(20);

      this.add
        .text(920, y, `${best}  [${rec?.bestGrade ?? '-'}]`, {
          fontFamily: MONO_FONT,
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#34d399'
        })
        .setOrigin(1, 0)
        .setDepth(20);
    });

    const finalLine = this.finalScore
      ? `LEVEL 5 SCORE: ${this.finalScore.total} [${this.finalScore.grade}]   |   CAMPAIGN TOTAL: ${campaignTotal}`
      : `CAMPAIGN TOTAL SCORE: ${campaignTotal}`;

    this.add
      .text(GAME_WIDTH / 2, 536, finalLine, {
        fontFamily: MONO_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24'
      })
      .setOrigin(0.5)
      .setDepth(20);

    new CyberButton(this, GAME_WIDTH / 2 - 140, 598, {
      width: 220,
      height: 46,
      label: 'LEVEL SELECT',
      accent: COLORS.emerald,
      onClick: () => this.scene.start('LevelSelectScene')
    }).setDepth(22);

    new CyberButton(this, GAME_WIDTH / 2 + 140, 598, {
      width: 220,
      height: 46,
      label: 'MAIN MENU',
      accent: COLORS.cyan,
      onClick: () => this.scene.start('MainMenuScene')
    }).setDepth(22);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.backdrop?.destroy();
      this.eclipse?.destroy();
    });
  }

  update(_time: number, delta: number): void {
    this.animTime += delta / 1000;
    this.backdrop?.update(this.animTime);
    this.eclipse?.update(this.animTime, 100, false);
  }
}
