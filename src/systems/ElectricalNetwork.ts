import type {
  ConduitConfig,
  ConduitRuntime,
  ElectricalNodeConfig,
  ElectricalNodeRuntime,
  NodeState
} from '../types/network';
import { eventBus } from '../utils/EventBus';

export interface NetworkEvaluation {
  pathFactorA: number;
  pathFactorB: number;
  damagedEnergizedCount: number;
  overloadedCount: number;
  activeAuxiliaryCount: number;
  lineDropV: number;
}

export class ElectricalNetwork {
  private nodes = new Map<string, ElectricalNodeRuntime>();
  private conduits = new Map<string, ConduitRuntime>();

  constructor(nodeConfigs: ElectricalNodeConfig[], conduitConfigs: ConduitConfig[]) {
    for (const cfg of nodeConfigs) {
      this.nodes.set(cfg.id, {
        ...cfg,
        state: cfg.initialState,
        energized: cfg.kind === 'source',
        heat: cfg.initialState === 'overloaded' ? 65 : 10,
        loadFactor: 0,
        cooldownTimer: 0
      });
    }

    for (const cfg of conduitConfigs) {
      this.conduits.set(cfg.id, {
        ...cfg,
        state: cfg.initialState,
        energized: false,
        currentFlow: 0
      });
    }

    this.evaluate();
  }

  getNode(id: string): ElectricalNodeRuntime | undefined {
    return this.nodes.get(id);
  }

  getConduit(id: string): ConduitRuntime | undefined {
    return this.conduits.get(id);
  }

  getNodes(): ElectricalNodeRuntime[] {
    return Array.from(this.nodes.values()).map((n) => ({ ...n }));
  }

  getConduits(): ConduitRuntime[] {
    return Array.from(this.conduits.values()).map((c) => ({ ...c }));
  }

  setNodeState(id: string, state: NodeState): boolean {
    const node = this.nodes.get(id);
    if (!node) return false;
    node.state = state;
    if (state === 'active') {
      node.heat = Math.min(node.heat, 35);
    }
    return true;
  }

  private nodeConductance(node: ElectricalNodeRuntime): number {
    switch (node.state) {
      case 'active':
        return 1.0;
      case 'damaged':
        return 0.55;
      case 'overloaded':
        return 0.35;
      case 'inactive':
        return 0.0;
    }
  }

  private conduitConductance(conduit: ConduitRuntime): number {
    switch (conduit.state) {
      case 'connected':
        return 1.0;
      case 'damaged':
        return 0.5;
      case 'disconnected':
        return 0.0;
    }
  }

  /**
   * Computes strongest path conductance from source nodes to Motor A & Motor B terminals
   * using widest-path (modified Dijkstra) propagation.
   */
  evaluate(): NetworkEvaluation {
    const bestStrength = new Map<string, number>();
    for (const node of this.nodes.values()) {
      node.energized = false;
      node.loadFactor = 0;
      bestStrength.set(node.id, 0);
    }
    for (const conduit of this.conduits.values()) {
      conduit.energized = false;
      conduit.currentFlow = 0;
    }

    const queue: string[] = [];
    for (const node of this.nodes.values()) {
      if (node.kind === 'source' && node.state !== 'inactive') {
        const s = this.nodeConductance(node);
        bestStrength.set(node.id, s);
        node.energized = s > 0;
        queue.push(node.id);
      }
    }

    // Relax edges up to |V| times (network is small: 6-9 nodes)
    const maxPasses = this.nodes.size + 1;
    for (let pass = 0; pass < maxPasses; pass++) {
      let changed = false;
      for (const conduit of this.conduits.values()) {
        const fromStrength = bestStrength.get(conduit.from) ?? 0;
        const toNode = this.nodes.get(conduit.to);
        if (!toNode || fromStrength <= 0) continue;

        const cCond = this.conduitConductance(conduit);
        const nCond = this.nodeConductance(toNode);
        const candidate = Math.min(fromStrength, cCond, nCond);

        if (candidate > (bestStrength.get(toNode.id) ?? 0)) {
          bestStrength.set(toNode.id, candidate);
          changed = true;
        }
      }
      if (!changed) break;
    }

    let pathFactorA = 0;
    let pathFactorB = 0;
    let damagedEnergizedCount = 0;
    let overloadedCount = 0;
    let activeAuxiliaryCount = 0;

    for (const node of this.nodes.values()) {
      const strength = bestStrength.get(node.id) ?? 0;
      node.energized = strength > 0;
      node.loadFactor = strength;

      if (node.kind === 'motor_terminal') {
        if (node.motorTarget === 'A') pathFactorA = Math.max(pathFactorA, strength);
        if (node.motorTarget === 'B') pathFactorB = Math.max(pathFactorB, strength);
      }
      if (node.energized && node.state === 'damaged') damagedEnergizedCount++;
      if (node.state === 'overloaded') overloadedCount++;
      if (node.energized && node.kind === 'bridge' && node.state === 'active') {
        activeAuxiliaryCount++;
      }
    }

    let damagedConduitCount = 0;
    for (const conduit of this.conduits.values()) {
      const fromStrength = bestStrength.get(conduit.from) ?? 0;
      const toNode = this.nodes.get(conduit.to);
      const toStrength = toNode ? (bestStrength.get(toNode.id) ?? 0) : 0;
      const flow = Math.min(fromStrength, this.conduitConductance(conduit), toStrength > 0 ? 1 : 0);
      conduit.energized = flow > 0;
      conduit.currentFlow = flow;
      if (conduit.energized && conduit.state === 'damaged') {
        damagedConduitCount++;
      }
    }

    const lineDropV = damagedEnergizedCount * 6 + damagedConduitCount * 5;

    return {
      pathFactorA,
      pathFactorB,
      damagedEnergizedCount,
      overloadedCount,
      activeAuxiliaryCount,
      lineDropV
    };
  }

  /**
   * Advances node thermal simulation; overheated active nodes trip to overloaded,
   * and neglected overloaded nodes trip to damaged and sever a connected conduit.
   */
  tickThermal(dt: number, overvoltageStress: number): void {
    for (const node of this.nodes.values()) {
      if (node.kind === 'source') continue;

      if (node.state === 'inactive') {
        node.heat = Math.max(0, node.heat - 18 * dt);
        continue;
      }

      if (node.state === 'overloaded') {
        const gain = node.energized ? 11.5 : 3.5;
        node.heat = Math.min(100, node.heat + gain * dt);
        if (node.heat >= 100) {
          node.state = 'damaged';
          node.heat = 55;
          eventBus.emit('node:damaged', { id: node.id });
          this.damageConnectedConduit(node.id);
        }
        continue;
      }

      if (node.state === 'damaged') {
        node.heat = Math.max(25, node.heat - 4 * dt);
        continue;
      }

      // Active healthy node
      if (node.energized && overvoltageStress > 0) {
        node.heat = Math.min(100, node.heat + overvoltageStress * 14 * dt);
        if (node.heat >= 92) {
          node.state = 'overloaded';
          eventBus.emit('node:overloaded', { id: node.id });
        }
      } else {
        node.heat = Math.max(8, node.heat - 7 * dt);
      }
    }
  }

  private damageConnectedConduit(nodeId: string): void {
    for (const conduit of this.conduits.values()) {
      if ((conduit.from === nodeId || conduit.to === nodeId) && conduit.state === 'connected') {
        conduit.state = 'damaged';
        eventBus.emit('conduit:damaged', { id: conduit.id });
        break;
      }
    }
  }
}
