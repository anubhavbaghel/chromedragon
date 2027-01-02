(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * TerrainEngine renders a seamless, pointer-events-none dark-fantasy landscape
   * along the bottom of the viewport: low uneven highland grass on the left/center
   * that rises organically up a rocky mountain slope into a dramatic basalt cliff
   * on the right where Tairn perches.
   */
  class TerrainEngine {
    constructor(renderer, animationController) {
      this.renderer = renderer;
      this.animationController = animationController;

      this.pixelSize = 2;
      this.logicalH = 110; // 220px max height for rising mountain + cliff
      this.logicalW = 640;
      this.columns = [];
      this.particles = [];

      this.cliffImg = null;
      this.cliffReady = false;
      this.cliffUrl =
        (renderer && renderer.cliffUrl) ||
        (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL
          ? chrome.runtime.getURL('src/assets/sprites/props/stone_cliff.png')
          : 'src/assets/sprites/props/stone_cliff.png');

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
      this._loadCliffImage();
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

    _loadCliffImage() {
      const img = new Image();
      img.onload = () => {
        this.cliffImg = img;
        this.cliffReady = true;
        this._dirty = true;
      };
      img.src = this.cliffUrl;
    }

    _getCliffMetrics() {
      const vw = root.innerWidth || 1280;
      const scale = this.renderer ? this.renderer.scale || 1 : 1;
      const responsiveFactor = vw < 640 ? 0.72 : vw < 1024 ? 0.88 : 1;
      const dragonW = Math.round(220 * responsiveFactor * scale);
      const cliffWpx = Math.round(dragonW * 1.15);
      const cliffHpx = Math.round(cliffWpx * (260 / 380));
      const cliffCols = Math.round(cliffWpx / this.pixelSize);
      const cliffRows = Math.round(cliffHpx / this.pixelSize);
      return { cliffWpx, cliffHpx, cliffCols, cliffRows };
    }

    _rebuildGrid() {
      if (!this.canvasEl) return;
      const vw = root.innerWidth || 1280;
      this.logicalW = Math.max(160, Math.ceil(vw / this.pixelSize));
      this.canvasEl.width = this.logicalW;
      this.canvasEl.height = this.logicalH;
      if (this.ctx) this.ctx.imageSmoothingEnabled = false;

      const { cliffCols, cliffRows } = this._getCliffMetrics();
      const plateauRow = Math.max(16, this.logicalH - Math.round(cliffRows * 0.92));
      const meadowRow = this.logicalH - 9; // ~18px slim highland base on left

      const cliffStartX = Math.max(40, this.logicalW - cliffCols);
      const slopeLen = Math.max(36, Math.round(cliffCols * 0.65));
      const slopeStartX = Math.max(10, cliffStartX - slopeLen);

      const prev = this.columns;
      this.columns = new Array(this.logicalW);

      for (let x = 0; x < this.logicalW; x++) {
        const wave =
          Math.sin(x * 0.032) * 1.6 +
          Math.sin(x * 0.095 + 1.3) * 0.9 +
          Math.cos(x * 0.21) * 0.5;

        let baseRow;
        let isCliffRim = false;
        if (x < slopeStartX) {
          baseRow = meadowRow + wave;
        } else if (x < cliffStartX) {
          // Smooth S-curve mountain rise up into the cliff plateau
          const t = (x - slopeStartX) / slopeLen;
          const ease = t * t * (3 - 2 * t);
          baseRow = meadowRow + (plateauRow - meadowRow) * ease + wave * (1 - ease * 0.5);
        } else {
          baseRow = plateauRow + wave * 0.25;
          isCliffRim = true;
        }

        const surfaceY = Math.max(10, Math.min(this.logicalH - 4, Math.round(baseRow)));
        const hash = (x * 37 + 13) % 17;
        const existing = prev[x];
        this.columns[x] = {
          surfaceY,
          isCliffRim,
          tuftH: isCliffRim ? (hash % 3) + 1 : 4 + (hash % 5),
          hasStone: hash === 15 || isCliffRim,
          state: existing ? existing.state : 'lush',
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

    getCliffPerchLift() {
      const { cliffRows } = this._getCliffMetrics();
      return Math.round(cliffRows * 0.88) * this.pixelSize;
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

      const { cliffCols, cliffRows } = this._getCliffMetrics();
      const cliffX = Math.max(0, this.logicalW - cliffCols);
      const cliffY = Math.max(0, H - cliffRows);

      // 1. Draw seamless mountain-to-cliff rock body and grass across the full width
      for (let x = 0; x < this.columns.length; x++) {
        const col = this.columns[x];
        const sy = col.surfaceY;

        if (col.state === 'lush') {
          // Layered dark basalt mountain rock underneath
          ctx.fillStyle = '#0f1115';
          ctx.fillRect(x, sy + 3, 1, H - (sy + 3));
          // Subtle diagonal basalt strata & faceted rock shading on the rising slope
          const strata = (x + sy * 2) % 9 === 0;
          ctx.fillStyle = strata ? '#222734' : (x % 4 === 0 ? '#181c24' : '#14171f');
          ctx.fillRect(x, sy + 2, 1, Math.min(H - (sy + 2), 18));

          if (col.hasStone) {
            ctx.fillStyle = '#2d3342';
            ctx.fillRect(x, sy, 1, 2);
          }

          // Dense dark-fantasy grass growing up the mountain slope & onto the cliff rim
          if (!col.isCliffRim || x % 3 !== 0) {
            const tipY = Math.max(2, sy - col.tuftH);
            const midY = Math.floor((tipY + sy) / 2);
            ctx.fillStyle = '#1b291e';
            ctx.fillRect(x, midY, 1, sy - midY + 1);
            ctx.fillStyle = x % 3 === 0 ? '#29402b' : x % 2 === 0 ? '#375437' : '#2f4931';
            ctx.fillRect(x, tipY, 1, Math.max(1, midY - tipY + 1));
            if (col.tuftH >= 6 && x % 2 === 0) {
              ctx.fillStyle = '#476644';
              ctx.fillRect(x, tipY, 1, 2);
            }
            ctx.fillStyle = '#090b0f';
            ctx.fillRect(x, tipY - 1, 1, 1);
          }
        } else if (col.state === 'burning') {
          ctx.fillStyle = '#0d0c0f';
          ctx.fillRect(x, sy + 2, 1, H - (sy + 2));
          ctx.fillStyle = '#2b1610';
          ctx.fillRect(x, sy, 1, 2);
          const flicker = Math.sin(now * 0.025 + x * 1.4) > 0;
          const flameH = flicker ? 4 : 2;
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(x, Math.max(1, sy - flameH), 1, flameH);
          ctx.fillStyle = flicker ? '#fbbf24' : '#f59e0b';
          ctx.fillRect(x, Math.max(1, sy - (flameH - 1)), 1, 1);
        } else {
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

      // 2. Blend faceted stone_cliff.png rock face into the right mountain cliff
      if (this.cliffReady && this.cliffImg) {
        ctx.drawImage(this.cliffImg, cliffX, cliffY, cliffCols, cliffRows);
        // Re-draw grass tufts along the top-left slope junction so grass overlaps cliff seamlessly
        for (let x = cliffX; x < Math.min(this.logicalW, cliffX + Math.round(cliffCols * 0.45)); x++) {
          const col = this.columns[x];
          if (col && col.state === 'lush' && x % 2 === 0) {
            const sy = col.surfaceY + 2;
            const tipY = Math.max(2, sy - Math.min(3, col.tuftH));
            ctx.fillStyle = '#29402b';
            ctx.fillRect(x, tipY, 1, sy - tipY + 1);
            ctx.fillStyle = '#090b0f';
            ctx.fillRect(x, tipY - 1, 1, 1);
          }
        }
      }

      // 3. Rising ember & charcoal smoke particles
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
