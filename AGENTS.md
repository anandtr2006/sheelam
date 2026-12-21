This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## This project

- Android only. Native settings live in `app.config.ts` (there is no `app.json`).
- Habit logic in `src/lib/habits.ts`, `dates.ts`, `reminderPlan.ts` and `semver.ts` is pure and imports with `.ts` extensions so `node --test` can run it directly. Keep React and Expo imports out of those files.
- `npm test` and `npm run typecheck` must pass before committing.
- Releases: bump `version` in package.json. When main gets a version with no `vX.Y.Z` tag yet, `.github/workflows/release.yml` builds the signed APK, creates the tag and publishes the GitHub Release that the in-app updater installs. Every change meant to reach the phone must bump the version.
- Design preview: `npm run preview:web`, serve `dist-preview/` with an SPA fallback and open `/?demo` (add `&light` for the light theme). `?demo` loads sample habits from `src/lib/demo.ts`; it only works in the browser.
- Look and feel: colours, fonts and shadows live in `src/lib/theme.ts`; shared pieces (Txt, Card, Button, Chip, Row, StatTile…) in `src/components/ui.tsx`. Use them instead of raw Text/View styling.
