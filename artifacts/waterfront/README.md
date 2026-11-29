# Waterfront encounter variants

In Forest Explorer, open **Shape the scene → Waterfront**. Choose **Lake**, **River**, **Ocean**, or **Original setting**. Share an encounter with `waterfront=lake`, `waterfront=river` or `waterfront=ocean`. The scene recipe export stores the selection with its seeds and other presentation settings. Painterly and Performance render the variants. Diagram remains the graphics fallback.

The lake is a still, rounded basin with a wooded far shore. The river curves through the view between two banks. The ocean opens behind a sandy beach, with a left headland and broken waves. The layer fits the water to the authored view, carves the existing terrain, clears inundated plants and adds seeded shore stones and grasses. The planar reflection reuses its render target at a stationary camera. Water ripples respect reduced motion and coexist with the Weather and Time of day settings. These are designed landscape variants.

## Visual review

The supplied concepts guided the open left and foreground approach, flanking trees, reflective lake, bending river and open ocean. Source baseline `1adc678` and its matching Puget and Georgia renders are recoverable. The captures keep the hero camera, seeds and 16:9 aspect ratio, with water time set to 2.75 seconds.

| Round | Evidence and decision |
| --- | --- |
| [1](round-1) | Major. Lake and river silhouettes read, but bare banks and a sharp sea headland made them look cut out. Test physical shoreline dressing, a sloped ridge and fewer, broken foam crests. |
| [2](round-2) | Lake and river gained bank rocks and low plants. Ocean gained a sloped headland and broken foam. Major transfer issue. Georgia's low camera saw little of the distant water. Test a closer footprint based on eye height. Reduce bright cloud reflection in ocean water to clarify the blue horizon. |
| [3](final) | Retain the three variants for review. The ocean reflection reads bluer, and the river is visible in the [Georgia transfer](final-transfer). In the [holdout during rain](final-holdout), the low camera and foreground cover still reduce the river to a thin band. The primary agent interpreted the rendered images. |

The review considered the horizon, distant continuation and foreground light and shadow. The foreground land path and shade framing are retained. Close reflections use a reduced-resolution texture, so distant reflected foliage has limited detail.

The original Puget and Georgia images match their baselines pixel for pixel. All three Puget variants use the original hero position, orientation and field of view. [Puget comparison](puget-waterfront-comparison.jpg) · [Verification](verification.json)

The Georgia river render in a 390 × 844 touch layout reported 22 calls and about 902,000 triangles in the captured frame, compared with 27 calls and 1.52 million triangles for the original. Those totals include the visual effect of removing submerged plants. The reflection uses a 384 × 192 target in that layout and reuses it between renders at a stationary camera. Camera motion can add a reflection pass. The measurement used software WebGL. [Control, cache and export check](control-verification.json)

Use the existing probe with the development app on port 3001.

```powershell
$env:WILDLOOM_WATERFRONT_OUTPUT='artifacts/waterfront/verify'
node artifacts/waterfront/capture.cjs puget:original,puget:lake,puget:river,puget:ocean
node artifacts/waterfront/capture.cjs georgia:original,georgia:river mobile
```
