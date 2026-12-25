(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * AnimationRegistry stores reusable animation definitions keyed by ID.
   * Each animation targets a channel (so independent parts can animate concurrently)
   * and maps to a CSS class and/or procedural rAF updater.
   */
  class AnimationRegistry {
    constructor() {
      this._animations = new Map();
      this._registerDefaults();
    }

    registerAnimation(definition) {
      if (!definition || !definition.id) {
        throw new Error('Animation definition requires a unique "id".');
      }
      const entry = {
        id: definition.id,
        label: definition.label || definition.id,
        channel: definition.channel || 'default',
        cssClass: definition.cssClass || null,
        targets: Array.isArray(definition.targets) ? definition.targets : [],
        durationMs: typeof definition.durationMs === 'number' ? definition.durationMs : null,
        loop: Boolean(definition.loop),
        onFrame: typeof definition.onFrame === 'function' ? definition.onFrame : null
      };
      this._animations.set(entry.id, entry);
      return entry;
    }

    getAnimation(id) {
      return this._animations.get(id) || null;
    }

    hasAnimation(id) {
      return this._animations.has(id);
    }

    unregisterAnimation(id) {
      return this._animations.delete(id);
    }

    listAnimations(channel = null) {
      const all = Array.from(this._animations.values());
      return channel ? all.filter((item) => item.channel === channel) : all;
    }

    _registerDefaults() {
      this.registerAnimation({
        id: 'idle-breathe',
        label: 'Idle Breathing',
        channel: 'breathing',
        cssClass: 'dc-anim-breathe',
        targets: ['dragon-torso', 'dragon-neck-head', 'dragon-shadow'],
        durationMs: 3600,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.renderFrame === 'function') {
            renderer.renderFrame({
              breatheY: Math.sin((now / 3600) * Math.PI * 2) > 0.35 ? -1 : 0
            });
          }
        }
      });

      this.registerAnimation({
        id: 'eye-blink',
        label: 'Eye Blink',
        channel: 'eyes',
        cssClass: 'dc-anim-blink',
        targets: ['dragon-eyelid-right'],
        durationMs: 240,
        loop: false,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.renderFrame === 'function') {
            renderer.renderFrame({ isBlinking: true });
          }
        }
      });

      this.registerAnimation({
        id: 'tail-sway',
        label: 'Subtle Tail Sway',
        channel: 'tail',
        cssClass: 'dc-anim-tail-sway',
        targets: ['dragon-tail-base', 'dragon-tail-mid', 'dragon-tail-tip'],
        durationMs: 4400,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.renderFrame === 'function') {
            const s = Math.sin((now / 4400) * Math.PI * 2);
            renderer.renderFrame({
              tailY: s > 0.4 ? -1 : s < -0.4 ? 1 : 0
            });
          }
        }
      });

      this.registerAnimation({
        id: 'wing-idle',
        label: 'Idle Wing Shift',
        channel: 'wings',
        cssClass: 'dc-anim-wing-idle',
        targets: ['dragon-wing-front', 'dragon-wing-back'],
        durationMs: 3600,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.renderFrame === 'function') {
            renderer.renderFrame({
              wingFlapUp: false,
              wingY: Math.sin((now / 3600) * Math.PI * 2) > 0.5 ? -1 : 0
            });
          }
        }
      });

      this.registerAnimation({
        id: 'wing-flap',
        label: 'Wing Flap',
        channel: 'wings',
        cssClass: 'dc-anim-wing-flap',
        targets: ['dragon-wing-front', 'dragon-wing-back'],
        durationMs: 850,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.renderFrame === 'function') {
            renderer.renderFrame({
              wingFlapUp: Math.sin((now / 850) * Math.PI * 2) > 0
            });
          }
        }
      });

      this.registerAnimation({
        id: 'head-observe',
        label: 'Head Observe',
        channel: 'head',
        cssClass: null,
        targets: ['dragon-head'],
        durationMs: 2200,
        loop: false,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.renderFrame === 'function') {
            const phase = Math.sin((now / 1100) * Math.PI);
            renderer.renderFrame({
              headX: phase > 0.35 ? 1 : 0,
              headY: phase < -0.35 ? -1 : 0
            });
          }
        }
      });
    }
  }

  ns.AnimationRegistry = AnimationRegistry;
})(typeof globalThis !== 'undefined' ? globalThis : window);
