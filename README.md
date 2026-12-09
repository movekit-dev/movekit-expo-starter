# MoveKit Expo Starter

React Native and Expo SDK 53 starter app (TypeScript strict + `expo-video` + `movekit@^0.2.0`) for browsing and playing MoveKit 3D exercise animations. Starts with zero API key against live watermarked evaluation previews, then upgrades to self-hosted paid clips or MoveKit Hosted streaming with a single `mode` change.

<p align="center">
  <a href="https://movekit.com/library?utm_source=github&utm_medium=readme&utm_campaign=movekit-expo-starter">
    <img src="https://raw.githubusercontent.com/movekit-dev/movekit/main/assets/movekit-preview.gif?v=2" alt="MoveKit 3D exercise animations: Barbell Bench Press, Dumbbell Goblet Squat, Cable Row, and Kettlebell Swing" width="100%" />
  </a>
</p>

<p align="center">
  <em>Watermarked previews on <code>previews.movekit.com</code> are for development, staging, and evaluation only. Clean high-resolution H.264 MP4 clips and exact first-frame posters ship via a one-time MoveKit pack or optional MoveKit Hosted streaming.</em>
</p>

[MoveKit Docs](https://movekit.com/docs?utm_source=github&utm_medium=readme&utm_campaign=movekit-expo-starter) | [Exercise Database (GitHub)](https://github.com/movekit-dev/exercise-database) | [Hugging Face](https://huggingface.co/datasets/movekit/exercise-database) | [Kaggle](https://www.kaggle.com/datasets/movekit/exercise-database) | [SDK & CLI (`movekit`)](https://github.com/movekit-dev/movekit) | [Flutter Starter](https://github.com/movekit-dev/movekit-flutter-starter)

---

## Quickstart (3 steps, no API key)

```bash
git clone https://github.com/movekit-dev/movekit-expo-starter.git
cd movekit-expo-starter && npm install
npx expo start
```

Scan the QR code in Expo Go or press `i` (iOS Simulator) / `a` (Android Emulator) / `w` (web). The app fetches all <!-- movekit:count -->697<!-- /movekit:count --> exercises from `movekit-dev/exercise-database` on jsDelivr CDN and plays muted, looping previews immediately.

## What's included

- **Modern `expo-video` playback (`src/components/ExerciseVideoCard.tsx`):** Muted, looping `VideoView` with `audioMixingMode = "mixWithOthers"` so workout music keeps playing, reduced-motion support, and exact first-frame poster overlays to avoid black frames.
- **Decoder-safe `FlatList` (`App.tsx`):** Tracks visible cards with `onViewableItemsChanged` and mounts an active video player only for the focused card, keeping scrolling smooth across <!-- movekit:count -->697<!-- /movekit:count --> exercises.
- **Instant search and muscle filters:** Matches canonical exercise names, gym aliases (like `"Bench Press"`, `"BB Bench Press"`, `"RDL"`), and slugs, paired with scrollable chips for all <!-- movekit:muscles -->16<!-- /movekit:muscles --> primary muscle groups.
- **Unified media resolver (`src/lib/media.ts`):** Wraps `createExerciseMediaResolver` from `movekit@0.2.0` across `"preview"`, `"local"`, and `"hosted"` modes with the built-in production guard against leaking watermarked previews.

## One-line production upgrade (`preview` -> `local` or `hosted`)

Every MoveKit surface shares the exact same `id` and `slug` join keys. Keep your player code unchanged and switch delivery mode in [`src/lib/media.ts`](./src/lib/media.ts):

### Option A: Self-hosted (`mode: "local"`, default for paid packs)

Every MoveKit pack (Starter US$199 to Complete US$399, localized by country) or single exercise (US$4.99) is a one-time purchase that includes API access for self-hosting with no monthly fee.

```bash
# Without MOVEKIT_API_KEY: pulls the 12 free unwatermarked sample clips into assets/movekit/
# With MOVEKIT_API_KEY in .env.local: pulls every exercise your account owns
npm run import:sample

# Optional: generate static Metro require() entries for fully offline bundled playback
npm run assets:manifest
```

Then flip `ACTIVE_MEDIA_MODE` in `src/lib/media.ts` from `"preview"` to `"local"` (or pass `localBaseUrl: "https://cdn.example.com/movekit"` when serving files from your own S3, R2, or CDN, or load a Paid Pack ZIP `metadata.json`).

### Option B: MoveKit Hosted (`mode: "hosted"`, optional monthly add-on)

Building an AI workout coach or an open-ended exercise picker where bundling hundreds of videos does not fit? Optional MoveKit Hosted streaming starts at US$29/month (25 GB), US$99/month (100 GB), or US$299/month (500 GB) in US list prices, localized by country, and requires a pack or single exercise purchase.

```bash
# Requires MOVEKIT_API_KEY and an active MoveKit Hosted add-on
npm run sync:hosted
```

Then flip `ACTIVE_MEDIA_MODE` in `src/lib/media.ts` to `"hosted"` and pass `assets/movekit/catalog.json` to `createExpoMediaResolver`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Start Expo dev server |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run import:sample` | Run `npx movekit import --dir assets/movekit` (12 free sample clips keyless, or all owned clips with `MOVEKIT_API_KEY`) |
| `npm run sync:hosted` | Run `npx movekit sync-hosted --dir assets/movekit` for MoveKit Hosted streaming URLs |
| `npm run assets:manifest` | Generate static Metro `require()` entries in `src/generated/local-assets.ts` from `assets/movekit/catalog.json` |

## Related links

- [MoveKit Developer Docs](https://movekit.com/docs?utm_source=github&utm_medium=readme&utm_campaign=movekit-expo-starter)
- [MoveKit Exercise Database on GitHub](https://github.com/movekit-dev/exercise-database)
- [MoveKit Exercise Database on Hugging Face](https://huggingface.co/datasets/movekit/exercise-database)
- [MoveKit Exercise Database on Kaggle](https://www.kaggle.com/datasets/movekit/exercise-database)
- [MoveKit TypeScript SDK & CLI (`movekit`)](https://github.com/movekit-dev/movekit)
- [MoveKit Coding Agent Skills & MCP](https://github.com/movekit-dev/agent-skills)
- [MoveKit Flutter Starter](https://github.com/movekit-dev/movekit-flutter-starter)
- [Packs & Licensing](https://movekit.com/packs?utm_source=github&utm_medium=readme&utm_campaign=movekit-expo-starter)

## License

- **Starter app code:** [MIT License](./LICENSE).
- **Exercise metadata (`movekit-dev/exercise-database`):** CC BY 4.0 (`MoveKit, https://movekit.com`).
- **MoveKit 3D videos, posters, watermarked previews, and coaching cues:** Excluded from MIT and CC BY 4.0. See [NOTICE](./NOTICE) and the [MoveKit License Agreement](https://movekit.com/license).
