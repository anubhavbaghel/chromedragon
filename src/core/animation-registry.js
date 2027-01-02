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
      const IDLE_FRAMES = ['idle_00', 'idle_01', 'idle_02', 'idle_03', 'idle_04', 'idle_05'];

      this.registerAnimation({
        id: 'idle-breathe',
        label: 'Idle Breathing',
        channel: 'breathing',
        cssClass: 'dc-anim-breathe',
        targets: ['dragon-torso', 'dragon-neck-head', 'dragon-shadow'],
        durationMs: 2400,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            if (renderer.currentPose === 'idle' || renderer.currentPose.startsWith('idle_')) {
              renderer.setPose(IDLE_FRAMES[Math.floor(now / 380) % IDLE_FRAMES.length]);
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
        'fly_01', 'fly_02', 'fly_03', 'fly_04',
        'fly_05', 'fly_06', 'fly_07', 'fly_08',
        'fly_09', 'fly_10', 'fly_11'
      ];

      this.registerAnimation({
        id: 'fly-cycle',
        label: 'Fly Cycle',
        channel: 'locomotion',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 1155,
        loop: true,
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose(FLY_LOOP[Math.floor(now / 105) % FLY_LOOP.length]);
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

      this.registerAnimation({
        id: 'sleep-rest',
        label: 'Sleep',
        channel: 'locomotion',
        cssClass: 'dc-anim-sleep',
        targets: ['dragon-sprite-rig'],
        durationMs: 5000,
        loop: true,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose('sleep');
          }
        }
      });

      this.registerAnimation({
        id: 'fire-roar',
        label: 'Fire Roar',
        channel: 'action',
        cssClass: 'dc-anim-roar',
        targets: ['dragon-sprite-rig'],
        durationMs: 1600,
        loop: false,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose('roar');
          }
        }
      });

      this.registerAnimation({
        id: 'sit-alert',
        label: 'Sit Alert',
        channel: 'locomotion',
        cssClass: 'dc-anim-breathe',
        targets: ['dragon-sprite-rig'],
        durationMs: 3600,
        loop: true,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose('sit');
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
        onFrame: (_dt, now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose(SNORT_FRAMES[Math.floor(now / 180) % SNORT_FRAMES.length]);
          }
        }
      });

      this.registerAnimation({
        id: 'tail-whip',
        label: 'Tail Whip',
        channel: 'action',
        cssClass: 'dc-anim-tail-whip',
        targets: ['dragon-sprite-rig'],
        durationMs: 950,
        loop: false,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose('tail_whip');
          }
        }
      });

      this.registerAnimation({
        id: 'wing-flare',
        label: 'Wing Flare',
        channel: 'action',
        cssClass: 'dc-anim-wing-flare',
        targets: ['dragon-sprite-rig'],
        durationMs: 1300,
        loop: false,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose('wing_flare');
          }
        }
      });

      this.registerAnimation({
        id: 'wake-stretch',
        label: 'Wake Stretch',
        channel: 'action',
        cssClass: null,
        targets: ['dragon-sprite-rig'],
        durationMs: 1400,
        loop: false,
        onFrame: (_dt, _now, renderer) => {
          if (typeof renderer.setPose === 'function') {
            renderer.setPose('stretch');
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
