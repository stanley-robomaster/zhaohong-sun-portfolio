function initLightbox() {
  const dialog = document.querySelector<HTMLDialogElement>('#photo-lightbox');
  if (!dialog || dialog.dataset.lightboxReady === 'true') return;
  const imageMount = document.querySelector<HTMLElement>('#lightbox-image');
  const caption = document.querySelector<HTMLElement>('#lightbox-caption');
  const count = document.querySelector<HTMLElement>('#lightbox-count');
  const previous = document.querySelector<HTMLButtonElement>('#lightbox-prev');
  const next = document.querySelector<HTMLButtonElement>('#lightbox-next');
  const closeButton = document.querySelector<HTMLButtonElement>('.lightbox-close');
  const triggers = [...document.querySelectorAll<HTMLButtonElement>('[data-lightbox-item]')];

if (imageMount && caption && count && previous && next && closeButton) {
  dialog.dataset.lightboxReady = 'true';
  let group: HTMLButtonElement[] = [];
  let current = 0;
  let origin: HTMLButtonElement | null = null;
  let touchStart: { x: number; y: number } | null = null;

  function show(index: number) {
    current = (index + group.length) % group.length;
    const trigger = group[current];
    const picture = trigger.querySelector('picture')?.cloneNode(true) as HTMLPictureElement | undefined;
    if (!picture) return;
    const image = picture.querySelector('img');
    if (image) {
      image.loading = 'eager';
      image.sizes = '100vw';
      image.classList.remove('photo-pending');
      image.removeAttribute('data-photo-reveal');
    }
    for (const source of picture.querySelectorAll('source')) source.sizes = '100vw';
    imageMount!.replaceChildren(picture);
    caption!.textContent = trigger.dataset.caption ?? '';
    caption!.hidden = !trigger.dataset.caption;
    count!.textContent = `${current + 1} / ${group.length}`;
    previous!.disabled = group.length < 2;
    next!.disabled = group.length < 2;
  }

  for (const trigger of triggers) {
    trigger.addEventListener('click', () => {
      group = triggers.filter((item) => item.dataset.series === trigger.dataset.series);
      origin = trigger;
      dialog.showModal();
      show(group.indexOf(trigger));
      closeButton.focus();
    });
  }

  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  closeButton.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
  });

  dialog.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && !target.closest('button, picture')) dialog.close();
  });

  dialog.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  dialog.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      show(current + (deltaX < 0 ? 1 : -1));
    }
  }, { passive: true });

  dialog.addEventListener('close', () => {
    imageMount.replaceChildren();
    if (origin?.isConnected) origin.focus();
    origin = null;
  });
}
}

document.addEventListener('astro:page-load', initLightbox);
initLightbox();
