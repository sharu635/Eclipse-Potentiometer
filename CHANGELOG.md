# Changelog – Eclipse Potentiometer

## [1.0.0] - 2026-12-09
### Added
- Complete Phaser 3 + TypeScript + Vite survival game set inside the Aethelgard Solar Observatory.
- Interactive electrical network with active, inactive, damaged, and overloaded nodes plus animated current-flow conduits.
- Rotary potentiometer dial (`120V–280V`), eclipse voltage drift simulation, safe/optimal band meters, and live oscilloscope.
- Dual independent motors (Azimuth Drive Motor A & Cryo Dome Pump Motor B) with RPM, power, stability, thermal load, stall, and restart mechanics.
- Interactive power distribution slider, capacitor energy bank, and Capacitor Surge (`[F]`) emergency boost.
- Five distinct campaign levels (`Initial Power`, `Voltage Instability`, `Circuit Overload`, `Energy Crisis`, `Eclipse Emergency`).
- Procedural Web Audio soundtrack and reactive SFX with independent Music/SFX/Mute controls.
- Full UI suite: Main Menu, Level Select, Instructions/Briefing, Gameplay HUD, Pause Overlay, Settings, Level Complete, Game Over, and Campaign Victory screens.
- Versioned `localStorage` save/load progression and `S/A/B/C` grading.
- 18 automated Vitest unit & integration tests verifying electrical routing, all 5 levels, failure modes, scoring, and persistence.

### Fixed
- Synced `GameStateManager` path factors immediately on `clickNode` and `clickConduit` actions.
- Adjusted `AlertBanner` and `EclipseDome` spacing to prevent top HUD overlap.
