# Eclipse Potentiometer – Game Requirements & Concept Specification

## 1. High-Level Concept
**Eclipse Potentiometer** is a futuristic 2D survival-engineering game set inside the **Aethelgard Solar Observatory** during a destabilizing total solar eclipse. As the Chief Electrical Engineer, the player must stabilize a failing power network feeding two mission-critical observatory motors—**Motor A (Azimuth Tracking Drive)** and **Motor B (Dome & Cryo-Coolant Pump)**—while managing voltage drift, node overloads, severed conduits, and dwindling capacitor energy.

## 2. Core Functional Requirements
1. **Interactive Electrical Network**
   - Multi-node directed power bus (Source Bus -> Primary/Bridge/Auxiliary Nodes -> Motor A & Motor B).
   - Node states: `active`, `inactive`, `damaged`, `overloaded`.
   - Conduit states: `connected`, `disconnected`, `damaged`, `overloaded`.
   - Real-time animated energy flow packets reflecting live current and path reachability.
2. **Voltage & Potentiometer Control**
   - Interactive rotary potentiometer (`120V – 280V`) with drag, wheel, step buttons, and keyboard (`Q`/`E`) control.
   - Eclipse-induced voltage drift and surge/sag events.
   - Safe operating window per level (nominal `195V – 235V`), plus undervoltage (`<180V`) and overvoltage (`>245V`) warnings.
3. **Dual Motor System**
   - Independent monitoring for **Motor A** and **Motor B**: Power (`kW`), RPM, Stability (`%`), Thermal Load (`%`), and Operational State (`NOMINAL`, `UNDERVOLT`, `OVERLOAD`, `CRITICAL`, `STALLED`).
   - Interactive Power Distribution Slider (`20/80` to `80/20`) balancing feed priority between motors.
   - Motor stall and active restart recovery mechanics.
4. **Capacitor Energy Management**
   - Finite energy pool (`0 – 100%` / level-scaled max capacity).
   - Action energy costs for toggling nodes/conduits, repairing damage, venting overloads, restarting stalled motors, and triggering emergency capacitor boost.
   - Coronal collector regeneration modulated by eclipse totality and active node efficiency.
5. **Five Distinct Playable Levels**
   - Level 1: Initial Power
   - Level 2: Voltage Instability
   - Level 3: Circuit Overload
   - Level 4: Energy Crisis
   - Level 5: Eclipse Emergency
6. **UI/UX, Audio, & Persistence**
   - Main Menu, Level Select, Interactive Tutorial, Gameplay HUD, Pause Overlay, Settings Screen, Level Complete, Game Over, and Campaign Victory screens.
   - Procedural Web Audio soundtrack & reactive SFX with independent Music/SFX volume and mute controls.
   - `localStorage` save/load for level unlocks, best scores, grades, and user settings.

## 3. Non-Functional Requirements
- Responsive desktop browser canvas (`1280x720` base aspect ratio with `Phaser.Scale.FIT` centering).
- Deterministic simulation tick decoupled from frame rate (`dt` clamped to prevent tab-switch spikes).
- Zero broken asset paths and zero unhandled runtime exceptions.
- Comprehensive automated unit tests for simulation physics, level configs, scoring, and save persistence.
