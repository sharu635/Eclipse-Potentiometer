# Eclipse Potentiometer – Game Design Document (GDD)

## 1. Premise & Setting
During the **Centennial Solar Eclipse**, coronal magnetic interference destabilizes the Aethelgard Observatory's electrical grid. Two critical systems—**Motor A (Azimuth Array Drive)** and **Motor B (Dome & Cryo-Coolant Pump)**—must remain powered and thermally stable until the eclipse telemetry window concludes.

---

## 2. Mathematical Simulation Rules & Numerical Limits

### 2.1 Potentiometer & Voltage Model
- **Potentiometer Setpoint ($V_{\text{set}}$):** `[120, 280]` Volts (default `210V`).
- **Eclipse Drift ($V_{\text{drift}}(t)$):**
  $$V_{\text{drift}}(t) = A_{\text{wave}} \sin(\omega t) + V_{\text{surge}}(t)$$
  where $A_{\text{wave}}$ is level-specific drift amplitude (`0V` to `26V`) and $V_{\text{surge}}(t)$ is the active emergency transient offset.
- **Line Drop ($\Delta V_{\text{loss}}$):** Damaged nodes or conduits on the active path introduce `6V` drop per damaged element; overloaded nodes introduce `±10V` instability jitter.
- **Effective Grid Voltage ($V_{\text{eff}}$):**
  $$V_{\text{eff}} = \text{clamp}(V_{\text{set}} + V_{\text{drift}}(t) - \Delta V_{\text{loss}} + V_{\text{boost}}, 80, 320)$$
- **Operating Bands (Nominal Reference, scaled slightly by level):**
  - **Optimal Band:** `[200V, 230V]` (`+1.0x` stability regen, zero thermal penalty).
  - **Safe Band:** `[185V, 245V]` (operational; mild thermal creep near edges).
  - **Undervoltage Hazard:** `< 185V` (motors lose torque/RPM and drain stability).
  - **Overvoltage Hazard:** `> 245V` (motors and active nodes rapidly gain heat and risk `OVERLOAD`).

### 2.2 Electrical Network & Conductance
- The network is a directed acyclic feed graph from `BUS_MAIN` (`Source`) through intermediate relay/splitter/bridge nodes to `MOTOR_A_TERM` and `MOTOR_B_TERM`.
- **Node States:**
  - `active`: `1.0` conductance, normal thermal dissipation (`-6/s`).
  - `inactive`: `0.0` conductance (isolates downstream branch; cools rapidly `-16/s`).
  - `damaged`: `0.55` conductance, leaks `0.8 energy/s` if energized, adds voltage drop.
  - `overloaded`: `0.35` conductance, gains `+12 heat/s` if left energized; if thermal reaches `100`, trips to `damaged` and severs an adjacent link.
- **Conduit States:** `connected` (`1.0` capacity), `disconnected` (`0.0`), `damaged` (`0.5` capacity, sparks & drops voltage).
- **Path Reachability:** BFS/DFS from `BUS_MAIN` calculates the strongest active path factor $P_A, P_B \in [0, 1]$ for Motor A and Motor B independently.

### 2.3 Power Distribution & Dual Motor Simulation
- **Total Available Power ($P_{\text{total}}$):** Derived from $V_{\text{eff}}$ relative to `215V` nominal (`100 kW` nominal baseline, plus `25 kW` during Capacitor Surge).
- **Distribution Split ($\alpha \in [0.20, 0.80]$):**
  - Motor A allocation fraction = $\alpha$; Motor B allocation fraction = $1 - \alpha$.
  - Delivered power to motor $i \in \{A, B\}$:
    $$P_i = P_{\text{total}} \cdot f_i \cdot P_{\text{path}, i} \cdot 2$$
    (normalized so at `215V` and `50/50` split with healthy path, both motors receive `100%` of their `50 kW` nominal demand!).
- **Motor Dynamics (per motor):**
  - **Required Power ($R_i$):** Level-defined demand (`42–58 kW`), with temporary load spikes during emergencies.
  - **Power Ratio ($r_i = P_i / R_i$):**
    - Ideal: `0.85 <= r_i <= 1.25` -> RPM stabilizes toward `1800–2400 RPM`, stability recovers `+4.5/s`, heat cools `-4/s`.
    - Underpowered (`r_i < 0.85`): RPM drops, stability decays `-(0.85 - r_i) * 18 /s`.
    - Overpowered / Overvolted (`r_i > 1.25` or $V_{\text{eff}} > V_{\text{max}}$): RPM surges above `2800`, thermal builds `+(r_i - 1.2) * 20 /s`. When thermal `>= 85%`, stability decays `-10/s`.
  - **Stall Condition:** If `stability <= 0`, motor enters `STALLED` (`RPM = 0`). Player must restore power & pay `10` Energy to click **Restart Motor**.

### 2.4 Energy & Capacitor Bank
- **Capacity:** `100` units (`120` in Level 1, `90` in Level 4).
- **Regeneration:** Base coronal trickle (`2.8 – 5.2 /s` depending on level) minus line leakage from damaged energized nodes (`-0.8/s` each) and tiny standby draw (`0.4/s` per active auxiliary node beyond minimum path).
- **Action Costs:**
  - Toggle Conduit: `2`
  - Toggle Node: `2`
  - Vent/Reset Overloaded Node: `6`
  - Repair Damaged Node or Conduit: `8`
  - Restart Stalled Motor: `10`
  - Emergency Capacitor Surge (`+30 kW` & `+15V` stabilization for `5s`): `18`

### 2.5 Failure & Victory Conditions
- **Victory (Level Complete):**
  1. Survival Timer reaches `0.0s`.
  2. At least one motor is non-stalled AND neither motor is in an expired meltdown countdown (Level 5 requires **both** motors online & stability `>= 40%` at `t=0` — if one is stalled at `0s`, an Overtime Stabilization lock engages until recovered or failed!).
- **Defeat (Game Over):**
  1. **Dual Motor Collapse:** Both Motor A and Motor B are simultaneously `STALLED` for `>= 4.0s` (grace recovery window).
  2. **Single Motor Meltdown:** One motor remains `STALLED` for `>= 14.0s` without restart.
  3. **Grid Blackout:** Capacitor Energy stays at `0` for `>= 6.0s` while any motor is unpowered/stalled.

### 2.6 Scoring Formula
$$\text{Score} = \text{BaseSurvival} + \text{VoltagePrecisionBonus} + \text{MotorHealthBonus} + \text{EnergyBonus} + \text{EmergencyBonus}$$
- Base Survival: `1000 * LevelNumber`
- Voltage Precision: up to `1500` based on % of time spent in Optimal Band
- Motor Health: `(MotorA.stability + MotorB.stability) * 10` (up to `2000`)
- Remaining Energy: `round(energy * 12)`
- Emergencies Resolved: `emergenciesResolved * 250`
- **Grades:** `S` ($\ge 90\%$ max), `A` ($\ge 75\%$), `B` ($\ge 58\%$), `C` (completion).

---

## 3. Five-Level Progression Table

| Level | Title | Duration | Safe Voltage | Drift Amp | Regen/s | Max Simultaneous Emergencies | Signature Mechanics |
|---|---|---|---|---|---|---|---|
| 1 | Initial Power | 60s | 185–245V | 4V | 5.2 | 1 | Guided network connection, voltage dial, dual motors |
| 2 | Voltage Instability | 75s | 190–240V | 18V | 4.4 | 1 | Continuous coronal drift waves & surge spikes |
| 3 | Circuit Overload | 90s | 192–238V | 14V | 4.0 | 2 | Node overloads, damaged links, auxiliary rerouting |
| 4 | Energy Crisis | 105s | 194–236V | 16V | 2.6 | 2 | Low regen, leakage penalties, simultaneous failures |
| 5 | Eclipse Emergency | 120s | 196–234V | 24V | 3.2 | 3 | Full totality crisis, cascading faults, climax lock |
