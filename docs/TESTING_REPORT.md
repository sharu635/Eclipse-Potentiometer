# Testing & Quality Assurance Report – Eclipse Potentiometer

## 1. Test Environment
- **OS:** Windows (PowerShell 5.1)
- **Node.js:** `v24.18.1`
- **npm:** `11.16.0`
- **Test Runner:** Vitest `3.2.7`
- **Type Checker & Bundler:** TypeScript `5.7.3` + Vite `6.4.6`

---

## 2. Automated Unit & Integration Tests (`npm test`)
Executed after final simulation and level edits:

| Test File | Tests | Passed | Coverage Focus |
|---|---:|---:|---|
| `tests/save.test.ts` | 4 | 4 | Save initialization, campaign unlock persistence, best score/grade retention, audio/accessibility settings, scoring formula & grading |
| `tests/levels.test.ts` | 4 | 4 | 5 distinct ordered levels, duration & safe-band progression, graph edge integrity, fallback lookup |
| `tests/simulation.test.ts` | 10 | 10 | Conduit connection routing, Cross Bridge rerouting, overload venting, potentiometer & split response, Capacitor Surge, full active-playthrough victory on Levels 1–5, motor stall & restart recovery, dual motor collapse & single motor meltdown defeat |
| **Total** | **18** | **18** | **100% Pass Rate** |

---

## 3. Build & Static Analysis (`npm run build`)
- **`tsc --noEmit`:** Passed with 0 errors (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- **`vite build`:** Transformed 60 modules and emitted:
  - `dist/index.html` (`1.21 kB`)
  - `dist/assets/index-RUyoeU1u.js` (`1,571.48 kB` / `367.30 kB` gzip)
- **Asset Integrity:** All graphics (`glow_particle`, `spark_particle`, `star_dot`, `motor_rotor`) and audio (Web Audio API synthesizer) are generated procedurally at runtime—zero external asset 404 risk. `public/favicon.svg` verified served at HTTP `200`.

---

## 4. Defects Found & Resolved During QA
1. **Stale Path Factors After Click (`GameStateManager.ts`):** Initial unit tests caught that `clickNode` and `clickConduit` evaluated the network inside `NodeController`/`ConnectionManager` without refreshing `GameStateManager.lastPathFactorA`/`B` until the next `tick()`. Fixed immediately so snapshots reflect routing changes instantaneously.
2. **Unused Constant (`VictoryScene.ts`):** TypeScript strict check flagged unused `GAME_HEIGHT` import; removed cleanly.
3. **HUD & Alert Banner Spacing (`AlertBanner.ts`, `ObjectiveTracker.ts`):** Adjusted AlertBanner horizontal bounds (`x = 304..976`) and EclipseDome center (`y = 162, r = 44`) so ObjectiveTracker (`x = 16..290`) and Telemetry card (`x = 990..1264`) never collide.

---

## 5. Runtime Verification Notes
- Local Vite dev server (`http://localhost:5173/`) verified serving `/` (`200 OK`) and `/favicon.svg` (`200 OK`).
- Automated headless browser subagent execution could not complete due to an external quota limit (`RESOURCE_EXHAUSTED 429` on the Flash subagent model); all simulation mechanics, level progressions, TypeScript scene bindings, and Vite bundling were verified via Vitest, `tsc --noEmit`, `vite build`, and HTTP endpoint checks.
