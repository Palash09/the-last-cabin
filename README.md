# The Last Cabin

An interactive alpine cabin at Christmas. Orbit the clearing, step inside by the fire, change the weather, or follow a scored camera tour. All views render locally in WebGL 2. The project includes original procedural geometry, materials and sound.

## Run and deploy

Use Node 22.12 or newer. Run `npm ci`, then `npm run dev` and open the printed local address. Drag to orbit, pinch or scroll to zoom, and use the arrow keys to change perspective. The compass-shaped orbit control starts automatic exploration. The reset control restores the original Christmas Eve scene. Sound starts muted.

Run `npm run build` to regenerate the static production application in `dist/`. Serve that directory over HTTP(S) on any static host. To review the build locally, run `npm run preview`. There is no backend, account setup, runtime CDN dependency or paid asset requirement.

## Explore

Weather contains 13 atmospheres and controls for precipitation, temperature, time, wind, fog, cloud cover, moon, stars, northern lights and simulation speed. The Christmas panel controls decorations, colors, tree density, lighting patterns, fireplace and music. Select a wrapped courtyard gift for its Christmas note. The camera menu offers 13 viewpoints. Use Cinematic tours for the eight experiences and two short film edits. Escape ends a tour or closes settings.

## Render a film

Start the app at port 4173 with `npm run dev -- --port 4173`. Set `CHROME_PATH` to a Chrome/Chromium executable if automatic discovery fails. Install FFmpeg with libx264 and AAC support, or set `FFMPEG_PATH` to the executable. Set `CABIN_URL` to use a different server for the film and gallery tools.

```sh
npm run film -- demo captures/christmas-landscape.mp4 landscape 30
npm run film -- demo captures/christmas-vertical.mp4 vertical 30
npm run film -- showcase captures/showcase.mp4 landscape 30
npm run film -- reel captures/reel.mp4 vertical 30
npm run film -- teaser captures/teaser.mp4 square 60
npm run film -- ceremony captures/ceremony.mp4 cinematic 30
```

Landscape exports 1920×1080, vertical 1080×1920, square 1080×1080, cinematic 3840×2160 and preview 1280×720. Choose 30 or 60 FPS. Append `--ui` for the controls throughout, `--clean` to omit the showcase settings demonstration, or `--silent` for video alone. The countdown and closing title are part of the film. Frames pass directly from Chromium into FFmpeg. The film soundtrack is synthesized offline at 44.1 kHz stereo with a wind bed, a bell melody and fire cues. Capture speed depends on the GPU and output size.

## Verify

With the dev server on port 4173, run `node scripts/check.mjs captures/checks` for browser interaction tests, `node scripts/verify.mjs captures/verification.json` for render comparisons and profiling, and `node scripts/gallery.mjs captures/gallery` for all preset stills and end-keyframe checks. Create the output parent before running verify standalone.

See [Architecture and simulation](docs/architecture.md), [Asset inventory](docs/assets.md) and [Testing and limitations](docs/testing.md).
