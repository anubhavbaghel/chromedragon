(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  const ARTICULATED_IDS = [
    'dragon-root',
    'dragon-shadow',
    'dragon-wing-back',
    'dragon-wing-back-membrane',
    'dragon-wing-back-arm',
    'dragon-tail',
    'dragon-tail-base',
    'dragon-tail-mid',
    'dragon-tail-tip',
    'dragon-leg-back-left',
    'dragon-leg-front-left',
    'dragon-torso',
    'dragon-neck-head',
    'dragon-neck',
    'dragon-head',
    'dragon-horns',
    'dragon-jaw-lower',
    'dragon-snout',
    'dragon-eye-right',
    'dragon-eyelid-right',
    'dragon-leg-back-right',
    'dragon-leg-front-right',
    'dragon-wing-front',
    'dragon-wing-front-membrane',
    'dragon-wing-front-arm'
  ];

  /**
   * DragonRenderer mounts an isolated Shadow DOM overlay, injects the layered SVG
   * dragon and styles, manages responsive scaling, and exposes articulated parts.
   */
  class DragonRenderer {
    constructor(options = {}) {
      this.hostId = options.hostId || 'dragon-companion-host';
      this.mountParent = options.mountParent || document.documentElement;
      this.svgUrl = options.svgUrl || this._resolveAssetUrl('src/assets/dragon.svg');
      this.cssUrl = options.cssUrl || this._resolveAssetUrl('src/styles/dragon.css');
      this.baseWidth = options.baseWidth || 220;
      this.scale = options.scale || 0.8;

      this.hostEl = null;
      this.shadowRoot = null;
      this.viewportLayer = null;
      this.stageEl = null;
      this.svgEl = null;
      this.parts = new Map();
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

      const [cssText, svgText] = await Promise.all([
        this._fetchText(this.cssUrl),
        this._fetchText(this.svgUrl)
      ]);

      this.hostEl = document.createElement('div');
      this.hostEl.id = this.hostId;
      this.hostEl.setAttribute('data-dragon-companion', 'true');

      this.shadowRoot = this.hostEl.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = cssText;

      this.viewportLayer = document.createElement('div');
      this.viewportLayer.className = 'dc-viewport-layer';

      this.stageEl = document.createElement('div');
      this.stageEl.className = 'dc-dragon-stage';

      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgText, 'image/svg+xml');
      const parsedSvg = svgDoc.documentElement;
      if (!parsedSvg || parsedSvg.nodeName.toLowerCase() !== 'svg') {
        throw new Error('Failed to parse dragon.svg');
      }

      this.svgEl = document.importNode(parsedSvg, true);
      this.stageEl.appendChild(this.svgEl);
      this.viewportLayer.appendChild(this.stageEl);
      this.shadowRoot.appendChild(styleEl);
      this.shadowRoot.appendChild(this.viewportLayer);

      this.mountParent.appendChild(this.hostEl);

      this._indexParts();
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

    _indexParts() {
      this.parts.clear();
      if (!this.shadowRoot) return;
      for (const id of ARTICULATED_IDS) {
        const el = this.shadowRoot.getElementById(id);
        if (el) {
          this.parts.set(id, el);
        }
      }
    }

    getPart(id) {
      return this.parts.get(id) || null;
    }

    getPartIds() {
      return Array.from(this.parts.keys());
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

    setPosition(x, y) {
      if (!this.stageEl) return;
      this.stageEl.style.left = `${x}px`;
      this.stageEl.style.top = `${y}px`;
      this.stageEl.style.right = 'auto';
      this.stageEl.style.bottom = 'auto';
    }

    resetCornerPosition() {
      if (!this.stageEl) return;
      this.stageEl.style.left = '';
      this.stageEl.style.top = '';
      this.stageEl.style.right = '24px';
      this.stageEl.style.bottom = '16px';
    }

    destroy() {
      if (this._resizeHandler) {
        root.removeEventListener('resize', this._resizeHandler);
        this._resizeHandler = null;
      }
      if (this.hostEl && this.hostEl.parentNode) {
        this.hostEl.parentNode.removeChild(this.hostEl);
      }
      this.parts.clear();
      this.hostEl = null;
      this.shadowRoot = null;
      this.viewportLayer = null;
      this.stageEl = null;
      this.svgEl = null;
    }
  }

  ns.DragonRenderer = DragonRenderer;
})(typeof globalThis !== 'undefined' ? globalThis : window);
