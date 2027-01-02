# Sort Master Arena site

Responsive static website and Cloudflare Workers admin API, based on the public `naveedshahai/game-site` template. The source template was not changed.

## Website

The static site is published from the `main` branch root on GitHub Pages. `site.json` contains public website values. Pages are `index.html`, `about.html`, `contact.html`, `privacy.html`, and `admin.html`.

Live site: https://adarshaijaz-beep.github.io/sort-master-arena-site/

## Admin API

The dashboard sends the password to the HTTPS Worker and keeps its signed, expiring session in browser memory. The Worker stores editable values in KV. Secrets are Cloudflare Worker secrets and are not stored here.

Worker: `https://sort-master-arena-admin.adarshaijaz.workers.dev`. Its root redirects to the Pages website. `/app-ads.txt` serves the verified AdMob seller record. Use the Worker root as the Play listing Developer Website URL so the ads crawler can check the domain root.

`GET /api/config` returns public ad settings; `GET /api/site` returns editable site content. `POST /api/login` authenticates. Authenticated `GET` and `PUT /api/admin` read and publish content and ad settings. CORS is restricted to the Pages origin and local app origins; sessions expire after eight hours. Cloudflare rate limiting is approximate per edge location and limits login attempts to five per minute per IP/location.

## Ad safety and Android

The Android Capacitor app fetches `GET /api/config` over HTTPS. It clamps interstitial cooldown to at least 180 seconds and the session cap to at most three. Gameplay and game-switch suppression, the 180-second grace period, and verified rewarded callbacks remain local protections. Ad failures do not block play. Debug APKs use Google's test IDs.

## Outstanding listing values

The Worker-backed site has five games. APK download URL and support email are blank until verified public values are available. Review privacy wording and Play Console data-safety answers against the shipped SDK list, audience, consent flow, and actual data practices.
