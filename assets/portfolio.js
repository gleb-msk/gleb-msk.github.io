(() => {
  const languageButton = document.getElementById('langToggle');
  const copyButton = document.getElementById('copyEmail');
  const toast = document.getElementById('toast');
  const header = document.querySelector('.header');
  const links = [...header.querySelectorAll('.navigation[data-scrollspy] a[href^="#"]')];
  let language = document.documentElement.lang;
  try {
    if (localStorage.getItem('editorial-portfolio-language') === 'en') language = 'en';
  } catch {
    // Translation works for the current page when storage is disabled.
  }

  const text = key => portfolioTranslations[language][key];
  const localizedText = [...document.querySelectorAll('[data-i18n]')];
  const localizedAttributes = [
    ['[data-i18n-aria]', 'i18nAria', 'aria-label'],
    ['[data-i18n-alt]', 'i18nAlt', 'alt'],
    ['[data-i18n-content]', 'i18nContent', 'content'],
  ];
  function translate() {
    document.documentElement.lang = language;
    for (const element of localizedText) element.textContent = text(element.dataset.i18n);
    for (const [selector, key, attribute] of localizedAttributes) {
      for (const element of document.querySelectorAll(selector)) {
        element.setAttribute(attribute, text(element.dataset[key]));
      }
    }
    const nextLanguage = language === 'ru' ? 'English' : 'Русский';
    languageButton.textContent = language === 'ru' ? 'EN' : 'RU';
    languageButton.setAttribute('aria-label', nextLanguage);
    languageButton.title = nextLanguage;
  }

  languageButton.hidden = false;
  languageButton.addEventListener('click', () => {
    language = language === 'ru' ? 'en' : 'ru';
    translate();
    scheduleNavigation();
    try {
      localStorage.setItem('editorial-portfolio-language', language);
    } catch {
      // The selected language remains applied to the page.
    }
  });

  const screenshotButton = document.querySelector('.agent-evidence__screen');
  const screenshotDialog = document.getElementById('agent-screenshot');
  if (screenshotButton && screenshotDialog?.showModal) {
    let pressedBackdrop = false;
    function isBackdrop(event) {
      if (event.target !== screenshotDialog) return false;
      const { left, right, top, bottom } = screenshotDialog.getBoundingClientRect();
      return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
    }

    screenshotButton.disabled = false;
    screenshotButton.addEventListener('click', () => screenshotDialog.showModal());
    screenshotDialog.addEventListener('pointerdown', event => {
      pressedBackdrop = isBackdrop(event);
    });
    screenshotDialog.addEventListener('click', event => {
      if (pressedBackdrop && isBackdrop(event)) screenshotDialog.close();
    });
    screenshotDialog.addEventListener('close', () => {
      pressedBackdrop = false;
      screenshotButton.focus({ preventScroll: true });
    });
  }

  const destinations = links.map(link => [link, document.getElementById(link.hash.slice(1))]);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [...document.querySelectorAll('[data-scene], [data-reveal]')];
  const pendingScenes = new Set(scenes);
  let active;
  let queued = false;
  let lastScrollY = Math.max(0, window.scrollY);
  let scrollDirection = 0;
  let directionStart = lastScrollY;

  function updateHeader(scrollY, height) {
    const direction = Math.sign(scrollY - lastScrollY);
    if (direction && direction !== scrollDirection) {
      scrollDirection = direction;
      directionStart = lastScrollY;
    }
    lastScrollY = scrollY;

    if (scrollY <= height || header.querySelector(':focus-visible')) {
      header.classList.remove('header--hidden');
      directionStart = scrollY;
    } else if (Math.abs(scrollY - directionStart) >= 10) {
      header.classList.toggle('header--hidden', scrollDirection > 0);
    }
  }

  function updateNavigation() {
    queued = false;
    const scrollY = Math.max(0, window.scrollY);
    const headerHeight = header.offsetHeight;
    updateHeader(scrollY, headerHeight);
    const headerBottom = header.classList.contains('header--hidden') ? 0 : headerHeight;
    const line = headerBottom + Math.min(window.innerHeight * 0.21, 130);
    let next;
    for (const [link, section] of destinations) {
      if (section.getBoundingClientRect().top <= line) next = link;
    }
    if (scrollY > 0 && scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      next = links.at(-1);
    }
    if (active !== next) {
      active?.removeAttribute('aria-current');
      next?.setAttribute('aria-current', 'location');
      active = next;
    }
    if (reducedMotion.matches) return;
    const sceneLine = window.innerHeight * 0.86;
    for (const scene of pendingScenes) {
      const { top, bottom } = scene.getBoundingClientRect();
      if (top >= sceneLine || bottom <= headerBottom) continue;
      pendingScenes.delete(scene);
      if (!scene.matches(':focus-within')) scene.classList.add('is-in-view');
    }
  }

  function scheduleNavigation() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(updateNavigation);
  }

  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation);
  window.addEventListener('pageshow', scheduleNavigation);
  header.addEventListener('focusin', scheduleNavigation);
  document.querySelectorAll('.project details').forEach(details => details.addEventListener('toggle', scheduleNavigation));
  reducedMotion.addEventListener('change', event => {
    if (event.matches) scenes.forEach(scene => scene.classList.remove('is-in-view'));
    scheduleNavigation();
  });

  let toastTimer;
  function showToast(key) {
    clearTimeout(toastTimer);
    toast.textContent = text(key);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2500);
  }

  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    const email = document.querySelector('a[href^="mailto:"]').getAttribute('href').slice(7);
    try {
      await navigator.clipboard.writeText(email);
      showToast('copied');
    } catch {
      showToast('copyFailed');
    }
  });

  translate();
  updateNavigation();
})();
