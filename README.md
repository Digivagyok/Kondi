# Kondi

Kondi is a mobile-first gym tracker for recording weight and repetitions in kilograms. It runs offline after its first successful load and stores the exercise library, routines, workouts, and bodyweight records in the current browser.

## Local development

Run these commands from the repository root with Node.js 22.18+ or 24+ and npm.

```sh
npm install
npm run dev
npm run typecheck
npm test
```

Open the Local URL printed by Vite. To test the installable PWA and its offline cache, use the production build.

```sh
npm run build
npm run preview
```

Open the preview online once and wait for its service worker to finish installing. Then switch the browser offline and reload. The dev server does not register a service worker.

## Start logging

1. Open **Exercises** and create an exercise. Choose from the built-in muscle groups or add your own on the **Exercises** page. Muscle assignments are optional.
2. On **Home**, start a workout and add the exercise, or start from one of your routines.
3. Enter KG and reps. Use the keyboard’s Next key to move to reps. The app records the set when both fields are valid and prefills the next row’s weight from the last set.
4. To resume after closing the app, select **Continue workout** on Home. Select **Finish workout** to move the session to History.

Routine edits and exercise renames don’t rewrite previous workouts. Historical exercise names are snapshots, and exports include the stable exercise ID.

## Export and restore

Open **Data & settings** to download a workout CSV or a versioned JSON backup. CSV includes one row per logged set, including sets in an unfinished workout. Spreadsheet formula-like text is escaped on export. JSON includes archived records, bodyweight, and any unfinished workout. Restore validates the file before asking you to replace all local data.

Each browser and site origin has a separate database. Use a JSON backup to move between devices, browsers, or hosting addresses.

## Self-hosting

Run `npm run build` and serve the contents of `dist/` over HTTPS. Localhost also works for development. The build uses relative asset URLs and hash-based routing, so it can be served at the root or a subdirectory without route rewrites. Publish `dist/` as a GitHub Pages artifact, set `dist/` as the Cloudflare Pages output directory, or use `dist/` as the nginx document root.

## Source layout

- `src/main.tsx` mounts the app, and `src/app/` contains navigation and shared query hooks.
- `src/features/` contains feature screens, and `src/components/` provides shared UI.
- `src/domain/` defines models and repository interfaces.
- `src/services/` contains validation and data portability. `src/database/` implements the repositories and database schema using Dexie.
- `public/` contains install icons. `vite.config.ts` defines the manifest and app-shell cache.
- `tests/` covers input parsing, backup validation, and historical CSV exports.

Kondi is available under the MIT license. See [LICENSE](LICENSE).
