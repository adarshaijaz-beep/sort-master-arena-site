# Sort Master Arena site

Responsive static website and Cloudflare Workers admin API, based on the layout and file conventions of the public `naveedshahai/game-site` template. The source template repository was not changed.

## Website

The site is static and can be published from the `main` branch root with GitHub Pages. `site.json` contains public website values. `index.html`, `about.html`, `contact.html`, `privacy.html`, and `admin.html` are the pages. There are no required build tools or runtime libraries. The site uses local CSS and SVG artwork.

The live project Pages URL is `https://adarshaijaz-beep.github.io/sort-master-arena-site/`.

## Admin API setup

The dashboard does not contain an admin password or API token. It submits a password to the HTTPS Worker and keeps the signed, expiring session token in memory for that browser tab. The Worker stores editable values in KV.

1. Install Wrangler and authenticate with a Cloudflare account that can deploy Workers and edit KV.
2. The deployed Worker uses the KV namespace configured in `worker/wrangler.toml`.
3. Set `SITE_ORIGIN` to the Pages origin (for a project Pages site, `https://adarshaijaz-beep.github.io`).
4. Set Worker secrets `ADMIN_PASSWORD` and `SESSION_SECRET` with long, unique values. Never put them in this repository.
5. Deploy from `worker/` with Wrangler. Enter the resulting HTTPS Worker URL on the dashboard sign-in form.
6. To publish website content from KV to the public site, put that same Worker origin in the public `apiBase` field in `site.json`. The `site.js` client then requests `/api/site`. The static fallback remains usable if the Worker is unavailable.

The Worker exposes public `GET /api/config` for game ad settings and `GET /api/site` for published site settings. `POST /api/login` accepts the admin password. Authenticated `GET` and `PUT /api/admin` read and publish configuration. CORS is restricted to `SITE_ORIGIN`; sessions expire after eight hours. Cloudflare's rate-limit binding limits login attempts to five per minute per IP and edge location. Cloudflare documents this binding as approximate, not a globally strict limit.

## Android integration

The private `adarshaijaz-beep/sort-master-arena-android` Capacitor project fetches `GET /api/config` over HTTPS. It clamps interstitial cooldown to at least 180 seconds and the session cap to at most three, keeps gameplay/game-switch suppression and the 180-second grace period in local code, and grants native rewarded items only after AdMob's reward callback. A failed or unavailable ad request does not block play. Debug builds use Google's test IDs; production IDs are enabled only for a production release build.

The active Android client applies remote switches as follows: remote settings can disable formats and control bounded frequencies, while local gameplay, game-switch, grace-period, cooldown, and verified-reward protections remain authoritative.

## App ads and launch values

`app-ads.txt` uses the publisher ID verified in the signed-in AdMob account: `google.com, pub-3826543283864026, DIRECT, f08c47fec0942fa0`. The current project Pages deployment serves this file at `/sort-master-arena-site/app-ads.txt`, not the domain root. Configure a custom domain or a root website that serves the file at `/app-ads.txt` before relying on AdMob's crawler verification. The Worker-backed site currently has five games; APK download URL and support email are intentionally empty until verified public values are provided. Privacy wording and Play Console data-safety answers need review against the shipped SDK list, audience, consent flow, and actual data practices before release.
