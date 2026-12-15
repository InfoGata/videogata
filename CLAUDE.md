# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Lint the codebase
npm run lint

# Run tests
npm test

# Build for production
npm run build

# Preview production build
npm run preview


```

Ports are unique per app in `~/projects/webapps` and `strictPort` is on, so a
collision fails instead of drifting: dev 3006, preview 4006, electron renderer 5006.

Plugins take a different path depending on whether the InfoGata extension is
present: with it they fetch directly, without it they go through whatever proxy
the plugin falls back to. Load any page with `?noextension` to take the second
path in a browser that has the extension installed -- `hasExtension` comes from
`@infogata/extension-components` and reports the extension as absent for that
tab until `?noextension=0`. Removing the origin from the extension's own list is
the only other way, and it affects every app.

### Platform-specific builds

```bash
# Run Electron development
npm run electron:dev

# Build Electron app
npm run electron:build

# Preview Electron app
npm run electron:start

# Build and run for Android
npm run android

# Build and run on an iOS simulator/device (macOS only)
npm run ios
```

iOS needs Xcode, so it is built on the Mac mini (`ssh mac`, i.e.
`elijahs-mac-mini.local`; its node comes from nvm, so use a login shell:
`zsh -lc`). Its checkout is `~/projects/webapps/videogata`. The project uses
Swift Package Manager, not CocoaPods: `cap sync` writes
`ios/App/CapApp-SPM/Package.swift`, and wraps each Cordova plugin in a package
of its own, which SwiftPM refuses for a plugin with no header -- that is why
`cordova-plugin-cookies` was dropped. The iOS WebView's origin is
`capacitor://localhost`, which `vercel.json`'s `frame-ancestors` has to allow or
every plugin frame is refused. `index.html` sets `viewport-fit=cover`, so fixed
bars pad by `env(safe-area-inset-*)`.

## Architecture

VideoGata is a plugin-based web application that plays videos from different platforms. Each plugin runs in a sandboxed iframe using [plugin-frame](https://github.com/elijahgreen/plugin-frame), with each plugin operating on its own subdomain.

### Key Components:

1. **Plugin System**: 
   - Uses `plugin-frame` to load and execute plugins in sandboxed iframes
   - `PluginsContext.tsx` defines the plugin interface
   - `PluginsProvider.tsx` implements the plugin lifecycle (loading, communication, updates)
   - Plugins are stored in IndexedDB using Dexie.js

   **Dev Plugin Auto-Reload**:
   - Plugins installed from `localhost` URLs are auto-polled every 3 seconds for changes
   - To develop a plugin locally: serve its folder (`npx serve . -p 8080 --cors`), install via URL (`http://localhost:8080/manifest.json`), then run the plugin build in watch mode
   - Changes are detected by comparing script content and auto-applied (logged to console as `[dev] Auto-updating plugin: ...`)

2. **Data Flow**:
   - Redux is used for state management (see `src/store`)
   - Plugins communicate through a bridge defined in `ApplicationPluginInterface`
   - Video/playlist data is normalized with IDs and stored in Redux and IndexedDB
   - Playlists and favorites live in an automerge document (see Cloud Sync),
     not Dexie. The old Dexie tables are only read once, to import into it.

3. **UI Components**:
   - Built with React and Tailwind CSS using shadcn/ui components
   - Uses react-i18next for internationalization
   - Responsive design with mobile sidebar and desktop navigation

4. **Offline Support**:
   - Service worker (`sw.ts`) handles caching and HLS (.m3u8/.ts) proxying
   - `useUpdateServiceWorker` hook registers it and manages updates, on the
     web and Electron only. In the native app it is a no-op, and
     `src/lib/service-worker.ts` unregisters any worker an older install left
     (plus its `workbox-*` caches): it would keep serving the old bundle after
     an OTA update. `injectRegister: false` in `vite.config.ts` makes explicit
     that the plugin injects no registration script of its own.

5. **Multi-platform**:
   - Web (primary platform)
   - Desktop via Electron
   - Mobile via Capacitor (Android, iOS)

### Cloud Sync

Playlists and favorites are one automerge document (`src/sync/`), stored in
IndexedDB (`videogata-library`) by automerge-repo and shared between tabs over
BroadcastChannel. It is the only copy on the device: components read it with
the hooks in `src/sync/useLibrary.ts` and write with the functions in
`src/sync/library.ts`, which edit in place (`library-ops.ts`) so concurrent
edits on two devices merge instead of overwriting each other.

- **Shared genesis**: every device starts the document from the fixed bytes in
  `library-doc.ts` (`GENESIS_BASE64`), never `repo.create()`. Documents without
  a common first change can't be merged -- each would have its own `playlists`
  map. Never regenerate it.
- **Syncing** goes through a plugin implementing `onSyncUpload` /
  `onSyncDownload` (Dropbox, Google Drive), chosen in Settings → Cloud Sync.
  `CloudSyncManager` downloads the cloud copy, merges it with
  `repo.import(bytes, { docId })`, and uploads only if the cloud copy was
  missing something. With auto sync on it syncs on startup, ~5s after a local
  change, on the interval, when the page is hidden or shown, and when back
  online; one tab at a time via a Web Lock. The same file is in AudioGata and
  SocialGata; keep them in step.
- **Login** is started from the app (`usePluginLogin`): it opens a blank popup,
  the plugin's `onLogin` returns the OAuth url, and the callback url comes back
  from `public/login_popup.html` (opener message or the `videogata-oauth`
  BroadcastChannel) or, on Android and iOS, as a `com.videogata.app://` deep
  link (intent filter in `AndroidManifest.xml`, `CFBundleURLTypes` in
  `Info.plist`) that `PluginsContext` hands to `resolvePendingLogin`.
- The automerge wasm is ~3.6MB, so the precache limit in `vite.config.ts` must
  stay above it or the app won't open offline.

### Bundle

`autoCodeSplitting` on the tanstackRouter plugin gives each route its own
chunk. The plugin must be listed **before** `react()` in `vite.config.ts` -- it
rewrites route files and has to see them before JSX is transformed. The build
fails with an explicit plugin-order error if that is swapped.

This moves route code off the critical path; it does not reduce what is
eventually downloaded, since the service worker precaches every chunk.

### OTA Updates (native app)

`@capawesome/capacitor-live-update`, self-hosted: no `appId` and
`autoUpdateStrategy: "none"`, so nothing goes to Capawesome Cloud. `npm run
ota:publish` (`scripts/ota-publish.ts`) builds, zips `dist`, and attaches the
zip plus `ota.json` to GitHub release `v<version>`. `src/lib/ota-update.ts`
reads `releases/latest/download/ota.json`.
- **Opt-in** (`otaUpdates` in the persisted store, off by default): F-Droid
  requires it for updates that bypass its checks. While it is off the app never
  contacts GitHub for an update, and goes back to the binary's own bundle at
  the next start. So an OTA is not a way to reach every user; a fix for
  everyone needs a new binary.
- The Android build has to stay free of Google Play Services, Play Core and the
  google-services Gradle plugin, which F-Droid rejects. Check the dependencies
  of any native plugin before adding or upgrading it. (Capgo's updater was
  replaced for this reason.)
- A bundle is only installed on a binary with the same **native fingerprint**
  (`native-fingerprint.ts`): a hash of the Java/Swift, the gradle files,
  `capacitor.config.ts`, `ota-public-key.pem` and installed native plugin
  versions. The binary gets it through LiveUpdate's `defaultChannel`
  (`native-<hash>`, read with `getChannel()`), the bundle through
  `__NATIVE_FINGERPRINT__`. Changing any hashed file means the next release
  needs a new binary. Don't add `cap sync`-generated files to the hash: sync
  writes them after it reads the config, so the binary would get a stale
  fingerprint. `capacitor.config.ts` is transpiled to CommonJS by the Capacitor
  CLI, so no `import.meta` in it or anything it imports; paths come from
  `process.cwd()`.
- `ready()` runs from `components/OtaUpdates.tsx` (inside `PersistGate` in
  `render-app.tsx`) after the first commit, whatever the setting says. A
  downloaded bundle that doesn't reach it within 10s is rolled back to the
  binary's own bundle and blocked (`autoBlockRolledBackBundles`), so it is
  never downloaded again. A downloaded bundle starts at the next app start;
  Capacitor itself goes back to the binary's bundle when the app's version
  changes.
- One OTA per version: the app only installs versions newer than the one it is
  running.
- **Signed**: `capacitor.config.ts` embeds `ota-public-key.pem` as the plugin's
  `publicKey`, and the plugin refuses any zip without a SHA256withRSA signature
  by the private key (`scripts/ota-crypto.ts`). The file has to be SPKI (`BEGIN
  PUBLIC KEY`), the only form the plugin parses. The private key is outside the
  repo (`scripts/ota-paths.ts`, `OTA_PRIVATE_KEY_PATH`). The signature doesn't
  cover the version label in `ota.json`, so a bundle's id is
  `<version>-<fingerprint>` and a running bundle whose id doesn't match its own
  `__APP_VERSION__` and the binary's fingerprint rejects itself and resets.

### Versioning

`package.json` is the single source of truth; bump it with `npm version`.
`build-info.ts` injects `__APP_VERSION__` and `__APP_COMMIT__` into both vite
configs, `src/lib/app-version.ts` is what the app reads, and
`android/app/build.gradle` derives `versionCode`/`versionName` from the same
file (`0.1.0` -> `100`); the iOS target's "Version from package.json" build
phase sets `CFBundleShortVersionString` and `CFBundleVersion` the same way.
Never hardcode a version anywhere else.

### Plugin API

Plugins implement the `PluginMethodInterface` and can:
- Search for videos, playlists, channels
- Parse URLs to get video/playlist information
- Provide custom video players
- Handle authentication with source platforms
- Access CORS proxies when needed

### Folder Structure

- `src/components`: React components
- `src/hooks`: Custom React hooks
- `src/providers`: Context providers
- `src/routes`: Router components (using TanStack Router)
- `src/store`: Redux store and reducers
- `src/layouts`: Layout components
- `src/locales`: Internationalization files