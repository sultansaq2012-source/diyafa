document.documentElement.classList.remove('no-js');

const nav = document.querySelector('nav');
const menu = nav.querySelector('.menu');
const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelector('.links').addEventListener('click', () => setMenu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

/* mark the section being read */
const links = [...nav.querySelectorAll('.links a')];
const seen = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}), { rootMargin: '-45% 0px -50% 0px' });
links.forEach(a => seen.observe(document.querySelector(a.getAttribute('href'))));

/* keep the student's answers on this device */
const key = 'islamic-studies-answers';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
document.querySelectorAll('textarea').forEach(t => {
  const tick = () => t.closest('li').classList.toggle('done', !!t.value.trim());
  t.value = saved[t.id] || ''; tick();
  t.addEventListener('input', () => { tick(); saved[t.id] = t.value; try { localStorage.setItem(key, JSON.stringify(saved)); } catch {} });
});

/* stacked panels: a wave follows the pointer (after 21st.dev Stacked Panels, with its own springs, without React) */
document.querySelectorAll('.stack').forEach(stack => {
  const fit = stack.querySelector('.fit'), rig = stack.querySelector('.rig'), panels = [...rig.children];
  const spring = (at, k, c, m) => ({ at, to: at, v: 0, k, c, m });
  const lift = panels.map(() => spring(0, 160, 22, .6)), tall = panels.map(() => spring(1, 160, 22, .6));
  const turnY = spring(-42, 80, 22, 1), tiltX = spring(18, 80, 22, 1), all = [...lift, ...tall, turnY, tiltX];
  let centres = [], frame = 0, last = 0;
  const draw = () => {
    rig.style.transform = `rotateX(${tiltX.at}deg) rotateY(${turnY.at}deg)`;
    panels.forEach((p, i) => { p.style.transform = `translateZ(var(--z)) translateY(${lift[i].at}px) scaleY(${tall[i].at})`; });
  };
  const tick = now => {
    let dt = Math.min(.05, (now - last) / 1000), moving = false;
    last = now;
    for (; dt > 0; dt -= 1 / 240) for (const s of all) {
      const h = Math.min(dt, 1 / 240);
      s.v += (s.k * (s.to - s.at) - s.c * s.v) / s.m * h;
      s.at += s.v * h;
    }
    for (const s of all) if (Math.abs(s.v) > .002 || Math.abs(s.to - s.at) > .002) moving = true;
    draw();
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  /* shrink and centre the whole stack so that it fits its column at any width */
  const size = () => {
    fit.style.transform = 'none';
    const home = stack.getBoundingClientRect(), o = fit.getBoundingClientRect(), r = panels.map(p => p.getBoundingClientRect());
    const left = Math.min(...r.map(b => b.left)), right = Math.max(...r.map(b => b.right));
    const top = Math.min(...r.map(b => b.top)), bottom = Math.max(...r.map(b => b.bottom));
    const k = Math.min(home.width / (right - left), home.height / (bottom - top + 70), 1.15);
    fit.style.transform = `translate(${-((left + right) / 2 - o.left) * k}px, ${-((top + bottom) / 2 - o.top - 35) * k}px) scale(${k})`;
    centres = panels.map(p => { const b = p.getBoundingClientRect(); return b.left + b.width / 2 - home.left; });
  };
  size();
  new ResizeObserver(() => { if (!frame) size(); }).observe(stack);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const move = e => {
    const home = stack.getBoundingClientRect(), x = e.clientX - home.left, y = (e.clientY - home.top) / home.height;
    let near = 0;
    centres.forEach((c, i) => { if (Math.abs(c - x) < Math.abs(centres[near] - x)) near = i; });
    turnY.to = -42 + (x / home.width - .5) * 14;
    tiltX.to = 18 - (y - .5) * 10;
    panels.forEach((p, i) => {
      const force = Math.exp(-((i - near) ** 2) / (2 * 1.6 ** 2));
      lift[i].to = -70 * force;
      tall[i].to = .35 + .65 * force;
    });
    run();
  };
  const rest = () => { turnY.to = -42; tiltX.to = 18; lift.forEach(s => s.to = 0); tall.forEach(s => s.to = 1); run(); };
  stack.addEventListener('pointerdown', move);
  stack.addEventListener('pointermove', move);
  ['pointerleave', 'pointercancel'].forEach(ev => stack.addEventListener(ev, rest));
});

/* reading line under the menu (after 21st.dev Scroll Progress) */
const onScroll = () => nav.style.setProperty('--read', Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* smooth scrolling (Lenis) and one quiet kind of movement (GSAP); neither runs when the device asks for reduced motion */
let lenis;
if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .085, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const all = s => gsap.utils.toArray(s);
  const enter = (el, start = 'top 86%') => ({ trigger: el, start, once: true });
  const rise = { y: 28, autoAlpha: 0, duration: 1.4, ease: 'expo.out', clearProps: 'transform,opacity,visibility' };

  if (scrollY < 40) gsap.from('.pill, .open h1, .open .sub, .block', { ...rise, duration: 1.8, stagger: .1, delay: .1 });

  all('.band h2, .kick, .head .lead, .pair, .lay, .said, .halves, .nums .flow, .chart, .refs > div, .pano .wrap, .close h2, .fan')
    .forEach(el => gsap.from(el, { ...rise, scrollTrigger: enter(el) }));
  ['.cards .card', '.goals .goal', '.tiles .tile', '.split li', '.close .step'].forEach(s => {
    const items = all(s);
    gsap.from(items, { ...rise, stagger: .09, scrollTrigger: enter(items[0].parentElement) });
  });

  /* framed photographs open slowly and move a little inside their frames */
  all('.solo, .refl > figure, .hero2, .pano > .fill').forEach(f => gsap.from(f, { clipPath: 'inset(8% 8% 8% 8%)', autoAlpha: 0, duration: 1.8, ease: 'expo.out', clearProps: 'clipPath,opacity,visibility', scrollTrigger: enter(f) }));
  all('.pano > .fill, .solo img, .refl > figure:not(.whole) img').forEach(i => gsap.fromTo(i, { objectPosition: '50% 30%' }, { objectPosition: '50% 70%', ease: 'none', scrollTrigger: { trigger: i, scrub: true } }));

  const quote = document.querySelector('.reveal');
  quote.innerHTML = quote.textContent.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
  gsap.fromTo(quote.children, { opacity: .18 }, { opacity: 1, ease: 'none', stagger: .5, scrollTrigger: { trigger: quote, start: 'top 90%', end: 'top 48%', scrub: .6 } });

  const bars = document.querySelector('.bars'), digits = '٠١٢٣٤٥٦٧٨٩';
  gsap.from(bars.querySelectorAll('i'), { width: 84, duration: 2, ease: 'expo.out', scrollTrigger: enter(bars) });
  bars.querySelectorAll('b').forEach(b => {
    const end = b.textContent, body = end.match(/[٠-٩٫]+/)[0];
    const num = +body.replace(/[٠-٩]/g, d => digits.indexOf(d)).replace('٫', '.'), places = (body.split('٫')[1] || '').length;
    const n = { v: 0 };
    gsap.to(n, { v: num, duration: 2, ease: 'expo.out', scrollTrigger: enter(bars),
      onUpdate: () => { b.textContent = n.v === num ? end : end.replace(body, n.v.toFixed(places).replace('.', '٫').replace(/\d/g, d => digits[d])); } });
  });

  /* the photo strip glides, and waits under the pointer */
  const slider = document.querySelector('.slider'), track = slider.querySelector('.track');
  track.style.animation = 'none';
  const run = gsap.to(track, { xPercent: -50, duration: 90, ease: 'none', repeat: -1 });
  slider.addEventListener('pointerenter', () => gsap.to(run, { timeScale: 0, duration: .8 }));
  slider.addEventListener('pointerleave', () => gsap.to(run, { timeScale: 1, duration: .8 }));
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

/* a card grows into a larger view (after 21st.dev Linear Card, with a native dialog, without React).
   Without this script the cards stay ordinary links to their sections. */
(() => {
  const cards = [...document.querySelectorAll('.cards a.card')];
  if (!cards.length || !window.HTMLDialogElement) return;
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const box = document.createElement('dialog');
  box.className = 'lens';
  box.setAttribute('data-lenis-prevent', '');
  box.innerHTML = `<div class="sheet"><button type="button" class="shut" aria-label="إغلاق">${icon('M6 6l12 12M18 6L6 18')}</button><img alt=""><div class="more"><a class="go"><span id="lens-title"></span>${icon('M19 12H5M11 6l-6 6 6 6')}</a><p></p></div></div>`;
  box.setAttribute('aria-labelledby', 'lens-title');
  document.body.append(box);
  const sheet = box.firstElementChild, img = box.querySelector('img'), go = box.querySelector('.go'), text = box.querySelector('p');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let from, busy = false;

  const frame = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '12px' });
  const full = () => { const r = sheet.getBoundingClientRect(); return { ...frame(r), borderRadius: '24px' }; };
  const morph = (a, b) => sheet.animate([{ ...a, margin: 0, position: 'fixed' }, { ...b, margin: 0, position: 'fixed' }], { duration: calm.matches ? 0 : 480, easing: 'cubic-bezier(.3,1.05,.35,1)' });

  const open = card => {
    from = card;
    img.src = card.querySelector('img').getAttribute('src');
    box.querySelector('#lens-title').textContent = card.querySelector('h3').textContent;
    text.textContent = card.querySelector('p')?.textContent || '';
    go.href = card.getAttribute('href');
    box.showModal();
    lenis?.stop();
    sheet.scrollTop = 0;
    morph(frame(card.getBoundingClientRect()), full());
  };
  const shut = () => {
    if (busy || !box.open) return;
    busy = true;
    box.classList.add('leaving');
    const done = () => { box.close(); box.classList.remove('leaving'); busy = false; };
    morph(full(), frame(from.getBoundingClientRect())).finished.then(done, done);
  };

  cards.forEach(card => {
    card.setAttribute('aria-haspopup', 'dialog');
    card.insertAdjacentHTML('beforeend', `<span class="plus" aria-hidden="true">${icon('M12 5v14M5 12h14')}</span>`);
    card.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(card);
    });
  });
  box.addEventListener('close', () => lenis?.start());
  box.querySelector('.shut').addEventListener('click', shut);
  box.addEventListener('click', e => { if (e.target === box) shut(); });
  box.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  go.addEventListener('click', e => {
    e.preventDefault();
    box.close();
    const to = document.querySelector(go.getAttribute('href'));
    if (lenis) { lenis.start(); lenis.scrollTo(to); } else to.scrollIntoView();
    history.pushState(null, '', go.getAttribute('href'));
  });
})();
