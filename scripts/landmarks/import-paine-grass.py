"""Extract tileable tussock and short steppe detail from the licensed Paine hero photo."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def material_crop(source, bounds):
    # The coordinates refer to the 1200-pixel-wide reference review.
    ratio = source.width / 1200
    image = source.crop(tuple(round(value * ratio) for value in bounds))
    rgb = np.asarray(image.resize((512, 512), Image.Resampling.LANCZOS), dtype=float) / 255
    luminance = rgb @ [.24, .59, .17]
    relief = (luminance - gaussian_filter(luminance, 32)) / (luminance.std() + .01)
    return relief, rgb


def periodic(channel):
    # Crossfade the borders to the opposite half, independently on each axis.
    for axis in (0, 1):
        u = np.arange(channel.shape[axis]) / channel.shape[axis]
        blend = np.clip((np.abs(u - .5) - .28) / .18, 0, 1)
        blend = blend * blend * (3 - 2 * blend)
        if axis == 0:
            blend = blend[:, None]
        channel = channel * (1 - blend) + np.roll(channel, channel.shape[axis] // 2, axis) * blend
    return channel


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photo', type=Path)
    parser.add_argument('--output', default='public/data/landmarks/paine-steppe.webp')
    args = parser.parse_args()
    photo = Image.open(args.photo).convert('RGB')
    blades, rgb = material_crop(photo, (1050, 572, 1198, 652))
    turf, _ = material_crop(photo, (728, 376, 915, 417))
    ledges, _ = material_crop(photo, (2, 418, 202, 470))
    straw = (rgb[:,:,0] - rgb[:,:,1]) * 4.2 + rgb[:,:,0] * .63
    # R: blade relief, G: hummock and stone texture, B: dry blade distribution.
    channels = [.5 + .22 * blades, .5 + .20 * turf + .075 * ledges, straw]
    output = np.stack([periodic(c) for c in channels], axis=2)
    Image.fromarray(np.uint8(np.clip(output, 0, 1) * 255)).save(args.output, lossless=True, method=6)
