# HDR lighting review

Wildloom's painterly explorer now extracts excess scene luminance into a multiscale bloom pyramid. The renderer runs the existing beauty pass, shadow-aware atmospheric gather, bloom filters and one final display transform. Open **Shape the scene → Lighting studio** to change the look or inspect it. **Natural cinematic** uses ACES Filmic. For **Dramatic golden hour**, the preset selector also selects Sunset.

## Why bloom was weak

The old beauty and gather targets already used RGBA16F. Three rendered scene lighting in linear space into those targets. Lighting in the explorer used ACES and a base exposure of 1.12, with overrides from weather and time of day. The principal loss occurred in the bright pass. Dividing RGB by max(1, luminance) gave very bright sources roughly unit luminance. The filter then sampled several rings in a single low-resolution buffer and applied a fixed gain of 0.48. A separate sanitization step capped channels at 16. The final shader used depth to decide which pixels received tone mapping, which also exempted distant terrain at some camera ranges. Landmark links and historical captures explicitly selected effects off. Some capture scripts also called renderer.render directly, bypassing the displayed composite.

## Light and materials

The exposure control multiplies the authored exposure. Sun and scattering settings scale the active weather and time of day. Albedo and leaf atlas textures tagged sRGB are decoded by Three. Elevation, normals, depth and masks are data. Shaders working on the linear intermediate receive the renderer's linear output transform. Finite positive HDR samples retain the range supported by half floats. The extraction computes excess Rec. 709 luminance with a quadratic soft knee and preserves the source hue. A weighted low-pass pyramid distributes the extracted light over the requested radius. Bloom is added before ACES or AgX. The screen material performs the final sRGB conversion once. A woodland readback exposed one isolated near-white sample at approximately 32,752 linear units. Its bloom produced a rectangular flare beside a distant tree. The gather now checks very bright samples against a four-neighbor envelope before blurring. The original HDR buffer remains available to the luminance diagnostics. The repeated woodland capture shows the tree edge cleanly. The first held-out seed, 61, then revealed the same failure exactly at the framebuffer boundary. A clamped lookup was counting the suspect pixel as its own neighbor. Extraction now requires two supporting directions. The [rejected boundary case](../../artifacts/hdr-lighting/holdout-61/rejected-edge.webp) and [repeat render](../../artifacts/hdr-lighting/holdout-61/woodland-aces.webp) are retained for comparison. The frozen second holdout shows a clean clearing with shadowed foliage framing both sides. [Unseen seed 104](../../artifacts/hdr-lighting/holdout-104/woodland-aces.webp)

Desktop adds a small procedural linear HDR sky and sun probe for physically based materials when the scene has no authored environment. Three prefilters it for different surface roughnesses. Economy lighting uses hemispheric sky and ground fill. Reflective waterfronts add a sun glint tied to the view, rippled surface normal, and active sun. Cluster-normal foliage cards and the botanical library have directional, view-dependent transmission; authored painted vegetation shaders retain their individual shading models. The sunset sun, moon and sunward cloud highlights can exceed unit radiance.

## Controls and recipes

The scene URL records the preset, parameters, quality and diagnostic view. Scene export includes the resolved numeric lighting profile. Landmark and regional registry entries accept both a partial `hdr` object and per-time overrides in `timeLighting`, keyed by `original`, `sunset` and `moonlight`. Resolution order is candidate, environment, time of day, then explicit URL fields. An example profile fragment is shown below.

```json
{"hdr":{"operator":"aces","bloom":true,"strength":0.32,"threshold":1.08,"radius":0.88,"knee":0.38,"exposure":1,"environment":0.55,"sun":1,"transmission":0.85,"scattering":1},"timeLighting":{"moonlight":{"strength":0.24,"threshold":1.25}}}
```

The luminance diagnostic maps −6 to +4 stops relative to linear 1 to grayscale. The over-range mask is white above 1. Bloom-only displays the isolated contribution through the selected output transform. Final composite restores the normal view. Diagnostic output is rendered from the active scene.

## Quality and scope

| Lighting | Gather resolution per axis | Blur levels | Atmospheric steps | Environment |
|---|---:|---:|---:|---|
| Desktop | 55% | 3 | 15 | Filtered HDR probe and sky fill |
| Mobile / economy | 44% | 2 | 9 | Sky fill |
| Unsupported HDR target | Direct rendering | 0 | 0 | Authored scene lights |

Automatic quality respects mobile, software rendering and the performance renderer. The custom compositor checks float renderability and framebuffer completeness. The standalone tree studio and diagram renderers use their existing pipelines. Painted skies, dry ground and shaded vegetation can legitimately produce very little bloom. The terrain still approximates small rock detail and vegetation shadows vary by material.

## Matched visual review

The Lab captured the original composite, Natural cinematic with ACES and the same configuration with AgX at 640 × 360. The camera, seed 29, weather, time, wind and viewport are fixed within each row. The baseline uses source revision `2cdde62` with a shader variable rename to let the woodland ground compile. The recorder waits for scene assets, mountain relief and the authored sky, then reads the displayed composite. Each underlying WebP and its renderer counters are available with the sheets.

[Seven matched environments](../../artifacts/hdr-lighting/lighting-review.jpg) · [Three sunset candidates and diagnostics](../../artifacts/hdr-lighting/candidates-and-diagnostics.jpg)

| Scene | Visual assessment |
|---|---|
| Woodland | ACES retains the difference between the sunlit clearing and individual dark conifers. The pale cloud mass loses some of its original gold. |
| Hoh rainforest | Ferns remain distinguishable against the red litter and the canopy still frames the brighter background. AgX softens the shade enough to reduce separation between the trunks. Bloom has little effect under this canopy. |
| Savanna | The gold grass and distant green crowns read separately. ACES keeps the cloud bank luminous, though its warm internal modeling is less pronounced than in the original. |
| Torres del Paine | Snow and dark granite keep their boundaries. ACES preserves the turquoise shore and contrast between the grassy ridge and distant peaks. AgX softens the water color. |
| Deadvlei in daylight | The orange dune, pale pan and black wood remain distinct. The restrained daylight bloom preserves the clay texture and the thin distant branches. |
| Deadvlei at sunset | Warm light wraps the sunward cloud edge and the sun shines through the branches. The isolated contribution stays concentrated in the sky. The projected tree shadows retain their long, readable shapes. |
| Deadvlei at night | The moon is luminous over a cool, readable pan. ACES gives the nearest tree a stronger silhouette and retains the separation between the hills. |

Natural cinematic with ACES is the preview default. It preserves warm–cool separation across the collection. AgX provides a gentler cloud shoulder with lower contrast in vegetation and mineral colors. Painterly luminous brightens the clearing and softens the transition around the sun. Dramatic golden hour gives the warm ground and projecting shadows the greatest emphasis. The sunset grades are intentionally close. The user approved the HDR preview on December 3, 2026. The approval covers the preview at source commit `c821628`, with Natural cinematic and ACES as its default.

## Measured cost

The WebGL2 disjoint timer measured three complete, warmed frames per quality mode at 640 × 360 in Deadvlei. Each mode ran separately. The test machine exposes ANGLE Vulkan with SwiftShader software rasterization. These samples validate relative costs on this runner. Physical desktop and mobile frame budgets still need device measurements.

| Quality | Draw calls | GPU timer median | Sample range |
|---|---:|---:|---:|
| Direct fallback | 5 | 137 ms | 99–156 ms |
| Mobile | 9 | 188 ms | 177–194 ms |
| Desktop | 10 | 267 ms | 231–375 ms |

The desktop run created a filtered environment probe. Mobile used sky fill and one fewer blur target. Suppressing the float color-buffer extension produced a ready scene with direct rendering. Scene-specific JSON beside each capture records a separate single-frame observation and mesh counts.

To reproduce, start the explorer at localhost port 3001 and run `node scripts/studies/capture-hdr.cjs after` followed by `node scripts/studies/measure-hdr.cjs`. Set `LANDMARK_CHROMIUM` to select an installed browser. The capture script also accepts `before` against a baseline server selected with `WORLDTREE_TEST_URL`. TypeScript and the landmark test suite passed.

The hosted preview runs source commit `c821628`. A browser opened the deployed sunset scene, confirmed Natural cinematic and ACES, switched to Bloom only in Lighting studio and loaded the saved diagnostic URL back to a ready frame. [Open the verified preview](https://worldtree-web-preview-pqz4iby95-alex-turbyfield.vercel.app/explore?landmark=deadvlei&lat=-24.758&lon=15.29&lightEffects=both&timeOfDay=sunset&lightingStyle=natural)
