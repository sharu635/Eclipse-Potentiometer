# Eclipse Potentiometer

**Eclipse Potentiometer** is a futuristic 2D survival-engineering game built with **Phaser 3**, **TypeScript**, and **Vite**. Step into the **Aethelgard Solar Observatory** during an unstable total solar eclipse and keep two mission-critical observatory drive motors operational while balancing bus voltage, managing electrical nodes and conduits, conserving capacitor energy, and surviving escalating coronal emergencies across five distinct levels.

## Key Features
- **Interactive Electrical Network:** Route power from the Solar Bus through relays, cross-bridges, and auxiliary bypass nodes to Motor A (Azimuth Drive) and Motor B (Cryo Dome Pump). Click nodes and conduits to toggle breakers, vent thermal overloads, and repair arc damage.
- **Potentiometer & Voltage Control:** Adjust target bus voltage (`120V–280V`) via interactive rotary dial, mouse wheel, step buttons, or `[Q]` / `[E]` keys to counter eclipse drift waves and solar surges.
- **Dual Motor & Power Distribution:** Monitor live RPM, kW demand, stability, and thermal load on both motors while dynamically shifting power split (`[A]` / `[D]` or slider) and restarting stalled drives.
- **Capacitor Energy & Surge System:** Manage finite capacitor charge, minimize leakage from damaged lines, and trigger **Capacitor Surge (`[F]`)** during multi-fault emergencies.
- **5 Progressive Campaign Levels:**
  1. **Initial Power** (`60s`) – Network routing, basic voltage calibration, dual motor introduction.
  2. **Voltage Instability** (`75s`) – Continuous coronal drift waves, surges, and motor load spikes.
  3. **Circuit Overload** (`90s`) – Relay thermal overloads, severed conduits, and bridge/aux rerouting.
  4. **Energy Crisis** (`105s`) – Deep eclipse solar starvation, leakage penalties, and simultaneous faults.
  5. **Eclipse Emergency** (`120s`) – 100% totality climax combining all hazards with dual-motor finish lock.
- **Procedural Graphics & Web Audio:** Dynamic solar eclipse corona & totality progression, animated current-flow conduits, particle sparks, oscilloscope telemetry, and procedural Web Audio synthesizer music & SFX with independent Music/SFX settings.
- **Save/Load & Progression:** Persistent `localStorage` campaign unlocks, best scores, `S/A/B/C` grades, and accessibility settings.

## Technology Stack
- **Engine:** Phaser 3 (`^3.88.2`)
- **Language:** TypeScript (`^5.7.3`)
- **Bundler:** Vite (`^6.1.0`)
- **Testing:** Vitest (`^3.0.5`)

## Installation & Running Locally
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run automated tests
npm test

# Type-check and build for production
npm run build
```

## Controls
- **Click Conduit:** Connect / Disconnect (`2E`) or Repair damaged line (`8E`)
- **Click Node:** Toggle relay/bridge (`2E`), Vent overload (`6E`), or Repair damage (`8E`)
- **Rotary Dial / Mouse Wheel / `Q` & `E`:** Adjust potentiometer voltage (`120V–280V`)
- **Split Slider / `A` & `D`:** Shift power allocation between Motor A and Motor B
- **`F` Key / Surge Button:** Activate Capacitor Surge (`+28kW`, `+14V` for `5s`, costs `18E`)
- **`ESC`:** Pause / Resume simulation

## Documentation
- [Game Design Document](docs/GAME_DESIGN_DOCUMENT.md)
- [Requirements Specification](docs/REQUIREMENTS.md)
- [Technical Documentation](docs/TECHNICAL_DOCUMENTATION.md)
- [Development Phases](docs/DEVELOPMENT_PHASES.md)
- [Development Progress](docs/DEVELOPMENT_PROGRESS.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Changelog](CHANGELOG.md)

## Repository
- **GitHub:** https://github.com/sharu635/Eclipse-Potentiometer
