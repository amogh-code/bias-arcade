// The same way round on every page: pinball lanes along the top of a laptop, one thumb button on a phone.
const menu = document.getElementById('menu'), lanes = document.getElementById('lanes');
const set = open => { menu.setAttribute('aria-expanded', open); document.body.classList.toggle('lanes-open', open); if (open) lanes.querySelector('a').focus({ preventScroll: true }); };
menu.addEventListener('click', () => set(menu.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('lanes-open')) { set(false); menu.focus(); } });
lanes.addEventListener('click', e => { if (e.target === lanes) set(false); });
addEventListener('pageshow', () => set(false));
// Enter starts, unless something else has the keyboard.
addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.closest('a, button, summary, [tabindex]')) location.href = 'play.html'; });
// The signature sits in the bottom corner at the top of a page and leaves on the way down. The thumb's Start moves down into its place.
const place = () => document.body.classList.toggle('below', scrollY > 60 && scrollY > (document.body.matches('.p-home') ? innerHeight * 0.45 : 0));
addEventListener('scroll', place, { passive: true }); place();
// The last screen has its own Start, so the thumb's one steps aside.
new IntersectionObserver(e => document.body.classList.toggle('ended', e.at(-1).isIntersecting), { threshold: 0.4 }).observe(document.querySelector('.again'));
