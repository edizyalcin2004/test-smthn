# Doybi phone app

One Doybi, not two. Every screen comes from `web/app/` in **pryce-backend** and is
shown here live, so a design change there is on every phone at once, without a
store update. This repo holds only what a web page cannot do:

| What | Where |
|---|---|
| Opens Trendyol, Yemeksepeti, Migros… in their own apps | `src/links.js` `where()` |
| Vibration, copying a code, "the first screen is ready" | `src/links.js` `message()`, `App.js` `hear()` |
| Notch and home bar sizes given to the page | `hello()`, `edges()` |
| Android back button and keyboard, no-internet screen, fresh prices after 45 min away | `App.js` |

The page side of the bridge is `PHONE` in `web/app/app.js`. Message names must match
on both sides; each repo has a test for its half.

- **Change a screen:** pryce-backend, never here.
- **Change this repo:** only for the list above, icons, or store settings. Needs a new build.
- Checks: `npm test`, `npx expo-doctor`, `npx expo export`.
- Local Android file: `npx expo prebuild -p android`, then `./gradlew assembleRelease` in `android/`.
- Store steps: `docs/PLAY_LAUNCH.md`, `docs/APP_STORE_LAUNCH.md`. No store release before the founder says go.
- The old native screens (to 2026-11-08) are in git history before the "One Doybi" commit.
