# Cork oak and Mexican yellow pine

## Diagnosis recorded before modifying growth

Seed 29 on the same Atelier plinth, viewed from the front, side and with the leaves hidden. The native encounter models, materials and deterministic growth functions are used as the baseline.

**Quercus suber.** The low fork and thick winding branches of the retained artist-directed specimen read clearly from the front. From the side, the crown collapses into a narrow fan. Most sprays sit at the ends of similarly elevated shoots. The pronounced flared root ends in isolation belong partly below ground in the encounter. Preserve the muted pigment and bark. Test one additional forward scaffold that occupies some of the empty depth with branch-supported foliage. The Stanford open specimen also illustrates a taller possible habit. It does not invalidate the short, open-grown reference selected by the user.

**Pinus oocarpa.** The baseline has strips of foliage on long, nearly horizontal spokes. Viewed from either angle, there is a hole around the leader and the top is as wide as the middle. The Michoacán reference has an uneven, rounded outer crown, tapered upper branches and ascending terminal tufts with visible wood below. The Sonora stand shows narrower, more crowded specimens. Test a wider, uneven mid-crown and foliage attached to lateral shoot ends, preserving the site's pine pigment and bark assets.

## Photographs

| Species and subject | Evidence and attribution |
|---|---|
| Cork oak habit | Lathrop Library, cultivated Stanford tree, adult stature, exact age unknown. [Sairus Patel, specimen photograph](https://trees.stanford.edu/images/Quercus/QUEsub-lathrop.jpg) |
| Cork bark | Escondido Road, Stanford. Thick broken cork surface. [Sairus Patel, 2018](https://trees.stanford.edu/images/Quercus/QUEsub-escondido-b.jpg) |
| Cork foliage | Same campus location. Small leathery leaves, pale undersides and an acorn. [Sairus Patel, 2018](https://trees.stanford.edu/images/Quercus/QUEsub-escondido-l-f.jpg) |
| Pine habit | 12 m specimen east of Uruapan, Michoacán. Full light, irregular upper silhouette. [C. J. Earle, 2005](https://www.conifers.org/pi/pi/o/oocarpa02.jpg) |
| Pine stand | Forest along Mex-16 in Sonora. Crowding affects lateral growth. [C. J. Earle, 2007](https://www.conifers.org/pi/pi/o/oocarpa07.jpg) |
| Pine foliage | Foliar unit from the Uruapan specimen. Slender elongated needles emerging in bundles along shoots. [C. J. Earle, 2005](https://www.conifers.org/pi/pi/o/oocarpa06.jpg) |
| Pine bark | Uruapan specimen. Long broken reddish-grey plates. [C. J. Earle, 2005](https://www.conifers.org/pi/pi/o/oocarpa04.jpg) |

Cork oak has persistent, small leathery leaves. Older bark has deep fissures. Harvest history changes its colour and surface. Keep the intact cork treatment for this unmanaged specimen. [International Dendrology Society](https://www.treesandshrubsonline.org/articles/quercus/quercus-suber/) · [Stanford account](https://trees.stanford.edu/ENCYC/QUEsuber)

The pine species account describes trees up to about 35 m tall, with an open irregular crown, spreading branches and long needles usually in fascicles of five. Variation between solitary specimens and stands is substantial. The Lab uses these observations for mature growth forms. Regional field evidence and selected-point occurrence remain separate. [Gymnosperm Database, C. J. Earle](https://www.conifers.org/pi/Pinus_oocarpa.php)

## Matched render review

The [comparison](../../artifacts/botanical-fidelity/cork-oocarpa/comparison.png) uses seed 29. Front, side and branch-only images are available for each tree in the [capture folder](../../artifacts/botanical-fidelity/cork-oocarpa/). Each species uses its own common camera, exposure and light across versions. The images show the isolated specimen with ground shadows off. A second structural seed, 83, was inspected after freezing the studies.

| Study | Visible result | Seed 29 triangles, before and after | Decision and limitation |
|---|---|---:|---|
| Cork oak | The side view gains a low lateral mass supported by a readable fifth limb. The front fork, pigments and original terminal sprays are preserved. | 18,048 to 22,104 | Retain for review. The new leading limb ends in a small isolated tuft and its sweep is pronounced. |
| Pinus oocarpa | The baseline's sparse horizontal tiers give way to a fuller, irregular mid-crown, an identifiable leader and taper near the top. | 8,376 to 24,360 | Retain for review. Terminal sprays still read as little clumps. The overall outline is fairly symmetrical. |
| Guanacaste spray option | Finer gaps are visible at the crown edges. Much of the crown interior looks the same at encounter scale. | 29,496 in both | Keep optional. The evidence for switching the default is weak. |

The pine's [47,672-triangle trial](../../artifacts/botanical-fidelity/cork-oocarpa/oocarpa/first-study-29/front.png) was too expensive for the visible return. Simplifying the terminal wood and reducing each terminal group to five sprays retained the larger crown masses. The final pine uses 25,120 triangles at seed 83. All three seed-29 specimens used two draw calls each. These are submitted triangles and calls for the isolated trees. Physical mobile frame time and fill rate remain unmeasured.

The Atelier now mounts the native regional models on its existing plinth, can isolate the branches, and shares a permalink with version, seed and growth control. The oak slider varies forward scaffold reach. The pine slider varies lateral development. The [procedural tree grammar](../procedural-tree-grammar.json) records the observed effects and their species limits. The new rules carry experimental or proposed status. All three studies await a human decision.

**Reproduction and checks.** Base revision `d15ee46`, local experimental files identified in [source provenance](../../artifacts/botanical-fidelity/cork-oocarpa/provenance.json). The capture folder includes camera records, raw images, the comparison script and [browser validation](../../artifacts/botanical-fidelity/cork-oocarpa/validation.json). Mediterranean and tropical pine-oak hero and inspection images exactly matched their frozen captures. TypeScript and 19 focused Node tests passed. The browser check exercised the catalogue, fallback disclosure, model toggle, branch isolation and permalink. The procedural maintainer visually inspected the renders. No independent reviewer or human approval is recorded.

**Loaded guidance.** Project AGENTS, Lab workflow and art-direction policy, existing species evidence and tree grammar, foliage-study, visual-review and mobile-budget. Native models use the existing ecological mapping. The studies change procedural rules and controls. No statistical training was performed.
