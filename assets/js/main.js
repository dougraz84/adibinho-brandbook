(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* progresso + nav */
  const bar = $('#progress'), nav = $('#nav');
  const onScroll = () => {
    const h = document.documentElement;
    const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.transform = `scaleX(${p})`;
    nav.classList.toggle('solid', h.scrollTop > 40);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const links = $$('#nav .links a');
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(a => { const s = $(a.getAttribute('href')); if (s) secIO.observe(s); });

  const menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  links.forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); }));

  /* aparecer ao rolar */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* parallax do hero */
  const hero = $('#hero');
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      $$('[data-depth]', hero).forEach(l => { const d = +l.dataset.depth; l.style.transform = `translate(${x * d}px, ${y * d}px)`; });
    });
  }

  /* giro do personagem */
  const spin = $('#spin'), range = $('#spinRange');
  const frames = $$('img', spin);
  let idx = 0, autoTimer = null;
  const show = i => { idx = (i % frames.length + frames.length) % frames.length; frames.forEach((f, k) => f.classList.toggle('on', k === idx)); range.value = idx; };
  const stopAuto = () => { clearInterval(autoTimer); autoTimer = null; };
  range.max = frames.length - 1;
  range.addEventListener('input', () => { stopAuto(); show(+range.value); });
  if (!reduce) {
    const spinIO = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && autoTimer === null && !spin.dataset.touched) autoTimer = setInterval(() => show(idx + 1), 650);
      if (!e.isIntersecting) stopAuto();
    }), { threshold: 0.4 });
    spinIO.observe(spin);
  }
  let sx = null, si = 0;
  spin.addEventListener('pointerdown', e => { sx = e.clientX; si = idx; spin.dataset.touched = 1; stopAuto(); spin.setPointerCapture(e.pointerId); });
  spin.addEventListener('pointermove', e => { if (sx === null) return; show(si + Math.round((sx - e.clientX) / 45)); });
  const end = () => { sx = null; };
  spin.addEventListener('pointerup', end); spin.addEventListener('pointercancel', end);

  /* áudio: um de cada vez */
  const player = new Audio();
  let curBtn = null;
  const clear = () => { if (curBtn) curBtn.classList.remove('playing'); };
  player.addEventListener('ended', clear);
  player.addEventListener('pause', clear);
  $$('[data-audio]').forEach(b => b.addEventListener('click', () => {
    const src = b.dataset.audio;
    if (curBtn === b && !player.paused) { player.pause(); return; }
    $$('video').forEach(v => { if (!v.muted) v.pause(); });
    clear();
    if (!player.src.endsWith(src)) player.src = src;
    player.currentTime = 0;
    player.play().then(() => { curBtn = b; b.classList.add('playing'); }).catch(() => {});
  }));


  /* players dos cases */
  $$('[data-player]').forEach(p => {
    const v = $('video', p), btn = $('.big-play', p);
    btn.addEventListener('click', () => {
      $$('[data-player] video').forEach(o => { if (o !== v) o.pause(); });
      player.pause();
      v.controls = true; v.play();
    });
    v.addEventListener('play', () => p.classList.add('playing'));
    v.addEventListener('pause', () => { if (v.currentTime === 0 || v.ended) p.classList.remove('playing'); });
    v.addEventListener('ended', () => p.classList.remove('playing'));
  });

  /* slide de vídeos: horizontal / vertical */
  const vs = $('#vslide');
  if (vs) {
    const track = $('.vs-track', vs), items = $$('.vs-item', vs), tabs = $$('.vs-tabs button', vs);
    const prev = $('.vs-prev', vs), next = $('.vs-next', vs), stage = $('.vs-stage', vs);
    let cur = 0;
    const fit = () => {
      const it = items[cur], box = it.firstElementChild;
      track.style.height = it.offsetHeight + 'px';
      stage.style.setProperty('--ay', (box.offsetHeight / 2 + 6) + 'px');
    };
    const set = i => {
      if (i !== cur) $$('video', items[cur]).forEach(v => v.pause());
      cur = i;
      tabs.forEach((t, n) => { t.classList.toggle('on', n === i); t.setAttribute('aria-pressed', n === i); });
      items.forEach((it, n) => { it.inert = n !== i; });
      prev.disabled = i === 0; next.disabled = i === items.length - 1;
      fit();
    };
    const go = i => {
      i = Math.max(0, Math.min(items.length - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
    prev.addEventListener('click', () => go(cur - 1));
    next.addEventListener('click', () => go(cur + 1));
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== cur) set(i);
    }, { passive: true });
    addEventListener('resize', () => { track.scrollTo({ left: cur * track.clientWidth, behavior: 'auto' }); fit(); });
    new ResizeObserver(fit).observe(items[0]);
    new ResizeObserver(fit).observe(items[1]);
    set(0);
  }

  /* HUD das chuteiras */
  $$('.hud').forEach(h => {
    $$('.stat', h).forEach(s => { const g = $('.segs', s); g.innerHTML = '<b></b>'.repeat(10); });
  });
  const animHud = h => {
    const lv = $('.lv em', h), lvN = +lv.dataset.n;
    const stats = $$('.stat', h).map(s => ({ v: +s.dataset.v, segs: $$('.segs b', s), num: $('em', s) }));
    const t0 = performance.now(), dur = reduce ? 1 : 1100;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      lv.textContent = Math.round(lvN * e);
      stats.forEach(st => {
        const val = st.v * e; st.num.textContent = Math.round(val);
        st.segs.forEach((b, i) => b.style.setProperty('--f', Math.max(0, Math.min(1, val / 10 - i))));
      });
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const hudIO = new IntersectionObserver(es => es.forEach((e) => {
    if (e.isIntersecting) { const i = $$('.hud').indexOf(e.target); setTimeout(() => animHud(e.target), i * 350); hudIO.unobserve(e.target); }
  }), { threshold: 0.5 });
  $$('.hud').forEach(h => hudIO.observe(h));

  /* motor do episódio */
  const eng = $('#engBar');
  if (eng) {
    const segs = $$('button', eng), head = $('#playhead'), K = $('#engK'), T = $('#engT');
    const total = segs.reduce((a, b) => a + +b.dataset.d, 0);
    segs.forEach(b => b.style.setProperty('--g', b.dataset.d));
    const pick = b => { segs.forEach(s => s.classList.toggle('on', s === b)); K.textContent = b.dataset.k; T.textContent = b.dataset.t; };
    let t = 0, last = null, hold = 0, running = false;
    const loop = now => {
      if (last !== null && now > hold) {
        t = (t + (now - last) / 1000 * (total / 16)) % total;
        const b = segs.find(s => t >= +s.dataset.s && t < +s.dataset.s + +s.dataset.d) || segs[0];
        if (!b.classList.contains('on')) pick(b);
        head.style.left = (t / total * 100) + '%';
      }
      last = now;
      if (running) requestAnimationFrame(loop);
    };
    segs.forEach(b => {
      const go = () => { pick(b); t = +b.dataset.s + 0.1; head.style.left = (t / total * 100) + '%'; hold = performance.now() + 5000; };
      b.addEventListener('mouseenter', go); b.addEventListener('click', go); b.addEventListener('focus', go);
    });
    pick(segs[0]);
    if (!reduce) new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !running) { running = true; last = null; requestAnimationFrame(loop); }
      if (!e.isIntersecting) running = false;
    }), { threshold: 0.3 }).observe(eng);
  }

  /* galeria arrastável */
  const gal = $('#gallery');
  if (gal) {
    let down = false, gx = 0, gl = 0, moved = false;
    gal.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; gx = e.clientX; gl = gal.scrollLeft; gal.classList.add('drag'); });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - gx; if (Math.abs(dx) > 3) moved = true; gal.scrollLeft = gl - dx; });
    addEventListener('pointerup', () => { down = false; gal.classList.remove('drag'); });
    gal.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
  }

  /* órbita do ecossistema */
  $$('#nodes a').forEach((a, i, all) => a.style.setProperty('--a', (i * 360 / all.length) + 'deg'));

})();
