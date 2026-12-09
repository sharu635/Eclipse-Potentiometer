import { ACTION_COSTS } from '../config/gameConfig';
import { eventBus } from '../utils/EventBus';

export class EnergyManager {
  private energy: number;
  private readonly maxEnergy: number;
  private readonly baseRegenPerSec: number;
  private netRate = 0;
  private surgeTimer = 0;

  constructor(initialEnergy: number, maxEnergy: number, baseRegenPerSec: number) {
    this.energy = initialEnergy;
    this.maxEnergy = maxEnergy;
    this.baseRegenPerSec = baseRegenPerSec;
  }

  getEnergy(): number {
    return this.energy;
  }

  getMaxEnergy(): number {
    return this.maxEnergy;
  }

  getNetRate(): number {
    return this.netRate;
  }

  getSurgeTimer(): number {
    return this.surgeTimer;
  }

  canAfford(cost: number): boolean {
    return this.energy >= cost;
  }

  spend(cost: number): boolean {
    if (this.energy < cost) return false;
    this.energy = Math.max(0, this.energy - cost);
    return true;
  }

  activateSurge(): boolean {
    if (this.surgeTimer > 0) return false;
    if (!this.spend(ACTION_COSTS.capacitorSurge)) {
      eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.capacitorSurge });
      return false;
    }
    this.surgeTimer = 5.0;
    eventBus.emit('action:surge', {});
    return true;
  }

  tick(
    dt: number,
    eclipseTotalityPct: number,
    damagedEnergizedNodes: number,
    activeAuxiliaryNodes: number,
    emergencyDrainPerSec: number
  ): void {
    if (this.surgeTimer > 0) {
      this.surgeTimer = Math.max(0, this.surgeTimer - dt);
    }

    // Higher eclipse totality modestly lowers coronal solar trickle
    const eclipsePenalty = 1 - (eclipseTotalityPct / 100) * 0.35;
    const regen = this.baseRegenPerSec * eclipsePenalty;
    const leak = damagedEnergizedNodes * 0.8 + activeAuxiliaryNodes * 0.35 + emergencyDrainPerSec;

    this.netRate = regen - leak;
    this.energy = Math.max(0, Math.min(this.maxEnergy, this.energy + this.netRate * dt));
  }
}
