(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * PixelDragonRenderer mounts an isolated Shadow DOM overlay containing a
   * crisp pixelated <canvas> (64x52 logical pixels) for Tairn's pixel-art rig.
   * Implements the same lifecycle contract as DragonRenderer.
   */
  class PixelDragonRenderer {
    constructor(options = {}) {
      this.hostId = options.hostId || 'dragon-companion-host';
      this.mountParent = options.mountParent || document.documentElement;
      this.cssUrl = options.cssUrl || this._resolveAssetUrl('src/styles/dragon.css');
      this.baseWidth = options.baseWidth || 224;
      this.scale = options.scale || 1;
      this.paletteName = options.paletteName || 'amber';

      this.hostEl = null;
      this.shadowRoot = null;
      this.viewportLayer = null;
      this.stageEl = null;
      this.canvasEl = null;
      this.svgEl = null; // Alias for InteractionController compatibility
      this.ctx = null;

      this._resizeHandler = null;
      this._state = {
        breatheY: 0,
        tailY: 0,
        wingY: 0,
        wingFlapUp: false,
        headY: 0,
        headX: 0,
        isBlinking: false
      };
    }

    _resolveAssetUrl(relativePath) {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
        return chrome.runtime.getURL(relativePath);
      }
      return relativePath;
    }

    async mount() {
      const existing = document.getElementById(this.hostId);
      if (existing) {
        return false;
      }

      const cssText = await this._fetchText(this.cssUrl);
      const art = ns.TairnPixelArt;
      if (!art) {
        throw new Error('TairnPixelArt asset not loaded');
      }

      this.hostEl = document.createElement('div');
      this.hostEl.id = this.hostId;
      this.hostEl.setAttribute('data-dragon-companion', 'true');
      this.hostEl.setAttribute('data-renderer', 'pixel');

      this.shadowRoot = this.hostEl.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = cssText;

      this.viewportLayer = document.createElement('div');
      this.viewportLayer.className = 'dc-viewport-layer';

      this.stageEl = document.createElement('div');
      this.stageEl.className = 'dc-dragon-stage';

      this.canvasEl = document.createElement('canvas');
      this.canvasEl.id = 'dragon-pixel-canvas';
      this.canvasEl.className = 'dc-pixel-canvas';
      this.canvasEl.width = art.WIDTH;
      this.canvasEl.height = art.HEIGHT;
      this.canvasEl.setAttribute('role', 'img');
      this.canvasEl.setAttribute('aria-label', 'Pixel-art Tairn dragon companion');

      this.ctx = this.canvasEl.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;

      // Expose canvas as hit target for InteractionController
      this.svgEl = this.canvasEl;

      this.stageEl.appendChild(this.canvasEl);
      this.viewportLayer.appendChild(this.stageEl);
      this.shadowRoot.appendChild(styleEl);
      this.shadowRoot.appendChild(this.viewportLayer);
      this.mountParent.appendChild(this.hostEl);

      this.updateResponsiveSize();
      this.renderFrame(this._state);

      this._resizeHandler = () => this.updateResponsiveSize();
      root.addEventListener('resize', this._resizeHandler, { passive: true });
      return true;
    }

    async _fetchText(url) {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to load ${url} (${res.status})`);
      }
      return res.text();
    }

    setPalette(name) {
      if (ns.TairnPixelArt && ns.TairnPixelArt.PALETTES[name]) {
        this.paletteName = name;
        this.renderFrame(this._state);
      }
    }

    getPartIds() {
      return ns.TairnPixelArt ? Object.keys(ns.TairnPixelArt.LAYERS) : [];
    }

    getPart(_id) {
      return this.canvasEl;
    }

    setScale(scale) {
      this.scale = Math.max(0.5, Math.min(2.2, Number(scale) || 1));
      this.updateResponsiveSize();
    }

    updateResponsiveSize() {
      if (!this.stageEl || !ns.TairnPixelArt) return;
      const vw = root.innerWidth || 1280;
      const responsiveFactor = vw < 640 ? 0.75 : vw < 1024 ? 0.88 : 1;
      // Snap width to integer multiples of 64px when close, or crisp scaled width
      const rawWidth = Math.round(this.baseWidth * responsiveFactor * this.scale);
      this.stageEl.style.setProperty('--dc-width', `${rawWidth}px`);
    }

    renderFrame(patch = {}) {
      Object.assign(this._state, patch);
      if (!this.ctx || !ns.TairnPixelArt) return;

      const { WIDTH, HEIGHT, PALETTES, LAYERS } = ns.TairnPixelArt;
      const palette = PALETTES[this.paletteName] || PALETTES.amber;
      const ctx = this.ctx;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      const s = this._state;
      const bY = Math.round(s.breatheY || 0);
      const tY = Math.round(s.tailY || 0);
      const wY = Math.round(s.wingY || 0);
      const hY = Math.round(s.headY || 0);
      const hX = Math.round(s.headX || 0);

      // 1. Ground shadow
      this._drawLayer(LAYERS.shadow, palette, 0, 0);

      // 2. Far wing
      this._drawLayer(LAYERS.wingBack, palette, 0, bY + (s.wingFlapUp ? -2 : wY));

      // 3. Articulated Morningstartail
      this._drawLayer(LAYERS.tailBase, palette, 0, tY);
      this._drawLayer(LAYERS.morningstarTail, palette, 0, tY * 2);

      // 4. Far legs
      this._drawLayer(LAYERS.legBackLeft, palette, 0, 0);
      this._drawLayer(LAYERS.legFrontLeft, palette, 0, 0);

      // 5. Muscular torso
      this._drawLayer(LAYERS.torso, palette, 0, bY);

      // 6. Neck, head & eye
      this._drawLayer(LAYERS.neckHead, palette, hX, bY + hY);
      this._drawLayer(
        s.isBlinking ? LAYERS.eyeBlink : LAYERS.eyeOpen,
        palette,
        hX,
        bY + hY
      );

      // 7. Foreground legs
      this._drawLayer(LAYERS.legBackRight, palette, 0, 0);
      this._drawLayer(LAYERS.legFrontRight, palette, 0, 0);

      // 8. Foreground scarred wing
      const wingLayer = s.wingFlapUp ? LAYERS.wingFrontFlap : LAYERS.wingFront;
      this._drawLayer(wingLayer, palette, 0, bY + (s.wingFlapUp ? 0 : wY));
    }

    _drawLayer(layer, palette, dx, dy) {
      if (!layer) return;
      const ctx = this.ctx;
      const ox = layer.ox + dx;
      const oy = layer.oy + dy;

      for (let r = 0; r < layer.rows.length; r++) {
        const row = layer.rows[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.') continue;
          const color = palette[ch];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(ox + c, oy + r, 1, 1);
        }
      }
    }

    destroy() {
      if (this._resizeHandler) {
        root.removeEventListener('resize', this._resizeHandler);
        this._resizeHandler = null;
      }
      if (this.hostEl && this.hostEl.parentNode) {
        this.hostEl.parentNode.removeChild(this.hostEl);
      }
      this.hostEl = null;
      this.shadowRoot = null;
      this.viewportLayer = null;
      this.stageEl = null;
      this.canvasEl = null;
      this.svgEl = null;
      this.ctx = null;
    }
  }

  ns.PixelDragonRenderer = PixelDragonRenderer;
})(typeof globalThis !== 'undefined' ? globalThis : window);
