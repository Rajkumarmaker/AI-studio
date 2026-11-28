# 8 Ball Pool Pro

A mobile-first pool game beta built for web and Android packaging.

## Current features
- Practice mode and local pass-and-play.
- Aim control, adjustable shot power, ball collision and pocket simulation.
- Private room creation and join-by-code using Socket.IO.
- Guest player name and local device stats.
- Installable PWA manifest, app icon, and offline caching for local practice assets.
- Render-hosted Node/Socket.IO service.

## Run locally
```bash
npm install
npm start
``
Open `http://localhost:3000`.

## Deploy
The static web client is published on Render from the `8-ball-pool-pro` branch. The realtime API is a separate Render Node web service. The online client currently connects to:
`https://eight-ball-pool-pro-api.onrender.com`.

## Android APK
GitHub Actions workflow: `.github/workflows/android-apk.yml`.
Open the repository Actions tab and download the `8-ball-pool-pro-debug-apk` artifact after a successful run. The APK produced by this workflow is a debug build for testing, not a Play Store release build.

## Important beta limitations
- Guest profiles and their statistics are stored only in the browser/device; there is no cloud account, password reset, or cross-device profile sync yet.
- Online rooms are in-memory and can be lost when the server restarts. This is a private-room prototype, not production matchmaking.
- The table and ball simulation is a 2D canvas game with shaded graphics, not a full 3D physics engine.
- AdMob is not activated. It requires the publisher's AdMob app ID and Android banner/interstitial ad unit IDs. Never commit those values to public source control; add them as protected build secrets/configuration.
- Android APK builds include a Google demo banner through the Capacitor AdMob plugin. The demo IDs are for testing only and do not generate revenue. Replace the values in `admob-config.json` with the publisher's own AdMob app ID and banner unit ID, and set `isTesting` to `false` only after the app is correctly registered and ready for release. Configure consent messages in AdMob before requesting real ads.\n- The debug APK workflow must pass and its artifact must be checked before calling the Android build complete.
