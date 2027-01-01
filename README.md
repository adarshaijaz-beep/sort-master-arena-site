# Sort Master Arena site

Responsive static website and an optional Cloudflare Workers admin API, based on the layout and file conventions of the public `naveedshahai/game-site` template. The source template repository was not changed.

## Website

The site is static and can be published from the `main` branch root with GitHub Pages. `site.json` contains public website values. `index.html`, `about.html`, `contact.html`, `privacy.html`, and `admin.html` are the pages. There are no required build tools or runtime libraries. The site uses local CSS and SVG artwork.

The project Pages URL, after the repository exists and Pages is enabled, is expected to be `https://adarshaijaz-beep.github.io/sort-master-arena-site/`.

## Admin API setup

The dashboard does not contain an admin password or API token. It submits a password to the HTTPS Worker and keeps the signed, expiring session token in memory for that browser tab. The Worker stores editable values in KV.

1. Install Wrangler and authenticate with a Cloudflare account that can create Workers and KV.
2. Create a KV namespace and put its ID in `worker/wrangler.toml` in place of the placeholder.
3. Set `SITE_ORIGIN` to the Pages origin (for a project Pages site, `https://adarshaijaz-beep.github.io`).
4. Set Worker secrets `ADMIN_PASSWORD` and `SESSION_SECRET` with long, unique values. Never put them in this repository.
5. Deploy from `worker/` with Wrangler. Enter the resulting HTTPS Worker URL on the dashboard sign-in form.
6. To publish website content from KV to the public site, put that same Worker origin in the public `apiBase` field in `site.json`. The `site.js` client then requests `/api/site`. The static fallback remains usable if the Worker is unavailable.

The Worker exposes public `GET /api/config` for game ad settings and `GET /api/site` for published site settings. `POST /api/login` accepts the admin password. Authenticated `GET` and `PUT /api/admin` read and publish configuration. CORS is restricted to `SITE_ORIGIN`; sessions expire after eight hours. Use Cloudflare rate limiting or equivalent edge protection for `/api/login` before public launch.

## Android integration

An Android project is available in the private `adarshaijaz-beep/3` repository. Its `app.json` currently has an empty `configUrl`, so it is not connected to this website. The builder's `bridge.js` fetches a remote JSON only when `configUrl` is set, merges every remote key without validation, and has defaults of ads enabled, a 90-second interstitial gap, and an interstitial level threshold. Its rewarded flow can also set `earned` from the SDK promise resolving instead of requiring only the reward callback. Those behaviors do not meet the requested safeguards. The website does not edit that repository or claim the app integration is complete.

To integrate safely, update the Android bridge and app configuration in a reviewed Android project change. The client should explicitly fetch `GET /api/config` over HTTPS, use safe defaults with ads disabled when the request fails, and apply only the following allow-listed values:

- `adsEnabled`, `interstitialsEnabled`, and `rewardedEnabled` can only further restrict local behavior.
- `interstitialCooldownSeconds` is clamped to at least 180 seconds; `maxInterstitialsPerSession` is capped at 5.
- Start the 180-second ad-free timer from actual gameplay start. Never show interstitials during gameplay or on game switching.
- Show rewarded ads only after a clear user action. Grant the reward only from the SDK's verified server-side/on-device reward callback.
- A failed, timed-out, or malformed config/ad request must leave gameplay available.

Remote flags must never replace local protections. Do not map remote switches onto an unconditional `showInterstitial()` call; the client needs local gameplay state, a monotonic 180-second grace timer, cooldown/session counters, and a game-switch suppression check. Reward only from the verified SDK reward callback. Use SDK-supported test ads during development; do not add publisher or unit IDs from examples into production.

## App ads and launch values

`app-ads.txt` uses the publisher ID verified in the signed-in AdMob account and the existing Android repository's `admob.json`: `google.com, pub-3826543283864026, DIRECT, f08c47fec0942fa0`. The Android project still has `testAds: true`; its APK URL and support email were not present in the project at build time. Privacy wording should be reviewed against the final Android SDK list, audience, consent flow, and actual data practices before release.
