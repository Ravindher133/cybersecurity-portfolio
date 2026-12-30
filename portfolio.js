const root = document.documentElement;
const header = document.querySelector('#header');
const menu = document.querySelector('.menu');
const hero = document.querySelector('.hero');
const links = [...header.querySelectorAll('nav a, .contact-link')];
const sections = links.map(link => document.querySelector(link.hash));
const progress = document.querySelector('.progress');

function showMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.hidden = false;
menu.addEventListener('click', () => showMenu(!header.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:760px)').addEventListener('change', () => showMenu(false));

function setPosition() {
  const max = root.scrollHeight - innerHeight;
  const current = scrollY >= max - 2 ? sections.length - 1 :
    sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * 0.35);
  links.forEach((link, index) => {
    if (current === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  header.classList.toggle('scrolled', scrollY > 24);
  progress.style.transform = 'scaleX(' + (max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0) + ')';
}
addEventListener('scroll', setPosition, {passive:true});
addEventListener('resize', setPosition);
setPosition();

const clock = document.querySelector('time');
const dublin = new Intl.DateTimeFormat('en-GB', {
  timeZone:'Europe/Dublin', hour:'2-digit', minute:'2-digit'
});
function tick() {
  clock.textContent = dublin.format(new Date());
}
tick();
setInterval(tick, 15000);

const chapters = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.remove('waiting');
    chapters.unobserve(entry.target);
  }
}, {rootMargin:'0px 0px -5%'});
document.querySelectorAll('.reveal').forEach(item => {
  if (item.getBoundingClientRect().top > innerHeight) item.classList.add('waiting');
  chapters.observe(item);
});

// Keep the decorative layer idle offscreen and in background tabs.
const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = hero.querySelector('canvas');
const ctx = canvas.getContext('2d');
let visible = false;
let moving = !reduced.matches;
let frame;
let last = 0;
let width, height, sparks;

function sizeCanvas() {
  const ratio = Math.min(devicePixelRatio, 1.5);
  width = hero.clientWidth;
  height = hero.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  sparks = Array.from({length:Math.min(85, Math.round(width / 18))}, () => ({
    x: Math.random() * width, y: Math.random() * height,
    size: Math.random() * 1.35 + .35, phase: Math.random() * 6.28
  }));
}
function paint(now) {
  frame = requestAnimationFrame(paint);
  if (now - last < 32) return;
  const dt = Math.min(60, now - last) / 1000;
  last = now;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ff672e';
  for (const p of sparks) {
    p.y -= (10 + p.size * 12) * dt;
    p.x += (10 * Math.sin(p.phase + now / 1250) - 7) * dt;
    if (p.y < 0) p.y = height;
    if (p.x < 0) p.x = width;
    ctx.globalAlpha = (.46 + .35 * Math.sin(p.phase + now / 800)) *
      Math.sin(Math.PI * p.y / height);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size * .62, p.size * 1.6, -.65, 0, Math.PI * 2);
    ctx.fill();
  }
}
function syncMotion() {
  root.classList.toggle('still', !moving);
  root.classList.toggle('moving', moving);
  motion.setAttribute('aria-label', moving ? 'Pause motion' : 'Play motion');
  motion.title = motion.getAttribute('aria-label');
  const run = visible && moving && !document.hidden;
  hero.querySelector('.landscape img').style.animationPlayState = run ? 'running' : 'paused';
  cancelAnimationFrame(frame);
  if (run) frame = requestAnimationFrame(paint);
  else ctx.clearRect(0, 0, width, height);
}
motion.hidden = false;
motion.addEventListener('click', () => {
  moving = !moving;
  syncMotion();
});
reduced.addEventListener('change', () => {
  moving = !reduced.matches;
  syncMotion();
});
document.addEventListener('visibilitychange', syncMotion);
new ResizeObserver(sizeCanvas).observe(hero);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(hero);
sizeCanvas();
syncMotion();
