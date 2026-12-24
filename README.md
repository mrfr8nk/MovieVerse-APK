# MovieVerse

Liquid-glass movie app. React 19 + Vite + Tailwind v4 + TanStack Router/Query, packaged for Android with Capacitor 7.

## Get the APK (GitHub Actions)
1. Create a repo, push this folder to `main`.
2. Open **Actions → Build Android APK** (it also runs on every push). When it finishes, download the **MovieVerse-apk** artifact: `MovieVerse-release.apk` (signed) and `MovieVerse-debug.apk`.
3. Optional: push a tag like `v1.0.0` to also publish the APKs as a GitHub Release.
4. Optional, for a stable signing key (needed to update over an older install): add secrets `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Without them CI signs with a throwaway key, so updates need an uninstall first.

## Run locally
```bash
npm install
npm run dev            # web preview
npm run check          # type-check + production build
npx cap sync android   # copy web build into the Android project
cd android && ./gradlew assembleDebug
```

## Notes
- Data: MovieBox API (catalogue, details) + Hostify API (streams/downloads). The Hostify key is hardcoded in `src/lib/hostify.ts` (visible to anyone who unpacks the APK); users can override it in More → Streaming source.
- Theme, accent colour, haptics and autoplay live in More. Saved titles and watch progress are stored on-device.
