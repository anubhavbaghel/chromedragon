(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * TerrainEngine renders a pointer-events-none uneven pixel-art grassy land
   * along the bottom edge of the viewport inside the Shadow DOM.
   * Supports fire scorching (lush -> burning -> scorched -> regrowth).
   */
  class TerrainEngine {
    constructor(renderer, animationController) {
      this.renderer = renderer;
      this.animationController = animationController;

      this.pixelSize = 3;
      this.logicalH = 22; // 22 * 3 = 66px tall strip
      this.logicalW = 420;
      this.columns = [];
      this.particles = [];

      this.canvasEl = null;
      this.ctx = null;
      this._unsubscribe = null;
      this._onResize = () => this._rebuildGrid();
      this._dirty = true;
    }

    mount() {
      if (!this.renderer || !this.renderer.viewportLayer || this.canvasEl) {
        return false;
      }

      this.canvasEl = document.createElement('canvas');
      this.canvasEl.id = 'dragon-terrain-canvas';
      this.canvasEl.className = 'dc-terrain-canvas';
      this.canvasEl.setAttribute('aria-hidden', 'true');

      this.ctx = this.canvasEl.getContext('2d');
      this._rebuildGrid();

      // Insert behind cliff (z-index 1) and dragon (z-index 2)
      this.renderer.viewportLayer.insertBefore(
        this.canvasEl,
        this.renderer.viewportLayer.firstChild
      );

      root.addEventListener('resize', this._onResize, { passive: true });
      this._unsubscribe = this.animationController.subscribeFrame((dt, now) => {
        this._onFrame(dt, now);
      });
      this._render(performance.now());
      return true;
    }

    _rebuildGrid() {
      if (!this.canvasEl) return;
      const vw = root.innerWidth || 1280;
      this.logicalW = Math.max(120, Math.ceil(vw / this.pixelSize));
      this.canvasEl.width = this.logicalW;
      this.canvasEl.height = this.logicalH;
      if (this.ctx) this.ctx.imageSmoothingEnabled = false;

      const prev = this.columns;
      this.columns = new Array(this.logicalW);
      for (let x = 0; x < this.logicalW; x++) {
        // Uneven rolling hill heightmap (surface row 7..13 from top of 22px strip)
        const wave =
          Math.sin(x * 0.045) * 2.1 +
          Math.sin(x * 0.13 + 1.4) * 1.1 +
          Math.cos(x * 0.27) * 0.6;
        const surfaceY = Math.max(6, Math.min(14, Math.round(10 + wave)));
        const existing = prev[x];
        this.columns[x] = {
          surfaceY,
          bladeH: 1 + ((x * 7 + 3) % 3),
          state: existing ? existing.state : 'lush', // 'lush' | 'burning' | 'scorched'
          timer: existing ? existing.timer : 0
        };
      }
      this._dirty = true;
    }

    /**
     * Returns terrain height (px from bottom of viewport) at viewport X.
     */
    getGroundHeightAt(viewportX) {
      const colIdx = Math.max(
        0,
        Math.min(this.logicalW - 1, Math.round(viewportX / this.pixelSize))
      );
      const col = this.columns[colIdx];
      if (!col) return 24;
      return (this.logicalH - col.surfaceY) * this.pixelSize;
    }

    /**
     * Ignites and scorches grass around viewportX.
     */
    scorchAt(viewportX, radiusPx = 115) {
      const cx = Math.round(viewportX / this.pixelSize);
      const rCols = Math.max(4, Math.round(radiusPx / this.pixelSize));
      const start = Math.max(0, cx - rCols);
      const end = Math.min(this.logicalW - 1, cx + rCols);

      for (let x = start; x <= end; x++) {
        const dist = Math.abs(x - cx) / rCols;
        if (dist <= 0.85 || Math.random() < 0.5) {
          const col = this.columns[x];
          col.state = 'burning';
          col.timer = 1.3 + Math.random() * 1.1;
          if (Math.random() < 0.45) {
            this.particles.push({
              x,
              y: col.surfaceY - 1,
              vy: -(4 + Math.random() * 6),
              life: 0.45 + Math.random() * 0.45,
              maxLife: 0.9
            });
          }
        }
      }
      this._dirty = true;
    }

    _onFrame(dt, now) {
      let active = false;

      for (let x = 0; x < this.columns.length; x++) {
        const col = this.columns[x];
        if (col.state === 'burning') {
          active = true;
          col.timer -= dt;
          if (Math.random() < 0.08) {
            this.particles.push({
              x,
              y: col.surfaceY - 1,
              vy: -(5 + Math.random() * 7),
              life: 0.35 + Math.random() * 0.4,
              maxLife: 0.75
            });
          }
          if (col.timer <= 0) {
            col.state = 'scorched';
            col.timer = 12 + Math.random() * 6; // Regrows after 12-18s
          }
        } else if (col.state === 'scorched') {
          active = true;
          col.timer -= dt;
          if (col.timer <= 0) {
            col.state = 'lush';
            col.timer = 0;
          }
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        active = true;
        const p = this.particles[i];
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      if (active || this._dirty) {
        this._render(now);
        this._dirty = false;
      }
    }

    _render(now) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const H = this.logicalH;
      ctx.clearRect(0, 0, this.logicalW, H);

      for (let x = 0; x < this.columns.length; x++) {
        const col = this.columns[x];
        const sy = col.surfaceY;

        if (col.state === 'lush') {
          // Earth base
          ctx.fillStyle = '#241b16';
          ctx.fillRect(x, sy + 2, 1, H - (sy + 2));
          ctx.fillStyle = '#33261d';
          ctx.fillRect(x, sy + 1, 1, 2);
          // Grass turf & swaying blades
          ctx.fillStyle = x % 3 === 0 ? '#2f5230' : '#3a6636';
          ctx.fillRect(x, sy, 1, 2);
          ctx.fillStyle = x % 2 === 0 ? '#4c8041' : '#3f6e39';
          ctx.fillRect(x, Math.max(0, sy - col.bladeH), 1, col.bladeH);
        } else if (col.state === 'burning') {
          // Charred base + flickering fire blades
          ctx.fillStyle = '#181414';
          ctx.fillRect(x, sy + 1, 1, H - (sy + 1));
          ctx.fillStyle = '#3d1e10';
          ctx.fillRect(x, sy, 1, 2);
          const flicker = Math.sin(now * 0.025 + x * 1.7) > 0;
          ctx.fillStyle = flicker ? '#f59e0b' : '#ef4444';
          ctx.fillRect(x, Math.max(0, sy - 2), 1, 2);
          if (flicker && x % 2 === 0) {
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(x, Math.max(0, sy - 3), 1, 1);
          }
        } else {
          // Scorched ash earth
          ctx.fillStyle = '#141214';
          ctx.fillRect(x, sy + 1, 1, H - (sy + 1));
          ctx.fillStyle = col.timer > 8 ? '#261d1a' : '#2c3024';
          ctx.fillRect(x, sy, 1, 1);
          // Occasional cooling ember
          if (col.timer > 10 && (x + Math.floor(now / 250)) % 11 === 0) {
            ctx.fillStyle = '#b45309';
            ctx.fillRect(x, sy, 1, 1);
          }
        }
      }

      // Rising fire/smoke particles
      for (const p of this.particles) {
        const ratio = p.life / p.maxLife;
        ctx.fillStyle = ratio > 0.5 ? '#fbbf24' : '#4b5563';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
    }

    destroy() {
      if (this._unsubscribe) {
        this._unsubscribe();
        this._unsubscribe = null;
      }
      root.removeEventListener('resize', this._onResize);
      if (this.canvasEl && this.canvasEl.parentNode) {
        this.canvasEl.parentNode.removeChild(this.canvasEl);
      }
      this.canvasEl = null;
      this.ctx = null;
      this.columns = [];
      this.particles = [];
    }
  }

  ns.TerrainEngine = TerrainEngine;
})(typeof globalThis !== 'undefined' ? globalThis : window);
