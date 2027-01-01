// Shared by the two pages
// The top band starts to follow once it has left the screen, and goes back to normal at the very top
{
  const band = document.querySelector('.band');
  // The menu shows the section you are in: the last one whose top has passed 40% of the screen
  const links = [...band.querySelectorAll('.here a')];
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
    timers = [30, 75, 120, 165, 215, 270].map((t, n) => setTimeout(() => {
      const [x, y] = spot(-dir);
      bubble(x, y, -dir * rand(16, 44), (n % 2 ? 1 : -1) * rand(3, 20), rand(11, 19));
    }, t)).concat([340, 365, 390].map((t, n) => setTimeout(() => {
      const [x, y] = spot(dir);
      bubble(x, y, dir * rand(14, 26), (n - 1) * rand(13, 20), rand(9, 14));
    }, t)));
    goo.classList.add('wet');
    timers.push(setTimeout(() => goo.classList.remove('wet'), 1450));
  };
  const move = i => {
    if (i < 0) { last = -1; return pill.classList.remove('on'); }
    const a = links[i];
    const slides = pill.classList.contains('on'); // no slide when it first appears
    pill.classList.toggle('slide', slides);
    if (slides && i !== last && !calm.matches) bubbles(Math.sign(i - last));
    last = i;
    pill.style.cssText = `left:${a.offsetLeft - goo.offsetLeft}px;top:${a.offsetTop - goo.offsetTop}px;width:${a.offsetWidth}px;height:${a.offsetHeight}px`;
    pill.classList.add('on');
  };
  let clicked = -1, arrived = false; // a clicked section stays lit until you scroll again
  const update = () => {
    let now = clicked;
    if (now < 0 && scrollY > 9) {
      sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * .4) now = i; });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) now = sections.length - 1;
    }
    links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    move(now);
    if (scrollY > band.offsetHeight + 60) band.classList.add('follow');
    else if (scrollY < 3) band.classList.remove('follow');
  };
  links.forEach((a, i) => a.addEventListener('click', () => { clicked = i; arrived = false; update(); }));
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, () => { clicked = -1; }, { passive: true }));
  addEventListener('scrollend', () => { arrived = true; });
  addEventListener('scroll', () => { if (arrived) clicked = -1; update(); }, { passive: true });
  addEventListener('resize', update);
  document.fonts?.ready.then(update);
  update();
}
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
if (matchMedia('(prefers-reduced-motion: reduce)').matches)
  document.querySelectorAll('video').forEach(v => { v.autoplay = false; v.pause(); });
