import { ACTION_COSTS } from '../config/gameConfig';
import { eventBus } from '../utils/EventBus';
import type { ElectricalNetwork } from './ElectricalNetwork';
import type { EnergyManager } from './EnergyManager';

export type NodeActionResult = 'toggled' | 'repaired' | 'reset' | 'blocked_source' | 'no_energy' | 'not_found';

export class NodeController {
  constructor(
    private readonly network: ElectricalNetwork,
    private readonly energy: EnergyManager
  ) {}

  /**
   * Smart primary click on a node:
   * - overloaded -> Vent & Reset (6 energy)
   * - damaged -> Repair (8 energy)
   * - active/inactive -> Toggle standby/active (2 energy)
   */
  handlePrimaryAction(nodeId: string): NodeActionResult {
    const node = this.network.getNode(nodeId);
    if (!node) return 'not_found';
    if (node.kind === 'source') return 'blocked_source';

    if (node.state === 'overloaded') {
      if (!this.energy.spend(ACTION_COSTS.resetOverload)) {
        eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.resetOverload });
        return 'no_energy';
      }
      node.state = 'active';
      node.heat = 25;
      this.network.evaluate();
      eventBus.emit('action:resetOverload', { id: nodeId });
      return 'reset';
    }

    if (node.state === 'damaged') {
      if (!this.energy.spend(ACTION_COSTS.repairElement)) {
        eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.repairElement });
        return 'no_energy';
      }
      node.state = 'active';
      node.heat = 15;
      this.network.evaluate();
      eventBus.emit('action:repair', { kind: 'node', id: nodeId });
      return 'repaired';
    }

    if (!this.energy.spend(ACTION_COSTS.toggleNode)) {
      eventBus.emit('action:insufficientEnergy', { needed: ACTION_COSTS.toggleNode });
      return 'no_energy';
    }
    node.state = node.state === 'active' ? 'inactive' : 'active';
    this.network.evaluate();
    eventBus.emit('action:switch', { kind: 'node', id: nodeId });
    return 'toggled';
  }
}
