# Natural landmarks
The first batch uses the existing painterly renderer through the environment registry and its ordinary OrbitControls, time-of-day and weather hooks. The five case records keep 12 inspected Wikimedia Commons photographs each, reference and candidate scoring, independent photographer attribution, composition notes, palettes and known gaps. The rendered photographs comparison and scene gallery are available at /landmarks. The primary images remain hosted by their original source.

## Reproduce the review
Run the local app, then set LANDMARK_PREVIEW_ORIGIN if the port differs from 3001. Use LANDMARK_CHROMIUM to point to a system Chromium when Playwright's pinned browser is unavailable.

- `node scripts/landmarks/capture.cjs --baseline` captures ordinary ecoregion behavior at the registered coordinates.
- `node scripts/landmarks/capture.cjs --thumbnails` renders the hero scene and refreshes the WebP widescreen and square assets. The square crop uses the per-site medallion offset.
- `node scripts/landmarks/capture.cjs --tier=2` captures 1280 × 720 details.
- `node scripts/landmarks/capture.cjs --inspection` captures the alternate 3D view.
- Supply `--ids=socotra,milford` to narrow the run. Tier 3 requires explicit approval.

The initial visual baseline used the ordinary biome adapter at the same area. At the first candidate the Zhangjiajie overlook blocked the lower view, Milford tiles showed shoreline elevation artifacts, and the Uyuni surface was too coarsely tessellated to resolve the mirror. The current images use an open overlook, a coastline-masked elevation grid and nested mirror planes. The pinned Puget checkpoint is the shared renderer guard. See the capture JSON for transforms and performance. Render plus PNG readback is a software-WebGL measurement, not a device FPS estimate. A 1080p final is pending human approval.

## Geographic limits
Milford renders an attributed geographic elevation sample and coastline mask, with an illustrative foreshore and waterfall. The first four other profiles are reference-driven 3D reconstructions within geographic activation boundaries. World markers use actual site centers, and in-scene markers use distance and bearing as navigation cues. They do not assert terrain line of sight.

See [progress.json](progress.json) for the full 20-landmark status and [the first render review](../../artifacts/landmarks) for the stored evidence.

## Full candidate collection
The manifest lists all 20 landmark candidates. Every entry has a source report, a hero and alternate view, deterministic capture metadata, and pending human approval. The gallery opens the most recent candidate for each site. Individual landmark reports store qualitative gaps and weighted candidate reviews. Reference images were inspected in contact sheets and original sources remain linked. Estimated skyline masks are diagnostic and omitted where the sky-color heuristic is unreliable.

The next 15 scenes share two rock-stack profiles, reusable folded-height terrain, instanced forest forms, a terrain-and-water interface, polygonal basalt, and waterfall sheets. Landforms and tree positions outside the Milford relief sample are reference-driven and the geographic boundaries are activation radii. Waterfall sheets in the lake and cliff scenes support motion and respect reduced-motion preferences. The seasonal render variants include the Uyuni salt crust, lower Lençóis lagoon levels and greener Bohol hills. Other scenes retain the selected seasonal morphology. No tourism-path or conservation-boundary accuracy is inferred.

- `python scripts/landmarks/compare.py` estimates the top-connected skyline from the credited source photograph and renders extracted palettes for the gallery. The script needs Pillow and network access to the named Commons thumbnails. Derived contours are shown with the source attribution.
- `node --import tsx tests/landmarks.test.ts` checks geographic activation, location identifiers, reference precedence and art assets.
- The 1280 × 720 renders are review masters. The 1920 × 1080 approval tier is available after visual sign-off.

The saved pinned Puget screenshot matched the pre-landmark baseline byte for byte. The [gallery contact sheet](../../artifacts/landmarks/gallery-contact-sheet.webp) shows the full hero sweep with draw-call and triangle counts. These candidates establish the collection and the review pipeline. Priority fidelity gaps are the exact Paine towers, Plitvice's connected water levels, Pamukkale's larger escarpment, and the close-range materials in the simpler forests and rock formations.

## Foreground and rainforest canopy review

The foreground results in this section and the next are archived experiments. The added character platforms, extended terrain, and associated dressing were subsequently removed.

Compared the updated seed-73 hero renders against the archived gallery and inspected both rainforests at 1280 × 720. Each hero view has a 4.8 × 3.6 m character area on dry geometry. All 500 terrain probes hit solid surfaces. The center of each area projects between 9% and 36% of the frame height above the lower edge. The largest measured relief was 0.8 m on existing ground at Hoh. The exposed basalt tops remain part of the Causeway's standing surface.

The first Nā Pali headland blocked the cliffs and was replaced with a lower spur behind the camera. An earlier Torres del Paine landing fell below the frame and was raised. The revised views keep the coastline and lake visible beside the foreground. Some high overlooks still have visibly stylized edges.

Hoh and Yakushima use roughly 104,000 and 101,000 instanced foliage cards with outward cluster normals and coverage-preserving atlas mipmaps. Douglas-fir, broadleaf oak and spruce atlas forms serve as proxies for regional foliage where appropriate. The denser canopies increase software render time. The refreshed gallery previews show these candidates alongside the source photos. The pinned Puget guard matched byte for byte. Human approval is pending.

## Socotra crowns, Zhangjiajie sandstone, and foreground continuity

Compared fixed seed-73 views with the credited photographs and the earlier character-ground captures. Socotra's first rosette version was too sparse and dark. Overlapping lance-shaped leaves and warm transmission restore a continuous olive crown above the forked branches. The crown and branches remain stylized. Socotra increased from about 422,000 to 683,000 submitted triangles at the hero view.

Zhangjiajie keeps the sandstone beds and vertical joints visible in the hero and inspection views. An early version repeated the beds too regularly, so their spacing, visibility, and mineral color now vary across the rock face. The near ridge is part of the local heightfield and descends toward the valley floor. Low scrub and loose sandstone frame the standing area.

The shared foreground extension uses longer, asymmetric slopes that blend into the terrain or descend below the waterline. Reviewed 13 affected hero views and 325 ground probes. Every probe hit a surface within the standing area. The foregrounds retain broad clean patches for character placement. The approved Puget guard matched byte for byte. Human approval is pending.

## Tsingy ravine reconstruction

The user's portrait photograph supersedes the earlier Wikimedia image as the visual target. The new scene follows its deep limestone chasm, jagged skyline, fluted walls, dry foliage, and suspension crossing. Seed-73 renders were inspected in landscape and portrait. The first pass made the walls too uniformly thin and the bridge too dark. The retained version widens the limestone masses, brings the bridge higher in the frame, and uses warm light on the left wall and cooler shadow in the ravine. The alternate view shows the crossing in 3D. The viewpoint and bridge are illustrative. Human approval is pending.

The user subsequently rejected this Tsingy candidate. The rejection and its capture are recorded in the landmark report and progress manifest.

## Monument Valley elevation reconstruction

Used Diego Delso's main photograph to align West Mitten, the farther East Mitten, and Merrick Butte. The Mapzen elevation grid preserves their positions, heights, and talus slopes. Direct rendering softened West Mitten's narrow thumb and rounded the cliff edges. Photo-guided geometry restores the thumb and sharpens the cliff contours. The retained version seats that geometry in the measured slopes and uses vertical fissures and horizontal bedding on the exposed rock. OpenStreetMap provides the near section of 17-Mile Drive. See [elevation and road sources](../../public/data/landmarks/SOURCES.txt).

Reviewed seed 73 at 1280 × 720, an alternate angle, and a close view of the West Mitten cliff. The east-northeast camera position is estimated. The distant thumb and vegetation patches remain simplified. The final hero reports about 847,000 triangles in four draw calls. The approved Puget screenshot matched its baseline byte for byte. Human approval is pending for Monument Valley.

### Ground-level revision

The user's supplied image defines this pass. West Mitten occupies the left quarter, East Mitten stays small near the center, and Merrick Butte sits at the right. The view moved approximately 435 m forward and 69 m down from the previous camera, to 1.5 m above the measured terrain. A nearby rise blocked Merrick's foot in the first two ground-level renders. The retained viewpoint clears it and keeps the three formations in the 4:3 reference composition.

The West Mitten main face has a deep vertical recess and a separate narrow thumb. East Mitten has a broader upper face and a small spur. Merrick's rounded upper tier is continuous with the eroded lower slopes. Low saltbush-like scrub, blackbrush-like shrubs, and dry bunchgrass grow in patches on the measured ground. The photo guides finer rock shapes and framing, which remain approximate.

## Milford Sound material pass

W. Bulach's low-tide photograph shows gray rounded gravel in dark wet silt and forest mottling below the exposed mountain faces. The material pass adds slate and warm-toned pebbles at two scales, darkens the damp edge, and keeps finer grains from aliasing at a distance. The first render had bright cobbles and emphasized grooves on the low forested slopes. The retained version darkens and rounds the cobbles, and concentrates deeper erosion lines on the higher exposed rock.

Reviewed deterministic seed-73 hero and alternate captures. The elevation grid and camera were kept for this material comparison. The final hero reports about 402,000 triangles in ten draw calls including the gravel and reflected terrain. Shoreline plant detail is still simpler than in the photograph. Human approval is pending.

### Forested slopes and alpine snow

The photograph shows crowded tree crowns below the exposed cliffs and broken snow patches higher up. The first canopy render showed isolated trees on a smooth face and a broad white cap on the central peak. The retained version overlaps the crowns more densely, uses a crown-shaped material farther back, and lets exposed rock interrupt the snow. Snow coverage follows elevation, slope and terrain hollows, with a lower snowline toward the distant eastern ridges.

Inspected fixed seed-73 hero and alternate renders. More distant canopy silhouettes use fewer lobes, and the final hero submits about 2.08 million triangles in 14 draws including the reflection. The earlier material pass submitted about 402,000 triangles. The added forest geometry costs more to render. Human approval is pending.

## Salar de Uyuni shallow brine

The supplied portrait image guides the wet-season foreground. The water now reveals a procedural salt bed through refraction. Jittered polygon rims, gray fissures, and grain stay visible close to the camera, then yield to the reflected sky. The first render made cloud details too busy at the horizon and the cell rims too even. The retained version uses larger cloud forms, a softer horizon, and thinner, more varied seams. The composition uses only landscape features from the reference.

Inspected fixed seed-73 hero, portrait, and alternate captures, plus the winter and sunset options. The modeled water film is 2.6 cm deep for the refraction calculation. The sky and salt pattern are illustrative. The approved Puget capture matched its baseline byte for byte. Human approval is pending.

## Lençóis Maranhenses beach and lagoon

Ceiencarelli's reference led the camera down to a broad foreground of white dune sand and a diagonal lagoon edge. The beach, basin, and sand spit share one heightfield. The first pass had a wide pale band, strong water glare, and a barely visible spit. The retained version steepens the shallow gradient, softens the glare, and brings the spit across more of the lagoon. The water uses depth-based colors and animated ripples.

Inspected the fixed seed-73 hero and alternate views and the lower-water spring preset. The camera, dunes, and shoreline are composed from the photograph. The hero submits about 250,000 triangles in 36 draws. Human approval is pending.

## Zhangye Danxia from the natural ridge

The supplied photograph guides the eye-level composition from an ochre crest. Erosion cuts between rust-red and slate-colored ridges, and taller blue ridges fade behind them. The first hillside candidate repeated its bands across the mountains. The retained view varies the bed thickness and weathering, cuts deeper gullies, and resolves finer mineral seams on the nearer slopes.

Inspected deterministic seed-73 hero and alternate captures. The hero submits about 415,000 triangles in three draws. The protected Puget render matched its baseline byte for byte. The camera position and individual strata were reconstructed from the photograph and remain approximate. Human approval is pending.

## Batch 5

Antelope, Vatnajökull, Grand Prismatic, Giant Forest and Dallol use the HDR compositor for their review captures. Use `--hdr --ids=antelope,vatnajokull,grand-prismatic,giant-forest,dallol` with the capture options above. The profiles expose passage dimensions and optical transmission, basin scale and the illustrative radial cooling curve, and sequoia height and girth multipliers. The camera coordinates are in scene units. Geographic centers identify the localities. [Comparison, measurements and reference credits](../../artifacts/landmarks/batch5/README.md)
