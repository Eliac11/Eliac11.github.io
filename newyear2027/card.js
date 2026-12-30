const photo = document.querySelector("img");
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const timer = document.querySelector('[role="timer"]');
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const target = new Date(2027, 0, 1);

// Positions in each postcard's original pixel coordinates.
const landscape = {
  dial: { x: 425, y: 492, scale: 1 },
  display: { x: 899, y: 544, width: 480, height: 230, angle: -0.009 },
  fireworks: [[726, 83, 128], [1004, 111, 121], [881, 270, 87]],
  star: [1183, 58],
  candle: [1218, 685],
  glasses: [[84, 346, 488, 43], [173, 370, 493, 34]],
  lights: [[109, 727], [165, 739], [259, 588], [605, 711], [681, 731], [770, 820],
    [999, 341], [1104, 350], [1154, 178], [1205, 151], [1220, 230], [1258, 304]],
};

const portrait = {
  dial: { x: 435, y: 775, scale: 1.17 },
  display: { x: 431, y: 1179, width: 650, height: 236, angle: 0 },
  fireworks: [[286, 125, 139], [670, 138, 109], [525, 193, 81]],
  star: [796, 446],
  candle: [736, 1502],
  glasses: [[68, 758, 884, 37], [146, 777, 885, 29]],
  lights: [[90, 1441], [214, 1431], [356, 1570], [506, 1463], [51, 1742],
    [725, 760], [770, 782], [836, 1070], [725, 920], [812, 576], [695, 648], [817, 818]],
};

function countdown(now) {
  const remaining = Math.max(0, Math.ceil((target - now) / 1000));
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor(remaining / 60) % 60;
  const seconds = remaining % 60;
  const time = [hours, minutes, seconds].map(value => String(value).padStart(2, "0")).join(":");
  return { time, finished: remaining === 0 };
}

// Seven-segment digits, in a 54 × 100 grid.
const digits = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
const horizontal = new Path2D("M 7 0 L 12 -5 H 42 L 47 0 L 42 5 H 12 Z");
const vertical = new Path2D("M 0 2 L 5 7 V 38 L 0 43 L -5 38 V 7 Z");
const segments = {
  a: [horizontal, 0, 5], b: [vertical, 49, 5], c: [vertical, 49, 50],
  d: [horizontal, 0, 95], e: [vertical, 5, 50], f: [vertical, 5, 5], g: [horizontal, 0, 50],
};

function drawDigits(screen, text, x, y, width, height) {
  const path = new Path2D();
  let offset = 0;
  for (const char of text) {
    if (char === ":" || char === ".") {
      const dots = char === ":" ? [29, 71] : [94];
      for (const dy of dots) {
        path.moveTo(offset + 14, dy);
        path.arc(offset + 8, dy, 6, 0, Math.PI * 2);
      }
      offset += 26;
    } else {
      for (const segment of digits[char]) {
        const [shape, dx, dy] = segments[segment];
        path.addPath(shape, new DOMMatrix().translate(offset + dx, dy));
      }
      offset += 64;
    }
  }

  screen.save();
  screen.translate(x, y);
  screen.scale(width / (offset - 10), height / 100);
  screen.transform(1, 0, -0.08, 1, 4, 0);
  screen.fillStyle = "#ffad13";
  screen.shadowColor = "#ff5100";
  screen.shadowBlur = height * 0.45;
  screen.fill(path);
  screen.fillStyle = "#ffe460";
  screen.shadowBlur = height * 0.12;
  screen.fill(path);
  screen.restore();
}

const panel = document.createElement("canvas");
panel.width = 960;
panel.height = 460;
const screenCtx = panel.getContext("2d");
screenCtx.scale(2, 2);

function updatePanel({ time, finished }) {
  const background = screenCtx.createRadialGradient(240, 110, 25, 240, 110, 250);
  background.addColorStop(0, "#2a0d04");
  background.addColorStop(0.7, "#200a03");
  background.addColorStop(1, "#0e0403");
  screenCtx.fillStyle = background;
  screenCtx.beginPath();
  screenCtx.roundRect(0, 0, 480, 230, 29);
  screenCtx.fill();

  drawDigits(screenCtx, time, 30, 25, 420, 111);
  if (!finished) {
    screenCtx.font = "500 32px Arial, sans-serif";
    screenCtx.fillStyle = "#ffdb63";
    screenCtx.shadowColor = "#ff6200";
    screenCtx.shadowBlur = 15;
    screenCtx.fillText("ДО", 76, 203);
    screenCtx.shadowBlur = 0;
  }
  drawDigits(screenCtx, "01.01.2027", finished ? 106 : 138, 164, 268, 48);
  timer.textContent = finished ? "С Новым 2027 годом!" : "До 1 января 2027 года осталось " + time;
}

function drawPanel({ x, y, width, height, angle }) {
  ctx.save();
  if (scene === landscape) {
    // The snow on the lantern overlaps the screen.
    ctx.clip(new Path2D("M 650 410 H 1150 V 587 L 1128 608 L 1131 616 H 1144 V 670 H 650 Z"));
  }
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(panel, -width / 2, -height / 2, width, height);
  ctx.restore();
}

const hand = new Path2D("M -3 5 L -3 -88 Q -12 -94 -7 -103 L 0 -134 L 7 -103 Q 12 -94 3 -88 L 3 5 Z");

function drawHand(angle, length, width) {
  ctx.save();
  ctx.rotate(angle);
  ctx.scale(width, length);
  const gold = ctx.createLinearGradient(-7, 0, 7, 0);
  gold.addColorStop(0, "#ca6107");
  gold.addColorStop(0.42, "#ffe076");
  gold.addColorStop(0.55, "#fffabc");
  gold.addColorStop(1, "#eda329");
  ctx.fillStyle = gold;
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 3;
  ctx.fill(hand);
  ctx.strokeStyle = "#ffbf42";
  ctx.lineWidth = 1.2;
  ctx.stroke(hand);
  ctx.restore();
}

function drawClock(now, scene) {
  if (scene === landscape) {
    // Cover the printed hands with enamel from the left side of the dial.
    ctx.drawImage(photo, 340, 396, 52, 114, 390, 376, 52, 114);
  }

  const { x, y, scale } = scene.dial;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const second = now.getSeconds() + (reducedMotion.matches ? 0 : now.getMilliseconds() / 1000);
  const minute = now.getMinutes() + second / 60;
  const hour = now.getHours() + minute / 60;
  drawHand(hour * Math.PI / 6, 0.72, 1.12);
  drawHand(minute * Math.PI / 30, 1.05, 0.78);
  ctx.rotate(second * Math.PI / 30);
  ctx.fillStyle = "#ff7450";
  ctx.fillRect(-1.1, -156, 2.2, 190);

  const hub = ctx.createRadialGradient(-3, -4, 1, 0, 0, 14);
  hub.addColorStop(0, "#fffbc8");
  hub.addColorStop(0.45, "#d7810e");
  hub.addColorStop(0.72, "#ffda64");
  hub.addColorStop(1, "#843704");
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function makeGlow(color) {
  const sprite = document.createElement("canvas");
  sprite.width = 96;
  sprite.height = 96;
  const light = sprite.getContext("2d");
  const gradient = light.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.23, color);
  gradient.addColorStop(1, color + "00");
  light.fillStyle = gradient;
  light.fillRect(0, 0, 96, 96);
  return sprite;
}

const warm = makeGlow("#ff9d30");
const snow = makeGlow("#eff5ff");
const bursts = [warm, makeGlow("#ff638d"), makeGlow("#9dbfff")];

function glow(sprite, x, y, radius, opacity) {
  ctx.globalAlpha = opacity;
  ctx.drawImage(sprite, x - radius, y - radius, 2 * radius, 2 * radius);
}

const flakes = Array.from({ length: 200 }, () => ({
  x: Math.random(), y: Math.random(), size: 1 + Math.random() ** 2 * 5,
}));

function drawFirework([x, y, radius], index, t) {
  const age = (t + index * 1.27) % 3.8;
  if (age > 2.4) return;

  const color = bursts[index];
  const distance = radius * (1 - Math.exp(-1.9 * age));
  const intensity = (1 - age / 2.4) ** 2;
  glow(color, x, y, radius * 0.85, intensity);
  const brightness = Math.min(1, age * 3) * intensity;
  ctx.strokeStyle = ["#ffd297", "#ffa4ba", "#c5daff"][index];
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 58; i++) {
    const angle = i * 2.4;
    const r = distance * (0.8 + 0.23 * Math.cos(i * 13.57));
    const dx = r * Math.cos(angle);
    const dy = r * Math.sin(angle);
    const drop = 14 * age ** 2;
    ctx.globalAlpha = brightness * 0.85;
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.64, y + dy * 0.64 + drop * 0.4);
    ctx.quadraticCurveTo(x + dx * 0.89, y + dy * 0.89 + drop * 0.6, x + dx, y + dy + drop);
    ctx.stroke();
    glow(color, x + dx, y + dy + drop, 5, Math.sqrt(brightness));
  }
}

function drawEffects(scene, t) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  scene.fireworks.forEach((burst, i) => drawFirework(burst, i, t));
  scene.lights.forEach(([x, y], i) => {
    glow(warm, x, y, 34, 0.32 + 0.31 * Math.sin(t * (2 + i % 3) + i * 7));
  });
  glow(warm, ...scene.star, 72, 0.45 + 0.28 * Math.sin(t * 3));
  glow(warm, ...scene.candle, 70, 0.35 + 0.12 * Math.sin(17 * t) + 0.08 * Math.cos(9 * t));

  for (const [x, top, bottom, radius] of scene.glasses) {
    for (let i = 0; i < 26; i++) {
      const height = (i * 0.37 + t * (0.22 + i % 5 * 0.06)) % 1;
      const dx = Math.sin(i * 53) * radius * (0.5 + height * 0.5);
      glow(warm, x + dx, bottom - (bottom - top) * height, 2.6, 0.9);
    }
  }

  for (const flake of flakes) {
    const x = flake.x * photo.naturalWidth + 18 * Math.sin(t * 0.6 + flake.y * 40);
    const y = (flake.y * photo.naturalHeight + (16 + flake.size * 10) * t) % photo.naturalHeight;
    glow(snow, x, y, flake.size, 0.46 + 0.22 * Math.sin(t + flake.x * 80));
  }
  ctx.restore();
}

let scene;
let lastTime;
let lastFrame = 0;

function render(t) {
  const now = new Date();
  const remaining = countdown(now);
  if (lastTime !== remaining.time) {
    updatePanel(remaining);
    lastTime = remaining.time;
  }
  ctx.drawImage(photo, 0, 0);
  drawClock(now, scene);
  drawPanel(scene.display);
  if (!reducedMotion.matches) drawEffects(scene, t / 1000);
}

function animate(t) {
  const interval = 1000 / 30;
  if (t - lastFrame >= interval) {
    render(t);
    lastFrame = t - (t - lastFrame) % interval;
  }
  if (reducedMotion.matches) {
    setTimeout(() => requestAnimationFrame(animate), 1000 - Date.now() % 1000);
  } else {
    requestAnimationFrame(animate);
  }
}

function setup() {
  if (!scene) requestAnimationFrame(animate);
  scene = photo.naturalWidth > photo.naturalHeight ? landscape : portrait;
  canvas.width = photo.naturalWidth;
  canvas.height = photo.naturalHeight;
  render(performance.now());
}

photo.addEventListener("load", setup);
if (photo.complete && photo.naturalWidth) setup();
