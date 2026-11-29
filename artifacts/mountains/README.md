# Geographic mountain encounters

Open **Shape the scene → Mountain background → Geographic relief**. Expand **Mountain bearings & visibility** for the north-up map, encounter heading, local range edge, summit angles, visibility, haze and snow. Generated encounters use geographic relief by default. Pinned references and the approved Puget river keep their authored scenery until explicitly switched. The diagram and Tree Atelier use their existing renderers.

[Seattle looking southeast across the lake](http://localhost:3001/explore?lat=47.6062&lon=-122.3321&habitat=forest&seed=29&density=36&structure=grove-1&appearance=garden&wind=0&mode=painterly&encounter=1&camera=human&conditional=0&composition=C&groundLighting=B&illumination=on&waterfront=lake&mountains=on&cameraHeading=152.56) · [Himalayan interior](http://localhost:3001/explore?lat=27.958&lon=86.811&habitat=forest&seed=29&density=24&structure=grove-1&appearance=garden&wind=0&mode=painterly&autoEnvironment=global-auto-v1&mountains=on&cameraHeading=73.1)

## Distance study

[Matched before and after](comparison.jpg) · [Encounter views](encounters.jpg) · [The same views with foreground objects hidden](relief.jpg) · [Individual camera locations, images and preview URLs](locations.json)

The columns approach a summit or, for Guilin, a fixed point in the karst landscape, from 100, 50, 25, 10 and 5 km. The sixth station is a real interior coordinate. A 100 km station can already be inside an extensive range. Every frame records its observer elevation, heading, camera transform and the nearest mapped range edge separately. The local vegetation and encounter family follow the actual location. Foreground trees and valley walls can legitimately conceal the target.

## What determines the skyline

The renderer samples measured surface heights around the observer and builds an indexed 3D mesh. Rings have progressively wider geographic spacing. Named summit bearings and radii get extra samples. Earth curvature and intervening ridges affect visibility. The renderer compresses horizontal and vertical distance together to preserve the angle above eye level. A near transition joins the terrain to the existing character stage. The geometry stays fixed when the camera orbits and participates in the existing water reflection pass.

Global coverage uses NOAA ETOPO 2022 at one arc minute. Fifteen areas use finer Copernicus relief, including the fourteen supplemented summits and Guilin. Natural Earth's approximate range-label polygons supply names and edge distances. Missing names still allow mountain relief from the elevation grid. Eighteen shared geological profiles control rock, foliage, drainage detail and snow. The month defaults to July to keep shared scenes reproducible. A URL can set `month`, `observerElevation` in metres, `cameraHeading` in degrees true, and `mountainScaleExaggeration` from 0.85 to 1.15. [Data sources and attribution](../../public/data/mountains/SOURCES.txt)

## Visual decisions

The source baseline is commit `2fdb94f`. This study consulted the Lab reference manifest, preferences, art-direction policy, visual-quality workflow, Puget river decision and alpine field selection. Seed 29, reduced motion and 640 × 360 canvas captures were used throughout the distance study. The independent seed 317 moonlit river was reserved until the rendering changes were frozen. The following decisions are agent judgments from direct screenshot inspection.

| Stage | Hypothesis and visible evidence | Severity and decision |
| --- | --- | --- |
| Global relief | At Seattle, Rainier occupied only a narrow area above the horizon. The initial interior views had broad smooth faces and lost sharp local relief. The explicit encounter fixture also selected the simpler fallback for some points. | Major for nearby landforms. Retain the geographic projection, add higher-resolution relief and test the worldwide composition route. [First renders](first/) · [Composed controls](composed-first/) |
| Finer local relief | Finer sampling recovered subsidiary ridges. The offshore approach exposed gaps between submerged samples, and an incoming slope intersected the forest dressing too abruptly. | Major at the stage edge. Preserve representative evidence, join the first rings into the staging terrain and continue submerged surfaces at water level. [Review frames](review-round-2/) |
| Integrated terrain | The open Puget lake keeps a readable foreground and a small summit in the distant opening. The Himalayan valley has overlapping faces, and fog removes distant relief. A wooded encounter can obscure most of the skyline. | Retain for user review. The rock and snow faces still read as simplified masses in close views. Bare rock/ice locations that lack a developed foreground adapter retain the plain original stage. [Seattle lake](field-checks/cascades-seattle-opening.png) · [Interior sunset](field-checks/himalaya-inside-on-sunset.png) · [Fog](field-checks/alps-inside-on-fog.png) |

## Verification and reproduction

The Puget clearing and seed 116 river matched the saved pre-change RGB images pixel for pixel. In the Seattle mobile-layout WebGL software run, enabling the geographic mesh changed the scene from 17 to 18 draw calls and added 20,252 triangles. The frames used a 640 × 360 render target at pixel ratio 1 with shadows enabled. CPU submission timings are recorded in the capture JSON. Physical-phone GPU time remains unmeasured. [Protected frames](protected/) · [Measured frame](field-checks/cascades-seattle.json) · [Control and fallback checks](controls.json)

All 54 geographic stations were captured and visually inspected. Mesh cost ranged from 15,912 to 22,572 triangles on the software economy path. The isolated views show rounded Appalachian ridges, red MacDonnell slopes and progressively taller ice faces in Antarctica. Forest cover screened much of the Patagonia and Guilin terrain. Individual limestone towers and sharp rock faces remain approximate.

From the Seattle opening, Rainier measured 94.4 km at 153° true and 2.21° above horizontal. At Paradise, the upper face was visible at 7.6 km while a shoulder screened the precise summit point. The inspector distinguishes those cases. Dragging the camera from 153° to 274° preserved the mesh transform and geometry. A lake reflection redraw submitted that same mesh to both the main and mirror cameras. [Paradise readout](transects/cascades-inside.json) · [Orbit and reflection check](orbit-water.json)

From the repository root, use a local dev server on port 3001 or set `WILDLOOM_URL` to its origin.

```powershell
node scripts/mountains/capture.cjs all
python scripts/mountains/review.py
npx tsx --test tests/mountain-geography.test.ts tests/environment-registry.test.ts
```

The data build uses `scripts/mountains/prepare.py` followed by `detail.py`. The browser reads the bundled atlas and local tiles on demand. The geographic calculation, profiles, visibility model and Three.js integration are in `src/lib/forest/mountain-*.ts` and `scene-mountains.ts`. The user controls live in `MountainControls.tsx` and `ForestExplorer.tsx`.
