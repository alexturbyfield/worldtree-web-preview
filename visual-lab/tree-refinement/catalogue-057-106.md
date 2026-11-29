# Botanical fidelity, records 057–106

The 50 catalogue entries run from tawa to *Alstonia odontophora*. I recommend 42 revised Atelier studies and retention of two existing fallback models for their overall silhouettes. Six cases remain unresolved. [Open the 50-species review](../../artifacts/botanical-fidelity/catalogue-057-106/review.html) · [Compare six silhouettes](../../artifacts/botanical-fidelity/catalogue-057-106/comparison.jpg)

The user subsequently selected the existing fallbacks for both firs and authorized the next 50 records. Four evidence-limited cases remain open from this batch. [Decision record](feedback-057-106-firs.json)

## Visual decisions

All 50 originally mapped to oak, Douglas-fir, pine or acacia. Three especially visible mismatches were the low oak where Brazil nut needs a tall clear bole, the full fir cone where adult rimu carries hanging branchlets high above the ground, and a spreading oak crown where Madagascar ocotillo carries leaves along spiny succulent stems. The revised studies distinguish all three in both front and side views.

| Round | Visible result and decision |
|---|---|
| 1 | Species profiles separated the adult rimu, tall dipterocarps and upright succulent from their generic fallbacks. Paired mopane leaflets and the shared petiole of horse chestnut and trumpet tree required dedicated atlas shapes. Several conifers showed too much bare scaffold, the eucalypt crowns were compact, and woody succulent branches were too thin. Twenty-seven selected studies reproduce this round. |
| 2 | Cross-plane foliage restored volume to hinoki and Sitka spruce, but neither silver-fir trial matched its field photograph. The second succulent study has thicker arms and closer leaf pairs. Wider heads distinguish Brazil nut and tualang from taller, narrower forest individuals. Separate bark stockings distinguish blackbutt and Sydney blue gum. Four additional studies followed the hybrid and East Usambara records after reviewing the taxonomic and voucher evidence. Nine selected studies reproduce this round. |
| 3 | Opening the gums' outer foliage exposes the upper scaffold. The low fork of crape myrtle shows through after moving sprays toward the ends of its branches. An older stone pine has upward-reaching limbs ending in a shallow cap. Aleppo pine has more irregularly spaced masses. Six selected studies reproduce this round. |

The source photographs establish different traits. A flower close-up supports a seasonal state. A herbarium sheet can establish leaf and twig structure. Neither establishes the whole mature crown. Botanical descriptions were paired with inspected photographs for 49 entries. Five of those used herbarium photographs. The *Alnus glutipes* account and synonyms yielded no authenticated photograph. *Allophylus brevipes* is additionally complicated by the provenance on the original material. Sources and photo credits accompany each entry. Third-party photographs were inspected separately and linked. [Species evidence and decisions](catalogue-057-106.json) · [Reference records](../../artifacts/botanical-fidelity/catalogue-057-106/references.json)

| Outcome | Reason |
|---|---|
| Retain the current Japanese cedar and coigüe fallbacks | The cedar trial stacked dense clumps. The coigüe trial replaced the existing broad irregular outline with a generic upright head. Neither trial earned retention. Each fallback still lacks species-level foliage detail. |
| Defer Pacific silver fir and Himalayan fir | Sparse trial sprays exposed too much wood. Extra tufts restored volume but did not resolve the flattened branch structure. Both trials are saved. |
| Defer *× Sorbaronia jackii*, *Allophylus brevipes*, *Alnus glutipes* and *Alstonia odontophora* | Habit or identification evidence remains inadequate for choosing a mature scaffold. The specific missing evidence is recorded individually. |

## Reproduction and cost

The Atelier profiles are opt-in. The source changes live in the catalogue designs, species generator and atlas. The Lab's matched capture and offline review tools were reused. The two stages of the prior human decision are documented separately in the [feedback record](feedback-007-056.json). That approval covers the selected versions and original models in batch 007–056.

All meaningful comparisons used structural seed 29, appearance `garden`, still air, matched lighting and exposure, and a 640 × 360 frame. Front, side and scaffold comparisons share the saved baseline cameras. The habit view fits each crown independently. The four largest emergents also have wider matched pairs because the initial oak camera clipped the upper crown. In the viewer, use “Fit each crown” to examine shrubs at a readable size. Baseline, individual trial and final tree source snapshots are saved alongside the PNGs and camera records. To reproduce a round, overlay its archived source files, removing the archival .txt suffix, in an isolated copy of the same working tree. [Capture script and evidence](../../artifacts/botanical-fidelity/catalogue-057-106/)

I visually inspected reference and render images. After the source freeze, seed 433 preserved the succulent columns, rimu's high head, the two gum bark patterns and the umbrella of the stone pine. Some emergent broadleaf crowns still converge on similar masses. White pine shows regular layers, and the hybrid shrub loses its basal structure behind leaves. Seed 433 was held out from tuning. The comparison is an artist review of stylized specimens.

All 42 studies used two draw calls in the 390 × 844 mobile layout. Measurements include actual buffer size, triangle count, pixel ratio, shadow state and 15 sampled frame intervals on Chromium software WebGL. Hardware phone frame time remains unmeasured. Eight studies use roughly 17–45 times as many triangles as their inexpensive pine or acacia fallback. Eastern white pine is the largest relative increase at 460 to 20,906 triangles. Sitka spruce has the largest absolute mesh at 39,756 triangles. These remain isolated Atelier models. [Per-species costs](catalogue-057-106.json)

All 148 previously approved study views reproduced exactly. The six encounter and inspection images of Puget, rainforest and mangrove matched their saved pixels. Their horizons, foreground lighting and distant layers remain as captured, including exposed scene bounds in elevated inspection. TypeScript and the four targeted tree tests passed. [Protected views](../../artifacts/botanical-fidelity/catalogue-057-106/protected/comparison.jpg)

The next queue entry is Gaspé serviceberry, *Amelanchier gaspensis*, `wcvp:2940222`. **303 of 409 records await their first documented review.** The next 50 entries are saved in order. [Checkpoint](progress.md)
