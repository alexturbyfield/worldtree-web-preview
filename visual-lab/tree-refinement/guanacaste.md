# Guanacaste · Enterolobium cyclocarpum (Jacq.) Griseb.

## Diagnosis before editing

I inspected the retained dry-forest hero, isolated at its actual scale, from the front and side and with foliage hidden. The baseline uses encounter seed 29. Its crown has the spread and low fork expected in an open-grown specimen. Three discrepancies dominate the comparison.

1. The wide front view has a dipped, hollow centre and almost level ends. In the open-grown photograph several unequal ascending limbs fill the upper middle of a rounded, spreading crown. The woodland specimen carries its crown higher.
2. The baseline trunk terminates abruptly among short, pinched-looking forks. The photographs show long load-bearing limbs, unequal forks and visible space beneath the outer branches. Fine terminal twigs can be simplified at encounter distance.
3. The side view reads as a pale granular veil. The photographs retain dark, connected leaf masses behind a finely divided surface. Their grey, lengthwise-fissured bark also differs from the baseline's warm cork-like bands.

## Six photographic references

| View | Attribution and conditions | Evidence |
|---|---|---|
| [Open-grown habit](https://crtrees.org/wp-content/uploads/2024/04/pic00020.jpg) | Trees of Costa Rica’s Pacific Slope, developed open site. Age unreported. | Crown broader than tall, deep enough to conceal much of the upper scaffold. |
| [Woodland habit](https://crtrees.org/wp-content/uploads/2024/04/pic00022.jpg) | Same identified species account, wooded setting. Age unreported. | More clear stem and steeper forks where light comes from overhead. |
| [Limb and foliage](https://crtrees.org/wp-content/uploads/2024/04/img_2808-e1712439457751.jpg) | Same species account, under-crown view. | Fine sprays overlap the upper side of massive, irregular limbs. |
| [Upper leaf](https://www.acguanacaste.ac.cr/paginas_especie/magnoliophyta/fabaceae/enterolobium_cyclocarpum/e_cyclocarpum29%20setiembre98/98-ACG-PI-d-2286.jpg) | Área de Conservación Guanacaste, species account by Masís and colleagues. | Bipinnate leaves with paired small leaflets. |
| [Voucher bark](https://floradigital.acguanacaste.ac.cr/voucher/BioBot00450) | ACG BioBot00450, R. Espinoza collection, Sector Santa Rosa, 257 m, 2008-09-08. Image BB002276. | Grey-brown, finely fissured surface. |
| [Heritage specimen](https://heritagetrees.nparks.gov.sg/heritagetrees/ht-2001-11/) | NParks, photograph by Hazri Boey. Cultivated at Fort Canning Park, Singapore. Recorded height 17.9 m and girth 5.94 m. | Unequal spreading arms support a high, shaded canopy. |

The [Costa Rican field account](https://crtrees.org/species-accounts/enterolobium-cyclocarpum/) describes trees around 25–35 m. The [ACG account](https://www.acguanacaste.ac.cr/paginas_especie/magnoliophyta/fabaceae/enterolobium_cyclocarpum/e_cyclocarpum29%20setiembre98/e_cyclocarpum29set98.html) links broad low branching to access to lateral light. Use clear stem and lateral reach as independent modeling controls. The NParks specimen illustrates a large girth at a shorter height. Avoid prescribing a universal diameter, exact crown ratio or pronounced buttresses. These photographs inform the study and are not distributed as tree textures.

## Provenance

Loaded project AGENTS.md, Visual Learning Lab workflow and art-direction policy, retained region preferences, foliage study, visual review and mobile budget instructions. Baseline, photo files and capture settings are under artifacts/botanical-fidelity/guanacaste. The original mounted specimen is the regional renderer’s seed-29 hero, which lacks an Atelier preset. The new authoring model is opt-in.
## Procedural comparison and decision

[Matched front, side and scaffold renders](../../artifacts/botanical-fidelity/guanacaste/review.png) · [Woodland-grown specimen, framed](../../artifacts/botanical-fidelity/guanacaste/woodland/framed.png) · [Second open-grown seed](../../artifacts/botanical-fidelity/guanacaste/variation/front.png) · [Isolated leaf](../../artifacts/botanical-fidelity/guanacaste/leaf-detail.png).

**Botanical fidelity.** The retained tree spread widely but lost its upper centre from the front. The candidate has a low, subtly flared grey trunk, substantial lateral forks, upright inner shoots and branch-tip sprays distributed through a domed crown. At seed 29 its approximate generated envelope is 31 m wide and 20 m tall. The woodland variant reaches roughly 26 m tall and 24 m wide and carries its lowest forks higher. These are authoring dimensions. Leaf pairs and pinnae are reduced in number at this scale. The shared bark treatment suggests fissures at normal distance but does not reproduce the chipped surface of an old bole.

**Artistic review by the implementation agent.** All three rounds were inspected at 640 × 360 in front, side and scaffold views. The preserved baseline and the candidate use the same camera positions, exposure, key, hemisphere, background and scene units. Seed 29 enters each generator through its native seed pathway. The region tree was isolated from the retained scene because it had no prior Atelier profile.

| Round | Hypothesis and visible evidence | Decision |
|---|---|---|
| [1](../../artifacts/botanical-fidelity/guanacaste/first-candidate/front.png) | Supporting rising and lateral shoots fills the central void. The dome reads from both sides, but its dark surface looks solid and its lower limbs radiate at similar heights. 34,104 triangles. | Keep hierarchy, revise foliage and branching. Major. |
| [2](../../artifacts/botanical-fidelity/guanacaste/second-candidate/front.png) | Fewer overlapping sprays brighten the interior. Lower outer terminals expose layers, but several form a detached-looking shelf at the same elevation. 29,496 triangles. | Reject the discrete lower-tier rule. Major. |
| [3](../../artifacts/botanical-fidelity/guanacaste/after/front.png) | Vary outer fork elevation continuously around the tree. The lower limbs connect back into the dome, and the side view retains openings with substantial branches underneath. Fine sprays still merge into oversized leaf-shaped patches, especially at the side. | Retain for human review. Crown architecture is the strongest improvement. |

**Technical review.** Matched open-grown seed 29 fell from 207,480 to 29,496 submitted triangles across two draw calls in both cases, an 85.8% reduction. The branch scaffold grew from 5,880 to 17,976 triangles. The candidate uses 1,440 curved foliage sprays across 288 attached groups. Alpha sampling and overlapping surfaces still have a cost. Device frame time and mobile fill rate remain unmeasured. Seed 41 produced a different scaffold and 34,314 triangles. The taller woodland variant exceeds the common front camera at its apex, so a separately framed view is included. Primary and secondary limbs remain more regular than the photographs, and this study represents a leaf-on tree. Flowers and ear-shaped pods are outside this checkpoint.

**Tooling and checks.** The opt-in species uses the existing hierarchy builder, bark atlas, curved foliage surfaces and Atelier lighting. The editor now exposes habitat, trunk fork height, lateral crown reach, a repeatable growth permalink, leaf and spray inspection, and branch-only review. The global ecology mapping and the retained dry-forest renderer remain separate from this experiment. TypeScript and nine focused tests passed. Browser checks exercised habitat switching, branch isolation, permalink reload and leaf/spray previews. The retained dry-forest hero and elevated regression captures matched their previous pixels. No physical mobile device was tested.

**Reproduction.** From the workspace, run the dev server on port 3001 and open [the local Atelier](http://localhost:3001/lab?study=guanacaste-v1&structure=29&appearance=garden). Run `node artifacts/botanical-fidelity/guanacaste/capture.cjs before after woodland variation` for the fixed-camera set. Source hashes and the base revision are in [provenance](../../artifacts/botanical-fidelity/guanacaste/provenance.json). The capture scripts and original render records accompany the images.

**Files.** The study is in `src/lib/studio/guanacaste.ts` with opt-in bindings in `groups.ts`, `atlas.ts`, `renderer.ts` and `src/components/TreeLaboratory.tsx`. Validation is in `tests/guanacaste-study.test.ts`. The resumable catalogue is in `visual-lab/tree-refinement/queue.json` and its reconciler is `scripts/studies/tree-refinement-queue.ts`.

**Outstanding decision.** Accept this architecture or request a finer crown surface before continuing to cork oak. Human botanical and artistic approval remain pending.

## Follow-up · divided leaf spray

Seed 29, open-grown, same structure and pigment. The [previous spray](../../artifacts/botanical-fidelity/guanacaste/after/side.png) and [divided spray](../../artifacts/botanical-fidelity/guanacaste/divided/side.png) were inspected side by side. Three diverging shoots in the atlas produce more finely divided crown edges, especially at the far left. The interior still reads as overlapping patches. Both use 29,496 triangles and two calls. The [second seed](../../artifacts/botanical-fidelity/guanacaste/divided-83/front.png) remains recognizable. This is an optional Atelier texture treatment pending human review. [Open specimen](http://localhost:3001/lab?study=guanacaste-v1&structure=29&appearance=garden&spray=divided).
