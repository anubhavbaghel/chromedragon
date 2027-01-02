(function () {
  'use strict';

  const {
    SharedStorage,
    AnimationRegistry,
    DragonRenderer,
    SpriteDragonRenderer,
    AnimationController,
    MovementEngine,
    TerrainEngine,
    InteractionController,
    BehaviourScheduler
  } = window.DragonCompanion;

  async function bootPreview() {
    const storage = new SharedStorage();
    let mode = 'sprite';
    let currentScale = 1.2;

    function createRenderer() {
      if (mode === 'sprite') {
        return new SpriteDragonRenderer({
          basePath: '../',
          cssUrl: '../src/styles/dragon.css',
          scale: currentScale
        });
      }
      return new DragonRenderer({
        svgUrl: '../src/assets/dragon.svg',
        cssUrl: '../src/styles/dragon.css',
        scale: currentScale
      });
    }

    let renderer = createRenderer();
    await renderer.mount();

    const registry = new AnimationRegistry();
    let controller = new AnimationController(renderer, registry);
    let terrain = new TerrainEngine(renderer, controller);
    let movement = new MovementEngine(renderer, controller, terrain);
    let scheduler = new BehaviourScheduler(controller, movement, terrain);
    let interaction = new InteractionController(renderer, controller, movement, scheduler);

    terrain.mount();
    movement.start();
    interaction.attach();
    scheduler.startIdle(true);

    const autonomousChk = document.getElementById('chk-autonomous');
    const rendererBtn = document.getElementById('btn-renderer-toggle');
    rendererBtn.addEventListener('click', async () => {
      scheduler.destroy();
      interaction.destroy();
      movement.destroy();
      terrain.destroy();
      controller.destroy();
      renderer.destroy();

      mode = mode === 'sprite' ? 'svg' : 'sprite';
      rendererBtn.textContent = mode === 'sprite' ? 'Renderer: PNG Sprite' : 'Renderer: SVG';

      renderer = createRenderer();
      await renderer.mount();
      controller = new AnimationController(renderer, registry);
      terrain = new TerrainEngine(renderer, controller);
      movement = new MovementEngine(renderer, controller, terrain);
      scheduler = new BehaviourScheduler(controller, movement, terrain);
      interaction = new InteractionController(renderer, controller, movement, scheduler);
      terrain.mount();
      movement.start();
      interaction.attach();
      scheduler.startIdle(autonomousChk.checked);
      refreshParts();
      refreshStatus();
    });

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
      const mood = scheduler.getMoodSnapshot();
      statusLogEl.textContent =
        `State: ${mood.state} | Mode: ${movement.mode} | Facing: ${renderer.facing || 'right'}\n` +
        `Energy: ${mood.energy}/100 | Irritation: ${mood.irritation}/100\n` +
        `Active: ${active.length ? active.join(', ') : '(none)'}\n` +
        `Reduced Motion: ${controller.isReducedMotion()} | Scale: ${renderer.scale}x`;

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

    function refreshParts() {
      const partIds = renderer.getPartIds();
      partCountEl.textContent = String(partIds.length);
      partSelectEl.innerHTML = '';
      partIds.forEach((id) => {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = `#${id}`;
        partSelectEl.appendChild(opt);
      });
    }
    refreshParts();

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

    document.getElementById('btn-state-idle').addEventListener('click', () => {
      scheduler.setState('idle');
      refreshStatus();
    });
    document.getElementById('btn-state-sit').addEventListener('click', () => {
      scheduler.setState('sit');
      refreshStatus();
    });
    document.getElementById('btn-state-snort').addEventListener('click', () => {
      scheduler.setState('snort');
      refreshStatus();
    });
    document.getElementById('btn-state-tail-whip').addEventListener('click', () => {
      scheduler.setState('tail_whip');
      refreshStatus();
    });
    document.getElementById('btn-state-wing-flare').addEventListener('click', () => {
      scheduler.setState('wing_flare');
      refreshStatus();
    });
    document.getElementById('btn-state-leap').addEventListener('click', () => {
      scheduler.setState('leap');
      refreshStatus();
    });
    document.getElementById('btn-state-walk').addEventListener('click', () => {
      scheduler.setState('walk');
      refreshStatus();
    });
    document.getElementById('btn-state-fly').addEventListener('click', () => {
      scheduler.setState('fly');
      refreshStatus();
    });
    document.getElementById('btn-state-soar').addEventListener('click', () => {
      scheduler.setState('soar');
      refreshStatus();
    });
    document.getElementById('btn-state-sleep').addEventListener('click', () => {
      scheduler.setState('sleep');
      refreshStatus();
    });
    document.getElementById('btn-state-stretch').addEventListener('click', () => {
      scheduler.setState('wake_stretch');
      refreshStatus();
    });
    document.getElementById('btn-state-roar').addEventListener('click', () => {
      scheduler.setState('roar');
      refreshStatus();
    });
    document.getElementById('btn-flip').addEventListener('click', () => {
      if (typeof renderer.setFacing === 'function') {
        renderer.setFacing(renderer.facing === 'left' ? 'right' : 'left');
      }
      refreshStatus();
    });
    autonomousChk.addEventListener('change', () => {
      scheduler.startIdle(autonomousChk.checked);
      refreshStatus();
    });

    document.getElementById('btn-idle').addEventListener('click', () => {
      scheduler.startIdle(autonomousChk.checked);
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
      currentScale = val;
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
