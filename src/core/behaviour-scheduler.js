(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * Weighted Markov transitions per state.
   * Each candidate is filtered by cooldowns, anti-repeat history, and energy bias.
   */
  const TRANSITIONS = {
    idle: [
      { state: 'sit', weight: 22, maxEnergy: 80 },
      { state: 'snort', weight: 18 },
      { state: 'tail_whip', weight: 12, minEnergy: 35 },
      { state: 'wing_flare', weight: 10, minEnergy: 40 },
      { state: 'leap', weight: 20, minEnergy: 30 },
      { state: 'fly', weight: 14, minEnergy: 45 },
      { state: 'roar', weight: 4, minEnergy: 55 }
    ],
    sit: [
      { state: 'idle', weight: 40 },
      { state: 'sleep', weight: 38, maxEnergy: 65 },
      { state: 'snort', weight: 22 }
    ],
    leap: [
      { state: 'idle', weight: 80 },
      { state: 'sit', weight: 20 }
    ],
    fly: [
      { state: 'idle', weight: 100 }
    ],
    snort: [
      { state: 'idle', weight: 100 }
    ],
    tail_whip: [
      { state: 'idle', weight: 100 }
    ],
    wing_flare: [
      { state: 'idle', weight: 100 }
    ],
    wake_stretch: [
      { state: 'idle', weight: 100 }
    ],
    sleep: [
      { state: 'wake_stretch', weight: 100 }
    ],
    roar: [
      { state: 'idle', weight: 100 }
    ]
  };

  const COOLDOWNS_MS = {
    sleep: 45000,
    roar: 28000,
    wing_flare: 22000,
    tail_whip: 18000,
    snort: 12000,
    fly: 15000
  };

  /**
   * BehaviourScheduler implements Tairn's Organic Behaviour Brain:
   * weighted state transitions, anti-repeat history, per-behaviour cooldowns,
   * internal energy & irritation drives, and bell-curve dwell timing.
   */
  class BehaviourScheduler {
    constructor(animationController, movementEngine = null, terrainEngine = null) {
      this.animationController = animationController;
      this.movementEngine = movementEngine;
      this.terrainEngine = terrainEngine;

      this.state = 'idle';
      this.energy = 80;      // 0..100
      this.irritation = 0;   // 0..100
      this._history = [];
      this._lastUsedAt = new Map();
      this._running = false;
      this._autonomous = true;

      this._blinkTimerId = null;
      this._doubleBlinkTimerId = null;
      this._observeTimerId = null;
      this._stateTimerId = null;
      this._decayTimerId = null;

      this._onVisibilityChange = () => {
        if (!this._running) return;
        if (document.hidden) {
          this._clearTimers();
        } else {
          this._scheduleNextBlink();
          this._scheduleNextObserve();
          this._startMoodDecay();
          if (this._autonomous && this.state === 'idle') {
            this._scheduleNextStateTransition();
          }
        }
      };
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }

    getMoodSnapshot() {
      return {
        state: this.state,
        energy: Math.round(this.energy),
        irritation: Math.round(this.irritation)
      };
    }

    startIdle(autonomous = true) {
      this._running = true;
      this._autonomous = autonomous;
      this._startMoodDecay();
      this.setState('idle');
    }

    setState(nextState) {
      this._clearStateTimer();
      this._running = true;
      this.state = nextState;
      this._lastUsedAt.set(nextState, Date.now());
      if (nextState !== 'idle') {
        this._history.push(nextState);
        if (this._history.length > 3) this._history.shift();
      }

      if (nextState === 'idle') {
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('locomotion');
        this.animationController.stopChannel('action');
        this.animationController.stopChannel('wings');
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

      if (nextState === 'leap') {
        this._clearAmbientTimers();
        this._adjustEnergy(-12);
        this.animationController.stopChannel('action');
        this.animationController.play('jump-leap');
        if (this.movementEngine) {
          const vw = root.innerWidth || 1280;
          const targetX = Math.random() * Math.max(200, vw - 280) + 20;
          this.movementEngine.jumpTo(targetX, () => {
            if (this._running && this.state === 'leap') {
              this._transitionNext();
            }
          });
        }
        return;
      }

      if (nextState === 'fly' || nextState === 'soar' || nextState === 'cruise') {
        this._clearAmbientTimers();
        this._adjustEnergy(-16);
        this.animationController.stopChannel('action');
        this.animationController.play(nextState === 'soar' ? 'soar-glide' : 'flight-choreography');
        if (this.movementEngine) {
          const vw = root.innerWidth || 1280;
          const vh = root.innerHeight || 720;
          const climbX = Math.max(40, Math.min(vw - 260, this.movementEngine.x - (120 + Math.random() * 180)));
          const climbY = Math.max(24, vh * (0.14 + Math.random() * 0.22));
          const cruiseX = Math.random() * Math.max(220, vw - 280) + 20;
          const cruiseY = Math.max(24, vh * (0.18 + Math.random() * 0.28));

          // Multi-phase sequence: Power Climb -> Soar/Cruise -> Land on Left Mid-Air Cliff or Right Cliff
          this.movementEngine.flyTo(climbX, climbY, () => {
            if (!this._running || (this.state !== 'fly' && this.state !== 'soar' && this.state !== 'cruise')) return;
            if (nextState === 'soar' || Math.random() < 0.35) {
              this.movementEngine.flyToLeftCliff(() => {
                if (this._running) this.setState('idle');
              });
              return;
            }
            this.movementEngine.flyTo(cruiseX, cruiseY, () => {
              if (!this._running || (this.state !== 'fly' && this.state !== 'soar' && this.state !== 'cruise')) return;
              this.movementEngine.returnToCliff(() => {
                if (this._running) this.setState('idle');
              });
            }, { style: 'cruise' });
          }, { style: 'climb' });
        }
        return;
      }

      if (nextState === 'sit') {
        this._clearAmbientTimers();
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('action');
        this.animationController.play('sit-alert');
        if (this._autonomous) {
          this._stateTimerId = root.setTimeout(() => {
            if (this._running && this.state === 'sit') {
              this._transitionNext();
            }
          }, this._bellRandom(6500, 14000));
        }
        return;
      }

      if (nextState === 'snort' || nextState === 'tail_whip' || nextState === 'wing_flare' || nextState === 'wake_stretch') {
        this._clearAmbientTimers();
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('locomotion');
        const map = {
          snort: ['smoke-snort', 1250],
          tail_whip: ['tail-whip', 1000],
          wing_flare: ['wing-flare', 1350],
          wake_stretch: ['wake-stretch', 1450]
        };
        const [animId, dur] = map[nextState];
        this.animationController.play(animId);
        this._stateTimerId = root.setTimeout(() => {
          if (this._running && this.state === nextState) {
            this.setState('idle');
          }
        }, dur);
        return;
      }

      if (nextState === 'sleep') {
        this._clearAmbientTimers();
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('action');
        this.animationController.stopChannel('breathing');
        this.animationController.play('sleep-rest');
        if (this._autonomous) {
          const napMs = this._bellRandom(12000, 22000);
          this._stateTimerId = root.setTimeout(() => {
            if (this._running && this.state === 'sleep') {
              this._adjustEnergy(55);
              this.setState('wake_stretch');
            }
          }, napMs);
        }
        return;
      }

      if (nextState === 'roar') {
        this._clearAmbientTimers();
        this._adjustEnergy(-12);
        if (this.movementEngine) this.movementEngine.stopMoving();
        this.animationController.stopChannel('locomotion');
        this.animationController.play('fire-roar');

        // Scorch grass in front of Tairn's snout after brief ignition delay
        if (this.terrainEngine && this.movementEngine) {
          const facingLeft =
            this.movementEngine.renderer &&
            this.movementEngine.renderer.facing === 'left';
          const dims =
            typeof this.movementEngine.renderer.getStageDimensions === 'function'
              ? this.movementEngine.renderer.getStageDimensions()
              : { width: 220 };
          const flameX = facingLeft
            ? this.movementEngine.x - 40
            : this.movementEngine.x + dims.width + 40;
          root.setTimeout(() => {
            if (this.terrainEngine) {
              this.terrainEngine.scorchAt(flameX, 125);
            }
          }, 260);
        }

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

    flyToCliff(side) {
      if (!this.movementEngine) return;
      this._clearTimers();
      this._running = true;
      this.state = 'fly';
      this._adjustEnergy(-10);
      this.animationController.stopChannel('action');
      this.animationController.play('flight-choreography');

      const onLand = () => {
        if (this._running) this.setState('idle');
      };

      if (side === 'left') {
        this.movementEngine.flyToLeftCliff(onLand);
      } else {
        this.movementEngine.returnToCliff(onLand);
      }
    }

    notifyUserClick() {
      if (this.state === 'sleep') {
        this._adjustEnergy(25);
        this.setState('wake_stretch');
        return;
      }

      this.irritation = Math.min(100, this.irritation + 24);
      if (this.irritation >= 72) {
        this.irritation = 25;
        this.setState('roar');
        return;
      }
      if (this.irritation >= 48) {
        this.setState(Math.random() < 0.5 ? 'wing_flare' : 'tail_whip');
        return;
      }
      if (this.irritation >= 24) {
        this.setState('snort');
        return;
      }

      this.animationController.play('eye-blink');
      this.animationController.play('head-observe');
    }

    notifyDragStart() {
      this._clearTimers();
      this.state = 'drag';
      this.irritation = Math.min(100, this.irritation + 15);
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

    _transitionNext() {
      const next = this._pickWeightedNext(this.state);
      this.setState(next);
    }

    _pickWeightedNext(fromState) {
      const candidates = TRANSITIONS[fromState] || [{ state: 'idle', weight: 100 }];
      const now = Date.now();
      const lastTwo = this._history.slice(-2);

      const eligible = [];
      for (const item of candidates) {
        if (item.minEnergy !== undefined && this.energy < item.minEnergy) continue;
        if (item.maxEnergy !== undefined && this.energy > item.maxEnergy) continue;

        const cd = COOLDOWNS_MS[item.state] || 0;
        const lastAt = this._lastUsedAt.get(item.state) || 0;
        if (cd > 0 && now - lastAt < cd) continue;

        // Penalize repeating recent behaviours
        let weight = item.weight;
        if (lastTwo.includes(item.state)) {
          weight *= 0.25;
        }
        // Energy bias
        if (item.state === 'sleep' && this.energy < 35) {
          weight *= 2.2;
        }
        if ((item.state === 'walk' || item.state === 'fly') && this.energy > 70) {
          weight *= 1.3;
        }

        if (weight > 0) {
          eligible.push({ state: item.state, weight });
        }
      }

      if (eligible.length === 0) {
        return 'idle';
      }

      const total = eligible.reduce((sum, c) => sum + c.weight, 0);
      let roll = Math.random() * total;
      for (const c of eligible) {
        roll -= c.weight;
        if (roll <= 0) return c.state;
      }
      return eligible[eligible.length - 1].state;
    }

    _bellRandom(minMs, maxMs) {
      const t = (Math.random() + Math.random()) / 2;
      return Math.round(minMs + t * (maxMs - minMs));
    }

    _adjustEnergy(delta) {
      this.energy = Math.max(0, Math.min(100, this.energy + delta));
    }

    _startMoodDecay() {
      if (this._decayTimerId) return;
      this._decayTimerId = root.setInterval(() => {
        if (!this._running || document.hidden) return;
        this.irritation = Math.max(0, this.irritation - 4);
        if (this.state === 'idle') {
          this._adjustEnergy(1.5);
        } else if (this.state === 'sleep') {
          this._adjustEnergy(4);
        }
      }, 1500);
    }

    _scheduleNextStateTransition() {
      this._clearStateTimer();
      if (!this._running || !this._autonomous || document.hidden) return;

      const delayMs = this._bellRandom(5500, 15000);
      this._stateTimerId = root.setTimeout(() => {
        if (!this._running || !this._autonomous || document.hidden) return;
        if (this.animationController.isReducedMotion()) {
          this._scheduleNextStateTransition();
          return;
        }
        this._transitionNext();
      }, delayMs);
    }

    _scheduleNextObserve() {
      if (this._observeTimerId) {
        root.clearTimeout(this._observeTimerId);
        this._observeTimerId = null;
      }
      if (!this._running || document.hidden || this.state !== 'idle') return;

      const delayMs = this._bellRandom(4500, 11000);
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

      const delayMs = this._bellRandom(2400, 6400);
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
      if (this._decayTimerId) {
        root.clearInterval(this._decayTimerId);
        this._decayTimerId = null;
      }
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
