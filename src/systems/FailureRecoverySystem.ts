import type { FailureReason } from '../types/game';
import type { MotorState } from '../types/network';

export class FailureRecoverySystem {
  private dualStallTimer = 0;
  private blackoutTimer = 0;

  static readonly DUAL_STALL_LIMIT = 4.0;
  static readonly SINGLE_STALL_LIMIT = 14.0;
  static readonly BLACKOUT_LIMIT = 6.0;

  evaluate(
    dt: number,
    motorA: MotorState,
    motorB: MotorState,
    energy: number,
    timerComplete: boolean,
    requireBothMotorsAtFinish: boolean
  ): {
    outcome: 'playing' | 'won' | 'lost';
    failureReason: FailureReason | null;
    meltdownCountdownSec: number | null;
    blackoutCountdownSec: number | null;
  } {
    const aStalled = motorA.status === 'STALLED';
    const bStalled = motorB.status === 'STALLED';

    // 1. Dual motor collapse
    if (aStalled && bStalled) {
      this.dualStallTimer += dt;
      if (this.dualStallTimer >= FailureRecoverySystem.DUAL_STALL_LIMIT) {
        return {
          outcome: 'lost',
          failureReason: {
            code: 'dual_motor_collapse',
            title: 'DUAL MOTOR COLLAPSE',
            detail: 'Both Azimuth and Dome motors remained stalled simultaneously for 4 seconds.'
          },
          meltdownCountdownSec: 0,
          blackoutCountdownSec: null
        };
      }
    } else {
      this.dualStallTimer = Math.max(0, this.dualStallTimer - dt * 1.5);
    }

    // 2. Single motor meltdown
    const maxSingleStall = Math.max(
      aStalled ? motorA.stalledTimer : 0,
      bStalled ? motorB.stalledTimer : 0
    );
    if (maxSingleStall >= FailureRecoverySystem.SINGLE_STALL_LIMIT) {
      const stalledName = motorA.stalledTimer >= motorB.stalledTimer ? 'Motor A' : 'Motor B';
      return {
        outcome: 'lost',
        failureReason: {
          code: 'motor_meltdown',
          title: 'OBSERVATORY DRIVE FAILURE',
          detail: `${stalledName} was left stalled past the 14-second thermal recovery window.`
        },
        meltdownCountdownSec: 0,
        blackoutCountdownSec: null
      };
    }

    // 3. Capacitor blackout while motor is struggling or stalled
    const struggling = aStalled || bStalled || motorA.status === 'CRITICAL' || motorB.status === 'CRITICAL';
    if (energy <= 0.1 && struggling) {
      this.blackoutTimer += dt;
      if (this.blackoutTimer >= FailureRecoverySystem.BLACKOUT_LIMIT) {
        return {
          outcome: 'lost',
          failureReason: {
            code: 'grid_blackout',
            title: 'TOTAL GRID BLACKOUT',
            detail: 'Capacitor bank depleted completely during a critical motor fault.'
          },
          meltdownCountdownSec: null,
          blackoutCountdownSec: 0
        };
      }
    } else {
      this.blackoutTimer = Math.max(0, this.blackoutTimer - dt * 2);
    }

    const meltdownCountdownSec =
      aStalled && bStalled
        ? Math.max(0, FailureRecoverySystem.DUAL_STALL_LIMIT - this.dualStallTimer)
        : aStalled || bStalled
          ? Math.max(0, FailureRecoverySystem.SINGLE_STALL_LIMIT - maxSingleStall)
          : null;

    const blackoutCountdownSec =
      this.blackoutTimer > 0.2
        ? Math.max(0, FailureRecoverySystem.BLACKOUT_LIMIT - this.blackoutTimer)
        : null;

    // 4. Victory evaluation
    if (timerComplete) {
      const bothOnline = !aStalled && !bStalled;
      const atLeastOneOnline = !aStalled || !bStalled;
      const canFinish = requireBothMotorsAtFinish ? bothOnline : atLeastOneOnline;
      if (canFinish) {
        return {
          outcome: 'won',
          failureReason: null,
          meltdownCountdownSec: null,
          blackoutCountdownSec: null
        };
      }
    }

    return {
      outcome: 'playing',
      failureReason: null,
      meltdownCountdownSec,
      blackoutCountdownSec
    };
  }
}
