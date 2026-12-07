# Doybi Hub — Claude handoff

Consumer React Native app repository: edizyalcin2004/test-smthn.
Branch: codex/hub-drugstores. Base: main a763155.
Shared memory task: T-153. User requested build and phone preview; production merge is not approved by this request.

## Delivered

- Centre Hub tab, initial landing page; Turkish choices Restoranlar / Kozmetik & bakım.
- Approved ivory/navy/yellow/sage tokens and existing typography. Matching hand-drawn-style SVG burger and care icons on Hub; no product photo in these two navigation cards.
- Existing food discovery preserved as RestaurantsScreen in Hub stack. Cross-tab navigation still uses Compare.
- Real API image_url photos in restaurant cards, food menu, special menus and cosmetics. Failed/absent/incomplete source URLs use neutral “Fotoğraf yok”; no guessed host or invented product photo. Square padded contain-fit cosmetics thumbnails. Food item thumbnails on the left.
- Cosmetics catalog from GET /drugstore/compare, search, quantity controls, local persistent basket.
- Basket toggles split-store per-item minimum vs one-store complete-basket total; quantities included, integer-cent math. Explicit store-card opt-ins enable member prices, otherwise regular prices. Excludes out-of-stock, invalid, future and over-7-day-old offers. Missing products block complete totals; partial baskets never win. Fresh API read on entering basket; one-minute expiry reevaluation. Shipping and basket promotions excluded visibly.
- Source URLs open product pages; no auto checkout or combined retailer-cart handoff.
- Menu hierarchy puts menu/promotion groups first and drinks last; source order is stable within groups.

## Backend integration still needed

- /menu does not expose source category rank/item rank or platform-specific menu ordering. menuSections.js uses a documented category grouping, NOT an exact reproduction of every delivery platform. Supply authoritative ranks to replace this when available.
- Some old McDonald's image_url values are relative /Files/Product/... paths. Return canonical complete HTTPS URLs from backend; client deliberately does not guess.
- Restaurant logo_url often absent; cards use a real photo from that restaurant's menu. Missing photos stay neutral.
- Honor existing SHOW_IMAGES backend gate. Client also supports EXPO_PUBLIC_SHOW_IMAGES=0 and comma-separated EXPO_PUBLIC_DISABLED_IMAGE_HOSTS (build-time switches). Immediate production takedown still requires backend to suppress URLs and clients to refetch.
- No scraping, identity matching, source collection or production DB writes changed.
- React Native implementation only; existing separate backend /web/app.html was not replaced.

## Verification

27 Node tests pass (includes split/one-store totals, quantities, membership opt-in, stale/out-of-stock/missing-item exclusions, stable menu grouping and safe photo fallback).
Expo web and Android exports succeed. Physical iOS/Android installation not tested.
CUA web build checked at 390×844 and 320×740:
Hub centre/icons, both routes, real product/food photos, left food layout.
Two Activex products: regular split total 318 TRY; after Gratis membership opt-in complete Gratis basket 278 TRY, Watsons 319.80, Mion 459.90, Rossmann 460 (dated Dec7 live-read example, not a persistent price promise).
Initial direct localhost browser API access is CORS-blocked. Local preview proxy reads only public API endpoints, forwards compare-basket read calculation, and swallows preview telemetry/order feedback.

## Preview

Build:
EXPO_PUBLIC_API_BASE_URL=. ./node_modules/.bin/expo export --platform web --output-dir /tmp/doybi-hub-export
python3 scripts/hub_preview_server.py
cloudflared tunnel --url http://127.0.0.1:8877 --no-autoupdate

Public preview is a temporary quick tunnel, not a production deployment. Requires host Mac/process to remain running.
Native production builds omit EXPO_PUBLIC_API_BASE_URL and use the existing Railway API.
