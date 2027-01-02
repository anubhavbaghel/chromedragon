(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * MovementEngine handles smooth requestAnimationFrame locomotion across the
   * viewport: parabolic Jump & Land, multi-style curved Dragon Flight
   * (power climb, soar glide, flap-and-glide cruise, dive-swoop & air-brake land),
   * drag-and-drop positioning, and viewport resize clamping.
   */
  class MovementEngine {
    constructor(renderer, animationController, terrainEngine = null) {
      this.renderer = renderer;
      this.animationController = animationController;
      this.terrainEngine = terrainEngine;

      this.mode = 'idle'; // 'idle' | 'walk' | 'leap' | 'fly' | 'land' | 'drag'
      this.flightStyle = 'cruise'; // 'climb' | 'soar' | 'cruise' | 'dive'
      this.x = 0;
      this.y = 0;
      this.targetX = 0;
      this.targetY = 0;
      this.walkSpeed = 68;
      this.landSpeed = 165;

      // Parabolic leap state
      this._leapStartX = 0;
      this._leapStartY = 0;
      this._leapElapsed = 0;
      this._leapDuration = 0.95;
      this._leapArcHeight = 120;

      // Curved Bezier flight state
      this._flyStartX = 0;
      this._flyStartY = 0;
      this._flyCtrlX = 0;
      this._flyCtrlY = 0;
      this._flyElapsed = 0;
      this._flyDuration = 2.2;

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
      const groundY = Math.max(minY, vh - dims.height - cliffLift);
      const homeX = Math.max(minX, vw - dims.width - 24);
      return { minX, maxX, minY, groundY, homeX, dims, vw, vh };
    }

    getGroundYAt(x) {
      const b = this._getBounds();
      if (x >= b.homeX - 50) {
        return b.groundY; // Cliff summit
      }
      // Webpage floor when away from cliff
      return Math.max(b.minY, b.vh - b.dims.height - 10);
    }

    walkTo(targetX, onArrive = null) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, targetX));
      this.targetY = b.groundY;
      this.mode = 'walk';
      this._onArriveCallback = onArrive;
      this._setPitch(0);
      this._updateFacing(this.targetX - this.x);
    }

    jumpTo(targetX, onArrive = null) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, targetX));
      this.targetY = this.getGroundYAt(this.targetX);
      this._leapStartX = this.x;
      this._leapStartY = this.y;
      this._leapElapsed = 0;
      const dist = Math.abs(this.targetX - this.x);
      this._leapDuration = Math.max(0.75, Math.min(1.35, 0.65 + dist / 550));
      this._leapArcHeight = Math.max(75, Math.min(170, 60 + dist * 0.18));
      this.mode = 'leap';
      this._onArriveCallback = onArrive;
      this._setPitch(0);
      this._updateFacing(this.targetX - this.x);
    }

    /**
     * Curved Bezier flight with dynamic pitch & flap-glide rhythm.
     * style: 'climb' | 'soar' | 'cruise' | 'dive'
     */
    flyTo(targetX, targetY, onArrive = null, options = {}) {
      const b = this._getBounds();
      this.targetX = Math.max(b.minX, Math.min(b.maxX, targetX));
      this.targetY = Math.max(b.minY, Math.min(b.groundY, targetY));
      this.flightStyle = options.style || 'cruise';

      this._flyStartX = this.x;
      this._flyStartY = this.y;
      this._flyElapsed = 0;

      const midX = (this.x + this.targetX) * 0.5;
      const midY = (this.y + this.targetY) * 0.5;
      const dist = Math.hypot(this.targetX - this.x, this.targetY - this.y);

      if (this.flightStyle === 'climb') {
        this._flyCtrlX = this.x + (this.targetX - this.x) * 0.25;
        this._flyCtrlY = Math.max(b.minY, this.targetY - 25);
        this._flyDuration = Math.max(1.1, Math.min(2.2, dist / 190));
      } else if (this.flightStyle === 'soar') {
        this._flyCtrlX = midX;
        this._flyCtrlY = Math.max(b.minY, midY - 70);
        this._flyDuration = Math.max(1.8, Math.min(3.4, dist / 145));
      } else if (this.flightStyle === 'dive') {
        this._flyCtrlX = this.x + (this.targetX - this.x) * 0.72;
        this._flyCtrlY = Math.min(b.groundY, this.y + (this.targetY - this.y) * 0.2);
        this._flyDuration = Math.max(0.85, Math.min(1.6, dist / 280));
      } else {
        // 'cruise' flap-and-glide arc
        this._flyCtrlX = midX;
        this._flyCtrlY = Math.max(b.minY, midY - (45 + Math.random() * 55));
        this._flyDuration = Math.max(1.5, Math.min(3.0, dist / 165));
      }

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
      this._setPitch(-8);
      if (typeof this.renderer.setPose === 'function') {
        this.renderer.setPose('land');
      }
    }

    returnToCliff(onArrive = null) {
      const b = this._getBounds();
      this.flyTo(
        b.homeX,
        b.groundY,
        () => {
          this._setPitch(0);
          if (typeof onArrive === 'function') onArrive();
        },
        { style: 'dive' }
      );
    }

    stopMoving() {
      this.mode = 'idle';
      this._onArriveCallback = null;
      this._setPitch(0);
    }

    startDrag() {
      this.mode = 'drag';
      this._onArriveCallback = null;
      this._setPitch(0);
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
      if (this.mode === 'idle' || this.mode === 'walk' || this.mode === 'leap') {
        this.y = b.groundY;
      } else {
        this.y = Math.max(b.minY, Math.min(b.groundY, this.y));
      }
      this._applyPosition();
    }

    _updateFacing(dx, threshold = 2) {
      if (Math.abs(dx) > threshold && typeof this.renderer.setFacing === 'function') {
        this.renderer.setFacing(dx < 0 ? 'left' : 'right');
      }
    }

    _setPitch(deg) {
      if (typeof this.renderer.setPitch === 'function') {
        this.renderer.setPitch(deg);
      }
    }

    _onFrame(dt, now) {
      if (this.mode === 'idle' || this.mode === 'drag') {
        return;
      }

      const b = this._getBounds();
      if (this.mode === 'walk') {
        this.y = this.getGroundYAt(this.x);
        const dx = this.targetX - this.x;
        const step = this.walkSpeed * dt;
        if (Math.abs(dx) <= step) {
          this.x = this.targetX;
          this.y = this.getGroundYAt(this.x);
          this._applyPosition();
          this._finishMotion();
        } else {
          this.x += Math.sign(dx) * step;
          this.y = this.getGroundYAt(this.x);
          this._updateFacing(dx);
          this._applyPosition();
        }
        return;
      }

      if (this.mode === 'leap') {
        this._leapElapsed += dt;
        const t = Math.min(1, this._leapElapsed / this._leapDuration);
        this.x = this._leapStartX + (this.targetX - this._leapStartX) * t;
        const baseY = this._leapStartY + (this.targetY - this._leapStartY) * t;
        const arc = 4 * this._leapArcHeight * t * (1 - t);
        this.y = Math.max(b.minY, baseY - arc);

        if (typeof this.renderer.setPose === 'function') {
          if (t < 0.14) {
            this.renderer.setPose('stretch'); // Crouch-coil anticipation
          } else if (t < 0.6) {
            this.renderer.setPose('jump');
          } else if (t < 0.88) {
            this.renderer.setPose('land');
          } else {
            this.renderer.setPose('stretch'); // Heavy touchdown absorb
          }
        }
        this._setPitch(t < 0.14 ? 4 : t < 0.52 ? -9 : t < 0.88 ? 5 : 0);

        this._applyPosition();
        if (t >= 1) {
          this.x = this.targetX;
          this.y = this.targetY;
          this._setPitch(0);
          this._applyPosition();
          this._finishMotion();
        }
        return;
      }

      if (this.mode === 'fly') {
        this._flyElapsed += dt;
        const rawT = Math.min(1, this._flyElapsed / this._flyDuration);
        // Easing: dive accelerates; climb/soar/cruise use smooth sine ease
        const t =
          this.flightStyle === 'dive'
            ? rawT * rawT
            : 0.5 - Math.cos(Math.PI * rawT) * 0.5;

        const prevX = this.x;
        const prevY = this.y;
        const omt = 1 - t;
        this.x =
          omt * omt * this._flyStartX +
          2 * omt * t * this._flyCtrlX +
          t * t * this.targetX;
        this.y =
          omt * omt * this._flyStartY +
          2 * omt * t * this._flyCtrlY +
          t * t * this.targetY;

        const vx = this.x - prevX;
        const vy = this.y - prevY;
        this._updateFacing(vx, 0.25);

        // Dynamic aerodynamic pitch & 16-frame wingbeat/dive choreography
        if (this.flightStyle === 'soar') {
          this._setPitch(Math.max(-6, Math.min(8, vy * 1.2)));
          if (typeof this.renderer.setPose === 'function') {
            this.renderer.setPose(rawT > 0.45 && rawT < 0.78 ? 'fly_10' : 'fly_04');
          }
        } else if (this.flightStyle === 'dive') {
          this._setPitch(0); // Dive frames already carry authentic body angle
          if (typeof this.renderer.setPose === 'function') {
            if (rawT < 0.18) {
              this.renderer.setPose('fly_12');
            } else if (rawT < 0.68) {
              this.renderer.setPose('fly_13');
            } else if (rawT < 0.85) {
              this.renderer.setPose('fly_14');
            } else {
              this.renderer.setPose('fly_15');
            }
          }
        } else {
          // 'climb' or 'cruise': continuous 11-frame wingbeats (with subtle soar bank at crest)
          const pitch = this.flightStyle === 'climb' ? -8 : Math.max(-6, Math.min(8, vy * 1.2));
          this._setPitch(pitch);
          if (typeof this.renderer.setPose === 'function') {
            if (this.flightStyle === 'climb' && rawT < 0.22) {
              this.renderer.setPose('fly_00');
            } else {
              const frames = [
                'fly_01', 'fly_02', 'fly_03', 'fly_04',
                'fly_05', 'fly_06', 'fly_07', 'fly_08',
                'fly_09', 'fly_10', 'fly_11'
              ];
              this.renderer.setPose(frames[Math.floor(now / 95) % frames.length]);
            }
          }
        }

        this._applyPosition();
        if (rawT >= 1) {
          this.x = this.targetX;
          this.y = this.targetY;
          this._setPitch(0);
          this._applyPosition();
          this._finishMotion();
        }
        return;
      }

      if (this.mode === 'land') {
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.hypot(dx, dy);
        const step = this.landSpeed * dt;
        this._setPitch(-8);

        if (dist <= step) {
          this.x = this.targetX;
          this.y = this.targetY;
          this._setPitch(0);
          this._applyPosition();
          this._finishMotion();
        } else {
          this.x += (dx / dist) * step;
          this.y += (dy / dist) * step;
          this._applyPosition();
        }
      }
    }

    _finishMotion() {
      const cb = this._onArriveCallback;
      this.mode = 'idle';
      this._onArriveCallback = null;
      this._setPitch(0);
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
