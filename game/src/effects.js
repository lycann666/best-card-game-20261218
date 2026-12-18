// Juice: floating damage numbers, spark bursts, table shake, the round
// banner and victory confetti. Everything lives in #fx-layer over the table.
const layer = () => document.getElementById('fx-layer');
const table = () => document.getElementById('table');

/** Centre of an element in stage coordinates (the stage is scaled to fit). */
export function stagePoint(el) {
  const t = table().getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = t.width / 1280;
  return {
    x: (r.left + r.width / 2 - t.left) / scale,
    y: (r.top + r.height / 2 - t.top) / scale,
  };
}

export function floater(el, text, color = '#ffd23e', size = 40) {
  if (!el) return;
  const { x, y } = stagePoint(el);
  const node = document.createElement('div');
  node.className = 'floater';
  node.textContent = text;
  node.style.cssText = `left:${x}px;top:${y}px;color:${color};font-size:${size}px`;
  layer().appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

export function sparkBurst(el, color = '#ffb03a', count = 16) {
  if (!el) return;
  const { x, y } = stagePoint(el);
  for (let i = 0; i < count; i++) {
    const node = document.createElement('div');
    const size = 4 + Math.random() * 7;
    const angle = Math.random() * Math.PI * 2;
    const dist = 46 + Math.random() * 96;
    node.className = 'spark';
    node.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color};` +
      `--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist - 26}px`;
    layer().appendChild(node);
    setTimeout(() => node.remove(), 850);
  }
}

export function shakeTable() {
  const t = table();
  t.classList.remove('shake');
  void t.offsetWidth; // restart the animation
  t.classList.add('shake');
}

export function showBanner(text) {
  const banner = document.getElementById('banner');
  banner.textContent = text;
  banner.classList.remove('show');
  void banner.offsetWidth;
  banner.classList.add('show');
}

export function confettiRain(count = 130) {
  const colors = ['#ffd23e', '#ff7a3c', '#3fd2ff', '#69e58a', '#9b5de5', '#fff3b0'];
  for (let i = 0; i < count; i++) {
    const node = document.createElement('div');
    const size = 7 + Math.random() * 8;
    node.className = 'confetti';
    node.style.cssText = `left:${Math.random() * 1280}px;width:${size}px;height:${size * 0.55}px;` +
      `background:${colors[i % colors.length]};animation-duration:${2.4 + Math.random() * 2.2}s;` +
      `animation-delay:${Math.random() * 0.9}s;border-radius:2px`;
    layer().appendChild(node);
    setTimeout(() => node.remove(), 5600);
  }
}
