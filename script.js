'use strict';
// Set to true after adding your own royalty-free file at assets/music.mp3
const USE_MP3 = false;

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = $('sky'), ctx = canvas.getContext('2d');
const rand = (a, b) => a + Math.random() * (b - a);
const COLORS = ['#e9bd62', '#f8e7c1', '#ffffff', '#c9566b', '#7fa6ff'];
const TARGET = new Date(2027, 0, 1).getTime(); // visitor's local midnight
let W, H, stars = [], bits = [], shoot = null, last = 0;

/* ---------- sky ---------- */
function resize() {
  const r = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * r; canvas.height = H * r;
  ctx.setTransform(r, 0, 0, r, 0, 0);
  stars = Array.from({ length: Math.min(130, W / 7) }, () =>
    ({ x: rand(0, W), y: rand(0, H), r: rand(.4, 1.6), p: rand(0, 7), v: rand(2, 12) }));
  if (calm.matches) draw(0);
}
function add(x, y, o) {
  if (bits.length < 900) bits.push({ x, y, vx: 0, vy: 0, g: 60, life: 1, size: 2, color: COLORS[0], ...o });
}
function burst(x = rand(W * .15, W * .85), y = rand(H * .12, H * .5)) {
  if (calm.matches) return;
  const color = COLORS[Math.floor(rand(0, 5))];
  for (let i = 0; i < 70; i++) {
    const a = rand(0, 6.283), v = rand(30, 210);
    add(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.9, 1.7), color });
  }
}
function confetti() {
  if (calm.matches) return;
  for (let i = 0; i < 140; i++)
    add(W / 2, H * .65, { vx: rand(-300, 300), vy: rand(-550, -100), g: 320, life: rand(1.5, 3),
      size: rand(4, 8), flat: true, color: COLORS[Math.floor(rand(0, 3))] });
}
function show(n = 6) {
  for (let i = 0; i < n; i++) setTimeout(burst, i * 350);
}
function draw(t) {
  const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#f8e7c1';
  for (const s of stars) {
    s.y -= s.v * dt; if (s.y < 0) s.y = H;
    ctx.globalAlpha = .25 + .5 * Math.abs(Math.sin(t / 900 + s.p));
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
  }
  if (!shoot && Math.random() < dt / 4) shoot = { x: rand(0, W * .7), y: rand(0, H * .35), life: 1 };
  if (shoot) {
    shoot.x += 500 * dt; shoot.y += 220 * dt; shoot.life -= dt;
    ctx.globalAlpha = Math.max(shoot.life, 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - 80, shoot.y - 35); ctx.stroke();
    if (shoot.life <= 0) shoot = null;
  }
  for (const p of bits) {
    p.vy += p.g * dt; p.vx *= 1 - dt; p.vy *= 1 - dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    ctx.globalAlpha = Math.max(Math.min(p.life, 1), 0); ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.flat ? p.size * Math.abs(Math.sin(p.life * 9)) : p.size, p.size);
  }
  bits = bits.filter(p => p.life > 0);
  ctx.globalAlpha = 1;
  if (!calm.matches) requestAnimationFrame(draw);
}

/* ---------- countdown ---------- */
let celebrated = false, entered = false;
function tick() {
  const left = Math.max(0, TARGET - Date.now()), sec = Math.ceil(left / 1000);
  $('d').textContent = Math.floor(sec / 86400);
  ['h', 'm', 's'].forEach((id, i) => {
    const v = [Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, sec % 60][i];
    $(id).textContent = String(v).padStart(2, '0');
  });
  if (!left) {
    $('headline').textContent = '🎉 Happy New Year 2027! 🎉';
    if (entered && !celebrated) { celebrated = true; show(12); confetti(); }
  }
}

/* ---------- music: original synth melody, or your MP3 ---------- */
let audio, track, timer, step = 0, playing = false;
const NOTES = [523, 659, 784, 880, 784, 659, 587, 659, 523, 440, 523, 587, 659, 587, 523, 0];
function note() {
  const f = NOTES[step++ % NOTES.length];
  if (!f) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .9);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1);
}
async function synth() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return toast('Music is not supported in this browser.');
  audio = audio || new AC();
  await audio.resume();
  clearInterval(timer); note(); timer = setInterval(note, 420);
}
function setMusic(on) {
  playing = on;
  $('music').textContent = 'Music: ' + (on ? 'On' : 'Off');
  $('music').setAttribute('aria-pressed', on);
  clearInterval(timer);
  if (track) track.pause();
  if (!on) return;
  if (!USE_MP3) return synth();
  track = track || new Audio('assets/music.mp3');
  track.loop = true;
  track.play().catch(() => { if (playing) synth(); });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) setMusic(false);
});

/* ---------- greeting ---------- */
let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').textContent = '', 3000);
}
const greeting = () => `${$('title').textContent}\n\n${$('message').textContent}`;

$('form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('name').value.trim();
  $('error').textContent = name ? '' : 'Enter your name to create your greeting.';
  if (!name) return $('name').focus();
  $('title').textContent = `A Special New Year Wish For ${name}`;
  $('card').hidden = false;
  $('title').focus({ preventScroll: true });
  $('card').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
  confetti();
});
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(greeting()); }
  catch {
    const box = document.createElement('textarea');
    box.value = greeting(); document.body.append(box); box.select();
    const ok = document.execCommand('copy'); box.remove();
    if (!ok) return toast('Copy failed. Select the message and copy it by hand.');
  }
  toast('Greeting copied');
};
$('share').onclick = () => {
  const link = location.protocol.startsWith('http') ? `\n\n${location.href}` : '';
  window.open(`https://wa.me/?text=${encodeURIComponent(greeting() + link)}`, '_blank', 'noopener');
};

/* ---------- buttons ---------- */
const still = () => { if (calm.matches) toast('Happy New Year! Animations are off to match your motion setting.'); };
$('enter').onclick = () => {
  entered = true;
  $('welcome').classList.add('gone');
  document.body.classList.remove('locked');
  $('main').inert = false;
  $('main').classList.add('shown');
  $('headline').focus({ preventScroll: true });
  confetti(); show(3); tick();
};
$('fire').onclick = () => { show(); still(); };
$('sparkle').onclick = () => {
  confetti();
  for (let i = 0; i < 120; i++) add(rand(0, W), rand(0, H), { g: 25, life: rand(.5, 2), size: 3 });
  still();
};
$('music').onclick = () => setMusic(!playing);
$('restart').onclick = () => {
  setMusic(false);
  $('form').reset(); $('card').hidden = true; $('error').textContent = '';
  bits = []; celebrated = entered = false;
  $('main').classList.remove('shown'); $('main').inert = true;
  scrollTo(0, 0);
  document.body.classList.add('locked');
  $('welcome').classList.remove('gone');
  setTimeout(() => $('enter').focus(), 750);
  show(3);
};

/* ---------- start ---------- */
for (let i = 0; i < 9; i++) {
  const b = document.createElement('i');
  b.className = 'balloon';
  b.style.cssText = `left:${i * 11 + rand(0, 6)}%;--c:${['#b98a35', '#c9566b', '#38519b'][i % 3]};animation-duration:${rand(13, 24)}s;animation-delay:-${rand(0, 20)}s`;
  $('balloons').append(b);
}
addEventListener('resize', resize);
calm.addEventListener('change', () => { bits = []; resize(); if (!calm.matches) requestAnimationFrame(draw); });
resize();
if (!calm.matches) requestAnimationFrame(draw);
tick(); setInterval(tick, 1000);
setInterval(() => { if (!entered && !document.hidden) burst(); }, 1100);
