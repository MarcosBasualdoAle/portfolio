const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const header = document.querySelector('.header');
const progress = document.querySelector('.scroll-progress');
const backTop = document.querySelector('.back-top');
const navigationLinks = [...navigation.querySelectorAll('a')];
const sections = navigationLinks.map((link) => document.querySelector(link.hash));

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Abrir menú');
  navigation.classList.remove('is-open');
}

menu.addEventListener('click', () => {
  const isOpen = menu.getAttribute('aria-expanded') === 'true';
  if (isOpen) {
    closeMenu();
  } else {
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Cerrar menú');
    navigation.classList.add('is-open');
  }
});

navigationLinks.forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    closeMenu();
    menu.focus();
  }
});

function updateScroll() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0})`;
  backTop.classList.toggle('is-hidden', window.scrollY < 400);
  const active = sections.findLastIndex((section) => section.getBoundingClientRect().top <= header.offsetHeight + 120);
  navigationLinks.forEach((link, index) => {
    if (active === index) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

window.addEventListener('scroll', updateScroll, { passive: true });
window.addEventListener('resize', updateScroll);
updateScroll();

function initCertificates() {
  const deck = document.querySelector('.deck');
  const cards = [...deck.querySelectorAll('.certificate')];
  const controls = deck.querySelector('.deck-controls');
  const viewer = document.querySelector('.certificate-viewer');
  const count = controls.querySelector('.deck-count');
  const status = controls.querySelector('.deck-status');
  let index = 0;

  function show(step) {
    index = (index + step + cards.length) % cards.length;
    const moveFocus = deck.querySelector('.paper:focus');
    cards.forEach((card, i) => {
      card.inert = i !== index;
      card.dataset.depth = (i - index + cards.length) % cards.length;
    });
    count.textContent = [index + 1, cards.length].map(n => String(n).padStart(2, '0')).join(' / ');
    status.textContent = `${index + 1} de ${cards.length}. ${cards[index].querySelector('h4').textContent}`;
    if (moveFocus) cards[index].querySelector('.paper').focus({ preventScroll: true });
  }

  function expand() {
    const image = viewer.querySelector('img');
    image.src = cards[index].querySelector('a').href;
    image.alt = cards[index].querySelector('h4').textContent;
    viewer.showModal();
  }

  controls.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => show(Number(button.dataset.step)));
  });
  controls.querySelector('.expand').addEventListener('click', expand);
  deck.addEventListener('click', event => {
    if (!event.target.closest('.paper') || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    expand();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  deck.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  let start;
  deck.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  deck.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5) {
      show(dx < 0 ? 1 : -1);
    }
    start = null;
  });
  deck.classList.add('ready');
  controls.hidden = false;
  show(0);
}

initCertificates();

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
    if (!window.Lenis) return;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    const tick = (time) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  });

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    const targets = document.querySelectorAll(`
      .hero-scene, .hero-content p, h1 > span, .hero-actions a, .social, .hero-footer,
      .section-label, .section-heading > *, .about-copy > *, .profile-monogram,
      .profile-details, .facts > div, .focus-card, .timeline-title, .timeline-marker,
      .timeline-details li, .certificates h3, .paper, .certificate-copy, .deck-controls,
      .project-preview, .research-visual,
      .project-type, .project-body h3, .project-body p, .chips span, summary, details li,
      .project-links a, .more-projects, .stack-group h3, .tech-list > span, .footer > *
    `);

    let ranges = [];

    function resetReveal() {
      targets.forEach((element) => {
        element.style.removeProperty('opacity');
        element.style.removeProperty('translate');
      });
    }

    function renderReveals(trigger) {
      const scroll = trigger.scroll();
      for (const range of ranges) {
        const { element, start, end, distance } = range;
        const fromBottom = (scroll - start) / distance;
        const fromTop = (end - scroll) / distance;
        const progress = Math.max(0, Math.min(1, fromBottom, fromTop));
        if (progress === range.progress) continue;
        range.progress = progress;
        const opacity = progress * progress * (3 - 2 * progress);
        const direction = fromBottom < fromTop ? 1 : -1;
        const offset = Math.min(32, distance * 0.16);
        element.style.opacity = opacity;
        element.style.translate = `0 ${direction * offset * (1 - opacity)}px`;
      }
    }

    // Medir solo cuando cambia el diseño. Los extremos de la página deben quedar legibles.
    function measureReveals(trigger) {
      resetReveal();
      const scroll = trigger.scroll();
      const height = window.innerHeight;
      const top = header.offsetHeight;
      const travel = Math.min(210, (height - top) * 0.24);
      const maxScroll = ScrollTrigger.maxScroll(window);
      ranges = [];
      for (const element of targets) {
        const rect = element.getBoundingClientRect();
        if (!rect.height) continue;
        let start = scroll + rect.top - height;
        let end = scroll + rect.bottom - top;
        if (start < 0) start = Math.min(start, -travel);
        if (end > maxScroll) end = Math.max(end, maxScroll + travel);
        // Al entrar por el menú, el título y los controles deben ser legibles junto a los bordes.
        const revealTravel = element.matches('.certificates h3, .deck-controls')
          ? Math.min(travel, rect.height + 10)
          : travel;
        const distance = Math.max(1, Math.min(revealTravel, maxScroll - start, end));
        ranges.push({ element, start, end, distance });
      }
      renderReveals(trigger);
    }

    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onRefresh: measureReveals,
      onUpdate: renderReveals,
    });
    gsap.to('.hero-scene img', {
      yPercent: 6,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    const details = document.querySelectorAll('.project-body details');
    const onToggle = () => ScrollTrigger.refresh();
    details.forEach((detail) => detail.addEventListener('toggle', onToggle));
    return () => {
      details.forEach((detail) => detail.removeEventListener('toggle', onToggle));
      resetReveal();
    };
  });
}

