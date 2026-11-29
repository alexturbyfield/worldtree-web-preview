# Botanical fidelity, records 157–206

Forty-six revised Atelier studies are ready for human review. Four records have documented evidence gaps. The catalogue has 203 first reviews remaining. [Open the offline gallery](../../artifacts/botanical-fidelity/catalogue-157-206/review.html) · [Compare six silhouettes](../../artifacts/botanical-fidelity/catalogue-157-206/comparison.jpg) · [Read the 50 individual reviews](catalogue-157-206.json)

## Visual decisions

The baseline assigned a mature spreading oak to the two palms, the dragon tree and even a hand-high *Ephedra*. The Saharan cypress used a Douglas-fir. Forty-three initial studies tested which existing broadleaf, shrub and conifer forms could carry the diagnostic traits. Terminal leaf clusters and photosynthetic twig sprays required new generator and atlas options. The existing materials and renderer draw the new forms.

| Round | Observed problem and decision |
|---|---|
| 1 | The Cuban palm fans disappeared edge-on. The gumwoods and Hawaiian lobelioids had thin, spiky terminals. The dragon tree had an open ring of leaf clusters. Retained 33 studies from this round. |
| 2 | Angled fan planes, broader lobelioid leaves, filled interior dragon-tree forks and clustered leaves and spines on *Didierea* improved the silhouettes. A voucher supported four stems for *Elaeocarpus kusanoi*. The gumwoods improved in outline but their leaves dominated the branches. Retained nine studies from this round. |
| 3 | Short secondary forks and smaller leaves separated the gumwood crowns. Deeper radial divisions gave the Cuban palm more legible fans. The original Palauan field note supported a 6 m single-stemmed *Cordia* despite the bushy habit in its Latin diagnosis. Retained all four final trials. |

The references include field photographs, authenticated sheets, descriptions and a historical illustration. A pressed branch can guide leaf arrangement. Adult crown proportions inferred from that material remain provisional in the individual records. *Croton damayeshu* has two detailed flora treatments and lacks an authenticated habit photograph. The two gumwoods still have simplified, evenly spaced leaf clusters. The dragon tree retains a conspicuous central tuft. The scale of *Ephedra fedtschenkoae* makes its fixed-camera image almost disappear. Use **Fit each crown** to see its diverging shoots. [Reference register](../../artifacts/botanical-fidelity/catalogue-157-206/references.json)

| Unresolved species | Evidence needed |
|---|---|
| *Cotoneaster verokotschyi* | A documented upright or spreading adult. The nomenclatural references do not settle the habit. |
| *Diospyros sparsirama* | A determined Angolan plant with adult stature or crown data. |
| *Discocalyx ladronica* | Authenticated type material or reliable field evidence. Fosberg marked the available sheet’s redetermination with a question mark. |
| *Drypetes tomentella* | Material with reliable provenance and adult habit. The taxonomic revision reports cultivated Bogor material, an unlocated type and unknown wild distribution. |

## Reproduction and cost

The batch directory contains the recoverable baseline and the three modeling files at each round. The capture script uses the local Atelier on port 3001. Restore a round’s snapshots in a separate checkout with the same dependencies to reproduce its historical images. Use stage and seed arguments, for example `node artifacts/botanical-fidelity/catalogue-157-206/capture.cjs final 29`. The per-round folders identify the specimens actually tested. WILDLOOM_SPECIMENS accepts their comma-separated one-based batch indices. WILDLOOM_MOBILE_REVIEW=1 selects the mobile-layout capture.

At 640 × 360, the front, side and wood comparisons share a baseline camera, target, field of view, exposure, lighting and garden appearance. The fitted camera preserves aspect ratio and accommodates the smallest subshrubs. The matched views compare scale, and the independently fitted views compare shape. Profile dimensions describe the procedural individual. The recorded bounds measure its geometry in the Atelier scene. Seed 709 was inspected after the source freeze. The small shrub and palm habits held up on that seed. The simple-stemmed *Cyanea* still reads abruptly bare below its crown. No holdout tuning followed.

All 46 training sets reproduced their selected trials. All 180 prior-batch views and six protected scene views reproduced pixel for pixel. Puget, rainforest and mangrove retain their horizon, distant continuation and foreground light framing. The elevated inspections still reveal existing scene boundaries. Each study used two draw calls in the isolated mobile layout. Forty-five used fewer triangles than their fallback. Saharan cypress increased from 19,184 to 31,856. Its layered gray-green crown is the visual gain to weigh against that cost. The timings came from software WebGL. Physical handset performance remains unmeasured. [Verification](../../artifacts/botanical-fidelity/catalogue-157-206/verification.json) · [Protected comparisons](../../artifacts/botanical-fidelity/catalogue-157-206/protected/comparison.jpg)

Direct image interpretation was available. Codex inspected the reference images, before-and-after captures, holdout and protected comparisons. These are agent recommendations. The review used AGENTS.md, the visual-review and mobile-budget skills, the visual-quality workflow, the Lab reference manifest and art-direction policy, prior studies and recorded human decisions. The [previous approval](feedback-107-156.json) covers 45 studies.

**Next queue entry** is record 207, *Esenbeckia runyonii* (`wcvp:2802370`). The next requested checkpoint covers records 207–256.

The user subsequently approved all 46 recommended studies and requested the next 50. [Decision record](feedback-157-206.json)
