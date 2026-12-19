const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const toggle=document.querySelector('.menu-toggle'),menu=document.querySelector('.mobile-menu');
if(toggle && menu){
  const background=document.querySelectorAll('main,footer,.site-header .brand,.skip-link');
  const set=open=>{
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'Close':'Menu';
    document.body.classList.toggle('menu-open',open);
    background.forEach(el=>el.inert=open);
    menu.inert=!open;
  };
  set(false);
  toggle.addEventListener('click',()=>set(!menu.classList.contains('open')));
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>set(false)));
  document.addEventListener('keydown',e=>{
    if(!menu.classList.contains('open'))return;
    if(e.key==='Escape'){set(false); toggle.focus();}
    const last=menu.querySelector('a:last-of-type');
    if(e.key==='Tab' && ((e.shiftKey && document.activeElement===toggle)||(!e.shiftKey && document.activeElement===last))){
      e.preventDefault(); (e.shiftKey?last:toggle).focus();
    }
  });
  window.addEventListener('resize',()=>{if(!toggle.offsetWidth)set(false)});
}
const paths=[...document.querySelectorAll('[data-path]')];const activate=p=>paths.forEach(x=>x.classList.toggle('is-active',x===p));paths.forEach(p=>{p.addEventListener('pointerenter',()=>activate(p));p.addEventListener('focus',()=>activate(p));});
if(!reduced)document.querySelectorAll('.brand-light').forEach(word=>{const track=e=>{const r=word.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;word.style.setProperty('--spot-x',x+'px');word.style.setProperty('--spot-y',y+'px');word.style.setProperty('--shadow-x',(-((x/r.width)-.5)*6)+'px');word.style.setProperty('--shadow-y',(2-((y/r.height)-.5)*4)+'px');word.classList.add('is-lit')};word.addEventListener('pointerenter',track);word.addEventListener('pointermove',track);word.addEventListener('pointerleave',()=>word.classList.remove('is-lit'))});
if(!reduced)document.querySelectorAll('.brand-focus').forEach(word=>{const txt=word.querySelector('.focus-text');word.addEventListener('pointerenter',()=>{word.classList.remove('is-focusing','is-locked');void word.offsetWidth;word.classList.add('is-focusing')});word.addEventListener('pointerleave',()=>word.classList.remove('is-focusing','is-locked'));txt.addEventListener('animationend',e=>{if(e.animationName==='focus-breathe'&&word.matches(':hover')){word.classList.remove('is-focusing');word.classList.add('is-locked')}})});

const carousel=document.querySelector('.portfolio-track');
if(carousel){document.querySelectorAll('[data-carousel]').forEach(button=>button.addEventListener('click',()=>{const amount=carousel.clientWidth*.78;carousel.scrollBy({left:button.dataset.carousel==='next'?amount:-amount,behavior:reduced?'auto':'smooth'});}));}
const brief=document.querySelector('#brief');
if(brief){
  brief.hidden=false;
  const field=id=>document.getElementById(id);
  if(new URLSearchParams(location.search).get('project')==='people')field('kind').selectedIndex=1;
  const draft=()=>['kind','who','where','when','notes'].map((id,i)=>['Project','Name','Location','Timing','Notes'][i]+': '+(field(id).value.trim()||'To be confirmed')).join('\n');
  brief.addEventListener('submit',e=>{
    e.preventDefault();
    location.href='mailto:hello@lightandfocusstudio.com?subject='+encodeURIComponent(field('kind').value+' inquiry')+'&body='+encodeURIComponent(draft());
    field('delivery').textContent='Send in your email app. If it didn’t open, copy your inquiry to hello@lightandfocusstudio.com.';
  });
  field('copyBrief').onclick=async()=>{
    try{await navigator.clipboard.writeText(draft());field('delivery').textContent='Copied. Paste into an email to hello@lightandfocusstudio.com.'}
    catch{const out=field('manual');out.hidden=false;out.value=draft();out.focus();out.select();}
  };
  brief.oninput=()=>{field('manual').hidden=true;field('delivery').textContent='Review and send in your email app, or copy to hello@lightandfocusstudio.com.'};
}
