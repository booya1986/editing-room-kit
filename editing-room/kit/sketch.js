// Sketch player: plays the data-in / data-out timings of a storyboard sketch in a loop, and lets the room play and pause it.
//   <body data-loop="5">  loop length in seconds (default 5)
//   data-in="1.2" data-anim="pop|slide|drop|fade|wipe|type|grow|zoom|punch|shake" data-dur="0.5"   entrance (default fade, 0.5s)
//   data-out="3.8" data-outanim="away|shrink|fadeout|leave"                                         exit (default fadeout, 0.4s)
//   .strip inside a .reel spins (data-in starts it, data-dur sets the spin), .count[data-count] counts up from data-in over data-dur
// With reduced motion, or ?still in the URL, it holds one frame (data-poster on body, default 80% of the loop).
(() => {
  const body = document.body, LOOP = +body.dataset.loop || 5, EASE = 'cubic-bezier(.16,1,.3,1)';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
  // --img:url(../storyboard/b03.jpg) would resolve against /kit/sketch.css, where the variable is used. Pin it to the sketch's own folder.
  for (const e of document.querySelectorAll('[style*="--img"]')) e.style.setProperty('--img', e.style.getPropertyValue('--img')
    .replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => 'url("' + new URL(u, location.href).href + '")'));
  document.querySelectorAll('.reel .strip').forEach(s => { // repeat the items so the reel goes round a few times before it lands
    const items = [...s.children]; for (let k = 0; k < 3; k++) items.forEach(i => s.append(i.cloneNode(true)));
    s.style.setProperty('--n', s.children.length - 1);
  });
  for (const e of document.querySelectorAll('[data-in],[data-out]')) {
    const spin = e.classList.contains('strip'), list = [];
    if (e.dataset.in !== undefined) list.push(`${e.dataset.anim || (spin ? 'spin' : 'fade')} ${e.dataset.dur || (spin ? 1.6 : .5)}s ${spin ? 'cubic-bezier(.2,.7,.2,1)' : EASE} ${e.dataset.in}s both`);
    if (e.dataset.out !== undefined) list.push(`${e.dataset.outanim || 'fadeout'} ${e.dataset.outdur || .4}s ease-in ${e.dataset.out}s forwards`);
    e.style.animation = list.join(', ');
  }
  const counts = [...document.querySelectorAll('.count[data-count]')];
  const anims = () => document.getAnimations();
  const draw = t => { for (const c of counts) { const from = +c.dataset.in || 0, d = +c.dataset.dur || .9, k = Math.min(1, Math.max(0, (t - from) / d));
    c.textContent = Math.round((1 - Math.pow(1 - k, 3)) * +c.dataset.count).toLocaleString('he-IL'); } };
  let t0 = 0, at = 0, raf = 0;
  const seek = t => { at = t; for (const a of anims()) a.currentTime = t * 1000; draw(t); };
  const tick = () => { const now = performance.now(); at = Math.max(0, (now - t0) / 1000); if (at >= LOOP) { t0 = now; seek(0); } draw(at); raf = requestAnimationFrame(tick); };
  const play = () => { if (raf || still) return; for (const a of anims()) a.play(); t0 = performance.now() - at * 1000; raf = requestAnimationFrame(tick); };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; for (const a of anims()) a.pause(); seek(at); };
  window.sketch = { play, pause, seek, loop: LOOP };
  if (still) { for (const a of anims()) a.pause(); seek(+body.dataset.poster || LOOP * .8); } else play();
})();
