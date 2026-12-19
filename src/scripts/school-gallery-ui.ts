const filterNames = ['direction', 'type'] as const;

export function initSchoolGallery(gallery: HTMLElement) {
  const filters = gallery.querySelector<HTMLFormElement>('.gallery-filters');
  const grid = gallery.querySelector('.gallery-grid');
  const empty = gallery.querySelector<HTMLElement>('[data-gallery-empty]');
  const status = gallery.querySelector<HTMLElement>('[data-gallery-status]');
  if (!filters || !grid || !empty || !status) return;

  const items = [...grid.querySelectorAll<HTMLElement>('[data-gallery-item]')];
  const inputs = [...filters.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  const choices = (name: typeof filterNames[number]) => inputs.filter((input) => input.name === name);

  const viewer = gallery.querySelector<HTMLDialogElement>('#school-gallery-viewer');
  let visibleLinks: HTMLAnchorElement[] = [];

  const syncFilters = () => {
    const params = new URLSearchParams(location.search);
    const values = filterNames.map((name) => {
      const options = choices(name);
      const option = options.find(({ value }) => value === params.get(name)) ?? options[0];
      option.checked = true;
      return option.value;
    });

    visibleLinks = [];
    for (const item of items) {
      item.hidden = filterNames.some((name, index) => values[index] && item.dataset[name] !== values[index]);
      if (!item.hidden) {
        const link = item.querySelector<HTMLAnchorElement>('.gallery-card');
        if (link) visibleLinks.push(link);
      }
    }
    empty.hidden = visibleLinks.length > 0;
    status.textContent = 'Найдено материалов: ' + visibleLinks.length;
  };

  filters.hidden = false;
  syncFilters();
  filters.addEventListener('change', () => {
    const url = new URL(location.href);
    for (const name of filterNames) {
      const selected = choices(name).find(({ checked }) => checked);
      if (selected?.value) url.searchParams.set(name, selected.value);
      else url.searchParams.delete(name);
    }
    if (url.href !== location.href) history.pushState(null, '', url.href);
    syncFilters();
  });
  window.addEventListener('popstate', () => {
    if (viewer?.open) viewer.close();
    syncFilters();
  });

  const stage = viewer?.querySelector<HTMLElement>('.photo-viewer-stage');
  const title = viewer?.querySelector<HTMLElement>('[data-viewer-title]');
  const count = viewer?.querySelector<HTMLElement>('[data-viewer-count]');
  if (!viewer || typeof viewer.showModal !== 'function' || !stage || !title || !count) return;
  const steps = [...viewer.querySelectorAll<HTMLButtonElement>('[data-step]')];
  let index = 0;
  let opener: HTMLAnchorElement | undefined;

  const clearStage = () => {
    const video = stage.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    stage.replaceChildren();
  };

  const show = (newIndex: number) => {
    const link = visibleLinks[newIndex];
    if (!link) return;
    index = newIndex;
    clearStage();

    if (link.closest<HTMLElement>('[data-gallery-item]')?.dataset.type === 'video') {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.defaultMuted = true;
      video.muted = true;
      video.preload = 'metadata';
      if (link.dataset.poster) video.poster = link.dataset.poster;
      video.src = link.href;
      video.setAttribute('aria-label', link.dataset.alt || link.dataset.title || 'Видео');
      stage.append(video);
      void video.play().catch(() => {
        // If playback cannot start, the native controls still offer Play.
      });
    } else {
      const image = new Image();
      image.alt = link.dataset.alt ?? '';
      image.decoding = 'async';
      image.src = link.href;
      stage.append(image);
    }
    title.textContent = link.dataset.title ?? '';
    count.textContent = String(index + 1) + ' / ' + String(visibleLinks.length);
    for (const step of steps) step.hidden = visibleLinks.length < 2;
  };

  const move = (delta: number) => {
    if (visibleLinks.length > 1) show((index + delta + visibleLinks.length) % visibleLinks.length);
  };

  grid.addEventListener('click', (event) => {
    if (!(event instanceof MouseEvent) || event.defaultPrevented || event.button !== 0
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('.gallery-card') : null;
    const nextIndex = link ? visibleLinks.indexOf(link) : -1;
    if (!link || nextIndex === -1) return;
    opener = link;
    viewer.showModal();
    show(nextIndex);
    event.preventDefault();
  });

  for (const step of steps) step.addEventListener('click', () => move(Number(step.dataset.step)));
  viewer.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLVideoElement || visibleLinks.length < 2) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  let touchStart: Touch | undefined;
  stage.addEventListener('touchstart', (event) => {
    touchStart = undefined;
    if (event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1) return;
    const touch = event.touches[0];
    const player = event.target;
    if (player instanceof HTMLVideoElement && touch.clientY > player.getBoundingClientRect().bottom - 52) return;
    touchStart = touch;
  }, { passive: true });
  stage.addEventListener('touchend', (event) => {
    const start = touchStart;
    const end = event.changedTouches[0];
    touchStart = undefined;
    if (!start || !end || (window.visualViewport?.scale ?? 1) > 1) return;
    const horizontal = end.clientX - start.clientX;
    const vertical = end.clientY - start.clientY;
    if (Math.abs(horizontal) > Math.max(45, Math.abs(vertical))) move(horizontal < 0 ? 1 : -1);
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = undefined; }, { passive: true });
  viewer.addEventListener('close', () => {
    clearStage();
    touchStart = undefined;
    if (opener && visibleLinks.includes(opener)) opener.focus({ preventScroll: true });
    opener = undefined;
  });
}
