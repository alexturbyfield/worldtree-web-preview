# Shared tree quality pass

Reviewed actual fixed-seed images of all **22 shared library models**, including wood-only views, and matched hero/elevated pairs for **15 retained environments**. This is a shared quality pass, not certification of every catalogue species. Visual interpretation was available; review was by the implementation agent, not an independent reviewer or the user.

[Before/after](comparison.png) · [All models](after/trees-sheet.png) · [Wood](after/wood-sheet.png) · [Environment heroes](protected/hero-comparison.png) · [Elevated views](protected/inspection-comparison.png).

## Visible result

- Connected ring planes remove the bright seams on curved legacy branches without changing segment counts, seeds or placement. Some branch forks still show collars and overlaps.
- Horizontal limbs retain longitudinal bark detail. Neutral furrowed, plated, smooth and pale/lenticel textures inherit existing species pigment. Smooth species are deliberately restrained. Surface relief now responds to lighting; trunks receive scene shadows.
- Library ponderosa uses clustered needle strokes and cedar uses flattened scale sprays, retaining existing branch-owned geometry. A fine-stroke trial lost foliage mass and was rejected. The fuller version is retained provisionally. This improves the fine edge vocabulary, not the complete species architecture.
- Cork oak, muted holm oak, savanna hero architecture, dedicated willow material and regional tree placements retain their established treatments. Mediterranean, tropical dry forest, Andean puna and tropical pine-oak pairs are pixel-identical. Other environments have intended bark/shadow or library spray differences; they are not claimed pixel-identical.

## Files

- `src/lib/forest/paint-assets.ts`: continuous branch frames/UVs; four-family neutral bark atlas; fallback material.
- `src/lib/forest/painted-renderer.ts`: shared bark/bump response and shadow receiving; `treeWood=legacy` restores the previous shared wood finish.
- `src/lib/studio/renderer.ts`: matching library bark treatment; dedicated oak study material retained.
- `src/lib/studio/atlas.ts`: ponderosa needle/cedar scale sprays.
- `tests/tree-quality.test.ts`: family selection, texture determinism, horizontal UVs, exact joint continuity and legacy path.
- `visual-lab/trees/quality-pass-2026-11-28.json`: attributed critique, evidence, rejected trial and approval status.

## Validation and cost

TypeScript passed. Seven focused tests passed. The broader check ran 47 tests: 45 passed; two failed. The existing conifer test assumes one nine-vertex card per frond despite the unchanged layered-bough geometry. The large placement test exhausted array allocation while comparing models whose existing spatial species assignment changes with placement seed. [Diagnostic](legacy-check.json) confirms the relevant generator sources equal HEAD and demonstrates the existing species-assignment difference without formatting a huge assertion. These failures were not hidden or edited away.

All 44 isolated beauty/wood views and all 30 environment views retain their before counts for triangles/draw calls. Isolated beauty models use two calls. [Source/metrics](provenance.json), [environment differences](protected/parity.json), [focused test output](targeted-tests.log).

The atlas is 512×256 RGBA, approximately **0.67 MiB** including mipmaps, replacing a 64×64 common bark map in the affected renderer. Bump mapping adds shader texture work. Geometry-count parity is not frame-time or mobile approval. No physical mobile measurement, GPU timing or hardware overdraw measurement was performed.

A software-renderer resource failure interrupted one capture and stopped the old dev server during broader checks. The server was restarted; the blank mangrove capture was rejected and recaptured. Only the repaired images enter the final comparisons.

## Accuracy gaps

[Catalogue audit](catalogue-audit.json): 402 taxa, 25 exact design mappings, 377 fallback mappings in the base mapper, 22 library models, plus separate regional overrides. An exact design mapping is still an artistic prototype, not measured botanical geometry. Regional native range does not verify local occurrence.

Highest remaining issues: (1) fallback architecture and ambiguous shrub/tree sizes, (2) sparse birch/aspen and simplified palm crowns, (3) synthetic close-range bark regularity. Fixing these requires species/habit-specific studies; changing all trees into the same dense, bright crown would reduce accuracy. No catalogue data or approved composition was silently rewritten.

References: [USDA ponderosa](https://plants.sc.egov.usda.gov/DocumentLibrary/plantguide/pdf/pg_pipo.pdf), [USFS paper birch](https://research.fs.usda.gov/treesearch/13730), [EPA mangrove roots](https://www.epa.gov/wetlands/mangrove-swamps). These support limited trait distinctions, not global occurrence claims. Existing user oak and tropical pine concepts were also consulted visually.

## Preview and recovery

Open `http://localhost:3001/explore?lat=47.6062&lon=-122.3321&referenceScene=puget` or any existing environment locally. Add `treeWood=legacy` to compare the old shared wood finish; it does not revert the new cedar/pine atlas. All dedicated model sheets use structural seed 29, appearance garden, fixed camera per model, identical lighting and 640×360 resolution.

Uncommitted source and baseline snapshots are under `source/`; `changes.patch` contains only the four renderer-source edits. The existing generic/diagram rendering routes remain. No commit, push or deployment. Status: experimentally supported, awaiting user review; no new human approval or global artistic rule promotion.
