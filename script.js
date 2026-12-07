document.querySelector('#year').textContent = new Date().getFullYear();

const region = document.querySelector('#announcements');
const list = region.querySelector('.announcement-list');
const controls = region.querySelector('.featured-controls');
const dots = region.querySelector('.featured-dots');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const datePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;
let active = 0, timer, expiryTimer, scrollTimer, paused = reduceMotion.matches, touching = false, focusWithin = false;
let notices = [];
const slides = () => Array.from(list.children);
const isSafe = value => { try { return ['https:', 'http:', 'tel:', 'mailto:'].includes(new URL(value, document.baseURI).protocol); } catch { return false; } };
function makeSlide(entry) {
  const item = document.createElement('li');
  item.className = 'featured-slide';
  const picture = document.createElement('div');
  picture.className = 'featured-image' + (entry.poster ? ' poster-thumbnail' : '');
  if (entry.image && isSafe(entry.image)) {
    const img = document.createElement('img');
    img.src = entry.image;
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    picture.append(img);
  }
  const copy = document.createElement('div'); copy.className = 'featured-copy';
  const tag = document.createElement('span'); tag.className = 'featured-tag'; tag.textContent = entry.category || 'Clinic notice';
  const h = document.createElement('h3'); h.textContent = entry.title;
  copy.append(tag, h);
  if (entry.description) { const p = document.createElement('p'); p.textContent = entry.description; copy.append(p); }
  for (const link of entry.links || []) {
    if (!isSafe(link.href)) continue;
    const a = document.createElement('a'); a.href = link.href; a.textContent = link.label + ' →'; copy.append(a); 
  }
  item.append(picture, copy);
  return item;
}
function scheduleRotation() {
  clearInterval(timer);
  if (!paused && !touching && !focusWithin && !document.hidden && slides().length > 1) timer = setInterval(() => go(active + 1), 7000);
}
function sync() {
  const items = slides();
  dots.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current', String(i === active)));
  items.forEach((s,i) => { s.querySelectorAll('a').forEach(a => a.tabIndex = i === active ? 0 : -1); });
}
function go(index, smooth=true) {
  const items = slides();
  if (!items.length) return;
  active = (index + items.length) % items.length;
  list.scrollTo({left:items[active].offsetLeft - items[0].offsetLeft,behavior:smooth&&!reduceMotion.matches?'smooth':'auto'});
  sync();
}
function rebuildDots() {
  dots.replaceChildren();
  slides().forEach((_,i) => { const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Show feature '+(i+1));b.addEventListener('click',()=>go(i));dots.append(b); });
  controls.hidden = dots.hidden = slides().length <= 1;
  sync();
}
function parseDate(value, fallback) { if (value == null) return fallback; return datePattern.test(value) ? Date.parse(value) : NaN; }
function refreshNotices() {
  clearTimeout(expiryTimer);
  const now = Date.now();
  const visible = notices.filter(n => n.start <= now && n.end > now);
  const signature = visible.map(n=>n.id).join('|');
  if (list.dataset.signature !== signature) {
    list.replaceChildren(...visible.map(n=>n.element)); list.dataset.signature=signature; active=0;
    rebuildDots();go(0,false);
  }
  region.hidden = !visible.length;
  const next=Math.min(...notices.flatMap(n=>[n.start,n.end]).filter(t=>t>now&&Number.isFinite(t)));
  if(Number.isFinite(next)) expiryTimer=setTimeout(refreshNotices,Math.min(next-now,2**31-1));
  scheduleRotation();
}
const pauseButton = controls.querySelector('[data-carousel="pause"]');
function updatePause(){pauseButton.textContent=paused?'Play':'Pause';pauseButton.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');}
updatePause();
controls.addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.carousel;
  if(action==='prev')go(active-1);
  if(action==='next')go(active+1);
  if(action==='pause'){paused=!paused;updatePause();scheduleRotation();}
});
list.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{const items=slides();if(!items.length)return;active=Math.max(0,Math.min(items.length-1,Math.round(list.scrollLeft/list.clientWidth)));sync();},120);},{passive:true});
region.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){touching=true;scheduleRotation();}});
region.addEventListener('pointerleave',()=>{touching=false;scheduleRotation();});
list.addEventListener('touchstart',()=>{touching=true;scheduleRotation();},{passive:true});
list.addEventListener('touchend',()=>{touching=false;scheduleRotation();},{passive:true});
list.addEventListener('touchcancel',()=>{touching=false;scheduleRotation();},{passive:true});
region.addEventListener('focusin',()=>{focusWithin=true;scheduleRotation();});
region.addEventListener('focusout',()=>{setTimeout(()=>{focusWithin=region.contains(document.activeElement);scheduleRotation();},0);});
reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches){paused=true;updatePause();scheduleRotation();}});
document.addEventListener('visibilitychange',()=>{if(notices.length)refreshNotices();scheduleRotation();});
window.addEventListener('pageshow',()=>{if(notices.length)refreshNotices();});
async function loadAnnouncements() {
  const response=await fetch('announcements.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Announcement data unavailable');
  const entries=await response.json();
  if(!Array.isArray(entries))throw new Error('Invalid announcement data');
  notices=entries.map((entry,i)=>({id:i,start:parseDate(entry.startsAt,-Infinity),end:parseDate(entry.expiresAt,Infinity),element:makeSlide(entry)})).filter(n=>!Number.isNaN(n.start)&&!Number.isNaN(n.end)&&n.end>n.start);
  refreshNotices();
}
loadAnnouncements().catch(error=>console.warn('Unable to load clinic announcements; showing home care feature.',error));
