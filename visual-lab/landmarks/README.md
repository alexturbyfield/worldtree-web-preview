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
