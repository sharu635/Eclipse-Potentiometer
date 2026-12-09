import type { ConduitConfig, ElectricalNodeConfig } from '../types/network';

export interface NetworkBlueprint {
  nodes: ElectricalNodeConfig[];
  conduits: ConduitConfig[];
}

/**
 * Standard 7-node schematic (Levels 1-2): Main Bus, two rails, central bridge, dual motor terminals.
 */
export function createStandardBlueprint(opts?: {
  bridgeActive?: boolean;
  conduitA1Disconnected?: boolean;
  conduitB1Disconnected?: boolean;
}): NetworkBlueprint {
  const bridgeState = opts?.bridgeActive ? 'active' : 'inactive';
  return {
    nodes: [
      { id: 'BUS_MAIN', label: 'SOLAR BUS', kind: 'source', x: 185, y: 355, initialState: 'active', essential: true },
      { id: 'RLY_A1', label: 'RELAY A1', kind: 'relay', x: 420, y: 280, initialState: 'active' },
      { id: 'RLY_A2', label: 'RELAY A2', kind: 'relay', x: 745, y: 280, initialState: 'active' },
      { id: 'RLY_B1', label: 'RELAY B1', kind: 'relay', x: 420, y: 430, initialState: 'active' },
      { id: 'RLY_B2', label: 'RELAY B2', kind: 'relay', x: 745, y: 430, initialState: 'active' },
      { id: 'BRG_CORE', label: 'CROSS BRIDGE', kind: 'bridge', x: 582, y: 355, initialState: bridgeState },
      { id: 'MOTOR_A_TERM', label: 'TERM A', kind: 'motor_terminal', x: 1055, y: 280, initialState: 'active', motorTarget: 'A', essential: true },
      { id: 'MOTOR_B_TERM', label: 'TERM B', kind: 'motor_terminal', x: 1055, y: 430, initialState: 'active', motorTarget: 'B', essential: true }
    ],
    conduits: [
      { id: 'C_BUS_A1', from: 'BUS_MAIN', to: 'RLY_A1', initialState: opts?.conduitA1Disconnected ? 'disconnected' : 'connected' },
      { id: 'C_A1_A2', from: 'RLY_A1', to: 'RLY_A2', initialState: 'connected' },
      { id: 'C_A2_MA', from: 'RLY_A2', to: 'MOTOR_A_TERM', initialState: 'connected' },
      { id: 'C_BUS_B1', from: 'BUS_MAIN', to: 'RLY_B1', initialState: opts?.conduitB1Disconnected ? 'disconnected' : 'connected' },
      { id: 'C_B1_B2', from: 'RLY_B1', to: 'RLY_B2', initialState: 'connected' },
      { id: 'C_B2_MB', from: 'RLY_B2', to: 'MOTOR_B_TERM', initialState: 'connected' },
      // Cross-bridge redundant paths
      { id: 'C_A1_BRG', from: 'RLY_A1', to: 'BRG_CORE', initialState: 'connected' },
      { id: 'C_B1_BRG', from: 'RLY_B1', to: 'BRG_CORE', initialState: 'connected' },
      { id: 'C_BRG_A2', from: 'BRG_CORE', to: 'RLY_A2', initialState: 'connected' },
      { id: 'C_BRG_B2', from: 'BRG_CORE', to: 'RLY_B2', initialState: 'connected' }
    ]
  };
}

/**
 * Extended 9-node redundant schematic (Levels 3-5) with Auxiliary Capacitor Bypass.
 */
export function createAdvancedBlueprint(opts?: {
  startDamagedConduit?: string;
  startOverloadedNode?: string;
}): NetworkBlueprint {
  const base = createStandardBlueprint({ bridgeActive: false });
  const auxNode: ElectricalNodeConfig = {
    id: 'AUX_CAP',
    label: 'AUX BYPASS',
    kind: 'bridge',
    x: 900,
    y: 355,
    initialState: 'inactive'
  };

  const nodes = base.nodes.map((n) =>
    n.id === opts?.startOverloadedNode ? { ...n, initialState: 'overloaded' as const } : n
  );
  nodes.push(auxNode);

  const conduits = [
    ...base.conduits.map((c) =>
      c.id === opts?.startDamagedConduit ? { ...c, initialState: 'damaged' as const } : c
    ),
    { id: 'C_A2_AUX', from: 'RLY_A2', to: 'AUX_CAP', initialState: 'connected' as const },
    { id: 'C_B2_AUX', from: 'RLY_B2', to: 'AUX_CAP', initialState: 'connected' as const },
    { id: 'C_AUX_MA', from: 'AUX_CAP', to: 'MOTOR_A_TERM', initialState: 'connected' as const },
    { id: 'C_AUX_MB', from: 'AUX_CAP', to: 'MOTOR_B_TERM', initialState: 'connected' as const }
  ];

  return { nodes, conduits };
}
