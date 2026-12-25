(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * InteractionController manages pointer events on the dragon SVG while keeping
   * the rest of the viewport overlay completely transparent to page clicks.
   * Batch 1: Minimal non-intrusive attachment; Batch 2+: hover/click reactions.
   */
  class InteractionController {
    constructor(renderer, animationController) {
      this.renderer = renderer;
      this.animationController = animationController;
      this._onPointerDown = null;
    }

    attach() {
      const svg = this.renderer.svgEl;
      if (!svg || this._onPointerDown) return;

      this._onPointerDown = () => {
        // Subtle blink acknowledgment on click in Batch 1
        this.animationController.play('eye-blink');
      };

      svg.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    }

    detach() {
      const svg = this.renderer.svgEl;
      if (svg && this._onPointerDown) {
        svg.removeEventListener('pointerdown', this._onPointerDown);
      }
      this._onPointerDown = null;
    }

    destroy() {
      this.detach();
    }
  }

  ns.InteractionController = InteractionController;
})(typeof globalThis !== 'undefined' ? globalThis : window);
