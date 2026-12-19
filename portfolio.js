(() => {
  const grid=document.querySelector('#portfolio-grid');
  if(!grid)return;
  const params=new URLSearchParams(location.search);
  const requestedGenre=params.get('genre')||'all';
  const requestedImage=params.get('image');
  const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  fetch('portfolio-data.json').then(r=>{if(!r.ok)throw new Error('Portfolio data unavailable');return r.json()}).then(data=>{
    const valid=requestedGenre==='all'||data.genres[requestedGenre];
    const genre=valid?requestedGenre:'all';
    document.querySelectorAll('[data-genre]').forEach(a=>a.classList.toggle('is-active',a.dataset.genre===genre));
    const items=data.items.filter(item=>genre==='all'||item.genre===genre);
    grid.innerHTML=items.map(item=>`<article class="portfolio-item${item.id===requestedImage?' is-targeted':''}" id="${escape(item.id)}" data-genre="${escape(item.genre)}"><a href="${escape(data.genres[item.genre].page)}#work" aria-label="View ${escape(data.genres[item.genre].label)} services"><img src="${escape(item.src)}" alt="${escape(item.alt)}" loading="lazy"><span class="portfolio-item-meta"><span>${escape(data.genres[item.genre].label)} · ${escape(item.subgenre.replaceAll('-',' '))}</span><strong>${escape(item.caption)}</strong><small>${escape(item.project)}</small></span></a></article>`).join('');
    const target=requestedImage&&document.getElementById(requestedImage);
    if(target){requestAnimationFrame(()=>{target.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});target.querySelector('a').focus({preventScroll:true})})}
  }).catch(()=>{grid.innerHTML='<p class="portfolio-error">The portfolio could not be loaded. Please return to a service page or try again.</p>'});
})();
