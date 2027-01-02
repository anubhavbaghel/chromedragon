(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  const DEFAULT_POSES = {
    idle: 'src/assets/sprites/idle/tairn_idle_00.png',
    idle_00: 'src/assets/sprites/idle/tairn_idle_00.png',
    idle_01: 'src/assets/sprites/idle/tairn_idle_01.png',
    idle_02: 'src/assets/sprites/idle/tairn_idle_02.png',
    idle_03: 'src/assets/sprites/idle/tairn_idle_03.png',
    idle_04: 'src/assets/sprites/idle/tairn_idle_04.png',
    idle_05: 'src/assets/sprites/idle/tairn_idle_05.png',
    snort_00: 'src/assets/sprites/snort/tairn_snort_00.png',
    snort_01: 'src/assets/sprites/snort/tairn_snort_01.png',
    snort_02: 'src/assets/sprites/snort/tairn_snort_02.png',
    snort_03: 'src/assets/sprites/snort/tairn_snort_03.png',
    snort_04: 'src/assets/sprites/snort/tairn_snort_04.png',
    snort_05: 'src/assets/sprites/snort/tairn_snort_05.png',
    fly_up: 'src/assets/sprites/tairn_fly_up.png',
    fly_mid: 'src/assets/sprites/tairn_fly_mid.png',
    fly_down: 'src/assets/sprites/tairn_fly_down.png',
    fly_00: 'src/assets/sprites/fly/tairn_fly_00.png',
    fly_01: 'src/assets/sprites/fly/tairn_fly_01.png',
    fly_02: 'src/assets/sprites/fly/tairn_fly_02.png',
    fly_03: 'src/assets/sprites/fly/tairn_fly_03.png',
    fly_04: 'src/assets/sprites/fly/tairn_fly_04.png',
    fly_05: 'src/assets/sprites/fly/tairn_fly_05.png',
    fly_06: 'src/assets/sprites/fly/tairn_fly_06.png',
    fly_07: 'src/assets/sprites/fly/tairn_fly_07.png',
    fly_08: 'src/assets/sprites/fly/tairn_fly_08.png',
    fly_09: 'src/assets/sprites/fly/tairn_fly_09.png',
    fly_10: 'src/assets/sprites/fly/tairn_fly_10.png',
    fly_11: 'src/assets/sprites/fly/tairn_fly_11.png',
    fly_12: 'src/assets/sprites/fly/tairn_fly_12.png',
    fly_13: 'src/assets/sprites/fly/tairn_fly_13.png',
    fly_14: 'src/assets/sprites/fly/tairn_fly_14.png',
    fly_15: 'src/assets/sprites/fly/tairn_fly_15.png',
    sleep: 'src/assets/sprites/sleep/tairn_sleep_04.png',
    sleep_00: 'src/assets/sprites/sleep/tairn_sleep_00.png',
    sleep_01: 'src/assets/sprites/sleep/tairn_sleep_01.png',
    sleep_02: 'src/assets/sprites/sleep/tairn_sleep_02.png',
    sleep_03: 'src/assets/sprites/sleep/tairn_sleep_03.png',
    sleep_04: 'src/assets/sprites/sleep/tairn_sleep_04.png',
    sleep_05: 'src/assets/sprites/sleep/tairn_sleep_05.png',
    sleep_06: 'src/assets/sprites/sleep/tairn_sleep_06.png',
    roar: 'src/assets/sprites/roar/tairn_roar_05.png',
    roar_00: 'src/assets/sprites/roar/tairn_roar_00.png',
    roar_01: 'src/assets/sprites/roar/tairn_roar_01.png',
    roar_02: 'src/assets/sprites/roar/tairn_roar_02.png',
    roar_03: 'src/assets/sprites/roar/tairn_roar_03.png',
    roar_04: 'src/assets/sprites/roar/tairn_roar_04.png',
    roar_05: 'src/assets/sprites/roar/tairn_roar_05.png',
    roar_06: 'src/assets/sprites/roar/tairn_roar_06.png',
    roar_07: 'src/assets/sprites/roar/tairn_roar_07.png',
    roar_08: 'src/assets/sprites/roar/tairn_roar_08.png',
    roar_09: 'src/assets/sprites/roar/tairn_roar_09.png',
    roar_10: 'src/assets/sprites/roar/tairn_roar_10.png',
    roar_11: 'src/assets/sprites/roar/tairn_roar_11.png',
    sit: 'src/assets/sprites/sit/tairn_sit_03.png',
    sit_00: 'src/assets/sprites/sit/tairn_sit_00.png',
    sit_01: 'src/assets/sprites/sit/tairn_sit_01.png',
    sit_02: 'src/assets/sprites/sit/tairn_sit_02.png',
    sit_03: 'src/assets/sprites/sit/tairn_sit_03.png',
    sit_04: 'src/assets/sprites/sit/tairn_sit_04.png',
    snort: 'src/assets/sprites/tairn_snort.png',
    tail_whip: 'src/assets/sprites/tairn_tail_whip.png',
    wing_flare: 'src/assets/sprites/flare/tairn_flare_02.png',
    flare_00: 'src/assets/sprites/flare/tairn_flare_00.png',
    flare_01: 'src/assets/sprites/flare/tairn_flare_01.png',
    flare_02: 'src/assets/sprites/flare/tairn_flare_02.png',
    flare_03: 'src/assets/sprites/flare/tairn_flare_03.png',
    flare_04: 'src/assets/sprites/flare/tairn_flare_04.png',
    flare_05: 'src/assets/sprites/flare/tairn_flare_05.png',
    stretch: 'src/assets/sprites/stretch/tairn_stretch_02.png',
    stretch_00: 'src/assets/sprites/stretch/tairn_stretch_00.png',
    stretch_01: 'src/assets/sprites/stretch/tairn_stretch_01.png',
    stretch_02: 'src/assets/sprites/stretch/tairn_stretch_02.png',
    stretch_03: 'src/assets/sprites/stretch/tairn_stretch_03.png',
    stretch_04: 'src/assets/sprites/stretch/tairn_stretch_04.png',
    stretch_05: 'src/assets/sprites/stretch/tairn_stretch_05.png',
    jump: 'src/assets/sprites/leap/tairn_leap_03.png',
    land: 'src/assets/sprites/leap/tairn_leap_07.png',
    leap_00: 'src/assets/sprites/leap/tairn_leap_00.png',
    leap_01: 'src/assets/sprites/leap/tairn_leap_01.png',
    leap_02: 'src/assets/sprites/leap/tairn_leap_02.png',
    leap_03: 'src/assets/sprites/leap/tairn_leap_03.png',
    leap_04: 'src/assets/sprites/leap/tairn_leap_04.png',
    leap_05: 'src/assets/sprites/leap/tairn_leap_05.png',
    leap_06: 'src/assets/sprites/leap/tairn_leap_06.png',
    leap_07: 'src/assets/sprites/leap/tairn_leap_07.png',
    leap_08: 'src/assets/sprites/leap/tairn_leap_08.png',
    leap_09: 'src/assets/sprites/leap/tairn_leap_09.png',
    leap_10: 'src/assets/sprites/leap/tairn_leap_10.png',
    leap_11: 'src/assets/sprites/leap/tairn_leap_11.png'
  };

  /**
   * SpriteDragonRenderer mounts an isolated Shadow DOM overlay rendering
   * Tairn's multi-pose transparent PNG sprites with crisp pixel scaling,
   * directional facing, viewport positioning, and eyelid blink overlay.
   */
  class SpriteDragonRenderer {
    constructor(options = {}) {
      this.hostId = options.hostId || 'dragon-companion-host';
      this.mountParent = options.mountParent || document.documentElement;
      this.cssUrl = options.cssUrl || this._resolveAssetUrl('src/styles/dragon.css');
      this.basePath = options.basePath || '';
      this.cliffUrl =
        options.cliffUrl ||
        (this.basePath
          ? this.basePath + 'src/assets/sprites/props/stone_cliff.png'
          : this._resolveAssetUrl('src/assets/sprites/props/stone_cliff.png'));
      this.leftCliffUrl =
        options.leftCliffUrl ||
        (this.basePath
          ? this.basePath + 'src/assets/sprites/props/left_cliff.png'
          : this._resolveAssetUrl('src/assets/sprites/props/left_cliff.png'));
      this.showCliff = options.showCliff !== false;
      this.baseWidth = options.baseWidth || 220;
      this.scale = options.scale || 0.8;

      this.poses = {};
      const customPoses = options.poses || DEFAULT_POSES;
      for (const [key, rel] of Object.entries(customPoses)) {
        this.poses[key] = this.basePath ? this.basePath + rel : this._resolveAssetUrl(rel);
      }

      this.currentPose = 'idle';
      this.facing = 'left'; // Default facing left across the webpage from the right cliff
      this.x = null;
      this.y = null;

      this.hostEl = null;
      this.shadowRoot = null;
      this.viewportLayer = null;
      this.stageEl = null;
      this.rigEl = null;
      this.imgEl = null;
      this.eyelidEl = null;
      this.svgEl = null; // Hit-target alias for InteractionController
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
      this._preloadPoses();

      this.hostEl = document.createElement('div');
      this.hostEl.id = this.hostId;
      this.hostEl.setAttribute('data-dragon-companion', 'true');
      this.hostEl.setAttribute('data-renderer', 'sprite');

      this.shadowRoot = this.hostEl.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = cssText;

      this.viewportLayer = document.createElement('div');
      this.viewportLayer.className = 'dc-viewport-layer';

      this.cliffEl = document.createElement('div');
      this.cliffEl.className = 'dc-cliff-stage';
      this.cliffImgEl = document.createElement('img');
      this.cliffImgEl.className = 'dc-cliff-img';
      this.cliffImgEl.src = this.cliffUrl;
      this.cliffImgEl.alt = '';
      this.cliffImgEl.draggable = false;
      this.cliffEl.appendChild(this.cliffImgEl);

      this.leftCliffEl = document.createElement('div');
      this.leftCliffEl.className = 'dc-cliff-left-stage';
      this.leftCliffImgEl = document.createElement('img');
      this.leftCliffImgEl.className = 'dc-cliff-img';
      this.leftCliffImgEl.src = this.leftCliffUrl;
      this.leftCliffImgEl.alt = '';
      this.leftCliffImgEl.draggable = false;
      this.leftCliffEl.appendChild(this.leftCliffImgEl);

      if (!this.showCliff) {
        this.cliffEl.style.display = 'none';
        this.leftCliffEl.style.display = 'none';
      }

      this.stageEl = document.createElement('div');
      this.stageEl.className = 'dc-dragon-stage';

      this.rigEl = document.createElement('div');
      this.rigEl.id = 'dragon-sprite-rig';
      this.rigEl.className = 'dc-sprite-rig dc-facing-left';
      this.rigEl.setAttribute('data-pose', 'idle');

      this.imgEl = document.createElement('img');
      this.imgEl.id = 'dragon-sprite-img';
      this.imgEl.className = 'dc-sprite-img';
      this.imgEl.src = this.poses.idle;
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
      this.viewportLayer.appendChild(this.cliffEl);
      this.viewportLayer.appendChild(this.leftCliffEl);
      this.viewportLayer.appendChild(this.stageEl);
      this.shadowRoot.appendChild(styleEl);
      this.shadowRoot.appendChild(this.viewportLayer);
      this.mountParent.appendChild(this.hostEl);

      this.updateResponsiveSize();
      this.resetCornerPosition();

      this._resizeHandler = () => this.updateResponsiveSize();
      root.addEventListener('resize', this._resizeHandler, { passive: true });
      return true;
    }

    _preloadPoses() {
      for (const url of Object.values(this.poses)) {
        const pre = new Image();
        pre.src = url;
      }
    }

    async _fetchText(url) {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to load ${url} (${res.status})`);
      }
      return res.text();
    }

    setPose(poseName) {
      const url = this.poses[poseName];
      if (!url || !this.imgEl || !this.rigEl) return;
      if (this.currentPose !== poseName) {
        this.currentPose = poseName;
        this.imgEl.src = url;
        this.rigEl.setAttribute('data-pose', poseName);
      }
    }

    setFacing(direction) {
      const dir = direction === 'left' ? 'left' : 'right';
      if (this.facing !== dir && this.rigEl) {
        this.facing = dir;
        this.rigEl.classList.toggle('dc-facing-left', dir === 'left');
      }
    }

    setPitch(degrees = 0) {
      if (!this.rigEl) return;
      const clamped = Math.max(-25, Math.min(25, Number(degrees) || 0));
      this.rigEl.style.setProperty('--dc-pitch', `${clamped.toFixed(1)}deg`);
    }

    getStageDimensions() {
      if (!this.stageEl) {
        return { width: this.baseWidth * this.scale, height: 160 * this.scale };
      }
      const rect = this.stageEl.getBoundingClientRect();
      return {
        width: rect.width || this.baseWidth * this.scale,
        height: rect.height || 160 * this.scale
      };
    }

    setPosition(x, y) {
      if (!this.stageEl) return;
      this.x = x;
      this.y = y;
      this.stageEl.style.left = '0px';
      this.stageEl.style.top = '0px';
      this.stageEl.style.right = 'auto';
      this.stageEl.style.bottom = 'auto';
      this.stageEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
    }

    getCliffPerchLift() {
      if (!this.showCliff || !this.cliffEl) return 0;
      const vw = root.innerWidth || 1280;
      const responsiveFactor = vw < 640 ? 0.72 : vw < 1024 ? 0.88 : 1;
      const dragonW = Math.round(this.baseWidth * responsiveFactor * this.scale);
      const cw = Math.round(dragonW * 1.18);
      const ch = Math.round(cw * (240 / 280));
      // Distance from bottom of viewport up to the wide right cliff summit
      return Math.round(ch * 0.88);
    }

    resetCornerPosition() {
      const vw = root.innerWidth || 1280;
      const vh = root.innerHeight || 720;
      const dims = this.getStageDimensions();
      const lift = this.getCliffPerchLift();
      const homeX = Math.max(16, vw - dims.width - 22);
      const homeY = Math.max(16, vh - dims.height - lift);
      this.setPosition(homeX, homeY);
      this._positionCliff(homeX, homeY, dims);
    }

    _positionCliff(_homeX, _homeY, dims) {
      const vw = root.innerWidth || 1280;
      const vh = root.innerHeight || 720;

      if (this.cliffEl) {
        const cw = Math.round(dims.width * 1.18);
        const ch = Math.round(cw * (240 / 280));
        this.cliffEl.style.setProperty('--dc-cliff-width', `${cw}px`);
        const cliffX = Math.max(0, vw - cw);
        const cliffY = Math.max(0, vh - ch);
        this.cliffEl.style.transform = `translate3d(${cliffX}px, ${cliffY}px, 0)`;
      }

      if (this.leftCliffEl) {
        const lcw = Math.round(dims.width * 1.45);
        this.leftCliffEl.style.setProperty('--dc-left-cliff-width', `${lcw}px`);
        const leftCliffY = Math.round(vh * 0.34);
        this.leftCliffEl.style.transform = `translate3d(0px, ${leftCliffY}px, 0)`;
      }
    }

    getLeftCliffPerch() {
      const vh = root.innerHeight || 720;
      const dims = this.getStageDimensions();
      const lcw = Math.round(dims.width * 1.45);
      const cliffHeight = Math.round(lcw * (185 / 300));
      const leftCliffY = Math.round(vh * 0.34);
      const rockCenterX = Math.round(lcw * 0.45);
      const dragonX = Math.max(8, Math.round(rockCenterX - dims.width * 0.5));
      const dragonY = Math.max(12, Math.round(leftCliffY + cliffHeight * 0.06 - dims.height * 0.90));
      return { x: dragonX, y: dragonY };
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
      if (this.cliffEl) {
        const cw = Math.round(widthPx * 1.18);
        this.cliffEl.style.setProperty('--dc-cliff-width', `${cw}px`);
        const vh = root.innerHeight || 720;
        const dims = { width: widthPx, height: Math.round(widthPx * (280 / 360)) };
        const lift = this.getCliffPerchLift();
        const homeX = Math.max(16, vw - dims.width - 22);
        const homeY = Math.max(16, vh - dims.height - lift);
        this._positionCliff(homeX, homeY, dims);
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
      this.rigEl = null;
      this.imgEl = null;
      this.eyelidEl = null;
      this.svgEl = null;
    }
  }

  ns.SpriteDragonRenderer = SpriteDragonRenderer;
})(typeof globalThis !== 'undefined' ? globalThis : window);
