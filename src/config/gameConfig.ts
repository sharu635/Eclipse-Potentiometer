export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const COLORS = {
  bgDeep: 0x040711,
  bgNavy: 0x0a1326,
  panelDark: 0x0c172b,
  panelBorder: 0x1e3a5f,
  cyan: 0x22d3ee,
  cyanGlow: 0x67e8f9,
  teal: 0x14b8a6,
  amber: 0xf59e0b,
  amberBright: 0xfbbf24,
  coronaOrange: 0xff6b2b,
  crimson: 0xef4444,
  crimsonBright: 0xf87171,
  emerald: 0x10b981,
  slate: 0x475569,
  slateLight: 0x94a3b8,
  white: 0xf8fafc
} as const;

export const CSS_COLORS = {
  cyan: '#22d3ee',
  cyanBright: '#67e8f9',
  amber: '#fbbf24',
  orange: '#fb923c',
  crimson: '#f87171',
  emerald: '#34d399',
  textPrimary: '#e2f1ff',
  textMuted: '#94a3b8',
  panelBg: '#0b1528'
} as const;

export const ACTION_COSTS = {
  toggleNode: 2,
  toggleConduit: 2,
  resetOverload: 6,
  repairElement: 8,
  restartMotor: 10,
  capacitorSurge: 18
} as const;

export const FONT_FAMILY = "'Segoe UI', 'Orbitron', system-ui, sans-serif";
export const MONO_FONT = "'Cascadia Mono', 'Consolas', monospace";
