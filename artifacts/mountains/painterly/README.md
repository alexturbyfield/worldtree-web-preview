# Painterly geographic mountains

The target is the painted surface and depth of the existing [Puget](../../lighting-effects/baseline/puget-original.png), [Alpine](../../../public/assets/alpine-backdrop/distant-ridges-v1.png), and [Andean](../../../public/assets/andean-puna/distance.png) backdrops. The first geographic renderer showed vague texture, evenly shaded snow and visible kinks in the skyline.

[Matched scene comparisons](comparison.jpg) · [Final frames and exact view settings](final/) · [Saved source and previous frames](baseline/)

| Round | Hypothesis and inspected evidence | Decision |
| --- | --- | --- |
| 1 | Use a separate terrain normal and curvature map with existing Puget brushwork. The Himalayan peaks gained light and shadow separation. The isolated Alpine slopes still looked horizontally smeared. | Major material issue. Replace the planar projection and use separate rock, snow and ground paint. [Images](round-1/) |
| 2 | Project hillside brushwork onto two upright axes and the terrain plane. Sample more DEM points on nearby ridges and remove procedural vertex displacement. In the Alps and Antarctica, fractured rock and snow patches follow the faces. The open MacDonnell and Alpine valley floors showed elongated strokes. | Major on open views. Reduce brush contrast on flatter surfaces and add shading in sheltered ravines. [Images](round-2/) |
| 3 | Limit the strongest paint to slopes and shade valleys where opposing shoulders shelter the ground. The Swiss and Himalayan frames separate the stage, exposed faces, and snowy peaks. The Australian and polar images retain distinct palettes. | Retained for user review. Some low-angle ground still shows elongated texture. Coarse global data produces broader rock faces than the authored references. [Images](final/) |

Captures use a 640 × 360 canvas, fixed weather and water clocks, reduced motion, and seed 29. Before and after retain the same view transforms. Holdouts used Alpine rain, moonlight and river reflections with seed 317 and a close Cascade view with seed 118. Both protected Puget scenes were pixel-identical to their saved baselines. In the software-rendered mobile layout the mountain terrain used one draw. In the Alps and Himalayas the mesh is 20,608 triangles, up from 18,032. The finish uses a 512 × 512 relief texture and a shared 512 × 512 brush atlas on that path. Physical-device frame time remains unmeasured. [Holdouts](holdout/) · [Protected scenes](protected/)

The brush masks come from the existing Andean artwork. In source pixels the crop rectangles are (1430, 168, 1640, 278) for snow, (1460, 335, 2080, 459) for rock, and (40, 530, 640, 686) for ground. The crops use a Lanczos resize to 512 × 512 and grayscale autocontrast with a 2% cutoff. Those masks become the red, green and blue channels of the WebP. The optional `mountainFinish=legacy` setting selects the previous geographic material, which also serves as the fallback if the brush atlas fails to load.
