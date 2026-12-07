document.querySelector('#year').textContent = new Date().getFullYear();

const announcementRegion = document.querySelector('#announcements');
const primaryAnnouncement = announcementRegion.querySelector('.announcement-primary');
const moreAnnouncements = announcementRegion.querySelector('.announcement-more');
const announcementList = moreAnnouncements.querySelector('.announcement-list');
const datePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;

function addText(parent, tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
}

function parseDate(value, fallback) {
  if (value == null) return fallback;
  return typeof value === 'string' && datePattern.test(value) ? Date.parse(value) : NaN;
}

function addLinks(parent, links, isPrimary) {
  if (!Array.isArray(links)) return;
  for (const link of links) {
    if (typeof link?.label !== 'string' || !link.label.trim() || typeof link.href !== 'string' || !link.href.trim()) continue;
    let url;
    try {
      url = new URL(link.href, document.baseURI);
    } catch {
      continue;
    }
    if (!['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol)) continue;
    const anchor = document.createElement('a');
    anchor.href = url.href;
    anchor.textContent = link.label;
    if (isPrimary && link.primary) anchor.className = 'announcement-book';
    parent.append(anchor);
  }
}

function makeAnnouncement(entry, isPrimary = false) {
  const element = document.createElement(isPrimary ? 'div' : 'li');
  if (isPrimary) element.className = 'announcement-primary';
  const copy = document.createElement('div');
  copy.className = 'announcement-title';
  if (!isPrimary && entry.category) addText(copy, 'small', entry.category);
  addText(copy, 'strong', entry.title);
  if (entry.description) addText(copy, 'p', entry.description);
  element.append(copy);

  const links = document.createElement('div');
  links.className = 'announcement-links';
  addLinks(links, entry.links, isPrimary);
  if (links.childElementCount) element.append(links);
  return element;
}

async function loadAnnouncements() {
  const response = await fetch('announcements.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('Announcement data unavailable.');
  const entries = await response.json();
  if (!Array.isArray(entries)) throw new Error('Expected an announcement list.');

  const notices = entries
    .filter(entry => typeof entry?.title === 'string' && entry.title.trim())
    .map((entry, index) => ({
      entry,
      index,
      start: parseDate(entry.startsAt, -Infinity),
      end: parseDate(entry.expiresAt, Infinity)
    }))
    .filter(({ start, end }) => start < end);

  let signature;
  let timer;
  function refreshAnnouncements() {
    clearTimeout(timer);
    const now = Date.now();
    const active = notices.filter(({ start, end }) => start <= now && now < end);
    const nextSignature = active.map(({ index }) => index).join(',');
    if (nextSignature !== signature) {
      const focused = document.activeElement;
      const [first, ...other] = active;
      const primary = first ? makeAnnouncement(first.entry, true) : null;
      primaryAnnouncement.replaceChildren(...(primary?.children ?? []));
      announcementList.replaceChildren(...other.map(({ entry }) => makeAnnouncement(entry)));
      moreAnnouncements.hidden = !other.length;
      announcementRegion.hidden = !first;
      signature = nextSignature;
      if (!focused.isConnected || (moreAnnouncements.hidden && moreAnnouncements.contains(focused))) {
        (primaryAnnouncement.querySelector('a') || document.querySelector('#hero-title')).focus();
      }
    }

    const nextChange = Math.min(...notices.flatMap(({ start, end }) => [start, end]).filter(date => date > now));
    if (Number.isFinite(nextChange)) timer = setTimeout(refreshAnnouncements, Math.min(nextChange - now, 2 ** 31 - 1));
  }

  refreshAnnouncements();
  document.addEventListener('visibilitychange', refreshAnnouncements);
  window.addEventListener('pageshow', refreshAnnouncements);
}

loadAnnouncements().catch(error => console.warn('Showing the default home care announcement.', error));

const viewer = document.querySelector('#photo-viewer');
const viewerTitle = viewer.querySelector('#photo-title');
const viewerContent = viewer.querySelector('.photo-viewer-content');
let photoLink;

if (typeof viewer.showModal === 'function') {
  document.querySelectorAll('[data-photo]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      photoLink = link;
      viewerTitle.textContent = link.closest('figure').querySelector('figcaption').textContent;

      const status = document.createElement('p');
      status.setAttribute('role', 'status');
      status.textContent = 'Loading image…';
      viewerContent.replaceChildren(status);
      viewer.showModal();

      const image = new Image();
      image.alt = link.querySelector('img').alt;
      image.addEventListener('load', () => status.replaceWith(image));
      image.addEventListener('error', () => {
        const fallback = document.createElement('a');
        fallback.href = link.href;
        fallback.textContent = 'Open the image directly';
        status.replaceWith(fallback);
      });
      image.src = link.href;
    });
  });

  viewer.addEventListener('close', () => {
    viewerContent.replaceChildren();
    photoLink?.focus({ preventScroll: true });
  });
}
