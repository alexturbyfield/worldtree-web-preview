# Botanical fidelity, records 207–256

Forty-six revised Atelier studies are ready for review. Four records have documented gaps in the evidence for their adult form. [Open the 50-species gallery](../../artifacts/botanical-fidelity/catalogue-207-256/review.html) · [Compare six silhouettes](../../artifacts/botanical-fidelity/catalogue-207-256/comparison.jpg) · [Read the individual decisions](catalogue-207-256.json)

The three eucalypts show the difference between a broad, pale, repeatedly forked river red gum, a darker forest jarrah and mountain ash with a very long clear bole. *Fouquieria fasciculata* stores water in a swollen base below much thinner canes. Caspian locust carries branching trunk spines. The seasonal specimens depict a male silk tassel in winter and alpine laburnum in flower. Most studies represent the leaf-on, nonflowering silhouette.

| Round | Rendered evidence and selection |
|---|---|
| 1 | Built 46 candidates against the two existing display fallbacks. Retained 38 at this stage. The first broom and saxaul hung in solid curtains. The African juniper was overly conical, the larch too narrow, and the lower silhouette of *Fouquieria* too slender. |
| 2 | Tested eight corrections. A wider caudex, thicker articulated shoots and a broader larch crown improved the fitted views. Anchored pendant flower sprays added two seasonal characters in the same draw call. Five finalists use this round. |
| 3 | Tested five targeted changes. Mount Etna broom and black saxaul gained finer lateral shoots distributed along open limbs. Denser outer fans recovered the mature African juniper silhouette from a threadbare second trial. Reverted the two flower-placement changes after some clusters appeared detached against the background. |

## Evidence limits

| Species | Review outcome |
|---|---|
| *Eugenia funkiana* | The name and probable South American origin are recorded. A verified adult habit or informative field voucher is still needed. |
| *Faramea umbellifera* | The Brazilian Flora records unknown habit. Searches under its basionym *Encopea umbellifera* did not establish a mature crown. |
| *Garcinia jelinekii* | The Flora of India flags an imperfect Nicobar collection with detached fruit. A reliable whole-plant observation or new linked material is needed. |
| *Hedlundia neopinnatifida* | The Somerset taxon is documented under *Sorbus neopinnatifida*. The accessible descriptions gave genus-level characters, insufficient to adopt the Slovak whitebeam study for it. |

The *Geoffroea subtropicalis* study uses two field accounts of stature and trunk form. Its authenticated habit photograph remains outstanding. The Paraguayan voucher surfaced by an image search was actually labeled *Parkinsonia*. Similarly, a North Carolina sheet labeled *Indigofera gerardiana* was excluded. A determined Berlin specimen from Upper Wadi Denegen, Socotra, supplied the *I. sokotrana* reference. Two Big Pine Key sheets support the low roundleaf blolly study. One is a tentative determination, and a later Florida treatment includes the form in *Guapira discolor*. All source links and credits are saved by species. [Reference register](../../artifacts/botanical-fidelity/catalogue-207-256/references.json)

## Capture and verification

The gallery compares fixed front, side and wood views at 640 × 360, structure seed 29, garden appearance and still air. The fitted camera shows small specimens clearly. Mountain ash uses a wider matched pair for its front, side and wood views so the crown fits. The original oak-camera trial remains archived. Seed 811 was rendered after freezing the selected source. Its caudex, emergent bole and small shrub shapes persist. The broom and saxaul still show some stiff scaffold limbs and the silk tassel catkins stay subtle. No tuning followed the holdout.

The baseline and every trial round have recoverable snapshots in the batch directory. The changes are in the catalogue profiles, species generator, atlas and the Atelier material’s rendering of the two flowering studies. The renderer selects that material variation only for those species. To reproduce a particular trial, use the corresponding source snapshot in a separate checkout and serve the project at port 3001. Run `node artifacts/botanical-fidelity/catalogue-207-256/capture.cjs final 29` for the selected designs. Trial folders identify the one-based batch indices tested at each round, which the capture script accepts through WILDLOOM_SPECIMENS. WILDLOOM_MOBILE_REVIEW=1 selects the mobile layout.

All 46 finalists reproduced their selected trial images. The 184 views from the previously approved batch and six protected scene views reproduced pixel for pixel. Horizon placement, distant continuation and foreground light remain consistent across the Puget, rainforest and mangrove hero comparisons. The elevated inspections retain their existing visible scene edges. All 46 full-specimen mobile captures used two draw calls. Eastern redcedar was the only increase, from 19,184 to 21,696 triangles. The wider mountain ash view measured 18,888 triangles with both wood and foliage present. Measurements used software WebGL. Physical phone timing remains open. [Verification record](../../artifacts/botanical-fidelity/catalogue-207-256/verification.json) · [Protected scenes](../../artifacts/botanical-fidelity/catalogue-207-256/protected/comparison.jpg)

Direct visual inspection was available. Codex reviewed reference images, screenshots, trial comparisons and the holdout. Only the preceding batch has a new human decision. The working context included AGENTS.md, the visual-review and mobile-budget skills, the visual-quality workflow, Lab policy and reference manifest, the last species decisions, the saved queue and the [user’s approval of records 157–206](feedback-157-206.json).

**Next queue entry** is record 257, *Larix sibirica* (`wcvp:379148`). There are 153 records awaiting their first review.
