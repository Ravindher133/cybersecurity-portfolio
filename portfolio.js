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
let moving = false;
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
  const label = moving ? 'Pause tour' : ended ? 'Replay tour' : 'Play tour';
  root.classList.toggle('ended', ended);
  motion.querySelector('span').textContent = label;
  motion.setAttribute('aria-label', label);
  motion.title = label;
  const run = visible && moving && !document.hidden;
  hero.querySelector('.landscape img').style.animationPlayState = run ? 'running' : 'paused';
  cancelAnimationFrame(frame);
  if (run) frame = requestAnimationFrame(paint);
  else ctx.clearRect(0, 0, width, height);
}
new ResizeObserver(sizeCanvas).observe(hero);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(hero);
sizeCanvas();

// A shot has a destination and a duration. Repeated positions give readers
// time to finish a section. Tall layouts pan through the content instead.
const mobile = matchMedia('(max-width:760px)');
let shots = [];
let elapsed = 0;
let ended = false;
let playbackFrame;
let previousTime;
let expectedY = 0;
let ready = false;
let autoplay = !reduced.matches && !location.hash;

function composeTour() {
  const maxY = Math.max(0, root.scrollHeight - innerHeight);
  const bar = header.offsetHeight;
  const room = innerHeight - bar - 48;
  const timeline = [{ y:0, time:0 }];
  function shot(y, duration) {
    const previous = timeline.at(-1);
    timeline.push({
      y: Math.min(maxY, Math.max(previous.y, Math.round(y))),
      time: previous.time + duration
    });
  }
  function chapter(first, last, readingTime) {
    const top = first.offsetTop;
    const bottom = last.offsetTop + last.offsetHeight;
    const spare = room - (bottom - top);
    const start = top - bar - 24 - Math.max(0, spare / 2);
    const overflow = Math.max(0, -spare);
    shot(start, 2300);
    if (overflow > 0) {
      // Hold briefly on the image, then settle on the text below it.
      shot(start, 1600);
      shot(start + overflow, Math.max(3000, overflow * 14));
      shot(start + overflow, readingTime * .75);
    } else {
      shot(start, readingTime);
    }
  }

  shot(0, 4500);
  if (hero.offsetHeight > innerHeight + 40) {
    shot(hero.offsetHeight - innerHeight, 2400);
    shot(hero.offsetHeight - innerHeight, 1600);
  }
  const story = document.querySelector('.story-grid');
  chapter(story, story, 15500);
  const projects = document.querySelectorAll('.project');
  const heading = document.querySelector('#projects .label');
  if (mobile.matches) {
    projects.forEach((card, i) => chapter(i === 0 ? heading : card, card, 7200));
  } else {
    chapter(heading, document.querySelector('.projects'), 20000);
  }
  const skills = document.querySelector('.skills-grid');
  chapter(skills, skills, 12500);
  const contact = document.querySelector('#contact .wrap');
  if (contact.offsetTop < maxY + bar) chapter(contact, contact, 5000);
  shot(maxY, 2500);
  return timeline;
}

function renderTour() {
  const total = shots.at(-1).time;
  const i = shots.findIndex(shot => shot.time > elapsed);
  let y = shots.at(-1).y;
  if (i > 0) {
    const from = shots[i - 1], to = shots[i];
    const t = (elapsed - from.time) / (to.time - from.time);
    const ease = (1 - Math.cos(Math.PI * t)) / 2;
    y = from.y + (to.y - from.y) * ease;
  }
  expectedY = Math.round(y);
  if (Math.abs(scrollY - expectedY) > .5) {
    window.scrollTo({top:expectedY, behavior:'instant'});
  }
  motion.style.setProperty('--elapsed', Math.min(1, elapsed / total));
}

function advance(now) {
  if (previousTime !== undefined) elapsed += Math.min(now - previousTime, 100);
  previousTime = now;
  renderTour();
  if (elapsed >= shots.at(-1).time) {
    ended = true;
    setPlaying(false);
  } else {
    playbackFrame = requestAnimationFrame(advance);
  }
}

function setPlaying(play) {
  cancelAnimationFrame(playbackFrame);
  previousTime = undefined;
  moving = play;
  syncMotion();
  if (moving && !document.hidden) playbackFrame = requestAnimationFrame(advance);
}

// Resume a manual position on the matching part of the eased camera move.
function alignToScroll() {
  expectedY = Math.max(0, scrollY);
  ended = expectedY >= shots.at(-1).y - 2;
  const i = shots.findIndex(shot => shot.y >= expectedY);
  if (ended) elapsed = shots.at(-1).time;
  else if (i <= 0) elapsed = 0;
  else {
    const from = shots[i - 1], to = shots[i];
    const fraction = (expectedY - from.y) / (to.y - from.y);
    elapsed = from.time + Math.acos(1 - 2 * fraction) / Math.PI * (to.time - from.time);
  }
  motion.style.setProperty('--elapsed', elapsed / shots.at(-1).time);
}

function interrupt() {
  autoplay = false;
  if (moving) setPlaying(false);
}
function toggleTour() {
  if (!ready) return;
  if (moving) return interrupt();
  showMenu(false);
  if (ended) {
    elapsed = 0;
    ended = false;
  }
  renderTour();
  setPlaying(true);
}
motion.addEventListener('click', toggleTour);
addEventListener('wheel', interrupt, {passive:true});
addEventListener('touchmove', interrupt, {passive:true});
addEventListener('hashchange', interrupt);
document.addEventListener('click', event => {
  if (event.target.closest('a, .menu')) interrupt();
});
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !event.target.closest('a,button')) {
    event.preventDefault();
    if (!event.repeat) toggleTour();
  } else if (['Tab','Escape','PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(event.key)) {
    interrupt();
  }
});
addEventListener('scroll', () => {
  if (!ready || Math.abs(scrollY - expectedY) <= 1) return;
  // Also catch scrollbar drags and scrolling by assistive technology.
  interrupt();
  const wasEnded = ended;
  alignToScroll();
  if (wasEnded !== ended) syncMotion();
}, {passive:true});
document.addEventListener('visibilitychange', () => setPlaying(moving));
reduced.addEventListener('change', interrupt);
addEventListener('resize', () => {
  if (!ready) return;
  shots = composeTour();
  alignToScroll();
  setPlaying(moving && !ended);
});

document.fonts.ready.then(() => {
  shots = composeTour();
  alignToScroll();
  ready = true;
  motion.hidden = false;
  setPlaying(autoplay && scrollY === 0);
});
