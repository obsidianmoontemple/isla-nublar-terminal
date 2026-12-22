# Isla Nublar Terminal — v9.8.0 Containment & Crisis

Static browser park-management simulation. Open `index.html` through a static HTTP server or GitHub Pages; no build step or backend is required.

## v9.8.0 Containment & Crisis

- Operations > Containment Command separates an animal's assigned home from its actual paddock. Land specimens walk/run along a cleared, opened gate corridor; the camera changes local scenes only when the animal crosses the perimeter. The incident keeps both gates open until the mission concludes.
- A safe drill provides a user-triggered, nonviolent way to rehearse recovery. Dispatching stages a small original 3D rover in the destination; it navigates with swept obstacles and animal separation. Three consecutive close, unobstructed simulation ticks are required to secure the animal, followed by a short recovery hold and guided movement back through the gates. Recovery is not a fixed-duration timer. The rover is visible in the destination reserve, not animated continuously between scenes during the return transfer.
- Automatic land incidents are off by default; low, normal and high settings alter perimeter wear and risk based on animal needs and simulated power. A damaged inactive perimeter can be repaired for 5 Amber. Real breach encounters can inflict greater injury; defending large herd animals can counter. Optional mortality requires encounter injuries, is off by default, and removes a lost animal from the registry. Ordinary need damage stays nonfatal. Sanctuary turns off automatic crises and mortality; an already active incident still needs recovery.
- Save/import persists and validates incident location, phase, team position, options, condition, recovery history and recorded losses. Existing archives safely default to no incidents. Original rigs, genomes, progression, artwork and the physics-inspired conservative land collision model remain intact.
- This is one active land incident at a time. No fully simulated staff network, manual team waypoints, chase/attack contact animations beyond existing threat/retreat poses, transport animation, carcasses, quarantine, guest/business liabilities, aquatic/aerial escapes, or payments yet. The park clock only runs while the document is visible.
- Verify with `node tests/containment.cjs`, `node tests/collision.cjs`, `node tests/ecology.cjs`, and `node tests/regression.cjs`. Real GPU visual review is still required. This is stacked on v9.7.1; no live deployment or payment activation.

## v9.7.1 Solid Reserves

- Species-specific horizontal collision envelopes were measured from the original 68 weighted rigs in 32 adult animation samples per species; life-stage scaling and a conservative margin cover necks, tails and limbs. They are circles, not precise anatomical colliders: large animals may visibly leave extra space.
- Analytic swept-center collision checks reserve the full path of each land specimen and every stationary body before accepting movement. Render interpolation shares one easing factor; opposing or crossing movements cannot tunnel through each other between ticks. A blocked animal steers, takes a shorter step or waits instead of walking in place.
- Spawn, hatching, transfers, growth and old overlapping saves find collision-safe positions. Existing proximity cooldowns and injury settings are retained. The need/encounter toggle no longer disables land collision navigation. Display-only independent routes in aviaries, lagoons and coastal Spinosaurus remain a later 3D navigation task.
- The cleared meadow includes quality-independent visible solid rock/tree obstacles, and a body-radius-aware movement boundary well inside the reserve perimeter. Low grass and flat care sites are intentionally traversable. The camera can show the exact conservative collision circles with **Show collision boundaries**.
- Regular new land assignments reject incompatible predator/prey and differing carnivore species, including reserved eggs. Existing mixed saves are not erased: the player can transfer animals to separate paddocks. The nonlethal display/retreat encounter system remains for legacy mixed paddocks; future breaches and optional mortality are planned.
- The project direction is recorded in [the development roadmap](docs/DEVELOPMENT-ROADMAP.md). Real-money Cash, commerce and multiplayer are design plans only, not active.
- Verification: `node tests/collision.cjs` (analytic swept movement, interpolated frames, full enclosures, growth, imported overlaps, obstacle and separation checks), `node tests/ecology.cjs`, `node tests/regression.cjs`. The optional `node tests/collision-mesh.cjs` re-audits measured skin sample envelopes. GPU visual acceptance remains a separate check.

## v9.7.0 Instinct & Survival

- The one-second park clock owns a deterministic shared **land** ecosystem: position, heading, herd leader/followers, predator/prey targets, thirst, energy, movement, and encounter cooldowns. It runs with any terminal panel open while the document is visible. A camera interpolates those positions without advancing or changing the simulation.
- Hungry carnivores seek nearby prey in the **same paddock**, stalk, pursue and stop at approximate body-relative contact range; prey turn and flee. Encounters are simplified threat displays/retreats, not bites or physical damage simulation. Optional encounters cause limited injury, never permanent death. Carnivores still need supplied rations; pursuits do not award resources or reduce hunger.
- Herbivore herds maintain spacing and follow their own species' leaders. Thirst prompts travel to managed water sites; hunger prompts herbivore foraging; fatigue prompts travel to a resting clearing and folded-limb sleep posture. A low-profile care site and a serving placed near the settled muzzle make feeding/drinking visible. Paid feeding retains the existing 3-amber, -45 hunger behavior and queues a visual ration delivery, without awarding the meal twice.
- Operations > Wildlife & Difficulty: Sanctuary (peaceful), Wildlife (default pursuit without injuries), Survival (optional nonfatal injury and thirst harm), or custom controls for crowding, solitude, habitat mismatch, territorial and mixed-diet stress, hunger and stress damage, and the ecology simulation itself. Thirst damage is separately opt-in. Explicit agitate/treat actions retain their behavior.
- The Action Director prioritizes genuine pursuits and attempts to frame both animals with unobstructed sight rays. It falls back to ordinary single-subject tracking when both cannot fit. The live HUD follows the director's actual subject; management controls remain on the selected individual.
- All eight reserve sizes, artwork assets and 68 existing species rigs remain intact. Land nav is a bounded meadow with seeded trees and large rocks outside the travel disk. Aviation, marine and lagoon Spinosaurus coastal motion retain v9.6.1 behavior; complex navigation, interaction with the deep pools, physical collisions, attacks, carcasses, breeding and permanent mortality are future work.
- Existing v1/v2/v3 archives remain importable. Version 3 gains optional validated ecology settings/state; no economy, genome unlock, hatchery or local storage key changes. Export a backup before switching releases.
- Verify: `node tests/ecology.cjs` exercises deterministic multi-specimen interactions, settings, persistence, care and pair camera framing with real Three.js geometry. `node tests/regression.cjs` exercises the existing park and rig systems. GPU inspection in a WebGL-capable browser remains part of release acceptance. This update is stacked on v9.6.1 (not yet merged into the main branch).

## v9.6.1 Visible Instincts

- Grounded rest is a visibly lowered, joint-folded pose, with crouched legs solved against terrain, a lowered head, relaxed tail and closed/relaxed eyelids on redesigned models. Brachiosaurus receives its own two-link kneeling solve. Ground clearance samples posed skin; rest depth is reduced if a knee would penetrate terrain.
- Stronger neck and jaw movements separate browsing, bite/drink pose rehearsals, threat display and stalking from normal standing/walking. Hungry carnivorous land runners can visually stalk and stressed animals can display; the action director prioritizes displays. No feeding resources, actual prey pursuit, drinking mechanics, combat or new save changes. Flying and aquatic locomotion remain unchanged.
- These are original stylized skeletal performances, not validated paleobiological reenactments. Every grounded pose is an approximation, not a physical ragdoll.

## v9.6.0 The Wild Reserves
- Eight biome-specific square reserves, expanded relative to the previous 52 × 52 game-unit enclosures: Jungle 156, Heavy Security 130, Savannah 208, Volcanic 156, Wetland 182, Aviary 182, Lagoon 182, Glacial 208 units across. Creature models retain their original sizes. Dimensions are game-world design choices, not scientifically reconstructed territory sizes.
- Longer deterministic routes with comparable segment travel speed, spaced groves, clear roaming corridors, larger watering holes and a second wetland pool. A taller 40-unit aviary gives fliers room to soar; the lagoon has a deeper basin and scaled gentle western bank supporting the continuous Spinosaurus walk/wade/swim circuit.
- PBR surface tiling, terrain tessellation, seeded vegetation density, fencing and camera clipping distances adapt to reserve size. Obstruction queries use a spatial grid, and high-quality local shadows follow the tracked subject; wide camera shadows cover the enclosure. No new third-party artwork.
- **Action director** selects the most active visible-simulation resident in the current paddock and holds its shot for at least 12 simulation seconds between cuts (unless the resident leaves). It prioritizes running, wading, swimming, flying and walking; specimen tracking still stays on the selected individual. The director status explicitly identifies its current subject. Fixed/high overview cameras survey the larger reserve.
- Existing 68 species, rigs, saves and economy are preserved. These are visual behavior and camera improvements, not physical collision, hunting, combat, social simulation, or habitat-capacity changes.

## v9.5.3 The Awakening — collection-wide finishing pass

- Restored exposed, weighted two-fingered Tyrannosaurus arms; rebuilt the Parasaurolophus' long swept skin-covered tubular crest. The other short-armed theropod proportions remain distinct.
- Spinosaurus uses a continuous deterministic coastal circuit in the lagoon: dry walking, shallow wading, swimming with folded hind limbs and tail thrust, and return to the shore. A new western dry bank and smooth ramp in the lagoon share the terrain heightfield, visual skin-clearance checks and camera visibility logic. Surface wakes appear during swimming. The central deep-water habitat and the other seven biomes retain their previous designs. Existing marine species still swim normally.
- Original independently authored marine, pterosaur, bird and glacial mammal skull profiles extend the sculpted skull system to 63 vertebrates. The four invertebrates receive exoskeletal head/detail improvements; Brachiosaurus retains its reviewed geometry. Every specimen is inspectable by its weighted head vertex selection. Eyelids are articulated and blink on the redesigned heads.
- Existing species IDs, animal behavior persistence, progression, saves and economy are unchanged. Existing original artwork remains an optional feed. Terrain following and swimming are visual simulations, not physics, and the collection is still an original procedural reconstruction, not a set of scanned or artist-sculpted photoreal models.

## v9.5.2 The Awakening — anatomical differentiation

- 45 terrestrial dinosaur models receive individualized body silhouettes and sculpted, independently articulated skull and mandible surfaces, eye sockets, local pigmentation, beaks or teeth, and variant-specific horns, crests, frills and armor. The 25 biped variants have independent cranial cross-sections and chest, hip, limb and neck profiles. Brachiosaurus retains its reviewed model; marine, flying, glacial and invertebrate models retain their v9.5.1 rigs.
- Explicit coat regions control feather geometry per species. Compsognathus and Proceratosaurus use scaly skins; raptors carry localized forelimb and tail plumes. Spinosaurus has a thick, smoothly contoured, closed dorsal sail with radial rib shading and a normal tapered tail with no added sail.
- Tracking-camera perspective brings the specimens closer and favors the front quarter while preserving the obstruction-aware fallback. Existing habitats, PBR surfaces, vegetation, progression and saves are unchanged.
- These are deliberately original procedural anatomy prototypes, not final photorealistic reconstructions or assets from a licensed game or film. Colors, integument and some anatomy are artistic interpretations.

## v9.5.1 The Awakening — creature refinement

- The full 68-species rig catalog remains intact, with all original IDs, skeletons, stage scaling, artwork, graphics settings, behaviors, saves and economy rules preserved. The reviewed Brachiosaurus contour and palette remain unchanged in shape; its existing skin texture gains the art-detail overlay.
- Higher-resolution procedural creature material maps add skin folds, pores, chitin, feather/fur grain, membrane veining, countershading and more differentiated art-referenced palettes. Each rig also synthesizes a seamless high-frequency detail tile from fully opaque interior regions of its own original species illustration. These supplement albedo and normal maps, not a projected flat silhouette or a measured physical scan. A decoded-asset cache is bounded by the 68-species catalog; procedural data is copied before per-species texture updates. Missing/malformed images retain the procedural fallback and disposed rigs remove image callbacks.
- Denser smooth-radius lofts, weighted limb roots, toe detail, embedded eyes/nostrils, staggered coat clumps, longer Elasmosaurus neck, and continuous Spinosaurus/other sails. Armor and relevant dorsal spines sample image-independent bind-space skin ring anchors and the same weights; the plates and bases no longer move independently from the surface.
- Land vertebrates in the shared rig builder use a two-link visual stance solver on the terrain height under each toe, with bounded foot lift and running-capable species using faster continuous routes and a gait blend. Brachiosaurus retains its previously reviewed gait; flying and marine species retain their own articulated movement. The solver is visual, not collision physics, fully locked world-space foot tracking, or a full muscle simulation.
- Tests: `node tests/regression.cjs` covers the existing gameplay/save suite, artwork and 68-species behavior/rigs, new art-detail synthesis, dorsal attachments, stance-foot samples and animated framing. `node tests/art-material.cjs` separately exercises asynchronous source image loading, texture isolation, cache reuse, Brachiosaurus, malformed-image fallback and disposal. Both use real Three.js geometry/materials but a test renderer. Browser GPU verification remains separate.
- The models are more detailed procedural reconstructions; full photorealistic production models with individual sculpted anatomy, authored fur/feather assets, scanned-quality texture sets, physically accurate gait and true collision/pursuit remain future work. No imported film/game assets are used.

## v9.5 The Awakening

- All 68 base genomes now have original articulated 3D models, with individually authored species profiles in ten procedural body families. Each uses a Three.js Bone hierarchy, Skeleton and SkinnedMesh with blended skin weights. Arthropod rigs articulate external segments and joints, rather than implying vertebrate anatomy. Species have distinct proportions, anatomical features, colors and surface treatments; the refined ridge-free Brachiosaurus is included. These are first-generation procedural reconstructions, not photorealistic scans or film/game assets.
- In Live Optics, the Specimens control switches between articulated 3D and the original individual artwork. Show skeleton displays the selected specimen's joints. Hybrids inherit their base genome's rig with trait tinting and are identified as such. Life stages scale the adult model; juvenile-specific anatomy is future work.
- Independent deterministic bounded visual routes use the visible park clock, vitals and locomotion type. Legs, tails, necks, jaws, paddles, wings, trunks and jointed limbs animate as appropriate; activities include roaming, roaming underwater, flight, resting, surveying, browsing and alert behavior. Spinosaurus swims in the lagoon. Both feed modes share position and activity. Visual activities do not create resources, change hunger, or damage animals. Collision, full inverse-kinematic foot planting, social interactions and genuine pursuit/predator-prey simulation remain future work.
- Tracking and orbit cameras account for animated 3D specimen volumes, with prior obstruction checks and artwork fallback intact. Existing graphics presets, progression, catalog, costs and gameplay rules are preserved. Save v3 intentionally retains the v9.4 key with no migration.
- Test: `node tests/regression.cjs` — all 38 groups pass, including 68 unique weighted rig profiles (1,765 bones, 548,229 skinned vertices), genuine vertex deformation, all 1,088 sampled animated tracking/orbit camera cases with no clipping, artwork/skeleton switching, hybrid inheritance, disposal and all previous regressions. Actual browser GPU visual verification and the photorealistic refinement pass are still pending.

## v9.4 the age of diversity

- 68 base genomes: the original 50 plus 18 new specimens. Glacial collection: Woolly Mammoth, Woolly Rhinoceros, Smilodon, Megatherium, Megaloceros. Marine: Elasmosaurus, Ichthyosaurus, Dunkleosteus, Liopleurodon, Helicoprion. Aerial: Quetzalcoatlus, Rhamphorhynchus, Archaeopteryx, Argentavis. Invertebrates: Meganeura, Arthropleura, Pulmonoscorpius, Eurypterus.
- Each new genome has its own original AI-generated transparent WebP illustration, measured alpha bounds and stable atlas cell. Three additional local 3×2 sheets (specimens-7 through specimens-9) use 384px cells. These are artistic reconstructions, not film/game assets or guaranteed scientific reference illustrations.
- Vault collection filters include older and new species; the total unlocked counter always counts all base species. Optional expedition targeting makes it possible to find shards in one collection without changing extraction rates, rewards, cost, rarity logic or the default All mode.
- New glacial mammals use the tundra exhibit; marine animals use the lagoon (including Eurypterus), flyers use the aviary (including Meganeura), Arthropleura uses jungle and Pulmonoscorpius wetland. These are simplified gameplay exhibit assignments, not definitive real-world paleohabitats. Mammals develop in synthetic embryo incubators; the existing hatchery timings, resources and destination reservations remain familiar.
- Save v3 uses an independent local key `isla-terminal-v94-save`, with automatic migration from v2 (`isla-terminal-v90-save`) and v1 (`isla-terminal-v88-save`). The existing saves remain intact as rollback/export backups. Newly added genomes start locked. New base IDs 1001–1018 cannot collide with original species 1–50 or existing hybrids 51–150. Hybrid parent lookup is by stable ID, not array offset.
- All eight PBR habitats, independent animal needs and care, breeding, incubation and camera controls remain available. Added flying/ground/swimming arthropod motion classes use the existing seeded visual routes. Adult art is still a camera-facing sprite scaled by life stage; no full articulated skeletons or physical collision simulation.
- Test with `node tests/regression.cjs`. Coverage includes all previous regressions, migration of a v2 park containing a hybrid resident and active incubation, filtered mining, unlocking/incubation/transfer and new-hybrid save round trips for the expansion, 6,144 baseline and 3,264 species-art camera geometry cases. GPU visual verification is separate.

## v9.3 the specimen collection

- Every one of the existing 50 base genomes has a unique, original adult illustration with distinct anatomy and coloration. Artwork includes the three pterosaurs, Mosasaurus, the fictional Cryo-Raptor and the terrestrial catalog. The original artwork is AI-generated for this project, not copied from movie/game assets; depictions are artistic reconstructions, not guaranteed scientific reference illustrations.
- Six local transparent WebP sheets (`assets/specimens-1.webp` through `assets/specimens-6.webp`) map immutable species IDs 1–50 to successive 384 × 384 cells. Sheets 1–5 are 3 × 3, sheet 6 is 3 × 2 with the last cell empty. The alpha bounds were checked from the final files and each art cell cropped independently to avoid clipping, neighbors or stretched silhouettes.
- Live 3D optics, illustrated fallback, hatchery, biosphere/census cards and all 50 Genome Vault entries use the same art mapping. Locked genome previews do not unlock or hatch animals. Camera framing uses the new cropped proportions; life stages are still scaled adult images.
- New art loads from the same origin; while a sheet is unavailable or invalid, the original 12-body-type atlas remains the fallback. The 3D renderer swaps material maps on load; common texture image sources may be shared while each species keeps its own UV mapping.
- Existing hybrid specimens use the art of their base genome and are explicitly identified as such. No new species IDs, gameplay systems, costs, balances, save fields or save migration are introduced in this release. All JS/CSS refs use the release version.
- This release is the species-art foundation, not skeletal animation or expansion of the genome list. Articulated models and age-specific anatomy remain future work. Marine, aerial, polar and invertebrate additions will require distinct new IDs and backward-compatible save migration rather than renumbering existing genomes or hybrids.

## v9.2 realistic PBR environments

- All eight habitats receive distinct photographed-style terrain color textures, repeated with mirrored tiling: jungle litter, dry pen soil, savannah thatch, basalt, wetland mud, coastal sand, seabed sediment and snow. Bark and rocks have their own textured materials. Medium and above add approximate normal and roughness maps for surface detail in directional light.
- Replace the old solid green canopy and cone grass with textured alpha-cutout broadleaf branches, palms, ferns, grass, reeds and evergreen boughs, layered on 3D crossed planes. Trunks and branching geometry provide three-dimensional structure. Instancing keeps vegetation draw calls low, and subtle shader-driven wind moves the foliage in Medium and above.
- Sun and hemisphere lighting, procedural environment sky illumination, water ripple normals, roughness and sky reflections, plus optional soft directional shadows. Water is translucent and moves with the visible park clock. Night optics dim direct and ambient illumination; the familiar green surveillance filter remains.
- Graphics quality is set in Live Optics and saved independently of the park. Switching presets changes render resolution, geometry density, normal maps, vegetation density and shadows without changing specimen paths or game state.

| Preset | Terrain segments | Plants | Render width cap | Shadows |
| --- | ---: | ---: | ---: | --- |
| Low | 44 | 42% | 720 px | Off |
| Medium (default) | 64 | 72% | 1100 px | Off |
| High | 80 | 100% | 1350 px | 1024² |
| Ultra | 96 | 100%, more leaf layers | 1600 px | 2048² |

- The seeded layout and camera-clearance system are retained. Additional branches and canopy card bounds participate in obstruction testing. Rebuilding on a quality or texture-load change releases the previous scene's GPU resources. Missing image assets have procedural material fallbacks; WebGL failure still uses the original illustrated feed.
- Two locally shipped WebP atlases are original AI-generated artwork created specifically for this project: `assets/pbr-surface-atlas.webp` (3 × 3 tiles, 1254²; last tile bark) and `assets/pbr-foliage-atlas.webp` (3 × 2 transparent tiles, 1536 × 1024; broadleaf, palm, fern, grass, reed, evergreen). No new external assets or runtime network services are required. Three.js remains MIT-licensed.
- Limitations: the surface maps are artistic estimates derived from color rather than measured scans; vegetation uses textured planar foliage and 3D trunks, not individual leaf meshes. Water uses sky/environment reflections, not real-time reflections of animals or scenery. Specimens still use the existing 2D art, not articulated skeletons. These are graphical updates only; save format, 50-species catalog, economy and gameplay are unchanged.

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
2. Change camera mode, rotate, zoom and toggle night optics. Return to tracking. Cycle Low / Medium / High / Ultra. Check foliage alpha, terrain textures, water, shadow rendering and performance, and verify quality is remembered on reload.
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

