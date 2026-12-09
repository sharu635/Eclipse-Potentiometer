import Phaser from 'phaser';

export class SparkEmitter {
  private emitter: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(scene: Phaser.Scene) {
    this.emitter = scene.add.particles(0, 0, 'spark_particle', {
      speed: { min: 45, max: 165 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.65, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 220, max: 460 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false
    });
    this.emitter.setDepth(45);
  }

  burst(x: number, y: number, count = 12): void {
    this.emitter.explode(count, x, y);
  }

  destroy(): void {
    this.emitter.destroy();
  }
}
