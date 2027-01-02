(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * AnimationController coordinates CSS-based articulated animations across
   * independent channels, runs a requestAnimationFrame loop for continuous
   * updates, and honors page visibility and prefers-reduced-motion.
   */
  class AnimationController {
    constructor(renderer, registry) {
      this.renderer = renderer;
      this.registry = registry;

      this._activeByChannel = new Map();
      this._oneShotTimers = new Map();
      this._frameSubscribers = new Set();

      this._rafId = null;
      this._lastFrameTime = 0;
      this._isPaused = false;
      this._reducedMotionOverride = null;

      this._motionQuery =
        typeof root.matchMedia === 'function'
          ? root.matchMedia('(prefers-reduced-motion: reduce)')
          : null;

      this._onVisibilityChange = () => this._syncPlaybackState();
      this._onMotionChange = () => this._syncPlaybackState();

      document.addEventListener('visibilitychange', this._onVisibilityChange);
      if (this._motionQuery && this._motionQuery.addEventListener) {
        this._motionQuery.addEventListener('change', this._onMotionChange);
      }

      this._syncPlaybackState();
    }

    isReducedMotion() {
      if (this._reducedMotionOverride !== null) {
        return this._reducedMotionOverride;
      }
      return Boolean(this._motionQuery && this._motionQuery.matches);
    }

    setReducedMotionOverride(value) {
      this._reducedMotionOverride = value === null ? null : Boolean(value);
      this._syncPlaybackState();
    }

    play(animationId) {
      const anim = this.registry.getAnimation(animationId);
      if (!anim) {
        return false;
      }

      const stage = this.renderer.stageEl;
      if (!stage) {
        return false;
      }

      // Stop any existing animation on this channel
      this.stopChannel(anim.channel);

      if (anim.cssClass) {
        // Force reflow for one-shot animations so repeated triggers replay cleanly
        if (!anim.loop) {
          stage.classList.remove(anim.cssClass);
          void stage.offsetWidth;
        }
        stage.classList.add(anim.cssClass);
      }

      anim._startedAt = performance.now();
      this._activeByChannel.set(anim.channel, anim);

      if (!anim.loop && anim.durationMs) {
        const timerId = root.setTimeout(() => {
          this._oneShotTimers.delete(anim.channel);
          if (this._activeByChannel.get(anim.channel) === anim) {
            this.stopChannel(anim.channel);
          }
        }, anim.durationMs + 30);
        this._oneShotTimers.set(anim.channel, timerId);
      }

      this._ensureRafLoop();
      return true;
    }

    stop(animationId) {
      const anim = this.registry.getAnimation(animationId);
      if (!anim) return false;
      if (this._activeByChannel.get(anim.channel)?.id === animationId) {
        return this.stopChannel(anim.channel);
      }
      return false;
    }

    stopChannel(channel) {
      const timerId = this._oneShotTimers.get(channel);
      if (timerId) {
        root.clearTimeout(timerId);
        this._oneShotTimers.delete(channel);
      }

      const current = this._activeByChannel.get(channel);
      if (!current) return false;

      if (current.cssClass && this.renderer.stageEl) {
        this.renderer.stageEl.classList.remove(current.cssClass);
      }

      this._activeByChannel.delete(channel);

      if (
        (channel === 'locomotion' || channel === 'action') &&
        typeof this.renderer.setPose === 'function' &&
        !this._activeByChannel.has('locomotion') &&
        !this._activeByChannel.has('action')
      ) {
        this.renderer.setPose('idle');
        if (typeof this.renderer.setPitch === 'function') {
          this.renderer.setPitch(0);
        }
      }

      return true;
    }

    stopAll() {
      for (const channel of Array.from(this._activeByChannel.keys())) {
        this.stopChannel(channel);
      }
    }

    getActiveAnimations() {
      return Array.from(this._activeByChannel.values()).map((a) => a.id);
    }

    subscribeFrame(fn) {
      if (typeof fn === 'function') {
        this._frameSubscribers.add(fn);
        this._ensureRafLoop();
      }
      return () => this._frameSubscribers.delete(fn);
    }

    pause() {
      this._isPaused = true;
      this._syncPlaybackState();
    }

    resume() {
      this._isPaused = false;
      this._syncPlaybackState();
    }

    _syncPlaybackState() {
      const stage = this.renderer.stageEl;
      const hidden = Boolean(document.hidden);
      const reduced = this.isReducedMotion();
      const shouldPause = this._isPaused || hidden || reduced;

      if (stage) {
        stage.classList.toggle('dc-paused', this._isPaused || hidden);
        stage.classList.toggle('dc-reduced-motion', reduced);
      }

      if (shouldPause) {
        this._stopRafLoop();
      } else {
        this._ensureRafLoop();
      }
    }

    _ensureRafLoop() {
      if (this._rafId !== null) return;
      if (this._isPaused || document.hidden || this.isReducedMotion()) return;

      this._lastFrameTime = performance.now();
      const step = (now) => {
        if (this._isPaused || document.hidden || this.isReducedMotion()) {
          this._rafId = null;
          return;
        }
        const dt = Math.min(0.1, (now - this._lastFrameTime) / 1000);
        this._lastFrameTime = now;

        for (const anim of this._activeByChannel.values()) {
          if (anim.onFrame) {
            const elapsed = Math.max(0, now - (anim._startedAt || now));
            anim.onFrame(dt, now, this.renderer, elapsed);
          }
        }

        for (const subscriber of this._frameSubscribers) {
          subscriber(dt, now);
        }

        this._rafId = root.requestAnimationFrame(step);
      };

      this._rafId = root.requestAnimationFrame(step);
    }

    _stopRafLoop() {
      if (this._rafId !== null) {
        root.cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    destroy() {
      this._stopRafLoop();
      this.stopAll();
      this._frameSubscribers.clear();
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
      if (this._motionQuery && this._motionQuery.removeEventListener) {
        this._motionQuery.removeEventListener('change', this._onMotionChange);
      }
    }
  }

  ns.AnimationController = AnimationController;
})(typeof globalThis !== 'undefined' ? globalThis : window);
