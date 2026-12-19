(() => {
  const endpoint = 'https://portfolio.lightandfocusstudio.com/api/public/portfolio';
  const genres = {
    'real-estate': { label: 'Real Estate & Property', page: 'real-estate.html' },
    'weddings-portraits': { label: 'Weddings & Portraits', page: 'weddings-portraits.html' },
  };
  const grid = document.querySelector('#portfolio-grid');
  const feeds = [...document.querySelectorAll('[data-portfolio-feed]')];
  if (!grid && !feeds.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let images = [], activeGenre = validGenre(new URLSearchParams(location.search).get('genre'));
  let selected = -1, returnFocus = null, touchStart = null, requestId = 0;

  function validGenre(value) {
    return value === 'all' || genres[value] ? (value || 'all') : 'all';
  }
  const description = image => image.portfolioDescription
    || [image.development, image.city].filter(Boolean).join(' · ') || image.shoot || 'Selected photograph';
  const alt = image => image.portfolioDescription
    || [image.shoot, image.city].filter(Boolean).join(' in ') || 'Light & Focus Studio portfolio photograph';
  const itemUrl = image => `portfolio.html?genre=${encodeURIComponent(image.genre)}&image=${encodeURIComponent(image.id)}`;

  function mediaUrl(image, kind) {
    const direct = image[`${kind}Src`] || image[`${kind}Url`];
    if (direct) return direct;
    if (kind === 'display' && image.src) return image.src;
    if (!image.src || !image[kind]) return image.src || '';
    try {
      const url = new URL(image.src, location.href);
      url.pathname = url.pathname.replace(/\/display\/[^/]+$/, `/${kind === 'thumb' ? 'thumbs' : kind}/${encodeURIComponent(image[kind])}`);
      return url.href;
    } catch (_) { return image.src; }
  }

  function responsiveImage(image, sizes, eager = false) {
    const photo = document.createElement('img');
    const thumb = mediaUrl(image, 'thumb'), display = mediaUrl(image, 'display');
    photo.addEventListener('error', () => {
      if (display && photo.currentSrc !== display) {
        photo.removeAttribute('srcset');
        photo.src = display;
      }
    }, { once: true });
    photo.src = thumb || display;
    if (thumb && display && thumb !== display) photo.srcset = `${thumb} 480w, ${display} 2000w`;
    photo.sizes = sizes;
    photo.alt = alt(image);
    photo.loading = eager ? 'eager' : 'lazy';
    photo.decoding = 'async';
    return photo;
  }

  function makeButton(label, className, content = label) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = className;
    control.setAttribute('aria-label', label);
    control.textContent = content;
    return control;
  }

  const lightbox = document.createElement('div');
  lightbox.className = 'portfolio-lightbox';
  lightbox.hidden = true;
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-labelledby', 'portfolio-lightbox-title');
  const closeButton = makeButton('Close image viewer', 'portfolio-lightbox-close', 'Close');
  const prevButton = makeButton('Previous photograph', 'portfolio-lightbox-previous', '←');
  const nextButton = makeButton('Next photograph', 'portfolio-lightbox-next', '→');
  const stage = document.createElement('div');
  stage.className = 'portfolio-lightbox-stage';
  const fullImage = document.createElement('img');
  fullImage.className = 'portfolio-lightbox-image';
  fullImage.decoding = 'async';
  stage.append(fullImage);
  const info = document.createElement('div');
  info.className = 'portfolio-lightbox-info';
  const count = document.createElement('span');
  count.className = 'portfolio-lightbox-count';
  const title = document.createElement('h2');
  title.id = 'portfolio-lightbox-title';
  const details = document.createElement('p');
  const serviceLink = document.createElement('a');
  serviceLink.className = 'portfolio-lightbox-service';
  info.append(count, title, details, serviceLink);
  lightbox.append(closeButton, prevButton, stage, nextButton, info);
  document.body.append(lightbox);

  function currentSet() {
    const image = images[selected];
    return image ? images.filter(candidate => candidate.genre === image.genre) : [];
  }

  function updateUrl(image, replace = false) {
    if (!grid) return;
    const url = new URL(location.href);
    url.searchParams.set('genre', activeGenre);
    image ? url.searchParams.set('image', image.id) : url.searchParams.delete('image');
    history[replace ? 'replaceState' : 'pushState']({ portfolioImage: image?.id || null }, '', url);
  }

  function show(index, { focus = false, syncUrl = true } = {}) {
    const image = images[index];
    if (!image) return;
    selected = index;
    const set = currentSet(), position = set.findIndex(candidate => candidate.id === image.id);
    fullImage.src = mediaUrl(image, 'display');
    fullImage.alt = alt(image);
    title.textContent = description(image);
    details.textContent = [image.shoot, image.development, image.city].filter(Boolean).join(' · ');
    count.textContent = `${position + 1} / ${set.length}`;
    serviceLink.href = genres[image.genre].page + '#work';
    serviceLink.textContent = `Explore ${genres[image.genre].label} services →`;
    prevButton.disabled = nextButton.disabled = set.length < 2;
    lightbox.hidden = false;
    document.documentElement.classList.add('has-portfolio-lightbox');
    if (syncUrl) updateUrl(image);
    if (focus) closeButton.focus({ preventScroll: true });
  }

  function open(index, trigger, syncUrl = true) {
    returnFocus = trigger || document.activeElement;
    show(index, { focus: true, syncUrl });
  }

  function close({ syncUrl = true } = {}) {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    fullImage.removeAttribute('src');
    document.documentElement.classList.remove('has-portfolio-lightbox');
    selected = -1;
    if (syncUrl) updateUrl(null);
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function step(direction) {
    const set = currentSet();
    if (set.length < 2) return;
    const position = set.findIndex(candidate => candidate.id === images[selected].id);
    const next = set[(position + direction + set.length) % set.length];
    show(images.findIndex(candidate => candidate.id === next.id));
  }

  closeButton.addEventListener('click', () => close());
  prevButton.addEventListener('click', () => step(-1));
  nextButton.addEventListener('click', () => step(1));
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox || event.target === stage) close();
  });
  lightbox.addEventListener('touchstart', event => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  lightbox.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0], dx = touch.clientX - touchStart.x, dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.25) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', event => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); return; }
    if (event.key !== 'Tab') return;
    const focusable = [...lightbox.querySelectorAll('button:not(:disabled),a[href]')];
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  function imageLink(image, className, sizes, eager = false) {
    const link = document.createElement('a');
    link.className = className;
    link.href = itemUrl(image);
    link.setAttribute('aria-label', `View ${alt(image)} full screen`);
    link.append(responsiveImage(image, sizes, eager));
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(images.findIndex(candidate => candidate.id === image.id), link);
    });
    return link;
  }

  function putStatus(container, message, className, retry = false) {
    const box = document.createElement('div');
    box.className = className;
    const copy = document.createElement('p');
    copy.textContent = message;
    box.append(copy);
    if (retry) {
      const retryButton = makeButton('Retry loading selected work', 'portfolio-retry', 'Try again');
      retryButton.addEventListener('click', load);
      box.append(retryButton);
    }
    container.replaceChildren(box);
  }

  // Balance contiguous rows without changing the photographer’s sequence.
  const phone = matchMedia('(max-width: 650px)');
  function tile(container) {
    const items = [...container.children];
    const n = items.length;
    if (!n) return;
    const ratios = items.map(item => {
      const img = item.querySelector('img');
      if (img.naturalWidth) item.dataset.ratio = img.naturalWidth / img.naturalHeight;
      return item.dataset.ratio ? Number(item.dataset.ratio)
        : item.classList.contains('is-portrait') ? 2/3 : 1.5;
    });
    const cost = Array(n + 1).fill(Infinity), end = [];
    cost[n] = 0;
    // Work backwards so the final row gets as much consideration as the first.
    for (let i = n - 1; i >= 0; i--) {
      let sum = 0;
      for (let j = i; j < Math.min(n, i + (phone.matches ? 1 : 3)); j++) {
        sum += ratios[j];
        if (j > i && ratios[j] / sum < .2) break;
        const score = cost[j + 1] + Math.log(sum / 2.25) ** 2;
        if (score < cost[i]) {
          cost[i] = score;
          end[i] = j + 1;
        }
      }
    }
    for (let i = 0; i < n; i = end[i]) {
      const sum = ratios.slice(i, end[i]).reduce((a,b) => a+b);
      for (let j = i; j < end[i]; j++) {
        const fraction = ratios[j] / sum;
        const style = items[j].style;
        style.aspectRatio = ratios[j];
        style.flexBasis = `calc(${fraction * 100}% - ${fraction * (end[i]-i-1)} * var(--gutter) - .1px)`;
        const photo = items[j].querySelector('img'), sizes = Math.ceil(100 * fraction) + 'vw';
        if (photo.sizes !== sizes) photo.sizes = sizes;
      }
    }
  }

  function arrange(container) {
    container.classList.add('editorial');
    tile(container);
    let frame;
    for (const img of container.querySelectorAll('img')) {
      img.addEventListener('load', () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (container.contains(img)) tile(container);
        });
      });
    }
  }
  phone.addEventListener('change', () => {
    document.querySelectorAll('.editorial').forEach(el => {
      if (el.querySelector('img')) tile(el);
    });
  });

  function renderMain() {
    if (!grid) return;
    document.querySelectorAll('a[data-genre]').forEach(link => {
      link.classList.toggle('is-active', link.dataset.genre === activeGenre);
      if (link.dataset.genre === activeGenre) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const visible = images.filter(image => activeGenre === 'all' || image.genre === activeGenre);
    grid.replaceChildren(...visible.map((image, index) => {
      const article = document.createElement('article');
      article.className = 'portfolio-item' + (image.portfolioFeatured ? ' is-featured' : '') + (image.portrait ? ' is-portrait' : '');
      article.id = image.id;
      article.dataset.genre = image.genre;
      // The full-screen viewer carries the caption and service link.
      article.append(imageLink(image, 'portfolio-image-link', '(max-width: 800px) 100vw, 55vw', index < 3));
      return article;
    }));
    if (visible.length) arrange(grid);
    if (!visible.length) putStatus(grid, 'No photographs are selected for this portfolio yet.', 'portfolio-error');
  }

  function renderFeeds() {
    feeds.forEach(feed => {
      const entries = images.filter(image => image.genre === feed.dataset.genre);
      const carousel = feed.classList.contains('portfolio-track');
      feed.replaceChildren(...entries.map(image => {
        const figure = document.createElement('figure');
        figure.className = `${carousel ? 'portfolio-slide' : ''}${image.portrait ? ' is-portrait' : ''}`.trim();
        figure.append(imageLink(image, 'portfolio-link', carousel ? '(max-width: 800px) 84vw, 62vw' : '(max-width: 800px) 100vw, 55vw'));
        if (carousel) {
          const caption = document.createElement('figcaption');
          caption.textContent = description(image);
          figure.append(caption);
        }
        return figure;
      }));
      if (!carousel && entries.length) arrange(feed);
      if (!entries.length) putStatus(feed, 'New work is being selected.', 'portfolio-status');
    });
  }

  function applyUrl({ initial = false } = {}) {
    if (!grid) return;
    const params = new URLSearchParams(location.search);
    activeGenre = validGenre(params.get('genre'));
    renderMain();
    const requested = params.get('image');
    const index = images.findIndex(image => image.id === requested);
    if (index >= 0 && (activeGenre === 'all' || images[index].genre === activeGenre)) {
      const target = document.getElementById(requested);
      target?.classList.add('is-targeted');
      requestAnimationFrame(() => {
        target?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
        open(index, target?.querySelector('.portfolio-image-link'), false);
      });
    } else if (!initial) close({ syncUrl: false });
  }

  document.querySelectorAll('a[data-genre]').forEach(link => link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !images.length) return;
    event.preventDefault();
    activeGenre = validGenre(link.dataset.genre);
    close({ syncUrl: false });
    updateUrl(null);
    renderMain();
    grid.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }));
  addEventListener('popstate', () => applyUrl());

  async function load() {
    const current = ++requestId;
    if (grid) putStatus(grid, 'Loading selected work…', 'portfolio-error');
    feeds.forEach(feed => putStatus(feed, 'Loading selected work…', 'portfolio-status'));
    try {
      const response = await fetch(endpoint, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (current !== requestId) return;
      images = Array.isArray(data.images)
        ? data.images.filter(image => image?.id && image.src && genres[image.genre])
        : [];
      renderFeeds();
      if (grid) applyUrl({ initial: true });
      document.dispatchEvent(new CustomEvent('portfolio:loaded', { detail: { count: images.length } }));
    } catch (_) {
      if (current !== requestId) return;
      if (grid) putStatus(grid, 'Selected work is temporarily unavailable.', 'portfolio-error', true);
      feeds.forEach(feed => putStatus(feed, 'Selected work is temporarily unavailable.', 'portfolio-status', true));
    }
  }

  load();
})();
