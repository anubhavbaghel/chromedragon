(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * SpriteDragonRenderer mounts an isolated Shadow DOM overlay rendering
   * Tairn's transparent PNG sprite(s) with crisp pixel scaling and an
   * articulated eyelid overlay for blinking.
   */
  class SpriteDragonRenderer {
    constructor(options = {}) {
      this.hostId = options.hostId || 'dragon-companion-host';
      this.mountParent = options.mountParent || document.documentElement;
      this.spriteUrl = options.spriteUrl || this._resolveAssetUrl('src/assets/sprites/tairn_idle.png');
      this.cssUrl = options.cssUrl || this._resolveAssetUrl('src/styles/dragon.css');
      this.baseWidth = options.baseWidth || 240;
      this.scale = options.scale || 1;

      this.hostEl = null;
      this.shadowRoot = null;
      this.viewportLayer = null;
      this.stageEl = null;
      this.rigEl = null;
      this.imgEl = null;
      this.eyelidEl = null;
      this.svgEl = null; // Alias for InteractionController hit-target compatibility
      this._resizeHandler = null;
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

      this.hostEl = document.createElement('div');
      this.hostEl.id = this.hostId;
      this.hostEl.setAttribute('data-dragon-companion', 'true');
      this.hostEl.setAttribute('data-renderer', 'sprite');

      this.shadowRoot = this.hostEl.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = cssText;

      this.viewportLayer = document.createElement('div');
      this.viewportLayer.className = 'dc-viewport-layer';

      this.stageEl = document.createElement('div');
      this.stageEl.className = 'dc-dragon-stage';

      this.rigEl = document.createElement('div');
      this.rigEl.id = 'dragon-sprite-rig';
      this.rigEl.className = 'dc-sprite-rig';

      this.imgEl = document.createElement('img');
      this.imgEl.id = 'dragon-sprite-img';
      this.imgEl.className = 'dc-sprite-img';
      this.imgEl.src = this.spriteUrl;
      this.imgEl.alt = 'Tairn dragon companion';
      this.imgEl.draggable = false;

      this.eyelidEl = document.createElement('div');
      this.eyelidEl.id = 'dragon-sprite-eyelid';
      this.eyelidEl.className = 'dc-sprite-eyelid';
      this.eyelidEl.setAttribute('aria-hidden', 'true');

      this.svgEl = this.rigEl;

      this.rigEl.appendChild(this.imgEl);
      this.rigEl.appendChild(this.eyelidEl);
      this.stageEl.appendChild(this.rigEl);
      this.viewportLayer.appendChild(this.stageEl);
      this.shadowRoot.appendChild(styleEl);
      this.shadowRoot.appendChild(this.viewportLayer);
      this.mountParent.appendChild(this.hostEl);

      this.updateResponsiveSize();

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

    setSprite(url) {
      if (this.imgEl) {
        this.imgEl.src = url;
      }
    }

    getPartIds() {
      return ['dragon-sprite-rig', 'dragon-sprite-img', 'dragon-sprite-eyelid'];
    }

    getPart(id) {
      if (!this.shadowRoot) return null;
      return this.shadowRoot.getElementById(id);
    }

    setScale(scale) {
      this.scale = Math.max(0.4, Math.min(2.2, Number(scale) || 1));
      this.updateResponsiveSize();
    }

    updateResponsiveSize() {
      if (!this.stageEl) return;
      const vw = root.innerWidth || 1280;
      const responsiveFactor = vw < 640 ? 0.72 : vw < 1024 ? 0.88 : 1;
      const widthPx = Math.round(this.baseWidth * responsiveFactor * this.scale);
      this.stageEl.style.setProperty('--dc-width', `${widthPx}px`);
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
      this.rigEl = null;
      this.imgEl = null;
      this.eyelidEl = null;
      this.svgEl = null;
    }
  }

  ns.SpriteDragonRenderer = SpriteDragonRenderer;
})(typeof globalThis !== 'undefined' ? globalThis : window);
