// Shared by the two pages
// The top band starts to follow once it has left the screen, and goes back to normal at the very top
{
  const band = document.querySelector('.band');
  // The menu shows the section you are in: the last one whose top has passed 40% of the screen
  const links = [...band.querySelectorAll('.here a')];
  const sections = links.map(a => document.querySelector(a.hash));
  let clicked = -1, arrived = false; // a clicked section stays lit until you scroll again
  const update = () => {
    let now = clicked;
    if (now < 0 && scrollY > 9) {
      sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * .4) now = i; });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) now = sections.length - 1;
    }
    links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (scrollY > band.offsetHeight + 60) band.classList.add('follow');
    else if (scrollY < 3) band.classList.remove('follow');
  };
  links.forEach((a, i) => a.addEventListener('click', () => { clicked = i; arrived = false; update(); }));
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, () => { clicked = -1; }, { passive: true }));
  addEventListener('scrollend', () => { arrived = true; });
  addEventListener('scroll', () => { if (arrived) clicked = -1; update(); }, { passive: true });
  addEventListener('resize', update);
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
