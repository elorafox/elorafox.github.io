// Text that lies right on the lake (not on glass) picks light or dark ink, whichever reads better
// on the part of the picture behind it. It is measured again whenever the text or the sky moves.
// Without this script the text keeps the colors of style.css.
{
  const texts = document.querySelectorAll('nav a, h1, .motto, .head>*, .page>p, footer p, [data-ink]');
  const scene = document.querySelector('.scene');
  const layer = (name) => scene.querySelector(name);
  const night = layer('.night'), day = layer('.day'), deep = layer('.deep'), black = layer('.black');

  // The colors of a layer's picture, as a small copy that is quick to read.
  const copies = {};
  const copy = (element) => {
    const url = getComputedStyle(element).backgroundImage.slice(5, -2);
    if (!(url in copies)) {
      copies[url] = null;
      const image = new Image();
      image.onload = () => {
        const wide = 128, high = Math.round(wide * image.naturalHeight / image.naturalWidth);
        const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: high });
        const pen = canvas.getContext('2d', { willReadFrequently: true });
        pen.drawImage(image, 0, 0, wide, high);
        try { copies[url] = { wide, high, data: pen.getImageData(0, 0, wide, high).data }; ask(); } catch { /* opened as a file: not readable */ }
      };
      image.src = url;
    }
    return copies[url];
  };

  const seen = (element) => element && getComputedStyle(element).display !== 'none' ? Number(element.style.opacity || getComputedStyle(element).opacity) : 0;
  const mix = (from, to, much) => from.map((c, i) => c + (to[i] - c) * much);
  const light = (color) => {
    const [r, g, b] = color.map((c) => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const lightInk = light([251, 246, 255]), darkInk = light([36, 8, 52]);

  const choose = () => {
    const wide = scene.clientWidth, high = scene.clientHeight;
    const flipped = getComputedStyle(night).transform.startsWith('matrix(-1');
    const daylight = seen(day), deepness = seen(deep), blackness = seen(black);
    const dusk = daylight > .004 && copy(day), dark = copy(night);
    if (!dark || (daylight > .004 && !dusk)) return;
    // The same placing as "50% 100%/cover" in style.css.
    const pixel = (picture, x, y) => {
      const size = Math.max(wide / picture.wide, high / picture.high);
      const px = (x - (wide - picture.wide * size) / 2) / size, py = (y - (high - picture.high * size)) / size;
      const at = 4 * (Math.max(0, Math.min(picture.high - 1, py | 0)) * picture.wide + Math.max(0, Math.min(picture.wide - 1, px | 0)));
      return [picture.data[at], picture.data[at + 1], picture.data[at + 2]];
    };
    const places = [...texts].map((text) => {
      // The box of the words themselves: a paragraph's own box can be far wider.
      const range = document.createRange();
      range.selectNodeContents(text);
      return range.getBoundingClientRect();
    });
    places.forEach((box, i) => {
      if (box.bottom < 0 || box.top > high || !box.width) return;
      const onLight = [], onDark = [];
      for (let row = 0; row < 4; row++) for (let column = 0; column < 12; column++) {
        const x = box.left + box.width * (column + .5) / 12, y = box.top + box.height * (row + .5) / 4;
        const from = flipped ? wide - x : x;
        let color = pixel(dark, from, y);
        if (dusk) color = mix(color, pixel(dusk, from, y), daylight);
        color = mix(mix(color, [10, 9, 32], deepness * .75), [0, 0, 0], blackness);
        const back = light(color);
        onLight.push(contrast(back, darkInk));
        onDark.push(contrast(back, lightInk));
      }
      // Judged by its hardest spots, not by the average.
      const hard = (list) => list.sort((a, b) => a - b).slice(0, 12).reduce((sum, c) => sum + c, 0);
      // The formula flatters dark ink on middle tones like the mountains, where the eye prefers light ink: hence 1.35.
      const now = texts[i].dataset.ink, ratio = 1.35 * hard(onDark) / hard(onLight);
      // The ink it already has gets a small bonus, so it doesn't flicker at the border.
      const next = ratio > (now === 'light' ? .87 : now === 'dark' ? 1.15 : 1) ? 'light' : 'dark';
      if (next !== now) texts[i].dataset.ink = next;
    });
  };

  // One frame later than lake.js, so that the sky is already painted.
  let waiting = false;
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; choose(); }); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  addEventListener('load', ask);
  new ResizeObserver(ask).observe(document.body);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', ask);
  new MutationObserver(ask).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts.ready.then(ask);
  ask();
}
