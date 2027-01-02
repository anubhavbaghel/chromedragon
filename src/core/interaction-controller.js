(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  /**
   * InteractionController handles click, double-click, and drag-and-drop
   * interactions on Tairn while keeping the rest of the viewport completely
   * transparent to webpage clicks.
   */
  class InteractionController {
    constructor(renderer, animationController, movementEngine = null, behaviourScheduler = null) {
      this.renderer = renderer;
      this.animationController = animationController;
      this.movementEngine = movementEngine;
      this.behaviourScheduler = behaviourScheduler;

      this._dragging = false;
      this._moved = false;
      this._startClientX = 0;
      this._startClientY = 0;
      this._offsetX = 0;
      this._offsetY = 0;

      this._onPointerDown = null;
      this._onPointerMove = null;
      this._onPointerUp = null;
      this._onDblClick = null;
      this._onLeftCliffClick = null;
      this._onRightCliffClick = null;
    }

    setControllers(movementEngine, behaviourScheduler) {
      this.movementEngine = movementEngine;
      this.behaviourScheduler = behaviourScheduler;
    }

    attach() {
      const target = this.renderer.svgEl;
      if (!target || this._onPointerDown) return;

      this._onPointerDown = (e) => {
        if (e.button !== 0) return;
        this._dragging = true;
        this._moved = false;
        this._startClientX = e.clientX;
        this._startClientY = e.clientY;
        this._offsetX = (this.movementEngine ? this.movementEngine.x : 0) - e.clientX;
        this._offsetY = (this.movementEngine ? this.movementEngine.y : 0) - e.clientY;
        if (target.setPointerCapture) {
          try {
            target.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
      };

      this._onPointerMove = (e) => {
        if (!this._dragging || !this.movementEngine) return;
        const dist = Math.hypot(e.clientX - this._startClientX, e.clientY - this._startClientY);
        if (!this._moved && dist > 6) {
          this._moved = true;
          this.movementEngine.startDrag();
          if (this.behaviourScheduler) {
            this.behaviourScheduler.notifyDragStart();
          } else {
            this.animationController.play('fly-cycle');
          }
        }
        if (this._moved) {
          this.movementEngine.setDragPosition(e.clientX + this._offsetX, e.clientY + this._offsetY);
        }
      };

      this._onPointerUp = () => {
        if (!this._dragging) return;
        this._dragging = false;

        if (this._moved) {
          if (this.behaviourScheduler) {
            this.behaviourScheduler.notifyDragEnd();
          } else if (this.movementEngine) {
            this.movementEngine.land(() => {
              this.animationController.stopChannel('locomotion');
            });
          }
          return;
        }

        // Plain click: wake up or acknowledge
        if (this.behaviourScheduler) {
          this.behaviourScheduler.notifyUserClick();
        } else {
          this.animationController.play('eye-blink');
        }
      };

      this._onDblClick = () => {
        if (this.behaviourScheduler) {
          this.behaviourScheduler.triggerRoar();
        } else {
          this.animationController.play('fire-roar');
        }
      };

      target.addEventListener('pointerdown', this._onPointerDown);
      root.addEventListener('pointermove', this._onPointerMove, { passive: true });
      root.addEventListener('pointerup', this._onPointerUp, { passive: true });
      target.addEventListener('dblclick', this._onDblClick);

      if (this.renderer.leftCliffEl) {
        this._onLeftCliffClick = () => {
          if (this.behaviourScheduler) {
            this.behaviourScheduler.flyToCliff('left');
          }
        };
        this.renderer.leftCliffEl.addEventListener('click', this._onLeftCliffClick);
      }

      if (this.renderer.cliffEl) {
        this._onRightCliffClick = () => {
          if (this.behaviourScheduler) {
            this.behaviourScheduler.flyToCliff('right');
          }
        };
        this.renderer.cliffEl.addEventListener('click', this._onRightCliffClick);
      }
    }

    detach() {
      const target = this.renderer.svgEl;
      if (target && this._onPointerDown) {
        target.removeEventListener('pointerdown', this._onPointerDown);
        target.removeEventListener('dblclick', this._onDblClick);
      }
      if (this.renderer.leftCliffEl && this._onLeftCliffClick) {
        this.renderer.leftCliffEl.removeEventListener('click', this._onLeftCliffClick);
      }
      if (this.renderer.cliffEl && this._onRightCliffClick) {
        this.renderer.cliffEl.removeEventListener('click', this._onRightCliffClick);
      }
      if (this._onPointerMove) {
        root.removeEventListener('pointermove', this._onPointerMove);
      }
      if (this._onPointerUp) {
        root.removeEventListener('pointerup', this._onPointerUp);
      }
      this._onPointerDown = null;
      this._onPointerMove = null;
      this._onPointerUp = null;
      this._onDblClick = null;
      this._onLeftCliffClick = null;
      this._onRightCliffClick = null;
    }

    destroy() {
      this.detach();
    }
  }

  ns.InteractionController = InteractionController;
})(typeof globalThis !== 'undefined' ? globalThis : window);
