(function (root) {
  'use strict';

  const ns = (root.DragonCompanion = root.DragonCompanion || {});

  async function initDragonCompanion() {
    if (root.__dragonCompanionInitialized) {
      return;
    }
    root.__dragonCompanionInitialized = true;

    try {
      const storage = new ns.SharedStorage();
      const savedScale = await storage.get('dragonScale', 0.8);

      const renderer = new ns.SpriteDragonRenderer({
        scale: savedScale
      });

      const mounted = await renderer.mount();
      if (!mounted) {
        return;
      }

      const registry = new ns.AnimationRegistry();
      const animationController = new ns.AnimationController(renderer, registry);
      const movementEngine = new ns.MovementEngine(renderer, animationController);
      const behaviourScheduler = new ns.BehaviourScheduler(animationController, movementEngine);
      const interactionController = new ns.InteractionController(
        renderer,
        animationController,
        movementEngine,
        behaviourScheduler
      );

      movementEngine.start();
      interactionController.attach();
      behaviourScheduler.startIdle(true);

      ns.instance = {
        storage,
        renderer,
        registry,
        animationController,
        movementEngine,
        interactionController,
        behaviourScheduler,
        destroy() {
          behaviourScheduler.destroy();
          interactionController.destroy();
          movementEngine.destroy();
          animationController.destroy();
          renderer.destroy();
          root.__dragonCompanionInitialized = false;
        }
      };
    } catch (err) {
      root.__dragonCompanionInitialized = false;
      console.error('[DragonCompanion] Initialization failed:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDragonCompanion, { once: true });
  } else {
    initDragonCompanion();
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
