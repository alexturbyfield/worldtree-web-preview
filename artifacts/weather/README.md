# Weather in composed encounters

In Forest Explorer, open **Shape the scene → Weather** and choose **Rain**, **Snow**, or **Fog**. **Scene weather** restores the original view. The URL supports `weather=rain`, `weather=snow`, and `weather=fog`. Scene recipe exports include the effective preset. Painterly and Performance use the same weather layer. Diagram remains the graphics fallback.

Rain uses angled streaks, cool overcast light, wet ground sheen and shallow-looking pools with animated ripples. Snow uses drifting flakes, a silver-blue palette, patchy ground cover and surface deposits that favor the upper portions of foliage, branches and rocks. Fog has a denser low bank behind the foreground and through the midground. Precipitation and its surface coverage are repeatable from the scene seed and preset. The accumulation is an art-directed surface state, with no elapsed-time buildup or melt. Ripples and precipitation respect reduced motion.

## Visual Learning Lab

The user's rain concept guided the muted forest, shallow reflections and low haze. The snow concept guided the blue-gray light, white ground and bough deposits with greenery underneath. The composed Puget hero view holds the scene seed, individual tree seeds, camera and aspect ratio across comparisons. The recoverable source baseline is commit `8e8e890`. Baseline images were copied from the time-of-day milestone before editing.

| Round | Visible evidence and decision |
| --- | --- |
| [1](round-1) | Major. Rain haze flattened the foreground and the broad pale pools looked icy. Snow whitened the whole crown and flakes barely read. Test tighter pooling and cap masks, thinner haze and more visible precipitation. The software render drew 910 rain streaks or 590 flakes. |
| [2](round-2) | Rain regained dark wet ground, layered silhouettes, and smaller reflections. Fog retained foreground texture and a distinct low bank. Minor. Snow still hid too much green and its 720 flakes were small. Retain rain and fog. Test a tighter bough cap and a larger flake profile. |
| [3](final) | Retain the revised snow as a prototype. Its 790 flakes read against the storm sky and more of the bough silhouette shows beneath the caps. Baseline rocks and canopy texture retain their procedural styling. The primary agent inspected the screenshots. Human visual approval is pending. |

The weather layer preserves the authored horizon and ridge placement. The haze separates near and distant silhouettes while weather-specific lighting changes the foreground shadows. Existing artwork supplies the cloud shapes. Rain sheen is an approximation whose pools favor near-flat ground. Snow patches preserve the underlying vegetation and soil textures.

The original Puget, Georgia and Sundarbans hero frames matched their saved baselines pixel for pixel. Forcing `weather=snow` at the Sundarbans location produced the same pixels and offered no Snow choice. Rain transferred there with visible ground pools and the existing tidal reflection. The 390 × 844 touch layout added one draw call for precipitation with a lower total triangle count after replacing the old sky. The mobile cost check used software WebGL. The live control check covered animation under Moonlight, JSON export, reset and Diagram fallback. [Puget comparison](puget-weather-comparison.jpg) · [Verification](verification.json) · [Control check](control-verification.json)

To reproduce the captures, run the app on port 3001 and use the browser probe below. It sets time to 2.75 seconds with wind and automatic weather animation disabled and keeps the authored camera at 16:9. The suffixed holdout is Georgia seed 83, rendered after the last surface and particle changes.

```powershell
$env:WILDLOOM_WEATHER_OUTPUT='artifacts/weather/verify'
node artifacts/weather/capture.cjs puget:original,puget:rain,puget:snow,puget:fog
node artifacts/weather/capture.cjs georgia:original,georgia:rain,georgia:snow mobile
```

## Snow eligibility

The bundled mask uses the coldest of the twelve 1991–2020 monthly means from NOAA GHCN+CAMS land surface air temperature. The eligibility threshold is 7.5 °C, allowing for short cold spells in a month whose typical temperature is above freezing. The half-degree grid provides a regional screening rule for the Snow option and direct URLs. Missing land cells are excluded. The grid can miss microclimates, isolated peaks and rare snow events. It provides climate plausibility for rendering, with no live weather feed. Data provided by NOAA PSL, Boulder, Colorado, USA. [Dataset description and citation](https://psl.noaa.gov/data/gridded/data.ghcncams.html) · [Source NetCDF](https://downloads.psl.noaa.gov/Datasets/ghcncams/air.mon.mean.nc)

Regenerate the checked-in mask with `python scripts/studies/weather-snow-mask.py <path-to-air.mon.mean.nc>` using NumPy and netCDF4. The import runs offline from the supplied file and adds no app dependencies.
