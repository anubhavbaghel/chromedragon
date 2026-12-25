(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * BehaviourScheduler runs Tairn's autonomous state machine:
   * perched_idle <-> patrol_walk <-> flight -> land -> perched_idle -> sleep,
   * plus randomized blinking, head observation, and interactive roar/drag hooks.
   */
  class BehaviourScheduler {
    constructor(animationController, movementEngine = null) {
      this.animationController = animationController;
      this.movementEngine = movementEngine;

      this.state = 'idle'; // 'idle' | 'walk' | 'fly' | 'sleep' | 'roar' | 'drag'
      this._idleCycles = 0;
      this._running = false;
      this._autonomous = true;

      this._blinkTimerId = null;
      this._doubleBlinkTimerId = null;
      this._observeTimerId = null;
      this._stateTimerId = null;

      this._onVisibilityChange = () => {
        if (!this._running) return;
        if (document.hidden) {
          this._clearTimers();
        } else {
          this._scheduleNextBlink();
          this._scheduleNextObserve();
          if (this._autonomous && this.state === 'idle') {
            this._scheduleNextStateTransition();
          }
        }
      };
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }

    startIdle(autonomous = true) {
      this._running = true;
      this._autonomous = autonomous;
      this.setState('idle');
    }

    setState(nextState) {
      this._clearStateTimer();
      this.state = nextState;

      if (nextState === 'idle') {
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('locomotion');
        this.animationController.stopChannel('action');
        this.animationController.play('idle-breathe');
        this.animationController.play('tail-sway');
        this.animationController.play('wing-idle');
        this._scheduleNextBlink();
        this._scheduleNextObserve();
        if (this._autonomous) {
          this._scheduleNextStateTransition();
        }
        return;
      }

      if (nextState === 'walk') {
        this._clearAmbientTimers();
        this.animationController.stopChannel('action');
        this.animationController.play('walk-cycle');
        if (this.movementEngine) {
          const vw = root.innerWidth || 1280;
          const targetX = Math.random() * Math.max(200, vw - 280) + 20;
          this.movementEngine.walkTo(targetX, () => {
            if (this._running && this.state === 'walk') {
              this.setState('idle');
            }
          });
        }
        return;
      }

      if (nextState === 'fly') {
        this._clearAmbientTimers();
        this.animationController.stopChannel('action');
        this.animationController.play('fly-cycle');
        if (this.movementEngine) {
          const vw = root.innerWidth || 1280;
          const vh = root.innerHeight || 720;
          const targetX = Math.random() * Math.max(200, vw - 280) + 20;
          const targetY = Math.random() * Math.max(120, vh * 0.45) + 24;
          this.movementEngine.flyTo(targetX, targetY, () => {
            if (this._running && this.state === 'fly') {
              this.movementEngine.land(() => {
                if (this._running) this.setState('idle');
              });
            }
          });
        }
        return;
      }

      if (nextState === 'sleep') {
        this._clearAmbientTimers();
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('action');
        this.animationController.stopChannel('breathing');
        this.animationController.play('sleep-rest');
        if (this._autonomous) {
          this._stateTimerId = root.setTimeout(() => {
            if (this._running && this.state === 'sleep') {
              this._idleCycles = 0;
              this.setState('idle');
            }
          }, 16000);
        }
        return;
      }

      if (nextState === 'roar') {
        this._clearAmbientTimers();
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('locomotion');
        this.animationController.play('fire-roar');
        this._stateTimerId = root.setTimeout(() => {
          if (this._running && this.state === 'roar') {
            this.setState('idle');
          }
        }, 1650);
      }
    }

    triggerRoar() {
      if (!this._running) this._running = true;
      this.setState('roar');
    }

    notifyUserClick() {
      if (this.state === 'sleep') {
        this._idleCycles = 0;
        this.setState('idle');
        return;
      }
      this.animationController.play('eye-blink');
      this.animationController.play('head-observe');
    }

    notifyDragStart() {
      this._clearTimers();
      this.state = 'drag';
      this.animationController.stopChannel('action');
      this.animationController.play('fly-cycle');
    }

    notifyDragEnd() {
      if (!this.movementEngine) {
        this.setState('idle');
        return;
      }
      this.state = 'fly';
      this.movementEngine.land(() => {
        if (this._running) {
          this.setState('idle');
        }
      });
    }

    _scheduleNextStateTransition() {
      this._clearStateTimer();
      if (!this._running || !this._autonomous || document.hidden) return;

      const delayMs = 7500 + Math.floor(Math.random() * 6500);
      this._stateTimerId = root.setTimeout(() => {
        if (!this._running || !this._autonomous || document.hidden) return;
        if (this.animationController.isReducedMotion()) {
          this._scheduleNextStateTransition();
          return;
        }

        this._idleCycles += 1;
        const roll = Math.random();
        if (this._idleCycles >= 4 && roll < 0.45) {
          this.setState('sleep');
        } else if (roll < 0.42) {
          this.setState('walk');
        } else if (roll < 0.78) {
          this.setState('fly');
        } else {
          this.setState('roar');
        }
      }, delayMs);
    }

    _scheduleNextObserve() {
      if (this._observeTimerId) {
        root.clearTimeout(this._observeTimerId);
        this._observeTimerId = null;
      }
      if (!this._running || document.hidden || this.state !== 'idle') return;

      const delayMs = 6000 + Math.floor(Math.random() * 5000);
      this._observeTimerId = root.setTimeout(() => {
        if (!this._running || document.hidden || this.state !== 'idle') return;
        if (!this.animationController.isReducedMotion()) {
          this.animationController.play('head-observe');
        }
        this._scheduleNextObserve();
      }, delayMs);
    }

    _scheduleNextBlink() {
      if (this._blinkTimerId) {
        root.clearTimeout(this._blinkTimerId);
        this._blinkTimerId = null;
      }
      if (this._doubleBlinkTimerId) {
        root.clearTimeout(this._doubleBlinkTimerId);
        this._doubleBlinkTimerId = null;
      }
      if (!this._running || document.hidden || this.state !== 'idle') return;

      const delayMs = 2800 + Math.floor(Math.random() * 3400);
      this._blinkTimerId = root.setTimeout(() => {
        if (!this._running || document.hidden || this.state !== 'idle') return;
        if (!this.animationController.isReducedMotion()) {
          this.animationController.play('eye-blink');
          if (Math.random() < 0.18) {
            this._doubleBlinkTimerId = root.setTimeout(() => {
              if (this._running && !document.hidden && this.state === 'idle') {
                this.animationController.play('eye-blink');
              }
            }, 310);
          }
        }
        this._scheduleNextBlink();
      }, delayMs);
    }

    _clearStateTimer() {
      if (this._stateTimerId) {
        root.clearTimeout(this._stateTimerId);
        this._stateTimerId = null;
      }
    }

    _clearAmbientTimers() {
      if (this._blinkTimerId) {
        root.clearTimeout(this._blinkTimerId);
        this._blinkTimerId = null;
      }
      if (this._doubleBlinkTimerId) {
        root.clearTimeout(this._doubleBlinkTimerId);
        this._doubleBlinkTimerId = null;
      }
      if (this._observeTimerId) {
        root.clearTimeout(this._observeTimerId);
        this._observeTimerId = null;
      }
    }

    _clearTimers() {
      this._clearAmbientTimers();
      this._clearStateTimer();
    }

    stop() {
      this._running = false;
      this._clearTimers();
      if (this.movementEngine) this.movementEngine.stopMoving();
      this.animationController.stopAll();
    }

    destroy() {
      this.stop();
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  ns.BehaviourScheduler = BehaviourScheduler;
})(typeof globalThis !== 'undefined' ? globalThis : window);
