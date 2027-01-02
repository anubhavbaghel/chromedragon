(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * TerrainEngine renders a pointer-events-none uneven dark-fantasy pixel-art
   * highland grass & basalt earth strip matching Tairn's 64-bit palette.
   * Supports fire scorching (lush -> burning -> scorched -> regrowth).
   */
  class TerrainEngine {
    constructor(renderer, animationController) {
      this.renderer = renderer;
      this.animationController = animationController;

      this.pixelSize = 2;
      this.logicalH = 36; // 36 * 2 = 72px tall strip
      this.logicalW = 640;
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
      this.logicalW = Math.max(160, Math.ceil(vw / this.pixelSize));
      this.canvasEl.width = this.logicalW;
      this.canvasEl.height = this.logicalH;
      if (this.ctx) this.ctx.imageSmoothingEnabled = false;

      const prev = this.columns;
      this.columns = new Array(this.logicalW);
      for (let x = 0; x < this.logicalW; x++) {
        // Multi-octave uneven highland slope
        const wave =
          Math.sin(x * 0.028) * 3.2 +
          Math.sin(x * 0.085 + 1.3) * 1.6 +
          Math.cos(x * 0.19) * 0.8;
        const surfaceY = Math.max(10, Math.min(24, Math.round(17 + wave)));
        const hash = ((x * 37 + 13) % 17);
        const existing = prev[x];
        this.columns[x] = {
          surfaceY,
          tuftH: hash < 5 ? 3 : hash < 11 ? 2 : 1,
          hasStone: hash === 15 || hash === 16,
          state: existing ? existing.state : 'lush',
          timer: existing ? existing.timer : 0
        };
      }
      this._dirty = true;
    }

    getGroundHeightAt(viewportX) {
      const colIdx = Math.max(
        0,
        Math.min(this.logicalW - 1, Math.round(viewportX / this.pixelSize))
      );
      const col = this.columns[colIdx];
      if (!col) return 32;
      return (this.logicalH - col.surfaceY) * this.pixelSize;
    }

    scorchAt(viewportX, radiusPx = 125) {
      const cx = Math.round(viewportX / this.pixelSize);
      const rCols = Math.max(6, Math.round(radiusPx / this.pixelSize));
      const start = Math.max(0, cx - rCols);
      const end = Math.min(this.logicalW - 1, cx + rCols);

      for (let x = start; x <= end; x++) {
        const dist = Math.abs(x - cx) / rCols;
        if (dist <= 0.85 || Math.random() < 0.5) {
          const col = this.columns[x];
          col.state = 'burning';
          col.timer = 1.4 + Math.random() * 1.2;
          if (Math.random() < 0.35) {
            this.particles.push({
              x,
              y: col.surfaceY - 2,
              vy: -(6 + Math.random() * 8),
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
          if (Math.random() < 0.06) {
            this.particles.push({
              x,
              y: col.surfaceY - 2,
              vy: -(7 + Math.random() * 9),
              life: 0.35 + Math.random() * 0.45,
              maxLife: 0.8
            });
          }
          if (col.timer <= 0) {
            col.state = 'scorched';
            col.timer = 12 + Math.random() * 6;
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
          // Deep basalt-earth strata matching stone_cliff.png
          ctx.fillStyle = '#0f1115';
          ctx.fillRect(x, sy + 5, 1, H - (sy + 5));
          ctx.fillStyle = (x % 5 === 0) ? '#1a1d24' : '#16181e';
          ctx.fillRect(x, sy + 3, 1, 3);
          ctx.fillStyle = '#24211e';
          ctx.fillRect(x, sy + 2, 1, 1);

          // Occasional embedded dark rock pebble
          if (col.hasStone) {
            ctx.fillStyle = '#313744';
            ctx.fillRect(x, sy + 1, 1, 2);
            ctx.fillStyle = '#485060';
            ctx.fillRect(x, sy, 1, 1);
          }

          // Muted dark-fantasy moss & highland grass turf + 1px dark outline
          ctx.fillStyle = '#1b291e';
          ctx.fillRect(x, sy + 1, 1, 2);
          ctx.fillStyle = (x % 3 === 0) ? '#273b29' : '#314932';
          ctx.fillRect(x, sy, 1, 1);

          const tipY = Math.max(1, sy - col.tuftH);
          ctx.fillStyle = (x % 2 === 0) ? '#3d593c' : '#2f4731';
          ctx.fillRect(x, tipY, 1, col.tuftH);

          // 1px dark outline on grass tip for crisp 64-bit pixel look
          ctx.fillStyle = '#090b0f';
          ctx.fillRect(x, tipY - 1, 1, 1);
        } else if (col.state === 'burning') {
          // Charred basalt soil + outlined fire tufts
          ctx.fillStyle = '#0d0c0f';
          ctx.fillRect(x, sy + 2, 1, H - (sy + 2));
          ctx.fillStyle = '#2b1610';
          ctx.fillRect(x, sy, 1, 2);

          const flicker = Math.sin(now * 0.025 + x * 1.4) > 0;
          const flameH = flicker ? 3 : 2;
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(x, Math.max(1, sy - flameH), 1, flameH);
          ctx.fillStyle = flicker ? '#fbbf24' : '#f59e0b';
          ctx.fillRect(x, Math.max(1, sy - (flameH - 1)), 1, 1);
        } else {
          // Scorched obsidian ash & cooling ember cracks
          ctx.fillStyle = '#0b0b0e';
          ctx.fillRect(x, sy + 2, 1, H - (sy + 2));
          ctx.fillStyle = '#161519';
          ctx.fillRect(x, sy, 1, 2);
          if (col.timer > 9 && (x + Math.floor(now / 260)) % 13 === 0) {
            ctx.fillStyle = '#b45309';
            ctx.fillRect(x, sy, 1, 1);
          } else {
            ctx.fillStyle = '#07080a';
            ctx.fillRect(x, sy - 1, 1, 1);
          }
        }
      }

      // Rising ember & charcoal smoke particles
      for (const p of this.particles) {
        const ratio = p.life / p.maxLife;
        ctx.fillStyle = ratio > 0.55 ? '#fbbf24' : ratio > 0.25 ? '#9ca3af' : '#374151';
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
