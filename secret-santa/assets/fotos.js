// Photos of the group that pop up in small polaroids around the page and fade away again.
// They never cover the tag or the title: each one looks for a free spot first.

const PHOTOS = ["clase", "patio", "rueda", "trago", "moto", "cama", "cafe", "meme"];

const layer = document.createElement("div");
layer.className = "fotos";
layer.setAttribute("aria-hidden", "true");
document.body.prepend(layer);

const rand = (a, b) => a + Math.random() * (b - a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shown = new Set(); // photos on screen
const boxes = new Map(); // tile -> its rect, while on screen

// Preload, so each tile knows its height before it appears.
const ready = PHOTOS.map(
  (name) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ name, img, ratio: img.naturalHeight / img.naturalWidth });
      img.onerror = () => resolve(null);
      img.src = `assets/fotos/${name}.webp`;
    }),
);

function blocked() {
  const out = [];
  for (const sel of [".head", ".tag"]) {
    const el = document.querySelector(sel);
    if (el) out.push(el.getBoundingClientRect());
  }
  return out.concat([...boxes.values()]);
}

const overlaps = (a, b, gap = 12) =>
  a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;

function findSpot(w, h) {
  const vw = innerWidth;
  const vh = innerHeight;
  const taken = blocked();
  for (let i = 0; i < 40; i++) {
    const left = rand(8, Math.max(8, vw - w - 8));
    const top = rand(8, Math.max(8, vh - h - 8));
    const r = { left, top, right: left + w, bottom: top + h };
    if (!taken.some((t) => overlaps(r, t))) return r;
  }
  return null;
}

async function slot(photos, delay) {
  await wait(delay);
  for (;;) {
    const free = photos.filter((p) => !shown.has(p.name));
    const p = free[Math.floor(Math.random() * free.length)];
    const small = innerWidth < 600;
    const w = Math.round(small ? rand(84, 110) : rand(150, 210));
    const h = Math.round(w * p.ratio) + 16; // + the polaroid frame
    const spot = findSpot(w + 12, h);
    if (!spot) {
      await wait(1500);
      continue;
    }
    const tile = document.createElement("figure");
    tile.className = "foto";
    tile.style.cssText = `left:${spot.left}px;top:${spot.top}px;width:${w}px;--tilt:${rand(-9, 9).toFixed(1)}deg`;
    tile.append(p.img.cloneNode());
    layer.append(tile);
    shown.add(p.name);
    boxes.set(tile, spot);
    requestAnimationFrame(() => requestAnimationFrame(() => tile.classList.add("in")));
    await wait(rand(4200, 6500));
    tile.classList.remove("in");
    await wait(900);
    tile.remove();
    shown.delete(p.name);
    boxes.delete(tile);
    await wait(rand(400, 1800));
  }
}

Promise.all(ready).then((list) => {
  const photos = list.filter(Boolean);
  const count = Math.min(innerWidth < 600 ? 3 : 5, photos.length - 1);
  for (let i = 0; i < count; i++) slot(photos, i * 1100 + 300);
});
