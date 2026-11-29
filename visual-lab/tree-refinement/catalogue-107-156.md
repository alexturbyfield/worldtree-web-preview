# Botanical fidelity, records 107–156

The fifty reviews run from Gaspé serviceberry through western redbud. Forty-five revised studies await human review. Five records retain the current display fallback while their mature architecture remains unresolved. The catalogue now has 253 first reviews outstanding. [Open the specimen gallery](../../artifacts/botanical-fidelity/catalogue-107-156/review.html) · [Compare six silhouettes](../../artifacts/botanical-fidelity/catalogue-107-156/comparison.jpg)

## Visual decisions

The oak fallback turned low woody plants into spreading trees with a heavy central fork. It also hid two very different silhouettes, the barrel-shaped trunk of Queensland bottle tree and the leafless, hanging green twigs of adult weeping tree broom. The closed Douglas-fir fallback gave Atlas cedar and cedar of Lebanon nearly the same outline. The selected studies give the first cedar a tapered upper crown and the second broader, more horizontal platforms. Both retain some overly regular shelf spacing.

| Round | Rendered evidence and decision |
|---|---|
| 1 | Thirty-nine prototypes explored basal shoot groups, exposed boles, hanging green cords, layered conifers and diagnostic leaf shapes. Seventeen of the selected studies reproduce this round. The shrub templates inherited mahogany buttresses, most visibly on serviceberry and *Atraphaxis*. The broom cords nearly disappeared at catalogue scale. These trials are saved. |
| 2 | Twenty-five trials corrected the inherited roots, redistributed foliage among bush stems, gave broom twigs enough width to survive alpha testing, and introduced four studies supported by additional descriptions. Twenty selected studies reproduce this round. The sagebrush still read as dark green and the manzanita foliage hid the red wood. |
| 3 | Eight targeted studies. A local foliage pigment override brought gray-green plants closer to the reference photographs. Opening the manzanita revealed its stems. Downy birch gained upper foliage, scrub wild olive became taller, and two voucher labels supplied specimen measurements for *Aspidosperma reductum* and *Calpocalyx atlanticus*. All eight are recommended with the species-level caveats recorded in the gallery. |

Source accounts are linked for all 50 records. Forty-seven have inspected reference photographs, including nine photographed vouchers. The two Siberian birches lack authenticated photographs. Kostermans' original description gives dimensions and branch and leaf characters for *Caryodaphnopsis poilanei*, so its study could proceed with a provisional crown despite the missing photograph. The linked sources retain the photographers' credits. [Botanical sources](../../artifacts/botanical-fidelity/catalogue-107-156/references.json) · [Species evidence, measurements and decisions](catalogue-107-156.json)

| Open record | Evidence that would change the decision |
|---|---|
| *Aristogeitonia limoniifolia* | Gossweiler's material and Prain's description establish variable leaflet number. A measured individual or whole-tree view is needed to choose the supporting trunk and crown. |
| *Asimina manasota* | A documented Manasota individual with stem bases, open crown and scale would resolve the shrub versus small-tree choice. The commonly repeated tree height in the Florida Extension account concerns common pawpaw. |
| *Betula aculeata* | A determined Siberian individual showing the trunk and mature crown would establish whether the available birch silhouettes fit. |
| *Betula duriuscula* | The nomenclatural record does not establish the adult branching habit or bark color. A field image tied to the name or a measured voucher remains necessary. |
| *Bursera dubia* | The type and revision support five to seven leaflets and raise a possible hybrid origin. The available material does not establish the bark or architecture of a typical adult. |

## Reproduction and verification

The gallery opens from disk. Use **Matched front**, **Matched side** or **Branch scaffold** for size comparisons at one camera. **Fit each crown** shows the branching of small shrubs more clearly. **Unseen seed 557** shows the same study after its source was frozen. Runtime previews open in Tree Atelier when the project runs at port 3001.

The baseline and each round have separate source snapshots. To reproduce a historical round, restore its four TypeScript snapshots in a separate checkout with the same project dependencies. Run the batch capture script against that checkout's dev server at port 3001 with stage and seed arguments. The species-specific round folders identify the trial subset, which the script accepts through WILDLOOM_SPECIMENS as comma-separated, one-based batch indices. Seed 29, garden appearance, still air, consistent illumination and 640 × 360 output were used throughout. All three fixed views match the baseline camera, target, field of view and exposure. Agent visual-content interpretation was available. The primary reviewer inspected the actual reference images, model screenshots, diagnostic atlas crops, protected comparisons and the frozen holdout. [Foliage details](../../artifacts/botanical-fidelity/catalogue-107-156/foliage/comparison.jpg) · [Verification record](../../artifacts/botanical-fidelity/catalogue-107-156/verification.json)

All 45 finalists used two draw calls in the isolated mobile-layout render. Nootka cypress has the largest relative increase, from 19,184 to 28,606 triangles. Atlas cedar increases to 20,906. The other 43 cost fewer triangles than their display fallback. Measurements used software WebGL. Frame intervals are recorded for context and physical phone performance remains unmeasured.

The Puget, rainforest and mangrove hero and inspection images matched their baselines pixel for pixel. The foreground light, horizon placement and distant continuation are preserved in the hero views. Elevated inspections still reveal the original bounded scene edges. All 168 images from the previous batch's 42 recommended studies and all 148 images from the earlier 37 approved studies also reproduced. [Protected-scene comparisons](../../artifacts/botanical-fidelity/catalogue-107-156/protected/comparison.jpg)

The review used AGENTS.md, the visual-review and mobile-budget skills, the visual-quality workflow, Lab reference manifest and art-direction policy, prior species review records, the existing queue and the user's two fir selections. Species designs, specimen geometry, the painted leaf atlas and the Atelier foliage material are the four modeling files changed. The encounter mappings continue to use their existing paths.

**Next queue entry** — record 157, *Chamaebuxus balansae*, wcvp:2714576. The requested 50-record checkpoint is ready for human review.

The user subsequently approved the 45 recommended studies and requested the next 50. [Decision record](feedback-107-156.json)
