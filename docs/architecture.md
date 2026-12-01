# Architecture and simulation

## Scene lifecycle

Vite bundles ES modules and Three.js. The app constructs each world region once. An animation loop advances the simulation independently in 1/30-second steps and passes a shared state snapshot and scene time to each renderer. Long pauses are clamped to prevent large catch-up jumps. DOM settings update on interaction. GPU materials and shader uniforms update without rebuilding the world. Accumulation persists across presets during a session. Reset restores the initial Christmas Eve settings.

| Module | Responsibility |
| --- | --- |
| state.js | Default state, theme and palette definitions, 13 seasonal/weather presets, heat and snow balance |
| landscape.js | Seeded terrain, mountain ridges, tree variants with distance detail levels and spatial batches, lake, path, fence, lanterns and deer |
| cabin.js | Timber shell with window apertures, porch and furniture, textured furnishings, chimney smoke, hearth, lamps, gifts and indoor tree |
| tree.js | Outdoor bough geometry, packed needles, accumulated snow, instanced baubles, garlands, emissive bulbs, topper, courtyard props |
| weather.js | Atmospheric sky dome, directional light, hemisphere fill, shadows, fog, GPU precipitation |
| director.js | Named perspectives and film keyframes, photographic camera cuts, environment cues and lighting ceremony |
| main.js | Rendering, simulation stepping, responsive resolution, orbit control, picking, transitions and offline capture API |
| ui.js / style.css | Accessible native settings and collapsible controls, camera navigation, mobile layout and presentation mode |
| audio.js | User-activated Web Audio wind, filtered fire ambience and optional original bell melody |
| scripts/ | Browser tests, still capture, deterministic frame export and offline stereo score |

## Materials and weather

The sky shader maps direction to a height-dependent horizon, with layered noise for cloud streaks, angular star coordinates, a moon disk and a green aurora curtain. Solar elevation drives the sky blend, ambient fill and directional light. Storm fog uses exponential distance attenuation. Snow particles occupy a camera-centered wrapping volume. Seeded particle coordinates supply depth, phase and velocity. Wind shifts trajectories. Temperatures above freezing elongate and accelerate the precipitation. The cabin volume masks indoor precipitation.

Cold precipitation raises cover at a rate proportional to intensity. Positive temperatures reduce cover. The simulation speed control accelerates these changes. Terrain, boughs, roofs and ice use cover or temperature to change appearance. The lake uses simulated reflection marks and fracture opacity. It does not calculate physical ice thickness. Cabin heat relaxes toward a target based on outdoor temperature and fire output. The models are artistic approximations.

## Christmas systems

A shared seasonal switch controls festive geometry. Ordinary cabin heating and working lanterns remain independently controllable. The preset, light palette, ornament palette, density, topper, ribbon and brightness feed the live objects. The tree's boughs and their attachments share a moving parent. Small emissive bulbs, additive halos and local light pools approximate the combined light of the strings. The ceremony stages illumination across the courtyard, cabin, forest, path and interior. Camera tours snapshot the user's settings and restore them on exit.

## Film direction

All shot times and the 13 camera definitions are in director.js. Each tuple pairs a shot time in seconds with a view index. Position, target and field of view interpolate between keys. Interior/exterior crossings use cuts through the doorway boundary. Environmental lighting and snowfall follow timed cues. The exporter requests frame i at i / fps, uses seeded scene construction and passes actual rendered pixels to FFmpeg. Rendering the same timeline on different GPU drivers may yield small shading differences.

The 60-second demo visits all 13 atmosphere presets. Selected fields come from the live settings panel and follow the scripted scene state, with an animated pointer marking each change. The Christmas sequence covers the porch and roof lights, forest path, courtyard tree, presents, indoor tree and hearth. A snowstorm and whiteout lead to the lighting countdown and illuminated aurora finale. Both aspect ratios render separately with framing and settings positions adapted to each format.
