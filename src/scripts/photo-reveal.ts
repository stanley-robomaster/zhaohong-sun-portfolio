function revealPhotos() {
  for (const image of document.querySelectorAll<HTMLImageElement>('img[data-photo-reveal]')) {
    if (image.dataset.revealReady === 'true') continue;
    image.dataset.revealReady = 'true';
    if (image.complete) continue;
    image.classList.add('photo-pending');
    const finish = () => requestAnimationFrame(() => image.classList.remove('photo-pending'));
    image.addEventListener('load', finish, { once: true });
    image.addEventListener('error', finish, { once: true });
    if (image.complete) finish();
  }
}

document.addEventListener('astro:page-load', revealPhotos);
revealPhotos();
