(() => {
  const $ = id => document.getElementById(id);
  const loginPanel = $('login-panel'), dashboard = $('dashboard');
  const apiInput = $('api-url'), passwordInput = $('admin-password');
  apiInput.value = localStorage.getItem('sma-api-base') || 'https://sort-master-arena-admin.adarshaijaz.workers.dev';
  let apiBase = '';
  let session = '';
  const status = (el, message, kind = '') => { el.textContent = message; el.className = `admin-status ${kind}`; };
  const endpoint = path => `${apiBase.replace(/\/$/, '')}${path}`;
  async function request(path, options = {}) {
    const response = await fetch(endpoint(path), { ...options, headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: `Bearer ${session}` } : {}), ...(options.headers || {}) } });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
    return body;
  }
  function render(data) {
    const site = data.site || {}, ads = data.ads || {};
    $('brand').value = site.brand || 'Sort Master Arena'; $('contact-email').value = site.contactEmail || ''; $('download-url').value = site.downloadUrl || '';
    $('ads-enabled').checked = ads.adsEnabled === true; $('interstitials-enabled').checked = ads.interstitialsEnabled === true; $('rewarded-enabled').checked = ads.rewardedEnabled === true;
    $('cooldown').value = Math.max(180, Number(ads.interstitialCooldownSeconds) || 180); $('session-limit').value = Math.min(5, Math.max(1, Number(ads.maxInterstitialsPerSession) || 3));
    const games = Array.isArray(site.games) ? site.games : [];
    $('games-list').replaceChildren(...games.map((game, i) => {
      const row = document.createElement('div'); row.className = 'admin-game-row';
      const fields = [['name','Game name'],['tagline','Description'],['status','Status']];
      for (const [key,label] of fields) { const box = document.createElement('div'); box.className = 'field'; const id = `game-${i}-${key}`; const lab = document.createElement('label'); lab.htmlFor = id; lab.textContent = label; const input = key === 'status' ? document.createElement('select') : document.createElement('input'); input.id = id; input.dataset.game = String(i); input.dataset.key = key; if (key === 'status') for (const val of ['available','coming soon','unlisted']) { const opt = document.createElement('option'); opt.value = val; opt.textContent = val; input.append(opt); } input.value = game[key] || ''; if (key === 'name') input.maxLength = 80; if (key === 'tagline') input.maxLength = 180; box.append(lab,input); row.append(box); }
      return row;
    }));
  }
  $('login-button').addEventListener('click', async () => {
    const base = apiInput.value.trim().replace(/\/$/, '');
    if (!/^https:\/\//i.test(base)) return status($('login-status'), 'Enter the HTTPS URL of your deployed Worker.', 'error');
    if (!passwordInput.value) return status($('login-status'), 'Enter the Worker admin password.', 'error');
    apiBase = base; status($('login-status'), 'Signing in…');
    try { localStorage.setItem('sma-api-base', base); const login = await request('/api/login', { method: 'POST', body: JSON.stringify({ password: passwordInput.value }) }); session = login.session; passwordInput.value = ''; const data = await request('/api/admin'); render(data); loginPanel.classList.add('hidden'); dashboard.classList.remove('hidden'); }
    catch (error) { status($('login-status'), error.message, 'error'); }
  });
  $('save-button').addEventListener('click', async () => {
    const saveStatus = $('save-status'); status(saveStatus, 'Publishing…');
    try {
      const site = { brand: $('brand').value.trim(), contactEmail: $('contact-email').value.trim(), downloadUrl: $('download-url').value.trim(), games: [] };
      document.querySelectorAll('[data-game]').forEach(input => { const i = Number(input.dataset.game); site.games[i] ||= { id: `game-${i+1}` }; site.games[i][input.dataset.key] = input.value.trim(); });
      site.games.forEach(g => { if (!g.id) g.id = g.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); });
      const ads = { adsEnabled: $('ads-enabled').checked, interstitialsEnabled: $('interstitials-enabled').checked, interstitialCooldownSeconds: Number($('cooldown').value), maxInterstitialsPerSession: Number($('session-limit').value), minGameplaySecondsBeforeInterstitial: 180, rewardedEnabled: $('rewarded-enabled').checked };
      await request('/api/admin', { method: 'PUT', body: JSON.stringify({ site, ads }) }); status(saveStatus, 'Published successfully.', 'ok');
    } catch (error) { status(saveStatus, error.message, 'error'); }
  });
  $('logout-button').addEventListener('click', async () => { try { await request('/api/logout', { method: 'POST', body: '{}' }); } catch (_) {} session = ''; dashboard.classList.add('hidden'); loginPanel.classList.remove('hidden'); });
  passwordInput.addEventListener('keydown', e => { if (e.key === 'Enter') $('login-button').click(); });
})();
