import Phaser from 'phaser';
import { saveManager } from '../systems/SaveManager';
import { LightingOverlay } from './LightingOverlay';
import { SparkEmitter } from './SparkEmitter';

export class EffectsManager {
  readonly sparks: SparkEmitter;
  readonly lighting: LightingOverlay;

  constructor(private readonly scene: Phaser.Scene) {
    this.sparks = new SparkEmitter(scene);
    this.lighting = new LightingOverlay(scene);
  }

  burstAt(x: number, y: number, count = 12): void {
    this.sparks.burst(x, y, count);
  }

  shake(intensity = 0.005, duration = 160): void {
    if (!saveManager.getSettings().screenShake) return;
    this.scene.cameras.main.shake(duration, intensity);
  }

  update(dt: number, totalityPct: number, hasCritical: boolean): void {
    this.lighting.update(dt, totalityPct, hasCritical);
  }

  destroy(): void {
    this.sparks.destroy();
    this.lighting.destroy();
  }
}
