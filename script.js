const canvas = document.getElementById('portrait');
const ctx = canvas.getContext('2d', { alpha: true });
const loading = document.getElementById('loading');
const toggleButton = document.getElementById('toggleMotion');
const rebuildButton = document.getElementById('rebuild');

const image = new Image();
image.src = 'assets/bestie.webp';

let particles = [];
let running = true;
let pointer = { x: -1000, y: -1000 };
let width = 0, height = 0, dpr = 1;
let animationId;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (image.complete && image.naturalWidth) createParticles();
}

function createParticles() {
  const off = document.createElement('canvas');
  const octx = off.getContext('2d', { willReadFrequently: true });
  const targetW = Math.max(1, Math.floor(width * .78));
  const targetH = Math.max(1, Math.floor(height * .86));
  off.width = targetW;
  off.height = targetH;

  const scale = Math.min(targetW / image.naturalWidth, targetH / image.naturalHeight);
  const drawW = image.naturalWidth * scale;
  const drawH = image.naturalHeight * scale;
  const dx = (targetW - drawW) / 2;
  const dy = (targetH - drawH) / 2;
  octx.drawImage(image, dx, dy, drawW, drawH);

  const pixels = octx.getImageData(0, 0, targetW, targetH).data;
  const step = Math.max(3, Math.round(width / 145));
  particles = [];
  const originX = (width - targetW) / 2;
  const originY = (height - targetH) / 2;

  for (let y = 0; y < targetH; y += step) {
    for (let x = 0; x < targetW; x += step) {
      const i = (y * targetW + x) * 4;
      const alpha = pixels[i + 3];
      if (alpha < 35) continue;
      const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      const tint = (pixels[i] - pixels[i + 2]);
      const size = .65 + (brightness / 255) * 1.15 + Math.random() * .55;
      particles.push({
        ox: originX + x, oy: originY + y,
        x: originX + x, y: originY + y,
        vx: 0, vy: 0,
        size,
        hue: tint > 25 ? 325 + Math.random() * 22 : 260 + Math.random() * 35,
        alpha: .48 + brightness / 510,
        phase: Math.random() * Math.PI * 2,
        drift: .25 + Math.random() * .7
      });
    }
  }
  loading.style.opacity = '0';
  setTimeout(() => loading.style.display = 'none', 550);
  draw();
}

function draw() {
  if (!running) return;
  ctx.clearRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * .5, height * .48, 10, width * .5, height * .48, width * .55);
  glow.addColorStop(0, 'rgba(190,105,174,.11)');
  glow.addColorStop(1, 'rgba(10,8,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const time = performance.now() * .001;
  for (const p of particles) {
    const dx = p.x - pointer.x;
    const dy = p.y - pointer.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 75) {
      const force = (75 - dist) / 75;
      p.vx += (dx / (dist || 1)) * force * .8;
      p.vy += (dy / (dist || 1)) * force * .8;
    }
    const floatX = Math.sin(time * p.drift + p.phase) * .55;
    const floatY = Math.cos(time * p.drift * .8 + p.phase) * .55;
    p.vx += (p.ox - p.x) * .018;
    p.vy += (p.oy - p.y) * .018;
    p.vx *= .88; p.vy *= .88;
    p.x += p.vx + floatX * .12;
    p.y += p.vy + floatY * .12;

    const pulse = .72 + .28 * Math.sin(time * 2 + p.phase);
    ctx.beginPath();
    ctx.fillStyle = `hsla(${p.hue}, 78%, ${68 + pulse * 15}%, ${p.alpha * pulse})`;
    ctx.shadowBlur = p.size > 1.25 ? 8 : 3;
    ctx.shadowColor = `hsla(${p.hue}, 90%, 70%, .75)`;
    ctx.arc(p.x, p.y, p.size * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  animationId = requestAnimationFrame(draw);
}

function stop() {
  running = false;
  cancelAnimationFrame(animationId);
}
function start() {
  if (running) return;
  running = true;
  draw();
}

image.onload = () => resizeCanvas();
image.onerror = () => {
  loading.textContent = 'Could not load assets/bestie.webp';
};
window.addEventListener('resize', resizeCanvas);

canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = event.clientX - rect.left;
  pointer.y = event.clientY - rect.top;
});
canvas.addEventListener('pointerleave', () => { pointer.x = -1000; pointer.y = -1000; });

toggleButton.addEventListener('click', () => {
  if (running) {
    stop();
    toggleButton.textContent = 'Resume animation';
  } else {
    start();
    toggleButton.textContent = 'Pause animation';
  }
});
rebuildButton.addEventListener('click', () => {
  if (image.complete && image.naturalWidth) createParticles();
});
