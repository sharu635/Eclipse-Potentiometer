export interface GameEvents {
  'action:switch': { kind: 'node' | 'conduit'; id: string };
  'action:repair': { kind: 'node' | 'conduit'; id: string };
  'action:resetOverload': { id: string };
  'action:restartMotor': { motorId: 'A' | 'B' };
  'action:surge': Record<string, never>;
  'action:insufficientEnergy': { needed: number };
  'voltage:adjusted': { setpointV: number };
  'split:adjusted': { splitA: number };
  'emergency:started': { id: string; title: string; severity: 'warning' | 'critical' };
  'emergency:resolved': { id: string };
  'node:overloaded': { id: string };
  'node:damaged': { id: string };
  'conduit:damaged': { id: string };
  'motor:stalled': { motorId: 'A' | 'B' };
  'motor:restarted': { motorId: 'A' | 'B' };
  'game:won': { levelId: number };
  'game:lost': { levelId: number; code: string };
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEvents, Set<Listener<unknown>>>();

  on<K extends keyof GameEvents>(event: K, fn: Listener<GameEvents[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(fn as Listener<unknown>);
    return () => {
      set.delete(fn as Listener<unknown>);
    };
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      (fn as Listener<GameEvents[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const eventBus = new TypedEventBus();
