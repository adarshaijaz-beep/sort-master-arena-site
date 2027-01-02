const DEFAULT_SITE = { brand: 'Sort Master Arena', contactEmail: '', downloadUrl: '', games: [] };
const DEFAULT_ADS = { schemaVersion: 1, adsEnabled: false, interstitialsEnabled: false, interstitialCooldownSeconds: 180, maxInterstitialsPerSession: 3, minGameplaySecondsBeforeInterstitial: 180, rewardedEnabled: false, rewardedRequiresUserAction: true, noAdsOnGameSwitch: true, noForcedGameplayAds: true, requireVerifiedRewardCallback: true };
const APP_ADS_LINE = 'google.com, pub-3826543283864026, DIRECT, f08c47fec0942fa0';
const text = (body, status = 200, headers = {}) => {
  const merged = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  for (const [key, value] of new Headers(headers)) merged.set(key, value);
  return new Response(body, { status, headers: merged });
};
const json = (value, status = 200, headers = {}) => text(JSON.stringify(value), status, headers);
function cors(request, env) {
  const origin = request.headers.get('Origin');
  const allowedOrigins = new Set([
    env.SITE_ORIGIN,
    `${env.SITE_ORIGIN}/`,
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
  ]);
  const allowed = origin && allowedOrigins.has(origin);
  const headers = new Headers({ 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,Authorization' });
  if (allowed) headers.set('Access-Control-Allow-Origin', origin);
  return { allowed, headers };
}
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function hmac(secret, message) { const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']); return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))); }
async function sessionToken(env) { const expires = Math.floor(Date.now()/1000) + 60*60*8; const payload = `${expires}`; return `${payload}.${b64(await hmac(env.SESSION_SECRET, payload))}`; }
async function validSession(request, env) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const [expires, signature] = token.split('.'); if (!/^\d+$/.test(expires) || Number(expires) < Date.now()/1000 || Number(expires) > Date.now()/1000 + 8*60*60 + 30) return false;
  const expected = b64(await hmac(env.SESSION_SECRET, expires)); return signature === expected;
}
function validSite(site) {
  if (!site || typeof site !== 'object' || typeof site.brand !== 'string' || site.brand.length > 80 || typeof site.contactEmail !== 'string' || site.contactEmail.length > 254 || typeof site.downloadUrl !== 'string' || site.downloadUrl.length > 2048 || !Array.isArray(site.games) || site.games.length > 30) return false;
  if (site.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.contactEmail)) return false;
  if (site.downloadUrl && !/^https:\/\//i.test(site.downloadUrl)) return false;
  return site.games.every(g => g && typeof g.name === 'string' && g.name.length <= 80 && typeof g.tagline === 'string' && g.tagline.length <= 180 && ['available','coming soon','unlisted'].includes(g.status));
}
function safeAds(input) {
  if (!input || typeof input !== 'object') return null;
  const cooldown = Number(input.interstitialCooldownSeconds), limit = Number(input.maxInterstitialsPerSession);
  if (!Number.isInteger(cooldown) || cooldown < 180 || cooldown > 3600 || !Number.isInteger(limit) || limit < 1 || limit > 5) return null;
  return { schemaVersion: 1, adsEnabled: input.adsEnabled === true, interstitialsEnabled: input.interstitialsEnabled === true, interstitialCooldownSeconds: cooldown, maxInterstitialsPerSession: limit, minGameplaySecondsBeforeInterstitial: 180, rewardedEnabled: input.rewardedEnabled === true, rewardedRequiresUserAction: true, noAdsOnGameSwitch: true, noForcedGameplayAds: true, requireVerifiedRewardCallback: true };
}
export default { async fetch(request, env) {
  const { allowed, headers } = cors(request, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!env.SMA_CONFIG || !env.ADMIN_PASSWORD || !env.SESSION_SECRET || !env.SITE_ORIGIN) return json({ error: 'Backend is not configured.' }, 503, headers);
  if (request.headers.get('Origin') && !allowed) return json({ error: 'Origin not allowed.' }, 403);
  const url = new URL(request.url);
  if (url.pathname === '/' && request.method === 'GET') {
    return Response.redirect('https://adarshaijaz-beep.github.io/sort-master-arena-site/', 302);
  }
  if (url.pathname === '/app-ads.txt' && request.method === 'GET') {
    return new Response(`${APP_ADS_LINE}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  }
  if (url.pathname === '/api/config' && request.method === 'GET') {
    const ads = await env.SMA_CONFIG.get('ads', 'json') || DEFAULT_ADS;
    return json({ ...DEFAULT_ADS, ...ads, minGameplaySecondsBeforeInterstitial: 180, rewardedRequiresUserAction: true, noAdsOnGameSwitch: true, noForcedGameplayAds: true, requireVerifiedRewardCallback: true }, 200, headers);
  }
  if (url.pathname === '/api/site' && request.method === 'GET') {
    const site = await env.SMA_CONFIG.get('site', 'json') || DEFAULT_SITE;
    return json(site, 200, headers);
  }
  if (url.pathname === '/api/login' && request.method === 'POST') {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const rate = await env.LOGIN_RATE_LIMITER?.limit({ key: `login:${ip}` });
    if (rate && !rate.success) return json({ error: 'Too many sign-in attempts. Try again in a minute.' }, 429, headers);
    const data = await request.json().catch(() => ({}));
    if (typeof data.password !== 'string' || data.password.length > 512 || data.password !== env.ADMIN_PASSWORD) return json({ error: 'Invalid password.' }, 401, headers);
    return json({ ok: true, session: await sessionToken(env) }, 200, headers);
  }
  if (url.pathname === '/api/logout' && request.method === 'POST') return json({ ok: true }, 200, headers);
  if ((url.pathname === '/api/admin' && request.method === 'GET') || (url.pathname === '/api/admin' && request.method === 'PUT')) {
    if (!await validSession(request, env)) return json({ error: 'Sign in required.' }, 401, headers);
    if (request.method === 'GET') return json({ site: await env.SMA_CONFIG.get('site', 'json') || DEFAULT_SITE, ads: { ...DEFAULT_ADS, ...(await env.SMA_CONFIG.get('ads', 'json') || {}) } }, 200, headers);
    const data = await request.json().catch(() => null); const ads = safeAds(data?.ads);
    if (!validSite(data?.site) || !ads) return json({ error: 'Invalid site or ad settings. Check URLs, email, game fields, cooldown (180–3600), and session limit (1–5).' }, 400, headers);
    await env.SMA_CONFIG.put('site', JSON.stringify(data.site)); await env.SMA_CONFIG.put('ads', JSON.stringify(ads)); return json({ ok: true }, 200, headers);
  }
  return json({ error: 'Not found.' }, 404, headers);
} };
