import { ACTION_COSTS } from '../config/gameConfig';
import { eventBus } from '../utils/EventBus';
import type { ElectricalNetwork } from './ElectricalNetwork';
import type { EnergyManager } from './EnergyManager';

export type ConduitActionResult = 'toggled' | 'repaired' | 'no_energy' | 'not_found';

export class ConnectionManager {
  constructor(
    private readonly network: ElectricalNetwork,
    private readonly energy: EnergyManager
  ) {}

  /**
   * Smart primary click on a conduit:
   * - damaged -> Repair & Connect (8 energy)
   * - connected/disconnected -> Toggle breaker (2 energy)
   */
  handlePrimaryAction(conduitId: string): ConduitActionResult {
    const conduit = this.network.getConduit(conduitId);
    if (!conduit) return 'not_found';

    if (conduit.state === 'damaged') {
      if (!this.energy.spend(ACTION_COSTS.repairElement)) {
        eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.repairElement });
        return 'no_energy';
      }
      conduit.state = 'connected';
      this.network.evaluate();
      eventBus.emit('action:repair', { kind: 'conduit', id: conduitId });
      return 'repaired';
    }

    if (!this.energy.spend(ACTION_COSTS.toggleConduit)) {
      eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.toggleConduit });
      return 'no_energy';
    }
    conduit.state = conduit.state === 'connected' ? 'disconnected' : 'connected';
    this.network.evaluate();
    eventBus.emit('action:switch', { kind: 'conduit', id: conduitId });
    return 'toggled';
  }
}
