import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { BatteryGauge } from '../components/BatteryGauge';
import { CircuitLinkSprite } from '../components/CircuitLinkSprite';
import { ControlConsoleFrame } from '../components/ControlConsoleFrame';
import { EclipseDome } from '../components/EclipseDome';
import { ElectricalNodeSprite } from '../components/ElectricalNodeSprite';
import { MotorUnitDisplay } from '../components/MotorUnitDisplay';
import { ObservatoryBackdrop } from '../components/ObservatoryBackdrop';
import { PotentiometerDial } from '../components/PotentiometerDial';
import { PowerBalanceSlider } from '../components/PowerBalanceSlider';
import { COLORS, FONT_FAMILY, MONO_FONT } from '../config/gameConfig';
import { EffectsManager } from '../effects/EffectsManager';
import { getLevelById } from '../levels/levelRegistry';
import { GameStateManager } from '../systems/GameStateManager';
import { saveManager } from '../systems/SaveManager';
import { SimulationClock } from '../systems/SimulationClock';
import type { LevelConfig, SimulationSnapshot } from '../types/network';
import { AlertBanner } from '../ui/AlertBanner';
import { GameplayHUD } from '../ui/GameplayHUD';
import { ObjectiveTracker } from '../ui/ObjectiveTracker';
import { eventBus } from '../utils/EventBus';

export class PlayScene extends Phaser.Scene {
  private levelId = 1;
  private level!: LevelConfig;
  private gsm!: GameStateManager;
  private clock!: SimulationClock;

  private backdrop!: ObservatoryBackdrop;
  private eclipse!: EclipseDome;
  private consoleFrame!: ControlConsoleFrame;
  private hud!: GameplayHUD;
  private alertBanner!: AlertBanner;
  private objectives!: ObjectiveTracker;
  private effects!: EffectsManager;

  private potentiometer!: PotentiometerDial;
  private powerSlider!: PowerBalanceSlider;
  private batteryGauge!: BatteryGauge;
  private motorADisplay!: MotorUnitDisplay;
  private motorBDisplay!: MotorUnitDisplay;

  private nodeSprites = new Map<string, ElectricalNodeSprite>();
  private conduitSprites = new Map<string, CircuitLinkSprite>();
  private scopeGfx!: Phaser.GameObjects.Graphics;
  private telemetryText!: Phaser.GameObjects.Text;

  private keys!: {
    q: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };
  private unsubscribers: Array<() => void> = [];
  private animTime = 0;
  private transitioning = false;

  constructor() {
    super({ key: 'PlayScene' });
  }

  init(data?: { levelId?: number }): void {
    this.levelId = data?.levelId ?? 1;
    this.transitioning = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDeep);
    this.level = getLevelById(this.levelId);
    saveManager.recordAttempt(this.level.id);

    this.gsm = new GameStateManager(this.level);
    this.clock = new SimulationClock(1 / 60, 0.05);

    this.backdrop = new ObservatoryBackdrop(this);
    this.eclipse = new EclipseDome(this, 640, 162, 44);
    this.consoleFrame = new ControlConsoleFrame(this);
    this.effects = new EffectsManager(this);

    this.hud = new GameplayHUD(this, this.level, () => this.openPause());
    this.alertBanner = new AlertBanner(this, this.level);
    this.objectives = new ObjectiveTracker(this);

    this.buildTelemetryCard();

    this.potentiometer = new PotentiometerDial(
      this,
      this.level,
      (v) => this.gsm.setVoltageSetpoint(v),
      (dv) => this.gsm.nudgeVoltage(dv)
    );
    this.powerSlider = new PowerBalanceSlider(this, (s) => this.gsm.setPowerSplit(s));
    this.batteryGauge = new BatteryGauge(this, () => this.gsm.triggerSurge());
    this.motorADisplay = new MotorUnitDisplay(this, 706, 'A', (id) => this.gsm.restartMotor(id));
    this.motorBDisplay = new MotorUnitDisplay(this, 988, 'B', (id) => this.gsm.restartMotor(id));

    this.buildNetworkVisuals();
    this.setupKeyboard();
    this.setupEventListeners();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
  }

  private buildTelemetryCard(): void {
    const g = this.add.graphics().setDepth(28);
    g.fillStyle(0x071022, 0.86);
    g.fillRoundedRect(990, 62, 274, 88, 8);
    g.lineStyle(1, COLORS.panelBorder, 0.9);
    g.strokeRoundedRect(990, 62, 274, 88, 8);

    this.add
      .text(1002, 74, 'GRID OSCILLOSCOPE & KEYS', {
        fontFamily: FONT_FAMILY,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#67e8f9',
        letterSpacing: 0.7
      })
      .setDepth(29);

    this.scopeGfx = this.add.graphics().setDepth(29);
    this.telemetryText = this.add
      .text(1002, 128, 'PATH A: 100%  |  PATH B: 100%', {
        fontFamily: MONO_FONT,
        fontSize: '10px',
        color: '#cbd5e1'
      })
      .setDepth(29);
  }

  private buildNetworkVisuals(): void {
    this.nodeSprites.clear();
    this.conduitSprites.clear();
    const snap = this.gsm.getSnapshot();
    const nodeById = new Map(snap.nodes.map((n) => [n.id, n]));

    for (const c of snap.conduits) {
      const from = nodeById.get(c.from);
      const to = nodeById.get(c.to);
      if (!from || !to) continue;
      const sprite = new CircuitLinkSprite(this, c, from, to, (cid) => {
        const res = this.gsm.clickConduit(cid);
        if (res === 'repaired') {
          const mid = sprite.getMidpoint();
          this.effects.burstAt(mid.x, mid.y, 14);
        }
      });
      this.conduitSprites.set(c.id, sprite);
    }

    for (const n of snap.nodes) {
      const sprite = new ElectricalNodeSprite(this, n, (nid) => {
        const res = this.gsm.clickNode(nid);
        if (res === 'repaired' || res === 'reset') {
          this.effects.burstAt(n.x, n.y, 14);
        }
      });
      this.nodeSprites.set(n.id, sprite);
    }
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    this.keys = {
      q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
    };

    this.keys.f.on('down', () => this.gsm.triggerSurge());
    this.keys.esc.on('down', () => this.openPause());
  }

  private setupEventListeners(): void {
    this.unsubscribers.push(
      eventBus.on('action:switch', () => soundEngine.playSwitch()),
      eventBus.on('action:repair', () => soundEngine.playRepair()),
      eventBus.on('action:resetOverload', () => soundEngine.playResetOverload()),
      eventBus.on('action:surge', () => {
        soundEngine.playSurge();
        this.effects.shake(0.004, 150);
        this.alertBanner.showToast('CAPACITOR SURGE ENGAGED (+28kW / +14V for 5s)', 2.4);
      }),
      eventBus.on('action:insufficientEnergy', ({ needed }) => {
        soundEngine.playError();
        this.alertBanner.showToast(`INSUFFICIENT CAPACITOR ENERGY (NEED ${needed}E)`, 1.8);
      }),
      eventBus.on('emergency:started', ({ severity }) => {
        soundEngine.playWarning(severity === 'critical');
        if (severity === 'critical') this.effects.shake(0.005, 180);
      }),
      eventBus.on('node:overloaded', ({ id }) => {
        const n = this.gsm.network.getNode(id);
        if (n) this.effects.burstAt(n.x, n.y, 16);
      }),
      eventBus.on('node:damaged', ({ id }) => {
        const n = this.gsm.network.getNode(id);
        if (n) this.effects.burstAt(n.x, n.y, 20);
        this.effects.shake(0.006, 200);
      }),
      eventBus.on('conduit:damaged', ({ id }) => {
        const c = this.conduitSprites.get(id);
        if (c) {
          const mid = c.getMidpoint();
          this.effects.burstAt(mid.x, mid.y, 18);
        }
      }),
      eventBus.on('motor:stalled', () => {
        soundEngine.playWarning(true);
        this.effects.shake(0.008, 250);
      }),
      eventBus.on('motor:restarted', () => {
        soundEngine.playMotorRestart();
      })
    );
  }

  private openPause(): void {
    if (this.transitioning) return;
    this.scene.pause();
    this.scene.launch('PauseScene', { levelId: this.level.id });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.animTime += dt;

    // Continuous keyboard controls
    if (this.keys) {
      if (this.keys.q.isDown) this.gsm.nudgeVoltage(-34 * dt);
      if (this.keys.e.isDown) this.gsm.nudgeVoltage(34 * dt);
      if (this.keys.a.isDown) this.gsm.nudgePowerSplit(0.45 * dt);
      if (this.keys.d.isDown) this.gsm.nudgePowerSplit(-0.45 * dt);
    }

    this.clock.step(delta, (stepDt) => {
      this.gsm.tick(stepDt);
    });

    const snap = this.gsm.getSnapshot();
    this.renderSnapshot(snap, dt);

    if (!this.transitioning && snap.outcome !== 'playing') {
      this.transitioning = true;
      if (snap.outcome === 'won') {
        soundEngine.playVictory();
        saveManager.recordVictory(this.level.id, snap.scorePreview.total, snap.scorePreview.grade);
        this.time.delayedCall(650, () => {
          if (this.level.id >= 5) {
            this.scene.start('VictoryScene', { score: snap.scorePreview });
          } else {
            this.scene.start('LevelCompleteScene', {
              level: this.level,
              score: snap.scorePreview
            });
          }
        });
      } else {
        soundEngine.playGameOver();
        this.time.delayedCall(650, () => {
          this.scene.start('GameOverScene', {
            level: this.level,
            reason: snap.failureReason,
            elapsedSec: snap.elapsedSec
          });
        });
      }
    }
  }

  private renderSnapshot(snap: SimulationSnapshot, dt: number): void {
    this.backdrop.update(this.animTime);
    this.eclipse.update(this.animTime, snap.eclipseTotalityPct, true);

    const hasCritical =
      snap.meltdownCountdownSec !== null ||
      snap.blackoutCountdownSec !== null ||
      snap.activeEmergencies.some((e) => e.severity === 'critical');
    this.effects.update(dt, snap.eclipseTotalityPct, hasCritical);

    this.hud.update(snap);
    this.alertBanner.update(snap, dt);
    this.objectives.update(snap);
    this.potentiometer.update(snap);
    this.powerSlider.update(snap);
    this.batteryGauge.update(snap);

    this.motorADisplay.update(
      snap.motorA,
      dt,
      snap.energy >= 10,
      snap.pathFactorA > 0.1
    );
    this.motorBDisplay.update(
      snap.motorB,
      dt,
      snap.energy >= 10,
      snap.pathFactorB > 0.1
    );

    for (const n of snap.nodes) {
      this.nodeSprites.get(n.id)?.updateState(n, dt);
    }
    for (const c of snap.conduits) {
      this.conduitSprites.get(c.id)?.updateState(c, dt);
    }

    this.drawOscilloscope(snap);
  }

  private drawOscilloscope(snap: SimulationSnapshot): void {
    const g = this.scopeGfx;
    g.clear();
    const ox = 1002;
    const oy = 104;
    const ow = 250;
    const amp = Math.min(16, 4 + Math.abs(snap.driftV) * 0.45);
    const col =
      snap.voltageBand === 'optimal'
        ? COLORS.emerald
        : snap.voltageBand === 'safe'
          ? COLORS.cyan
          : COLORS.crimsonBright;

    g.lineStyle(1, 0x1e3a5f, 0.7);
    g.lineBetween(ox, oy, ox + ow, oy);

    g.lineStyle(2, col, 0.95);
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const px = ox + (i / 40) * ow;
      const py = oy + Math.sin(this.animTime * 7 + i * 0.45) * amp;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();

    this.telemetryText.setText(
      `PATH A:${Math.round(snap.pathFactorA * 100)}% B:${Math.round(snap.pathFactorB * 100)}%  |  EMER:${snap.emergenciesResolved}`
    );
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
    this.backdrop?.destroy();
    this.eclipse?.destroy();
    this.consoleFrame?.destroy();
    this.hud?.destroy();
    this.alertBanner?.destroy();
    this.objectives?.destroy();
    this.effects?.destroy();
    this.potentiometer?.destroy();
    this.powerSlider?.destroy();
    this.batteryGauge?.destroy();
    this.motorADisplay?.destroy();
    this.motorBDisplay?.destroy();
    for (const c of this.conduitSprites.values()) c.destroy();
    this.conduitSprites.clear();
    this.nodeSprites.clear();
  }
}
