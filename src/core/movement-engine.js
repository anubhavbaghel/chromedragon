(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * MovementEngine handles smooth requestAnimationFrame locomotion across the
   * viewport: patrolling walk along the bottom edge, airborne flight & landing,
   * drag-and-drop positioning, and viewport resize clamping.
   */
  class MovementEngine {
    constructor(renderer, animationController) {
      this.renderer = renderer;
      this.animationController = animationController;

      this.mode = 'idle'; // 'idle' | 'walk' | 'leap' | 'fly' | 'land' | 'drag'
      this.x = 0;
      this.y = 0;
      this.targetX = 0;
      this.targetY = 0;
      this.walkSpeed = 68; // px/sec
      this.flySpeed = 165; // px/sec
      this.landSpeed = 150; // px/sec

      this._leapStartX = 0;
      this._leapStartY = 0;
      this._leapElapsed = 0;
      this._leapDuration = 0.95;
      this._leapArcHeight = 120;

      this._unsubscribe = null;
      this._onResize = () => this.clampToViewport();
      this._onArriveCallback = null;
      root.addEventListener('resize', this._onResize, { passive: true });
    }

    start() {
      if (this._unsubscribe) return;
      this._syncFromRenderer();
      this._unsubscribe = this.animationController.subscribeFrame((dt, now) => {
        this._onFrame(dt, now);
      });
    }

    _syncFromRenderer() {
      if (typeof this.renderer.x === 'number' && typeof this.renderer.y === 'number') {
        this.x = this.renderer.x;
        this.y = this.renderer.y;
      } else {
        const bounds = this._getBounds();
        this.x = bounds.maxX;
        this.y = bounds.groundY;
        this._applyPosition();
      }
    }

    _getBounds() {
      const vw = root.innerWidth || 1280;
      const vh = root.innerHeight || 720;
      const dims =
        typeof this.renderer.getStageDimensions === 'function'
          ? this.renderer.getStageDimensions()
          : { width: 220, height: 160 };

      const minX = 12;
      const maxX = Math.max(minX, vw - dims.width - 12);
      const minY = 12;
      const cliffLift =
        typeof this.renderer.getCliffPerchLift === 'function'
          ? this.renderer.getCliffPerchLift()
          : 0;
      const groundY = Math.max(minY, vh - dims.height - 12 - cliffLift);
      return { minX, maxX, minY, groundY, vw, vh };
    }

    walkTo(targetX, onArrive = null) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, targetX));
      this.targetY = b.groundY;
      this.mode = 'walk';
      this._onArriveCallback = onArrive;
      this._updateFacing(this.targetX - this.x);
    }

    jumpTo(targetX, onArrive = null) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, targetX));
      this.targetY = b.groundY;
      this._leapStartX = this.x;
      this._leapStartY = b.groundY;
      this._leapElapsed = 0;
      const dist = Math.abs(this.targetX - this.x);
      this._leapDuration = Math.max(0.75, Math.min(1.35, 0.65 + dist / 550));
      this._leapArcHeight = Math.max(75, Math.min(170, 60 + dist * 0.18));
      this.mode = 'leap';
      this._onArriveCallback = onArrive;
      this._updateFacing(this.targetX - this.x);
    }

    flyTo(targetX, targetY, onArrive = null) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, targetX));
      this.targetY = Math.max(b.minY, Math.min(b.groundY, targetY));
      this.mode = 'fly';
      this._onArriveCallback = onArrive;
      this._updateFacing(this.targetX - this.x);
    }

    land(onArrive = null) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, this.x));
      this.targetY = b.groundY;
      this.mode = 'land';
      this._onArriveCallback = onArrive;
      if (typeof this.renderer.setPose === 'function') {
        this.renderer.setPose('land');
      }
    }

    stopMoving() {
      this.mode = 'idle';
      this._onArriveCallback = null;
    }

    startDrag() {
      this.mode = 'drag';
      this._onArriveCallback = null;
    }

    setDragPosition(x, y) {
      const b = this._getBounds();
      this.x = Math.max(b.minX, Math.min(b.maxX, x));
      this.y = Math.max(b.minY, Math.min(b.groundY, y));
      this._applyPosition();
    }

    clampToViewport() {
      const b = this._getBounds();
      this.x = Math.max(b.minX, Math.min(b.maxX, this.x));
      if (this.mode === 'idle' || this.mode === 'walk') {
        this.y = b.groundY;
      } else {
        this.y = Math.max(b.minY, Math.min(b.groundY, this.y));
      }
      this._applyPosition();
    }

    _updateFacing(dx) {
      if (Math.abs(dx) > 2 && typeof this.renderer.setFacing === 'function') {
        this.renderer.setFacing(dx < 0 ? 'left' : 'right');
      }
    }

    _onFrame(dt, now) {
      if (this.mode === 'idle' || this.mode === 'drag') {
        return;
      }

      const b = this._getBounds();
      if (this.mode === 'walk') {
        this.y = b.groundY;
        const dx = this.targetX - this.x;
        const step = this.walkSpeed * dt;
        if (Math.abs(dx) <= step) {
          this.x = this.targetX;
          this._applyPosition();
          this._finishMotion();
        } else {
          this.x += Math.sign(dx) * step;
          this._updateFacing(dx);
          this._applyPosition();
        }
        return;
      }

      if (this.mode === 'leap') {
        this._leapElapsed += dt;
        const t = Math.min(1, this._leapElapsed / this._leapDuration);
        this.x = this._leapStartX + (this.targetX - this._leapStartX) * t;
        const arc = 4 * this._leapArcHeight * t * (1 - t);
        this.y = Math.max(b.minY, b.groundY - arc);

        if (typeof this.renderer.setPose === 'function') {
          this.renderer.setPose(t < 0.55 ? 'jump' : 'land');
        }

        this._applyPosition();
        if (t >= 1) {
          this.x = this.targetX;
          this.y = b.groundY;
          this._applyPosition();
          this._finishMotion();
        }
        return;
      }

      if (this.mode === 'fly' || this.mode === 'land') {
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.hypot(dx, dy);
        const speed = this.mode === 'land' ? this.landSpeed : this.flySpeed;
        const step = speed * dt;

        if (dist <= step) {
          this.x = this.targetX;
          this.y = this.targetY;
          this._applyPosition();
          this._finishMotion();
        } else {
          this.x += (dx / dist) * step;
          const glideBob = this.mode === 'fly' ? Math.sin(now / 260) * 0.45 : 0;
          this.y += (dy / dist) * step + glideBob;
          this._updateFacing(dx);
          this._applyPosition();
        }
      }
    }

    _finishMotion() {
      const cb = this._onArriveCallback;
      this.mode = 'idle';
      this._onArriveCallback = null;
      if (typeof cb === 'function') {
        cb();
      }
    }

    _applyPosition() {
      if (typeof this.renderer.setPosition === 'function') {
        this.renderer.setPosition(this.x, this.y);
      }
    }

    stop() {
      if (this._unsubscribe) {
        this._unsubscribe();
        this._unsubscribe = null;
      }
    }

    destroy() {
      this.stop();
      root.removeEventListener('resize', this._onResize);
    }
  }

  ns.MovementEngine = MovementEngine;
})(typeof globalThis !== 'undefined' ? globalThis : window);
