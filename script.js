// ===== Config =====
// Pas deze datum aan zodra de echte datum van Rally 2026 gekend is.
const NEXT_EVENT_DATE = new Date('2027-05-09T09:00:00');

// ===== Loader: OVERDRIVE + toerenteller 0 -> 80 =====
(() => {
  const loader = document.getElementById('loader');
  if (!loader) return;
  const countEl = document.getElementById('loaderCount');
  const barEl = document.getElementById('loaderBar');
  const MAX_RPM = 80;
  const REV_DELAY = 250; // ms
  const REV_TIME = 1500; // ms
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start - REV_DELAY) / REV_TIME));
    const v = easeInOutCubic(t) * MAX_RPM;
    if (countEl) countEl.textContent = Math.round(v);
    if (barEl) barEl.style.transform = `scaleX(${v / MAX_RPM})`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const minShown = new Promise((r) => setTimeout(r, REV_DELAY + REV_TIME + 150));
  const pageLoaded = new Promise((r) =>
    document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })
  );
  const failsafe = new Promise((r) => setTimeout(r, 6000));

  Promise.race([Promise.all([minShown, pageLoaded]), failsafe]).then(() => {
    loader.classList.add('is-leaving');
    setTimeout(() => loader.classList.add('is-hidden'), 350);
    setTimeout(() => loader.remove(), 1500);
  });
})();

// ===== Sticky nav background =====
const nav = document.getElementById('nav');
const onScroll = () => {
  nav.classList.toggle('is-scrolled', window.scrollY > 40);
};
document.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ===== Mobile nav toggle =====
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const navBackdrop = document.createElement('div');
navBackdrop.className = 'nav-backdrop';
navBackdrop.setAttribute('aria-hidden', 'true');
document.body.appendChild(navBackdrop);

const setNavOpen = (isOpen) => {
  navLinks.classList.toggle('is-open', isOpen);
  navBackdrop.classList.toggle('is-open', isOpen);
  navToggle.setAttribute('aria-expanded', String(isOpen));
  navToggle.setAttribute('aria-label', isOpen ? 'Menu sluiten' : 'Menu openen');
  document.body.classList.toggle('nav-open', isOpen);
};

navToggle.addEventListener('click', () => {
  setNavOpen(!navLinks.classList.contains('is-open'));
});
navBackdrop.addEventListener('click', () => setNavOpen(false));
navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setNavOpen(false));
});

// ===== Scroll-spy active link =====
const navAnchors = document.querySelectorAll('[data-nav]');
const sections = Array.from(navAnchors)
  .map((a) => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);

const spyObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = '#' + entry.target.id;
        navAnchors.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
      }
    });
  },
  { rootMargin: '-45% 0px -45% 0px' },
);
sections.forEach((s) => spyObserver.observe(s));

// ===== Reveal on scroll =====
const revealTargets = document.querySelectorAll('.section');
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 },
);
revealTargets.forEach((t) => revealObserver.observe(t));

// ===== Gauge: toerenteller-wijzerplaat (270°) die naar het aantal dagen draait =====
const DIAL_START = 135; // graden: linksonder
const DIAL_SWEEP = 270; // tot rechtsonder

function buildGaugeTicks() {
  const group = document.getElementById('gaugeTicks');
  if (!group) return;
  const cx = 200,
    cy = 200;
  let svg = '';
  for (let i = 0; i <= 54; i++) {
    const a = ((DIAL_START + (DIAL_SWEEP * i) / 54) * Math.PI) / 180;
    const major = i % 6 === 0;
    const r1 = major ? 164 : 172,
      r2 = 182;
    svg += `<line class="${major ? 'is-major' : ''}" x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy + r1 * Math.sin(a)).toFixed(1)}" x2="${(cx + r2 * Math.cos(a)).toFixed(1)}" y2="${(cy + r2 * Math.sin(a)).toFixed(1)}"/>`;
  }
  group.innerHTML = svg;
}

function updateCountdown() {
  const daysLeftEl = document.getElementById('daysLeft');
  const eventDateEl = document.getElementById('eventDate');
  const yearEl = document.getElementById('nextYear');
  if (!daysLeftEl || !eventDateEl || !yearEl) return;

  const diffMs = NEXT_EVENT_DATE - new Date();
  yearEl.textContent = NEXT_EVENT_DATE.getFullYear();
  const formatted = NEXT_EVENT_DATE.toLocaleDateString('nl-BE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const days = Math.max(0, Math.ceil(diffMs / 864e5));
  eventDateEl.textContent = diffMs <= 0 ? `Vandaag is het zover — ${formatted}` : formatted;

  // Wijzer + gekleurde boog animeren van 0 naar de huidige stand
  const fill = document.getElementById('dialFill');
  const needle = document.getElementById('dialNeedle');
  const circ = 2 * Math.PI * 150;
  const arcLen = circ * (DIAL_SWEEP / 360);
  const progress = Math.min(Math.max(1 - days / 365, 0), 1);
  if (fill) fill.setAttribute('transform', `rotate(${DIAL_START} 200 200)`);

  const render = (p, d) => {
    if (fill) fill.style.strokeDasharray = `${arcLen * p} ${circ}`;
    if (needle) needle.setAttribute('transform', `rotate(${DIAL_START + 90 + DIAL_SWEEP * p} 200 200)`);
    daysLeftEl.textContent = diffMs <= 0 ? '🏁' : Math.round(d);
  };
  render(0, 0);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return render(progress, days);

  const DURATION = 2600;
  const easeInOutExpo = (t) =>
    t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
  const run = () => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / DURATION);
      const e = easeInOutExpo(t);
      render(progress * e, days * e);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // Start pas als het laadscherm weg is
  setTimeout(run, document.getElementById('loader') ? 2100 : 200);
}

buildGaugeTicks();
updateCountdown();

// ===== Sponsor strip: loopt automatisch, maar gebruiker kan slepen, swipen of horizontaal scrollen =====
const track = document.getElementById('sfeerTrack');
if (track) {
  const marquee = track.closest('.sponsor-marquee') || track.parentElement;
  const originalItems = Array.from(track.children);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AUTO_SPEED = 40; // px per seconde

  let loopWidth = 0;   // breedte van één set logo's
  let offset = 0;      // huidige verschuiving
  let velocity = 0;    // naloop na slepen (px per frame)
  let hovering = false;
  let dragging = false;
  let lastX = 0;
  let lastMoveTime = 0;
  let lastFrame = performance.now();

  const buildSponsorLoop = () => {
    track.replaceChildren(...originalItems.map((item) => item.cloneNode(true)));
    loopWidth = track.scrollWidth + parseFloat(getComputedStyle(track).columnGap || 0);
    const minWidth = marquee.offsetWidth + loopWidth * 2;
    while (track.scrollWidth < minWidth) {
      originalItems.forEach((item) => track.appendChild(item.cloneNode(true)));
    }
  };

  const render = () => {
    if (loopWidth > 0) offset = ((offset % loopWidth) + loopWidth) % loopWidth;
    track.style.transform = `translate3d(${-offset}px, 0, 0)`;
  };

  const tick = (now) => {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    if (!dragging) {
      if (Math.abs(velocity) > 0.05) {
        offset += velocity;
        velocity *= 0.94;
      } else if (!hovering && !reduceMotion) {
        offset += AUTO_SPEED * dt;
      }
      render();
    }
    requestAnimationFrame(tick);
  };

  marquee.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  marquee.addEventListener('pointerleave', () => { hovering = false; });

  // Slepen start pas na een paar pixels beweging, zodat een gewone klik op een logo de link opent
  let pointerDown = false;
  let startX = 0;
  let didDrag = false;
  marquee.addEventListener('pointerdown', (e) => {
    pointerDown = true;
    didDrag = false;
    startX = lastX = e.clientX;
    velocity = 0;
    lastMoveTime = performance.now();
  });
  marquee.addEventListener('pointermove', (e) => {
    if (!pointerDown) return;
    if (!dragging) {
      if (Math.abs(e.clientX - startX) < 6) return;
      dragging = true;
      didDrag = true;
      marquee.classList.add('is-dragging');
      marquee.setPointerCapture(e.pointerId);
    }
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    offset -= dx;
    velocity = -dx;
    lastMoveTime = performance.now();
    render();
  });
  const endDrag = () => {
    pointerDown = false;
    if (!dragging) return;
    dragging = false;
    if (performance.now() - lastMoveTime > 80) velocity = 0; // stilgehouden = geen naloop
    marquee.classList.remove('is-dragging');
  };
  // Na slepen geen link openen
  marquee.addEventListener('click', (e) => {
    if (didDrag) {
      e.preventDefault();
      didDrag = false;
    }
  }, true);
  marquee.addEventListener('pointerup', endDrag);
  marquee.addEventListener('pointercancel', endDrag);

  // Horizontaal scrollen (trackpad of shift + muiswiel); verticaal scrollen blijft de pagina scrollen
  marquee.addEventListener('wheel', (e) => {
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return;
    e.preventDefault();
    velocity = 0;
    offset += dx;
    render();
  }, { passive: false });

  window.addEventListener('load', buildSponsorLoop);
  window.addEventListener('resize', buildSponsorLoop);
  buildSponsorLoop();
  requestAnimationFrame(tick);
}

// ===== Contactformulier: verstuurt via Web3Forms naar Overdrive =====
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const status = contactForm.querySelector('.form-status');
  const submitBtn = contactForm.querySelector('button[type="submit"]');

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Bezig met verzenden…';

    try {
      const res = await fetch(contactForm.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(contactForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) === 'false') throw new Error(data.message);

      contactForm.reset();
      status.classList.add('is-success');
      status.textContent = 'Bedankt! Je bericht is verzonden, we nemen snel contact met je op.';
    } catch {
      status.classList.add('is-error');
      status.textContent = 'Er ging iets mis. Probeer opnieuw of mail ons rechtstreeks.';
    } finally {
      submitBtn.disabled = false;
    }
  });
}
