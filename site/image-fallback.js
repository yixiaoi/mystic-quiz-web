document.addEventListener('error', ({ target }) => {
  if (!(target instanceof HTMLImageElement) || !target.hasAttribute('data-photo')) return;
  const fallback = target.dataset.photoFallback;
  if (!fallback) {
    target.hidden = true;
    return;
  }
  delete target.dataset.photoFallback;
  target.src = fallback;
}, true);
