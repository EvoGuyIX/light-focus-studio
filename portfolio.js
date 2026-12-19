(() => {
  const endpoint = 'https://portfolio.lightandfocusstudio.com/api/public/portfolio';
  const genreConfig = {
    'real-estate': { label: 'Real Estate & Property', page: 'real-estate.html' },
    'weddings-portraits': { label: 'Weddings & Portraits', page: 'weddings-portraits.html' },
  };
  const params = new URLSearchParams(location.search);
  const requestedGenre = params.get('genre') || 'all';
  const requestedImage = params.get('image');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const portfolioGrid = document.querySelector('#portfolio-grid');
  const feeds = [...document.querySelectorAll('[data-portfolio-feed]')];
  if (!portfolioGrid && !feeds.length) return;

  const text = (image) => image.portfolioDescription
    || [image.development, image.city].filter(Boolean).join(' · ')
    || image.shoot
    || 'Selected photograph';
  const alt = (image) => image.portfolioDescription
    || [image.shoot, image.city].filter(Boolean).join(' in ')
    || 'Light & Focus Studio portfolio photograph';
  const itemUrl = (image) => `portfolio.html?genre=${encodeURIComponent(image.genre)}&image=${encodeURIComponent(image.id)}`;

  function renderMain(images) {
    if (!portfolioGrid) return;
    const genre = requestedGenre === 'all' || genreConfig[requestedGenre] ? requestedGenre : 'all';
    document.querySelectorAll('[data-genre]').forEach((link) => link.classList.toggle('is-active', link.dataset.genre === genre));
    const visible = images.filter((image) => genre === 'all' || image.genre === genre);
    portfolioGrid.replaceChildren(...visible.map((image, index) => {
      const article = document.createElement('article');
      article.className = 'portfolio-item'
        + (image.id === requestedImage ? ' is-targeted' : '')
        + (image.portfolioFeatured ? ' is-featured' : '')
        + (image.portrait ? ' is-portrait' : '');
      article.id = image.id;
      article.dataset.genre = image.genre || '';
      const link = document.createElement('a');
      const config = genreConfig[image.genre];
      link.href = config ? config.page + '#work' : 'portfolio.html';
      link.setAttribute('aria-label', config ? `View ${config.label} services` : 'View selected work');
      const photo = document.createElement('img');
      photo.src = image.src;
      photo.alt = alt(image);
      photo.loading = index < 2 ? 'eager' : 'lazy';
      photo.decoding = 'async';
      const meta = document.createElement('span');
      meta.className = 'portfolio-item-meta';
      const category = document.createElement('span');
      category.textContent = (config ? config.label : 'Selected work') + (image.shoot ? ' · ' + image.shoot : '');
      const title = document.createElement('strong');
      title.textContent = text(image);
      const place = document.createElement('small');
      place.textContent = [image.development, image.city].filter(Boolean).join(' · ') || image.name || '';
      meta.append(category, title, place);
      link.append(photo, meta);
      article.append(link);
      return article;
    }));
    if (!visible.length) {
      const empty = document.createElement('p');
      empty.className = 'portfolio-error';
      empty.textContent = 'No photographs are selected for this portfolio yet.';
      portfolioGrid.append(empty);
    }
    const target = requestedImage && document.getElementById(requestedImage);
    if (target) requestAnimationFrame(() => {
      target.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      target.querySelector('a')?.focus({ preventScroll: true });
    });
  }

  function renderFeeds(images) {
    feeds.forEach((feed) => {
      const genre = feed.dataset.genre;
      const selected = images.filter((image) => image.genre === genre);
      const carousel = feed.classList.contains('portfolio-track');
      feed.replaceChildren(...selected.map((image) => {
        const figure = document.createElement('figure');
        figure.className = carousel ? 'portfolio-slide' : '';
        const link = document.createElement('a');
        link.className = 'portfolio-link';
        link.href = itemUrl(image);
        const photo = document.createElement('img');
        photo.src = image.src;
        photo.alt = alt(image);
        photo.loading = 'lazy';
        photo.decoding = 'async';
        link.append(photo);
        figure.append(link);
        if (carousel) {
          const caption = document.createElement('figcaption');
          caption.textContent = text(image);
          figure.append(caption);
        }
        return figure;
      }));
      if (!selected.length) {
        const empty = document.createElement('p');
        empty.className = 'portfolio-status';
        empty.textContent = 'New work is being selected.';
        feed.append(empty);
      }
    });
  }

  fetch(endpoint)
    .then((response) => {
      if (!response.ok) throw new Error('Portfolio unavailable');
      return response.json();
    })
    .then((data) => {
      const images = Array.isArray(data.images) ? data.images.filter((image) => genreConfig[image.genre]) : [];
      renderMain(images);
      renderFeeds(images);
      document.dispatchEvent(new CustomEvent('portfolio:loaded', { detail: { count: images.length } }));
    })
    .catch(() => {
      if (portfolioGrid) portfolioGrid.innerHTML = '<p class="portfolio-error">Selected work is temporarily unavailable.</p>';
      feeds.forEach((feed) => { feed.innerHTML = '<p class="portfolio-status">Selected work is temporarily unavailable.</p>'; });
    });
})();
