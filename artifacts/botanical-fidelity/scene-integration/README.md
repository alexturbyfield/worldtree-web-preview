# Approved plant studies in Explorer scenes

The Explorer uses the approved Atelier model when an eligible palette entry has a study supported by the shared scene renderer. The approval queue supplies 368 models. Fourteen approvals retain their existing models. Cork oak and Mexican yellow pine still use their dedicated scene and Atelier implementations. The 25 unresolved records retain their previous mappings. Exact reference checkpoints and scenes with authored vegetation use their existing render paths. The diagram renderer remains available.

[Open the Georgia scene with both pines](http://localhost:3001/explore?lat=33.75&lon=-84.39&habitat=forest&seed=1&density=18&structure=grove-1&appearance=garden&wind=0). Its exported recipe contains one longleaf pine and three loblolly pines, each with its own approved study. The regional palette comes from the existing evidence rules. This preview depicts a procedural stand and does not establish occurrence at that coordinate.

## Matched comparison

Seed 29, 18 plants, garden appearance, still air, fixed camera and exposure. The front view and mobile-layout capture were directly inspected. The scene gains a recognizable pine silhouette and separates woody shrubs from canopy trees. Some needle groups merge at distance, and the generic terrain still has visible edges and a sparse far layer. The foliage change is retained. The review did not alter terrain or composition.

| Capture | Draw calls | Submitted triangles |
|---|---:|---:|
| Original, mobile layout | 6 | 129,620 |
| Approved studies, mobile layout | 13 | 144,300 |

The renderer batches foliage by model. More distinct foliage models account for the extra calls. The final mobile layout retains the finer curved leaf cards where the isolated Atelier study uses them. Measurements are from Chromium software WebGL at a 390-pixel viewport and 0.85 pixel ratio. Physical-phone performance remains unmeasured. [Before](before-desktop.png) · [After](after-desktop.png) · [Mobile](after-mobile.png) · [Second scene seed](georgia-pines-desktop.png)

All 18 scene records preserved their IDs, placement, rotation, and structure and appearance seeds. The two-seed geometry sweep generated finite wood and foliage for all 368 newly routed models. Puget, rainforest and mangrove each reproduced both protected views pixel for pixel. TypeScript and 13 focused route, scene and geometry tests passed. The older forest suite still has pre-existing expectations that conflict with existing presets, including the Douglas-fir preset ID. [Protected views](protected/after) · [Before recipe](before-recipe.json) · [After recipe](after-recipe.json)

The Explorer page reads approval history on the server and sends the browser the compact name-to-model lookup. The scene recipe keeps its legacy preset ID for seeds and the fallback renderer. The shared library reuses the approved procedural generator, batched foliage materials and existing LOD path. The tree inspector identifies when a tree is using an approved Atelier study. Recoverable source snapshots are in `baseline-source`. This pass used the repository visual-review and mobile-budget skills and the Lab's protected-scene rules.

## Georgia worldwide encounter

The earlier Georgia views in this folder show the generic Explorer layout. Use the composed worldwide temperate encounter for visual review. Its authored hero camera points into a sunlit opening with textured foreground shadows and overlapping distant woodland. All matched camera values were identical before and after. The foreground foliage forms a darker roof in the new capture. Some leaf cards still merge into large shapes.

The worldwide temperate scene now uses the approved hardwoods for its existing woodland positions and places up to two distinct eligible pine studies at the sides of the opening. The Georgia renderer submitted approved American beech, southern red oak, sugar maple, longleaf pine and loblolly pine batches. These are sourced regional candidates. The preview preserves the established terrain, staging and lighting. Other worldwide biome adapters remain outside this change.

[Before](georgia-worldwide-before.png) · [After](georgia-worldwide-encounter.png) · [Render evidence and live route](georgia-worldwide-encounter.json)

### Sapling clearance

The foreground regeneration layer placed scaled copies of mature trees on independently seeded points. It could put their crowns and stems inside the taller trees. The corrected layout screens saplings against mature trunks and low limbs in the worldwide temperate encounter. At the same Georgia seed and hero camera, seven of 22 positions were rejected and all 210 distant forest patches remain. The left foreground bole reads continuously and the opening and foreground shadows hold. Some distant crowns still overlap in projection. Submitted triangles fell from 1,581,524 to 1,516,676 across 27 draw calls. TypeScript passed. [Before clearance](georgia-before-sapling-clearance.png) · [After clearance](georgia-worldwide-encounter.png)
