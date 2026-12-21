# Isla Nublar Terminal — v9.1.1 The Living World

Static browser park-management simulation. Open `index.html` through a static HTTP server or GitHub Pages; no build step or backend is required.

## v9.1.1 camera hotfix

- Fixes the live tracking/orbit camera disappearing into the jungle canopy. Tall trees and large rocks now leave room for the specimen's entire sprite, not merely its center point.
- Each paddock caches conservative world-space bounds for solid geometry. Tracking/orbit cameras search nearby angles, distances and pitches for a clear five-ray view, reject positions inside obstacles and check that the complete sprite fits the viewport. Motion interpolates only when the intermediate pose is clear. Rare partial views are reported as LIMITED VIEW, not hidden by rendering animals through scenery.
- Trimmed alpha bounds preserve each atlas artwork's original proportions. Terrestrial artwork is anchored at its feet; flying/swimming artwork is centered. Stage-dependent proportions are retained. Fixed and overview cameras use optical zoom rather than traveling into scenery, and show target brackets when the selected specimen is on screen.
- Reduced CRT scanline/vignette intensity in Live Optic Feeds only. All original gameplay, assets, and save format/key remain unchanged. Edged terrain and thin grass may still cross the view naturally; there is no full collision engine or skeletal animation.
- Regression checks include a reproducible 6,144-combination sweep across all eight zones, four seeded paddocks, specimen IDs, life stages, motion times, both tracking/orbit modes and three zoom settings. The sweep uses actual Three.js geometry bounds and CPU projection; browser GPU visual testing is a separate post-deployment check.

## v9.1 spatial optics

- True perspective WebGL habitats for all eight climate zones: jungle, reinforced security pen, savannah, volcanic ridge, wetland, coastal aviary, underwater lagoon and tundra.
- Geometry is generated locally (terrain, vegetation, rocks, water, perimeter structures, aviary perches, shelter and lagoon floor). The same zone/paddock generates the same scene each visit; different paddocks use different seeded details. Repeated objects are batched with Three.js instancing.
- The Live Optic Feed shows all residents of the selected individual's paddock as depth-tested, camera-facing sprites using the v9.0 art atlas. Individual life-stage size is preserved and each individual follows a seeded spatial route based on visible park time. Flight and aquatic routes use different elevations. These visual routes are not a physical ecology simulation, and animals do not yet collide with scenery or one another.
- Four camera views: specimen tracking, fixed security, free orbit (drag horizontally or use the rotate buttons), and high overview. Zoom and a stylized low-light filter are available. Marine cameras operate below the water surface except in overview mode.
- Switch back to the original illustrated feed at any time. If WebGL is unavailable or the context is lost, the app automatically falls back to the illustrated view; reload to retry after a context loss. The 3D scene is released when leaving the live view.
- All v9.0 gameplay remains unchanged. The existing v2 save format and `isla-terminal-v90-save` key are intentionally retained, so no extra save migration is needed.
- Three.js r160 is vendored locally under MIT (see `vendor/three.LICENSE.txt`); no CDN, API key, new backend, or network dependency is required. The pinned standalone build is used for the classic-script application architecture.

### Browser smoke checks

1. Open Live Optics with the starter Brachiosaurus; confirm the 3D habitat and resident artwork appear.
2. Change camera mode, rotate, zoom and toggle night optics. Return to tracking.
3. Switch to Illustrated feed and then back to 3D habitat. Move the individual between compatible zones/paddocks; verify the geometry updates. Hatch a companion and select its feed to verify both residents appear.
4. Open another terminal tab and return; confirm the rendering resumes without duplicating the animation loop. Test on a WebGL-disabled device for the fallback.
5. Test the previous v9.0 save on the same Pages origin. No balances, genomes, incubation timers or individual records should change merely from switching camera modes.

## v9.0 gameplay (retained)

- Genomes and individuals are separate. The 50 original species templates remain discoverable through amber mining. The starter Brachiosaurus is an adult; other species must hatch first.
- Hatchery: six concurrent incubation slots, automatic destination reservations, a cost of 5 amber plus twice the genome's required shards in DNA (minimum 10), and 15 + required shards seconds of visible play per egg.
- Individuals have unique IDs, juvenile/adolescent/adult stages, independent health/hunger/stress/temperament and traits. One simulated day takes 30 seconds in a visible tab. Juveniles mature after three days and become adults at eight days.
- Zone-aware capacity and compatibility: jungle, reinforced security pen, savannah, volcanic ridge, wetland, aviary, lagoon and tundra. Cohabitation stress responds to predators/prey, territorial conflict, solitude and crowding. Incompatible transfers are rejected.
- Feed (3 amber), treat (8 amber), or agitate individual animals. Health has a floor of 5 in this initial release; there is no irreversible animal death.
- Gene splicing targets individuals. Regeneration, growth, camouflage and bioluminescence have basic simulated effects; venom and hybrid donor abilities remain metadata. Hybridization creates an unlocked genome rather than an instant animal.
- Original generated visual atlases: 12 representative body types, 8 environment scenes. The animal sprites glide in the surveillance view, change size by life stage, and have distinct habitat backgrounds. Closely related species share body-type art; not every one of the 50 species has a bespoke illustration. These are simulated camera images, not actual footage.
- Autosave v2 records individuals, incubation progress, resources, genomes, zone assignments and upgrades. The v8.8 local save is migrated into an independent v9.0 save, preserving its original key. v8.8 export files can be imported directly. Export backups before clearing storage or switching device.
- Time does not elapse in hidden tabs or while the terminal is closed.

## Verification

Run `node tests/regression.cjs`. The fixture checks the game engine with mock DOM/canvas and tests real Three.js scene geometry, deterministic pose routes and camera lifecycle with a mock renderer. It does not replace GPU rendering and visual inspection in a real browser.

## Assets

`assets/prehistoric-atlas.png` is a 4-column × 3-row original generated sprite sheet. `assets/biome-atlas.png` is a 2-column × 4-row original generated habitat sheet. Both are shipped locally; the new camera and climate cards do not rely on external image URLs. The old security/genetics modules remain archived in the repository but are not loaded.

Game balance, incubation durations, ecological screening and care mechanics are deliberately simplified and tunable. Full articulated creature animation, navigation and terrain collision, autonomous environmental interaction (eating/drinking/sleeping), breeding between individuals, mortality, detailed genetics and dynamic security incidents remain future work.

