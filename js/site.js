document.querySelectorAll('.menu nav a').forEach((a) => a.addEventListener('click', () => a.closest('details').removeAttribute('open')));
const menu = document.querySelector('.menu');   // a tap outside or the Escape key closes it too
document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });

const form = document.querySelector('form#book');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = form.querySelector('.sent'), btn = form.querySelector('button');
  if ('demo' in form.dataset) { out.textContent = 'This is a sample site, so nothing was sent. On a real site, this request would go straight to the company.'; return; }
  btn.disabled = true;
  try {
    const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    out.textContent = 'Got it. We’ll call you back.'; form.reset();
  } catch { out.textContent = 'That didn’t go through. Please call instead.'; }
  btn.disabled = false;
});

// Count taps on call and text links, once per visit for each kind. Sends no details about the visitor.
(() => {
  const { taps, site } = document.body.dataset; if (!taps) return;
  const seen = new Set();
  const first = (k) => { try { if (sessionStorage.getItem('tap-' + k)) return false; sessionStorage.setItem('tap-' + k, '1'); return true; } catch { return !seen.has(k) && !!seen.add(k); } };
  document.addEventListener('click', (e) => {
    const href = e.target.closest?.('a[href^="tel:"],a[href^="sms:"]')?.getAttribute('href'); if (!href) return;
    const kind = href.startsWith('tel:') ? 'call' : 'text';
    if (first(kind)) fetch(taps + '/tap', { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ site, kind }) }).catch(() => {});
  });
})();
const picks = [...document.querySelectorAll('[data-pick]')], answers = [...document.querySelectorAll('[data-answer]')];
picks.forEach((b, i) => b.addEventListener('click', () => {
  picks.forEach((p, n) => p.setAttribute('aria-pressed', n === i));
  answers.forEach((a, n) => { a.hidden = n !== i; });
}));

// Lay the copper as the visitor scrolls: pencil outline first, metal as the tip passes.
(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const run = document.querySelector('.run'); if (!run) return;
  const metal = run.querySelector('.metal');
  const fits = [...document.querySelectorAll('.fit')].map((el) => ({ el, m: el.querySelector('.metal'), on: false }));
  const end = new Set(['elbow', 'feed', 'collar']);
  gsap.ticker.lagSmoothing(0);          // after a slow frame, catch up instead of falling behind
  document.body.classList.add('laying');
  let H, top, stop, start;
  const tip = { y: 0 };
  const measure = () => {
    const r = run.getBoundingClientRect(); top = r.top + scrollY; H = r.height;
    start = Math.min(H, innerHeight * .6);
    stop = Math.min(document.documentElement.scrollHeight - innerHeight - 40, top + H - innerHeight * .62);
    fits.forEach((f) => { const b = f.el.getBoundingClientRect(); f.y = b.top + b.height / 2 + scrollY - top; });
  };
  const draw = () => {
    metal.style.setProperty('--left', Math.max(0, H - tip.y) + 'px');
    fits.forEach((f) => {
      const kind = [...f.el.classList].find((c) => end.has(c)), on = kind ? tip.y >= H - 2 : tip.y >= f.y;
      if (on === f.on) return; f.on = on;
      const delay = !on ? 0 : kind === 'feed' ? .12 : kind === 'collar' ? .24 : f.el.classList.contains('cap') ? .16 : 0;
      const side = f.el.matches('.cap,.collar') ? 10 : 0;
      gsap.to(f.m, { opacity: +on, x: on ? 0 : side, duration: on ? .35 : .2, delay, ease: 'power2.out', overwrite: true });
    });
  };
  fits.forEach((f) => { if (f.el.matches('.cap,.collar')) gsap.set(f.m, { x: 10 }); });
  const goal = () => start + (H - start) * Math.min(1, Math.max(0, scrollY / stop));
  const lay = gsap.quickTo(tip, 'y', { duration: .45, ease: 'power2.out', onUpdate: draw });
  measure(); draw(); lay(goal());
  addEventListener('scroll', () => lay(goal()), { passive: true });
  new ResizeObserver(() => { measure(); lay(goal()); draw(); }).observe(document.querySelector('main'));
  addEventListener('resize', () => { measure(); lay(goal()); });
})();

// Text a photo: the picked problem fills in the message and says which photos to take.
(() => {
  const box = document.querySelector('.texter'); if (!box) return;
  const jobs = [...box.querySelectorAll('[data-job]')], shots = box.querySelectorAll('.shots li'), send = box.querySelector('[data-sms]');
  jobs.forEach((b) => b.addEventListener('click', () => {
    const [says, one, two] = JSON.parse(b.dataset.job), msg = `${says} ${box.dataset.ask}`;
    jobs.forEach((j) => j.setAttribute('aria-pressed', j === b));
    shots[0].textContent = one; shots[1].textContent = two; box.querySelector('.bubble').textContent = msg;
    send.href = send.href.split('?')[0] + '?&body=' + encodeURIComponent(msg);
  }));
})();

// The "street" look: tap a house to read what that customer said.
(() => {
  const row = document.querySelector('.nb .row'); if (!row) return;
  const homes = [...row.querySelectorAll('.home')], soil = document.querySelector('.soil'), told = soil.querySelector('.told-in');
  const open = (i) => {
    const [what, quote, who] = JSON.parse(homes[i].dataset.review);
    homes.forEach((h, n) => h.setAttribute('aria-pressed', n === i));
    told.querySelector('.what').textContent = what; told.querySelector('blockquote').textContent = `“${quote}”`; told.querySelector('.by').textContent = who;
    soil.style.setProperty('--at', i);
    soil.classList.remove('go'); void soil.offsetWidth; soil.classList.add('go');
  };
  homes.forEach((h, i) => h.addEventListener('click', () => open(i)));
})();
