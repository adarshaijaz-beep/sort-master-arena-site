(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open));
  });
  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();
  fetch('site.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(async site => {
    if (!site) return;
    if (site.apiBase && /^https:\/\//i.test(site.apiBase)) {
      try { const response = await fetch(`${site.apiBase.replace(/\/$/, '')}/api/site`, { cache: 'no-cache' }); if (response.ok) site = await response.json(); } catch (_) {}
    }
    const link = document.querySelector('#apk-link');
    const note = document.querySelector('#download-note');
    const contact = document.querySelector('#support-contact');
    if (contact && site.contactEmail) { contact.replaceChildren('Email us at ', Object.assign(document.createElement('a'), { href: `mailto:${site.contactEmail}`, textContent: site.contactEmail })); }
    if (site.downloadUrl && /^https:\/\//i.test(site.downloadUrl)) {
      link.href = site.downloadUrl; link.target = '_blank'; link.rel = 'noopener noreferrer';
      if (note) note.textContent = 'Android app download.';
    }
  }).catch(() => {});
})();
