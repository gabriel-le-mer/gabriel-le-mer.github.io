// Shared by all the pages
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches; // phone or tablet: no bubble effects
// Runs fn(true) when an element comes near the screen and fn(false) when it leaves, so nothing moves for free
function whenVisible(el, fn, margin = '0px') {
  new IntersectionObserver(e => fn(e[e.length - 1].isIntersecting), { rootMargin: margin }).observe(el);
}
// An image that failed to load is asked for again, twice at most
document.querySelectorAll('img').forEach(img => {
  const src = img.getAttribute('src');
  let tries = 0, waiting = false;
  const again = () => {
    if (!src || waiting || tries > 1) return;
    waiting = true;
    setTimeout(() => { waiting = false; img.src = src + (src.includes('?') ? '&' : '?') + 'again=' + tries; }, 800 * ++tries);
  };
  img.addEventListener('error', again);
  if (img.complete && !img.naturalWidth) again();
});
// The top band starts to follow once it has left the screen, and goes back to normal at the very top
{
  const band = document.querySelector('.band');
  // The menu shows the section you are in: the last one whose top has passed 40% of the screen
  const links = [...band.querySelectorAll('.here a[href^="#"]')]; // on Games & Projects, the other links open the other categories
  const category = !!document.querySelector('.tabs'); // there, the category is lit from the top
  const sections = links.map(a => document.querySelector(a.hash));
  // The pill slides under the name of the current section. It lives in a small layer with a "liquid" filter,
  // so the bubbles look stuck to it before they come off
  const here = band.querySelector('.here');
  here.insertAdjacentHTML('afterbegin', `<span class="goo" aria-hidden="true"><svg width="0" height="0"><filter id="goo" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="4"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"/></filter></svg><span class="pill"></span></span>`);
  const goo = here.querySelector('.goo'), pill = here.querySelector('.pill');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  // One bubble: comes out of the pill at (x, y), stretches, floats away, then pops
  const bubble = (x, y, dx, dy, size) => {
    const b = document.createElement('span');
    b.className = 'bubble';
    b.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
    goo.append(b);
    b.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${dx * .5}px,${dy * .5}px) scale(1.5,.75)`, offset: .25 },
      { transform: `translate(${dx * .85}px,${dy * .85}px) scale(.8,1.25)`, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) scale(1.05,.95)`, offset: .7 },
      { transform: `translate(${dx * 1.1}px,${dy * 1.15}px) scale(0)` }
    ], { duration: rand(650, 950), easing: 'ease-out' }).onfinish = () => b.remove();
  };
  let last = -1, timers = [];
  const bubbles = dir => {
    timers.forEach(clearTimeout);
    pill.animate([{ scale: '1 1' }, { scale: '1.06 .74', offset: .3 }, { scale: '.95 1.14', offset: .62 }, { scale: '1.02 .96', offset: .82 }, { scale: '1 1' }], { duration: 620 });
    const spot = side => { // where the pill is right now
      const g = goo.getBoundingClientRect(), p = pill.getBoundingClientRect();
      return [(side > 0 ? p.right - 12 : p.left + 12) - g.left, p.top + p.height / 2 - g.top];
    };
    // A trail behind the pill while it moves, then a splash in front when it stops
    timers = [50, 135, 225].map((t, n) => setTimeout(() => {
      const [x, y] = spot(-dir);
      bubble(x, y, -dir * rand(16, 44), (n % 2 ? 1 : -1) * rand(3, 20), rand(11, 19));
    }, t)).concat([345, 380].map((t, n) => setTimeout(() => {
      const [x, y] = spot(dir);
      bubble(x, y, dir * rand(14, 26), (n ? 1 : -1) * rand(10, 18), rand(9, 14));
    }, t)));
    goo.classList.add('wet');
    timers.push(setTimeout(() => goo.classList.remove('wet'), 1450));
  };
  const move = i => {
    if (i < 0) { last = -1; return pill.classList.remove('on'); }
    const a = links[i];
    const slides = pill.classList.contains('on'); // no slide when it first appears
    pill.classList.toggle('slide', slides);
    if (slides && i !== last && !calm.matches && !touch) bubbles(Math.sign(i - last));
    last = i;
    pill.style.cssText = `transform:translate(${a.offsetLeft - goo.offsetLeft}px,${a.offsetTop - goo.offsetTop}px);width:${a.offsetWidth}px;height:${a.offsetHeight}px`;
    pill.classList.add('on');
  };
  let shown = -2, queued = false;
  let clicked = -1, arrived = false; // a clicked section stays lit until you scroll again
  const update = () => {
    let now = clicked < 0 && category ? 0 : clicked;
    if (clicked < 0 && scrollY > 9) {
      sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * .4) now = i; });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) now = sections.length - 1;
    }
    if (now !== shown) { // only touch the page when the section really changes
      shown = now;
      links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      move(now);
    }
    if (scrollY > band.offsetHeight + 60) band.classList.add('follow');
    else if (scrollY < 3) band.classList.remove('follow');
  };
  links.forEach((a, i) => a.addEventListener('click', () => { clicked = i; arrived = false; update(); }));
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, () => { clicked = -1; }, { passive: true }));
  addEventListener('scrollend', () => { arrived = true; });
  addEventListener('scroll', () => { 
    if (arrived) clicked = -1;
    if (queued) return; // at most once per frame
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  }, { passive: true });
  const place = () => { shown = -2; update(); };
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
  update();
}
// Phones and tablets (touch screens) get no bubbles, so the page stays light
// Small bubbles that rise slowly in the big category banners, mostly on the right so the title stays clear
if (!touch) document.querySelectorAll('.banner').forEach((banner, n) => {
  // [position in %, size in px, seconds to cross the banner]
  const list = [[38, 9, 19], [52, 16, 25], [61, 8, 17], [70, 24, 30], [79, 12, 21], [87, 18, 27], [95, 10, 18]];
  const box = document.createElement('div');
  box.className = 'rise';
  box.setAttribute('aria-hidden', 'true');
  list.forEach(([x, size, time], i) => {
    const b = document.createElement('i');
    // each banner gets a slightly different layout, and bubbles are already on their way when you arrive
    b.style.cssText = `left:${(x + n * 4 + (i % 2) * n * 2 - 4)}%;width:${size}px;height:${size}px;animation-duration:${time}s;animation-delay:-${(i * 7.3 + n * 4.1) % time}s`;
    box.append(b);
  });
  banner.prepend(box);
  whenVisible(box, on => box.classList.toggle('on', on));
});
// Menu links scroll softly, but a link from the other page lands directly on its project
addEventListener('load', () => requestAnimationFrame(() => document.documentElement.classList.add('smooth')));
// On the real site, videos play in the page. Elsewhere, the link opens YouTube.
if (location.hostname.endsWith('github.io')) {
  document.querySelectorAll('[data-yt]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1`;
    f.allow = 'autoplay; fullscreen';
    f.allowFullscreen = true;
    f.title = a.querySelector('img').alt;
    a.replaceWith(f);
  }));
}
// Gameplay clips: loaded just before they are seen, and paused when they are not
document.querySelectorAll('video[data-play]').forEach(v => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.preload = 'metadata'; v.controls = true; return; }
  whenVisible(v, on => on ? v.play().catch(() => {}) : v.pause(), '200px');
});

// Games & Projects: a thin line on the right of each category. Its small block goes down as you read, from the start to the end of the category
const rails = [...document.querySelectorAll('section:has(> .banner)')].map(section => {
  const rail = document.createElement('div');
  rail.className = 'rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<div><b></b></div>';
  section.append(rail);
  const r = { section, rail, near: false };
  whenVisible(section, on => { r.near = on; drawRails(); });
  return r;
});
function drawRails() {
  for (const { section, rail, near } of rails) {
    if (!near) continue;
    const box = section.getBoundingClientRect();
    const start = document.querySelector('.band').offsetHeight; // the menu covers the top of the screen
    const done = (start - box.top) / (box.height - innerHeight + start);
    rail.style.setProperty('--done', Math.min(1, Math.max(0, done)).toFixed(4));
  }
}
if (rails.length) {
  let waiting = false;
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; drawRails(); }); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
}
// Home: types then erases what I work on, one word after the other. The rest of the sentence moves with it.
// Stays as a plain list when the visitor asked for less motion
const skills = document.querySelector('.skills');
if (skills && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const words = [...skills.querySelectorAll('b')].map(b => b.textContent.replace(' ', '\u00a0'));
  skills.innerHTML = `<span class="sr">${skills.textContent}</span><span class="typing" aria-hidden="true"><b></b><i></i></span>`;
  const typed = skills.querySelector('b'), cursor = skills.querySelector('.typing'), line = skills.closest('p');
  let word = 0, shown = words[0].length, erasing = false, timer, seen = false;
  const draw = () => { typed.textContent = words[word].slice(0, shown); };
  // Keeps the room of the longest version, so the buttons below never move
  const reserve = () => {
    line.style.minHeight = '';
    line.style.minHeight = Math.max(...words.map(w => { typed.textContent = w; return line.offsetHeight; })) + 'px';
    draw();
  };
  const step = () => {
    let wait;
    if (erasing) {
      shown--; wait = 32;
      if (!shown) { erasing = false; word = (word + 1) % words.length; wait = 350; }
    } else if (shown < words[word].length) {
      shown++; wait = 75 + Math.random() * 60;
      if (shown === words[word].length) wait = 1900;
    } else { erasing = true; wait = 0; }
    draw();
    cursor.classList.toggle('busy', wait < 300);
    timer = setTimeout(step, wait);
  };
  reserve();
  document.fonts.ready.then(reserve);
  addEventListener('resize', reserve);
  whenVisible(line, v => {
    if (v === seen) return;
    seen = v;
    clearTimeout(timer);
    if (v) timer = setTimeout(step, 2200);
  });
}
// Home: the moving line. Six copies of the sentence, moved by half of their length, so the loop is invisible.
// Without motion, the sentence just stays there and wraps
const ticker = document.querySelector('.ticker');
if (ticker && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const line = ticker.firstElementChild, text = line.firstElementChild;
  for (let i = 0; i < 5; i++) line.append(text.cloneNode(true));
  [...line.children].slice(1).forEach(copy => copy.setAttribute('aria-hidden', 'true'));
  ticker.classList.add('on');
  whenVisible(ticker, v => ticker.classList.toggle('off', !v));
  // The speech bubble follows the mouse but stays inside the screen, and its tail stays on the mouse
  const say = document.createElement('div');
  say.className = 'say';
  say.setAttribute('aria-hidden', 'true');
  say.textContent = text.textContent;
  ticker.append(say);
  ticker.addEventListener('pointermove', e => {
    const half = say.offsetWidth / 2, x = Math.min(Math.max(e.clientX, half + 12), ticker.clientWidth - half - 12);
    say.style.setProperty('--x', x + 'px');
    say.style.setProperty('--tail', Math.min(Math.max(e.clientX - x + half, 22), 2 * half - 22) + 'px');
  });
} else if (ticker) ticker.classList.add('still');
