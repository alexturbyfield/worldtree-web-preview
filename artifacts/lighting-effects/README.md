# Optional lighting effects

Forest Explorer exposes **Shape the scene → Lighting effects**. Choose **Off**, **Bloom**, **Volumetric light**, or **Bloom and volumetric light**. Links use `lightEffects=bloom`, `lightEffects=volumetric`, or `lightEffects=both`. Scene recipe downloads include the selected effect. The presets work with the existing time-of-day, waterfront and weather settings.

Bloom softly spreads bright highlights. Volumetric light uses the scene depth to stop at visible surfaces and samples the existing directional shadow map, so the canopy and landscape break up the illuminated air. The effects share one reduced-resolution gather, then composite over the scene. The mobile budget uses nine shadow samples and the desktop budget uses fifteen. The 390 × 844 touch-layout check used software WebGL and a 240 × 135 effects buffer at the fixed capture size. The Georgia frame went from 19 to 21 draw calls and gained four triangles. Physical mobile frame rate remains unmeasured. Graphics without HDR render-target support use the original path. Diagram remains the simpler fallback.

## Visual Learning Lab

The recoverable source baseline is `f1fb08e`. Puget's sunset sky and clearing provide the highlight comparison, and Georgia's enclosing trees reveal the depth and shadow response. All pairs hold the camera, scene seed and atmosphere settings. [Baseline images](baseline) · [Matched comparison](comparison.jpg)

| Pass | Evidence and decision |
| --- | --- |
| [1](round-1) | Major. The combined sunset washed out parts of the tree line, and a few square dark edge artifacts appeared on bright sky. Bloom alone was very faint. Test lower forward scattering, a stronger highlight response, and rejection of invalid radiance before the blur. |
| [2](round-2) | Retain. The revised sunset preserves the foreground shade and the midground shows soft, tree-shaped bands in the light. Bloom stays concentrated in the brightest areas. The dark blocks no longer appear in the inspected edge crop. Georgia keeps the darker near trees and gains separation in the woodland behind them. |

The primary agent inspected the imagery and compared horizon, continuation and foreground framing. Original Puget and the accepted seed 116 river rendered pixel-identically with the setting off. The unseen seed 117 test pairs the effect with Moonlight and the river reflector. [Protected renders](protected) · [Holdout](holdout) · [Verification](verification.json) · [Control check](control-verification.json)

Use the capture probe with the development app on port 3001.

```powershell
node artifacts/lighting-effects/capture.cjs puget:original:sunset,puget:bloom:sunset,puget:both:sunset
node artifacts/lighting-effects/capture.cjs georgia:original,georgia:volumetric,georgia:both mobile
```
