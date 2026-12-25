(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * MovementEngine manages viewport coordinates and frame-driven locomotion.
   * Batch 1: Anchors the dragon cleanly in the viewport and handles resize bounds.
   * Batch 2+: Will implement walking, flying, landing, and patrol paths.
   */
  class MovementEngine {
    constructor(renderer, animationController) {
      this.renderer = renderer;
      this.animationController = animationController;
      this.state = 'anchored';
      this._unsubscribe = null;
    }

    start() {
      if (this._unsubscribe) return;
      this._unsubscribe = this.animationController.subscribeFrame((dt, now) => {
        this._onFrame(dt, now);
      });
    }

    _onFrame(_dt, _now) {
      // Batch 1 foundation hook for continuous movement in Batch 2.
    }

    stop() {
      if (this._unsubscribe) {
        this._unsubscribe();
        this._unsubscribe = null;
      }
    }

    destroy() {
      this.stop();
    }
  }

  ns.MovementEngine = MovementEngine;
})(typeof globalThis !== 'undefined' ? globalThis : window);
