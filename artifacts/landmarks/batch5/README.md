# Batch 5 visual review

The five additions bring the registry to 26 landmarks including Grand Canyon. Each link in the gallery enters a seeded 3D scene. Map and discovery markers read the same profile and rendered medallion. Human approval is pending.

[Hero photographs and Wildloom renders](comparison.jpg)

The Lab captured seed 73 with wind disabled, the original daylight preset and HDR effects enabled. Hero frames use 1280 × 720. Alternate cameras use 640 × 360. Timings include software WebGL rendering and synchronous canvas readback on Chromium with SwiftShader. They are single observations. Hardware frame rates remain unmeasured.

## antelope

A narrow shaft crosses the dark cleft. Warm cross-bedded shelves sweep into the light from either side. Opened the roof slot, widened the near bend and integrated dust density along the viewing ray so the shaft fades into the chamber. The sky slot reads wider and the walls redder than the selected photograph. The beam is a bounded single-scattering approximation.

Hero reference by Jarek Tuszyński. [Source photograph](https://commons.wikimedia.org/wiki/File:Upper_Antelope_Canyon,_2013_-_07.jpg) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) · [Rendered hero](antelope-hero-73-1280.webp) · [Alternate view](antelope-inspection-73-640.webp)

9 draw calls, 86,008 triangles, 930 ms render and readback.

## vatnajokull

The blue vault wraps a dark gravel apron and leads the eye toward a small bright exit. Added roof scallops at two smaller scales and gravel across the outwash floor. Reduced the gravel count after checking render cost. The reference contains finer fracture networks and stronger backlighting. Absorption and screen-space transmission approximate multiple scattering.

Hero reference by Sindragn. [Source photograph](https://commons.wikimedia.org/wiki/File:Ice_Cave_in_Brei%C3%B0armerkurj%C3%B6kull_2018.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) · [Rendered hero](vatnajokull-hero-73-1280.webp) · [Alternate view](vatnajokull-inspection-73-640.webp)

12 draw calls, 347,552 triangles, 2173 ms render and readback.

## grand-prismatic

Concentric blue, turquoise and orange bands sit within pale sinter. Rust-colored drainage channels lead toward the wooded bank. Joined the near basin and wooded hinterland in a continuous terrain surface, clearing the intersection through the blue center. Added branching runoff pigments. Reference runoff fans are longer and the forest band darker. Steam uses static translucent puffs. The cooling profile is illustrative.

Hero reference by Clément Bardot. [Source photograph](https://commons.wikimedia.org/wiki/File:Grand_Prismatic_Spring.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) · [Rendered hero](grand-prismatic-hero-73-1280.webp) · [Alternate view](grand-prismatic-inspection-73-640.webp)

64 draw calls, 252,526 triangles, 1015 ms render and readback.

## giant-forest

Red-brown columns of unequal girth frame a shaded opening. Repeated trunks establish scale behind the nearest buttresses. Turned the key across the boles, added fine bark fibers, and replaced faceted ground clumps with divided fern fronds. Crown transitions and trunk spacing are more regular than in the grove photograph. This was the most expensive software render.

Hero reference by Original uploader was Davigoli at en.wikipedia. [Source photograph](https://commons.wikimedia.org/wiki/File:Giant_Forest.jpg) · [Public domain](https://commons.wikimedia.org/wiki/File:Giant_Forest.jpg) · [Rendered hero](giant-forest-hero-73-1280.webp) · [Alternate view](giant-forest-inspection-73-640.webp)

11 draw calls, 508,434 triangles, 4418 ms render and readback.

## dallol

Lemon-yellow rims separate olive pools from a rust-red field. Low mineral chimneys carry the eye to the horizon. Replaced round deposits with tapered mineral clusters and added thin ledges to the pool margins. The source contains much coarser crust and a flatter horizon. The green water and pool layout represent the photographed field approximately.

Hero reference by A.Savin. [Source photograph](https://commons.wikimedia.org/wiki/File:ET_Afar_asv2018-01_img46_Dallol.jpg) · [FAL](http://artlibre.org/licence/lal/en) · [Rendered hero](dallol-hero-73-1280.webp) · [Alternate view](dallol-inspection-73-640.webp)

8 draw calls, 189,894 triangles, 719 ms render and readback.

## Navigation and regression checks

The landmark suite checked all 26 activation boundaries, direct URLs, thumbnail pairs and reference records. A seed-73 Deadvlei daylight capture at 640 × 360 matched the approved HDR deployment in every pixel channel. Each Batch 5 map preview linked to its registered HDR scene, and an ordinary encounter 0.02 degrees north of each center offered its discovery marker.

- [Upper Antelope Canyon](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/explore?lat=36.8619&lon=-111.3743&habitat=forest&seed=73&wind=0&lightEffects=both&landmark=antelope) · [Map](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/?lat=36.8619&lon=-111.3743&selectedLandmark=antelope)
- [Vatnajökull Ice Caves](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/explore?lat=64.08&lon=-16.39&habitat=forest&seed=73&wind=0&lightEffects=both&landmark=vatnajokull) · [Map](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/?lat=64.08&lon=-16.39&selectedLandmark=vatnajokull)
- [Grand Prismatic Spring](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/explore?lat=44.5251&lon=-110.8382&habitat=forest&seed=73&wind=0&lightEffects=both&landmark=grand-prismatic) · [Map](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/?lat=44.5251&lon=-110.8382&selectedLandmark=grand-prismatic)
- [Giant Forest](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/explore?lat=36.562&lon=-118.749&habitat=forest&seed=73&wind=0&lightEffects=both&landmark=giant-forest) · [Map](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/?lat=36.562&lon=-118.749&selectedLandmark=giant-forest)
- [Dallol](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/explore?lat=14.2416&lon=40.2994&habitat=forest&seed=73&wind=0&lightEffects=both&landmark=dallol) · [Map](https://worldtree-web-preview-cl2boajcu-alex-turbyfield.vercel.app/?lat=14.2416&lon=40.2994&selectedLandmark=dallol)
