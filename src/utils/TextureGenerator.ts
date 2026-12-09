import type Phaser from 'phaser';

export class TextureGenerator {
  static generateAll(scene: Phaser.Scene): void {
    this.createGlowParticle(scene);
    this.createSparkParticle(scene);
    this.createStarDot(scene);
    this.createRotorTexture(scene);
  }

  private static createGlowParticle(scene: Phaser.Scene): void {
    if (scene.textures.exists('glow_particle')) return;
    const canvas = scene.textures.createCanvas('glow_particle', 32, 32);
    if (!canvas) return;
    const ctx = canvas.getContext();
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(103, 232, 249, 0.85)');
    grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    canvas.refresh();
  }

  private static createSparkParticle(scene: Phaser.Scene): void {
    if (scene.textures.exists('spark_particle')) return;
    const canvas = scene.textures.createCanvas('spark_particle', 24, 24);
    if (!canvas) return;
    const ctx = canvas.getContext();
    const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
    grad.addColorStop(0, 'rgba(255, 255, 230, 1)');
    grad.addColorStop(0.4, 'rgba(251, 191, 36, 0.9)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 24, 24);
    canvas.refresh();
  }

  private static createStarDot(scene: Phaser.Scene): void {
    if (scene.textures.exists('star_dot')) return;
    const canvas = scene.textures.createCanvas('star_dot', 10, 10);
    if (!canvas) return;
    const ctx = canvas.getContext();
    const grad = ctx.createRadialGradient(5, 5, 0.5, 5, 5, 4.5);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 10, 10);
    canvas.refresh();
  }

  private static createRotorTexture(scene: Phaser.Scene): void {
    if (scene.textures.exists('motor_rotor')) return;
    const size = 96;
    const c = size / 2;
    const canvas = scene.textures.createCanvas('motor_rotor', size, size);
    if (!canvas) return;
    const ctx = canvas.getContext();

    // Outer metallic ring
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, 40, 0, Math.PI * 2);
    ctx.stroke();

    // 6 turbine blades
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#0284c7';
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.lineTo(35, -8);
      ctx.lineTo(35, 3);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Center hub
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(c, c, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.stroke();

    canvas.refresh();
  }
}
