# Technical Documentation – Eclipse Potentiometer

## 1. Architecture Overview
Eclipse Potentiometer separates **deterministic simulation logic** (`src/systems/`, `src/levels/`) from **Phaser 3 rendering and input** (`src/scenes/`, `src/components/`, `src/effects/`, `src/ui/`). This guarantees:
1. Frame-rate-independent physics & electrical simulation.
2. Full unit-testability of every electrical, thermal, voltage, scoring, and save rule under Vitest (Node) without requiring a DOM/WebGL context.
3. Clean reactive HUD synchronization via typed snapshots and an explicit `EventBus`.

## 2. Directory Structure
```text
Eclipse-Potentiometer/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.ts                      # Vite entry & Phaser bootstrap
│   ├── config/
│   │   └── gameConfig.ts            # Phaser scale, palette, typography constants
│   ├── types/
│   │   ├── game.ts                  # Shared state, settings, save, HUD snapshot types
│   │   └── network.ts               # Node, conduit, motor, emergency, level config types
│   ├── utils/
│   │   ├── EventBus.ts              # Typed pub/sub event bus for UI & audio hooks
│   │   └── TextureGenerator.ts      # Procedural high-DPI canvas textures for Phaser
│   ├── systems/
│   │   ├── GameStateManager.ts      # Orchestrates simulation tick & level lifecycle
│   │   ├── SimulationClock.ts       # Fixed-step / clamped delta accumulator
│   │   ├── ElectricalNetwork.ts     # Graph topology, BFS reachability, path conductance
│   │   ├── NodeController.ts        # Node actions (toggle, repair, reset/vent)
│   │   ├── ConnectionManager.ts     # Conduit actions (connect/disconnect, repair)
│   │   ├── VoltageSimulator.ts      # Potentiometer setpoint, drift waves, line drops
│   │   ├── MotorSimulator.ts        # Dual motor RPM, torque, thermal, stall mechanics
│   │   ├── PowerDistributor.ts      # Split slider & load allocation calculations
│   │   ├── EnergyManager.ts         # Capacitor bank, regen, leak, action spending
│   │   ├── SurvivalTimer.ts         # Countdown, eclipse totality curve, overtime lock
│   │   ├── EmergencyDirector.ts     # Scheduled & adaptive electrical emergencies
│   │   ├── FailureRecoverySystem.ts # Meltdown timers, blackout checks, surge recovery
│   │   ├── ScoringSystem.ts         # Multi-factor scoring & S/A/B/C grading
│   │   └── SaveManager.ts           # Versioned localStorage persistence
│   ├── levels/
│   │   ├── networkLayouts.ts        # Reusable node/conduit layout blueprints
│   │   ├── level1.ts .. level5.ts   # Distinct level definitions & scripts
│   │   └── levelRegistry.ts         # Ordered campaign catalog
│   ├── components/
│   │   ├── ObservatoryBackdrop.ts   # Starfield, window frame, atmospheric glow
│   │   ├── EclipseDome.ts           # Live solar eclipse disc, corona, totality flare
│   │   ├── ControlConsoleFrame.ts   # Futuristic metallic hardware bezel
│   │   ├── ElectricalNodeSprite.ts  # Interactive glowing schematic node
│   │   ├── CircuitLinkSprite.ts     # Animated current-flow conduit
│   │   ├── PotentiometerDial.ts     # Interactive rotary dial & trim controls
│   │   ├── MotorUnitDisplay.ts      # Spinning rotor, RPM/heat/stability gauges
│   │   ├── PowerBalanceSlider.ts    # Interactive Motor A / B split fader
│   │   └── BatteryGauge.ts          # Segmented capacitor charge meter
│   ├── effects/
│   │   ├── SparkEmitter.ts          # Electrical arcs & overload spark bursts
│   │   ├── LightingOverlay.ts       # Dynamic totality dimming & warning strobes
│   │   └── EffectsManager.ts        # Coordinates camera shake, flashes, particles
│   ├── audio/
│   │   └── SoundEngine.ts           # Procedural Web Audio API music & SFX synthesizer
│   ├── ui/
│   │   ├── CyberButton.ts           # Styled futuristic interactive button
│   │   ├── GameplayHUD.ts           # Top telemetry bar & oscilloscope
│   │   ├── AlertBanner.ts           # Priority emergency banner
│   │   └── ObjectiveTracker.ts      # Level objective checklist pill
│   └── scenes/
│       ├── BootScene.ts
│       ├── PreloadScene.ts
│       ├── MainMenuScene.ts
│       ├── LevelSelectScene.ts
│       ├── TutorialScene.ts
│       ├── PlayScene.ts
│       ├── PauseScene.ts
│       ├── SettingsScene.ts
│       ├── LevelCompleteScene.ts
│       ├── GameOverScene.ts
│       └── VictoryScene.ts
├── tests/
│   ├── simulation.test.ts
│   ├── levels.test.ts
│   └── save.test.ts
└── docs/
    ├── PHASE_01_AUDIT.md
    ├── REQUIREMENTS.md
    ├── GAME_DESIGN_DOCUMENT.md
    ├── TECHNICAL_DOCUMENTATION.md
    ├── DEVELOPMENT_PHASES.md
    ├── DEVELOPMENT_PROGRESS.md
    └── TESTING_REPORT.md
```

## 3. Scene Lifecycle & Data Flow
1. `BootScene` -> `PreloadScene` (generates procedural textures, loads `SaveManager` state) -> `MainMenuScene`.
2. `MainMenuScene` navigates to `LevelSelectScene`, `TutorialScene`, or `SettingsScene`.
3. `PlayScene` instantiates `GameStateManager(levelConfig)`, binds visual components, and runs `update(time, delta)` (`dt` clamped to `<= 0.05s`).
4. `GameStateManager` steps the sub-systems in deterministic order:
   `SurvivalTimer` -> `EmergencyDirector` -> `ElectricalNetwork` -> `VoltageSimulator` -> `PowerDistributor` -> `MotorSimulator` -> `EnergyManager` -> `FailureRecoverySystem`.
5. `PlayScene` listens to `EventBus` for discrete audio/VFX triggers (`emergency:started`, `node:overloaded`, `motor:stalled`, `action:repaired`, etc.) and updates `GameplayHUD` + component visuals every frame.
6. On win/loss, `SaveManager` persists high scores & unlocks, and `PlayScene` transitions smoothly to `LevelCompleteScene`, `VictoryScene`, or `GameOverScene`.
