(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * BehaviourScheduler orchestrates autonomous dragon behaviours.
   * Batch 1: Natural idle breathing, subtle tail sway, idle wing shift,
   * and randomized natural eye blinking.
   */
  class BehaviourScheduler {
    constructor(animationController) {
      this.animationController = animationController;
      this._blinkTimerId = null;
      this._doubleBlinkTimerId = null;
      this._observeTimerId = null;
      this._running = false;
      this._onVisibilityChange = () => {
        if (!this._running) return;
        if (document.hidden) {
          this._clearTimers();
        } else {
          this._scheduleNextBlink();
          this._scheduleNextObserve();
        }
      };
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }

    startIdle() {
      this._running = true;
      this.animationController.play('idle-breathe');
      this.animationController.play('tail-sway');
      this.animationController.play('wing-idle');
      this._scheduleNextBlink();
      this._scheduleNextObserve();
    }

    stop() {
      this._running = false;
      this._clearTimers();
      this.animationController.stopAll();
    }

    _scheduleNextObserve() {
      if (this._observeTimerId) {
        root.clearTimeout(this._observeTimerId);
        this._observeTimerId = null;
      }
      if (!this._running || document.hidden) return;

      // Natural periodic head observation: 7s to 13s
      const delayMs = 7000 + Math.floor(Math.random() * 6000);
      this._observeTimerId = root.setTimeout(() => {
        if (!this._running || document.hidden) return;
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
      if (!this._running || document.hidden) return;

      // Natural randomized blink interval: 2.8s to 6.2s
      const delayMs = 2800 + Math.floor(Math.random() * 3400);
      this._blinkTimerId = root.setTimeout(() => {
        if (!this._running || document.hidden) return;
        if (!this.animationController.isReducedMotion()) {
          this.animationController.play('eye-blink');

          // 18% chance of a natural double-blink
          if (Math.random() < 0.18) {
            this._doubleBlinkTimerId = root.setTimeout(() => {
              if (this._running && !document.hidden) {
                this.animationController.play('eye-blink');
              }
            }, 310);
          }
        }
        this._scheduleNextBlink();
      }, delayMs);
    }

    _clearTimers() {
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

    destroy() {
      this.stop();
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  ns.BehaviourScheduler = BehaviourScheduler;
})(typeof globalThis !== 'undefined' ? globalThis : window);
