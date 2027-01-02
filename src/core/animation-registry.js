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
      const IDLE_FRAMES = [
        'idle_00', 'idle_01', 'idle_02', 'idle_03', 'idle_04',
        'idle_05', 'idle_04', 'idle_03', 'idle_02', 'idle_01'
      ];

      this.registerAnimation({
        id: 'idle-breathe',
        label: 'Idle Breathing',
        channel: 'breathing',
        cssClass: 'dc-anim-breathe',
        targets: ['dragon-torso', 'dragon-neck-head', 'dragon-shadow'],
        durationMs: 2800,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            if (renderer.currentPose === 'idle' || renderer.currentPose.startsWith('idle_')) {
              renderer.setPose(IDLE_FRAMES[Math.floor(now / 280) % IDLE_FRAMES.length]);
            }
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
        loop: false
      });

      this.registerAnimation({
        id: 'tail-sway',
        label: 'Subtle Tail Sway',
        channel: 'tail',
        cssClass: 'dc-anim-tail-sway',
        targets: ['dragon-tail-base', 'dragon-tail-mid', 'dragon-tail-tip'],
        durationMs: 4400,
        loop: true
      });

      this.registerAnimation({
        id: 'wing-idle',
        label: 'Idle Wing Shift',
        channel: 'wings',
        cssClass: 'dc-anim-wing-idle',
        targets: ['dragon-wing-front', 'dragon-wing-back'],
        durationMs: 3600,
        loop: true
      });

      this.registerAnimation({
        id: 'wing-flap',
        label: 'Wing Flap',
        channel: 'wings',
        cssClass: 'dc-anim-wing-flap',
        targets: ['dragon-wing-front', 'dragon-wing-back'],
        durationMs: 850,
        loop: true
      });

      this.registerAnimation({
        id: 'head-observe',
        label: 'Head Observe',
        channel: 'head',
        cssClass: 'dc-anim-head-observe',
        targets: ['dragon-head'],
        durationMs: 2400,
        loop: false
      });

      const WALK_FRAMES = [
        'walk_00', 'walk_01', 'walk_02', 'walk_03',
        'walk_04', 'walk_05', 'walk_06', 'walk_07',
        'walk_08', 'walk_09', 'walk_10', 'walk_11'
      ];

      this.registerAnimation({
        id: 'walk-cycle',
        label: 'Walk Cycle',
        channel: 'locomotion',
        cssClass: 'dc-anim-walk',
        targets: ['dragon-sprite-rig'],
        durationMs: 1080,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose(WALK_FRAMES[Math.floor(now / 90) % WALK_FRAMES.length]);
          }
        }
      });

      const FLY_LOOP = [
        'fly_up', 'fly_mid', 'fly_04', 'fly_05',
        'fly_06', 'fly_down', 'fly_05', 'fly_04', 'fly_mid'
      ];

      this.registerAnimation({
        id: 'fly-cycle',
        label: 'Fly Cycle',
        channel: 'locomotion',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 900,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose(FLY_LOOP[Math.floor(now / 100) % FLY_LOOP.length]);
          }
        }
      });

      this.registerAnimation({
        id: 'soar-glide',
        label: 'Soar Glide',
        channel: 'locomotion',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 1200,
        loop: true
      });

      this.registerAnimation({
        id: 'flight-choreography',
        label: 'Flight Choreography',
        channel: 'locomotion',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 1200,
        loop: true
      });

      const SLEEP_INTRO = ['sleep_00', 'sleep_01', 'sleep_02'];
      const SLEEP_LOOP = ['sleep_03', 'sleep_04', 'sleep_05', 'sleep_06', 'sleep_05', 'sleep_04'];

      this.registerAnimation({
        id: 'sleep-rest',
        label: 'Sleep',
        channel: 'locomotion',
        cssClass: 'dc-anim-sleep',
        targets: ['dragon-sprite-rig'],
        durationMs: 2520,
        loop: true,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            if (elapsed < 660) {
              renderer.setPose(SLEEP_INTRO[Math.floor(elapsed / 220)]);
            } else {
              const loopElapsed = elapsed - 660;
              renderer.setPose(SLEEP_LOOP[Math.floor(loopElapsed / 420) % SLEEP_LOOP.length]);
            }
          }
        }
      });

      const ROAR_CHAIN = [
        'roar_00', 'roar_01', 'roar_02', 'roar_03',
        'roar_04', 'roar_05', 'roar_06', 'roar_07',
        'roar_08', 'roar_09', 'roar_10', 'roar_11'
      ];

      this.registerAnimation({
        id: 'fire-roar',
        label: 'Fire Roar',
        channel: 'action',
        cssClass: 'dc-anim-roar',
        targets: ['dragon-sprite-rig'],
        durationMs: 1560,
        loop: false,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            const idx = Math.min(ROAR_CHAIN.length - 1, Math.floor(elapsed / 130));
            renderer.setPose(ROAR_CHAIN[idx]);
          }
        }
      });

      const SIT_INTRO = ['sit_00', 'sit_01', 'sit_02'];
      const SIT_LOOP = ['sit_03', 'sit_04'];

      this.registerAnimation({
        id: 'sit-alert',
        label: 'Sit Alert',
        channel: 'locomotion',
        cssClass: 'dc-anim-breathe',
        targets: ['dragon-sprite-rig'],
        durationMs: 1100,
        loop: true,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            if (elapsed < 540) {
              renderer.setPose(SIT_INTRO[Math.floor(elapsed / 180)]);
            } else {
              const loopElapsed = elapsed - 540;
              renderer.setPose(SIT_LOOP[Math.floor(loopElapsed / 550) % SIT_LOOP.length]);
            }
          }
        }
      });

      const SNORT_FRAMES = ['snort_00', 'snort_01', 'snort_02', 'snort_03', 'snort_04', 'snort_05'];

      this.registerAnimation({
        id: 'smoke-snort',
        label: 'Smoke Snort',
        channel: 'action',
        cssClass: 'dc-anim-snort',
        targets: ['dragon-sprite-rig'],
        durationMs: 1080,
        loop: false,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            const idx = Math.min(SNORT_FRAMES.length - 1, Math.floor(elapsed / 180));
            renderer.setPose(SNORT_FRAMES[idx]);
          }
        }
      });

      const WHIP_CHAIN = ['idle_00', 'stretch', 'tail_whip', 'tail_whip', 'snort_00', 'idle_00'];

      this.registerAnimation({
        id: 'tail-whip',
        label: 'Tail Whip',
        channel: 'action',
        cssClass: 'dc-anim-tail-whip',
        targets: ['dragon-sprite-rig'],
        durationMs: 960,
        loop: false,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            const idx = Math.min(WHIP_CHAIN.length - 1, Math.floor(elapsed / 160));
            renderer.setPose(WHIP_CHAIN[idx]);
          }
        }
      });

      const FLARE_CHAIN = [
        'flare_00', 'flare_01', 'flare_02', 'flare_03', 'flare_04', 'flare_05'
      ];

      this.registerAnimation({
        id: 'wing-flare',
        label: 'Wing Flare',
        channel: 'action',
        cssClass: 'dc-anim-wing-flare',
        targets: ['dragon-sprite-rig'],
        durationMs: 1140,
        loop: false,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            const idx = Math.min(FLARE_CHAIN.length - 1, Math.floor(elapsed / 190));
            renderer.setPose(FLARE_CHAIN[idx]);
          }
        }
      });

      const STRETCH_CHAIN = [
        'stretch_00', 'stretch_01', 'stretch_02', 'stretch_03', 'stretch_04', 'stretch_05'
      ];

      this.registerAnimation({
        id: 'wake-stretch',
        label: 'Wake Stretch',
        channel: 'action',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 1200,
        loop: false,
        onFrame: (_dt, _now, renderer, elapsed = 0) => {
          if (typeof renderer.setPose === 'function') {
            const idx = Math.min(STRETCH_CHAIN.length - 1, Math.floor(elapsed / 200));
            renderer.setPose(STRETCH_CHAIN[idx]);
          }
        }
      });

      this.registerAnimation({
        id: 'jump-leap',
        label: 'Jump & Land',
        channel: 'locomotion',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 1200,
        loop: true
      });
    }
  }

  ns.AnimationRegistry = AnimationRegistry;
})(typeof globalThis !== 'undefined' ? globalThis : window);
