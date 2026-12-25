"""Makes models/moon.webp, the moon in js/bigmoon.js, from two maps of NASA's CGI Moon Kit (https://svs.gsfc.nasa.gov/4720):
  python3 tools/moon.py lroc_color_poles_1k.jpg ldem_3_8bit.jpg models/moon.webp
Left half: the colors of the near side, seen from straight ahead with north up. Right half: how steep the ground is, to the
east in red and to the north in green, 12 steps for each step of height from one dot of the map to the next. 128 is flat."""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

color, height = (np.asarray(Image.open(name).convert(mode)).astype(float) for name, mode in zip(sys.argv[1:3], ("RGB", "L")))
D = 400
R = D / 2 - 1
y, x = np.mgrid[0:D, 0:D]
u, v = (x - D / 2 + 0.5) / R, (D / 2 - 0.5 - y) / R
pull = 0.9999 * np.minimum(1, 1 / np.sqrt(np.maximum(u * u + v * v, 1e-9)))  # the corners repeat the edge
u, v = u * pull, v * pull
w = np.sqrt(1 - u * u - v * v)
lat, lon = np.arcsin(v), np.arctan2(u, w)


def seen(a):
    rows, cols = a.shape
    return map_coordinates(a, [(0.5 - lat / np.pi) * rows - 0.5, (lon / (2 * np.pi) + 0.5) * cols - 0.5], order=3, mode="nearest")


height = gaussian_filter(height, 0.6)
narrow = np.cos(np.linspace(np.pi / 2, -np.pi / 2, height.shape[0]))[:, None].clip(0.2)
calm = np.clip(w / 0.4, 0, 1) ** 1.5  # near the edge the slopes would only flicker
east, north = seen(np.gradient(height, axis=1) / narrow) * calm, seen(-np.gradient(height, axis=0)) * calm
left = np.stack([seen(color[..., i]) for i in range(3)], -1)
right = np.stack([128 + east * 12, 128 + north * 12, np.full_like(east, 128)], -1)
Image.fromarray(np.concatenate([left, right], 1).clip(0, 255).astype(np.uint8)).save(sys.argv[3], quality=82, method=6)
