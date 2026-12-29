(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const demos = Array.from(document.querySelectorAll('.proj-demo[data-src]'))
    .map(video => ({
      video,
      button: video.closest("figure").querySelector(".proj-demo-toggle"),
      visible: false,
      // An explicit pause persists when scrolling away and back.
      preference: null
    }));

  function updateButton(demo) {
    const playing = !demo.video.paused && !demo.video.ended;
    const action = playing ? 'Pause' : 'Play';
    demo.button.textContent = action + ' demo';
    demo.button.setAttribute('aria-label', action + ' ' + demo.button.dataset.demoLabel + ' demo');
  }

  function play(demo) {
    const {video} = demo;
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    if (video.paused) video.play().catch(() => updateButton(demo));
  }

  function sync(demo) {
    const allowed = demo.preference === 'play' ||
      (demo.preference !== 'pause' && !reducedMotion.matches);
    if (demo.visible && !document.hidden && allowed) play(demo);
    else demo.video.pause();
    updateButton(demo);
  }

  for (const demo of demos) {
    const {video, button} = demo;
    video.muted = true;
    button.hidden = false;
    for (const event of ['play', 'pause', 'ended', 'error']) {
      video.addEventListener(event, () => updateButton(demo));
    }
    button.addEventListener('click', () => {
      if (!video.paused) {
        demo.preference = 'pause';
        video.pause();
      } else {
        demo.preference = 'play';
        // A user gesture is also useful in browsers that block automatic playback.
        play(demo);
      }
      updateButton(demo);
    });
    updateButton(demo);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const demo = demos.find(item => item.video === entry.target);
        if (!demo) continue;
        demo.visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        sync(demo);
      }
    }, {threshold: [0, 0.25]});
    for (const demo of demos) observer.observe(demo.video);
  }

  document.addEventListener('visibilitychange', () => demos.forEach(sync));
  const motionChanged = () => {
    for (const demo of demos) {
      demo.preference = null;
      if (reducedMotion.matches) {
        demo.video.pause();
        // Restore the representative still, not a random paused frame.
        demo.video.removeAttribute('src');
        demo.video.load();
      }
      sync(demo);
    }
  };
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', motionChanged);
  else if (reducedMotion.addListener) reducedMotion.addListener(motionChanged);
})();
