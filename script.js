document.querySelector('#year').textContent = new Date().getFullYear();

const announcementRegion = document.querySelector('#announcements');
const announcementList = announcementRegion.querySelector('.announcement-list');
const expiryDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;

function createAnnouncement({ title, links = [] }) {
  const item = document.createElement('li');
  item.className = 'announcement';

  const heading = document.createElement('div');
  heading.className = 'announcement-title';
  const text = document.createElement('strong');
  text.textContent = title;
  heading.append(text);
  item.append(heading);

  const actions = document.createElement('div');
  actions.className = 'announcement-actions';
  for (const { label, href } of links) {
    const url = new URL(href, document.baseURI);
    if (!['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol)) continue;

    const link = document.createElement('a');
    link.textContent = label;
    link.href = url.href;
    actions.append(link);
  }
  if (actions.childElementCount) item.append(actions);
  return item;
}

async function loadAnnouncements() {
  const response = await fetch('announcements.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('Announcement data is unavailable.');

  const entries = await response.json();
  const notices = entries.map(entry => {
    const { expiresAt } = entry;
    const expires = expiresAt == null ? Infinity : Date.parse(expiresAt);
    if (expiresAt != null && (!expiryDate.test(expiresAt) || !Number.isFinite(expires))) {
      console.warn('Announcement requires an expiry with a timezone.', entry.title);
      return null;
    }
    return { expires, element: createAnnouncement(entry) };
  }).filter(Boolean);

  let expiryTimer;
  function removeExpired() {
    clearTimeout(expiryTimer);
    const now = Date.now();
    let nextExpiry = Infinity;

    for (const { expires, element } of notices) {
      if (expires <= now) element.remove();
      else nextExpiry = Math.min(nextExpiry, expires);
    }

    announcementRegion.hidden = !announcementList.childElementCount;
    if (Number.isFinite(nextExpiry)) {
      const maxTimeout = 2 ** 31 - 1;
      expiryTimer = setTimeout(removeExpired, Math.min(nextExpiry - now, maxTimeout));
    }
  }

  for (const { element } of notices) announcementList.append(element);
  removeExpired();
  document.addEventListener('visibilitychange', removeExpired);
  window.addEventListener('pageshow', removeExpired);
}

loadAnnouncements().catch(error => console.warn('Unable to load clinic announcements.', error));
