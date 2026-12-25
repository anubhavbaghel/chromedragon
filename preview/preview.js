(function () {
  'use strict';

  const {
    SharedStorage,
    AnimationRegistry,
    DragonRenderer,
    AnimationController,
    MovementEngine,
    InteractionController,
    BehaviourScheduler
  } = window.DragonCompanion;

  async function bootPreview() {
    const storage = new SharedStorage();
    const renderer = new DragonRenderer({
      svgUrl: '../src/assets/dragon.svg',
      cssUrl: '../src/styles/dragon.css',
      scale: 1.2
    });

    await renderer.mount();

    const registry = new AnimationRegistry();
    const controller = new AnimationController(renderer, registry);
    const movement = new MovementEngine(renderer, controller);
    const interaction = new InteractionController(renderer, controller);
    const scheduler = new BehaviourScheduler(controller);

    movement.start();
    interaction.attach();
    scheduler.startIdle();

    const animListEl = document.getElementById('animation-list');
    const partSelectEl = document.getElementById('part-select');
    const partCountEl = document.getElementById('part-count');
    const statusLogEl = document.getElementById('status-log');
    const scaleSlider = document.getElementById('scale-slider');
    const scaleValue = document.getElementById('scale-value');
    const reducedChk = document.getElementById('chk-reduced-motion');
    const themeBtn = document.getElementById('btn-theme');
    const clickTestBtn = document.getElementById('btn-page-click-test');

    let clickCount = 0;
    clickTestBtn.addEventListener('click', () => {
      clickCount += 1;
      clickTestBtn.textContent = `Page Click Test (${clickCount})`;
    });

    themeBtn.addEventListener('click', () => {
      document.body.classList.toggle('theme-dark');
      document.body.classList.toggle('theme-light');
    });

    function refreshStatus() {
      const active = controller.getActiveAnimations();
      statusLogEl.textContent =
        `Active: ${active.length ? active.join(', ') : '(none)'}\n` +
        `Reduced Motion: ${controller.isReducedMotion()}\n` +
        `Scale: ${renderer.scale}x`;

      animListEl.querySelectorAll('button[data-anim-id]').forEach((btn) => {
        btn.classList.toggle('active', active.includes(btn.dataset.animId));
      });
    }

    // Build animation buttons
    registry.listAnimations().forEach((anim) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.animId = anim.id;
      btn.textContent = `${anim.label}`;
      btn.title = `ID: ${anim.id} | Channel: ${anim.channel}`;
      btn.addEventListener('click', () => {
        if (anim.loop && controller.getActiveAnimations().includes(anim.id)) {
          controller.stop(anim.id);
        } else {
          controller.play(anim.id);
        }
        refreshStatus();
      });
      animListEl.appendChild(btn);
    });

    // Populate articulated part inspector
    const partIds = renderer.getPartIds();
    partCountEl.textContent = String(partIds.length);
    partIds.forEach((id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = `#${id}`;
      partSelectEl.appendChild(opt);
    });

    let lastHighlighted = null;
    partSelectEl.addEventListener('change', () => {
      if (lastHighlighted) {
        lastHighlighted.style.outline = '';
      }
      const part = renderer.getPart(partSelectEl.value);
      if (part) {
        part.style.outline = '1.5px solid #34d399';
        lastHighlighted = part;
      }
    });

    document.getElementById('btn-idle').addEventListener('click', () => {
      scheduler.startIdle();
      refreshStatus();
    });

    document.getElementById('btn-pause').addEventListener('click', () => {
      controller.pause();
      refreshStatus();
    });

    document.getElementById('btn-resume').addEventListener('click', () => {
      controller.resume();
      refreshStatus();
    });

    document.getElementById('btn-stop').addEventListener('click', () => {
      scheduler.stop();
      refreshStatus();
    });

    scaleSlider.addEventListener('input', async () => {
      const val = parseFloat(scaleSlider.value);
      scaleValue.textContent = `${val.toFixed(1)}x`;
      renderer.setScale(val);
      await storage.set('dragonScale', val);
      refreshStatus();
    });

    reducedChk.addEventListener('change', () => {
      controller.setReducedMotionOverride(reducedChk.checked ? true : null);
      refreshStatus();
    });

    refreshStatus();
    setInterval(refreshStatus, 500);
  }

  bootPreview().catch((err) => {
    console.error('[Preview] Failed to boot:', err);
  });
})();
