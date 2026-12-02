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
