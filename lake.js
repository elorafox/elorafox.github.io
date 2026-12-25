// The lake behind the page, the glass to drag, and the accent colors.
{
  const $ = (selector) => document.querySelector(selector);
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  // How far x is from a to b, as 0 to 1, starting and ending softly.
  const ease = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // A layer nobody can see costs a phone as much as any other, so it is put away.
  const show = (layer, much) => {
    layer.style.opacity = much;
    layer.style.visibility = much > .004 ? 'visible' : 'hidden';
  };

  const after = $('.night'), day = $('.day'), deep = $('.deep'), stars = $('.scene canvas'), moon = $('.moon'), black = $('.black');
  const sunset = $('.sunset'), yours = $('#yours'), get = $('#get');
  const screens = document.querySelectorAll('.stack img'), names = document.querySelectorAll('.sunset li');
  const drifting = document.querySelectorAll('[data-drift]');

  // Dusk, night, pure black, then a night with stars: all of it follows the scroll position.
  const paint = () => {
    const high = innerHeight, box = sunset.getBoundingClientRect();
    const way = -box.top / (box.height - high);
    const dark = ease(way, .12, .42), oled = ease(way, .6, .86);
    const night = ease(-yours.getBoundingClientRect().top, -high * .8, -high * .1);
    const covered = oled * (1 - night), dusk = getComputedStyle(day).display !== 'none';
    show(after, covered > .996 || (dusk && dark < .004) ? 0 : 1);
    show(day, 1 - dark);
    show(black, covered);
    show(deep, night * .8);
    show(stars, night);
    show(moon, ease(-get.getBoundingClientRect().top, -high * .9, -high * .3));
    screens[1].style.clipPath = `inset(0 0 ${(1 - dark) * 100}% 0)`;
    screens[2].style.clipPath = `inset(0 0 ${(1 - oled) * 100}% 0)`;
    const now = oled > .5 ? 2 : dark > .5 ? 1 : 0;
    names.forEach((name, i) => name.classList.toggle('on', i === now));
    if (!still.matches) for (const phone of drifting) {
      const place = phone.parentElement.getBoundingClientRect();
      const off = Math.max(-1, Math.min(1, (place.top + place.height / 2 - high / 2) / high));
      phone.style.transform = `translateY(${off * (phone.matches('.low') ? 70 : 34)}px)`;
    }
  };
  // Weak phones cannot blur and scroll at once. When scrolling stays slow, the glass goes without its blur.
  let before = 0, frames = 0, spent = 0;
  const watch = (now) => {
    const took = now - before;
    before = now;
    if (document.readyState !== 'complete' || took > 600) return;
    spent += took;
    if (++frames < 20) return;
    if (spent / frames > 55) document.documentElement.classList.add('plain');
    frames = spent = 0;
  };

  let waiting = false;
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame((now) => { waiting = false; paint(); watch(now); }); } };
  addEventListener('scroll', ask, { passive: true });

  // The same stars every time, thinning out toward the mountains.
  const drawStars = () => {
    const sharp = Math.min(2, devicePixelRatio || 1), wide = stars.clientWidth, high = stars.clientHeight;
    stars.width = wide * sharp; stars.height = high * sharp;
    const pen = stars.getContext('2d');
    pen.scale(sharp, sharp);
    let seed = 7;
    const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 190; i++) {
      const x = next() * wide, up = next() ** 1.5, size = .5 + next() ** 4 * 1.7;
      pen.globalAlpha = (1 - up * .75) * (.45 + next() * .55);
      pen.fillStyle = next() > .7 ? '#e6d2ff' : '#fff';
      pen.beginPath(); pen.arc(x, up * high * .48, size, 0, 7); pen.fill();
    }
  };
  let width = 0;
  const resize = () => { if (innerWidth !== width) { width = innerWidth; drawStars(); } ask(); };
  addEventListener('resize', resize);
  resize();
  paint();

  // The pane of glass
  const pane = $('.pane'), play = $('.play');
  let hold = null;
  pane.onpointerdown = (e) => { hold = [e.clientX - pane.offsetLeft, e.clientY - pane.offsetTop]; pane.setPointerCapture(e.pointerId); };
  pane.onpointermove = (e) => {
    if (!hold) return;
    const inside = (at, room) => Math.max(0, Math.min(room, at));
    pane.style.left = inside(e.clientX - hold[0], play.clientWidth - pane.offsetWidth) + 'px';
    pane.style.top = inside(e.clientY - hold[1], play.clientHeight - pane.offsetHeight) + 'px';
  };
  pane.onpointerup = pane.onpointercancel = () => { hold = null; };

  // The app's accents: name, hue, saturation
  const accents = [['Purple', 261, 46], ['Blue', 214, 66], ['Green', 135, 24], ['Orange', 24, 78], ['Pink', 342, 66], ['Beige', 18, 28], ['Gray', 255, 8]];
  const dots = $('.dots');
  for (const [name, hue, saturation] of accents) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.title = name;
    dot.setAttribute('aria-label', name);
    dot.setAttribute('aria-pressed', name === 'Purple');
    dot.style.setProperty('--c', `hsl(${hue} ${saturation}% 58%)`);
    dot.onclick = () => {
      document.documentElement.style.setProperty('--hue', hue);
      document.documentElement.style.setProperty('--sat', saturation + '%');
      for (const other of dots.children) other.setAttribute('aria-pressed', other === dot);
    };
    dots.append(dot);
  }
}
