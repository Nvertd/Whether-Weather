"""Makes resorts/<id>/model.glb, the 3D model of a resort:  python tools/model.py hakuba-goryu [mask.png]

resorts/<id>/source.json tells what belongs to the resort: `lifts`, its lifts as {name on the map: name on the page}, and if need be
`areas` instead of `lifts` for a mountain that several resorts share, with the lifts of each resort under its id,
`skip`, runs on the map that aren't its own, by name, `runs`, its own ones far from its lifts, by name, `winding`, how many times longer than the straight way a run without a name can be (1.6), `trees`, how many at most, and `square`, the satellite's map square, for an area that isn't in SQUARE. Then: node tools/pack.mjs resorts/<id>/model.glb
With a second name it only draws the runs that it found into that picture, over the winter pictures from space.

Lifts and run lines: OpenStreetMap through Overture Maps. Terrain: Copernicus DEM GLO-30. Shapes of the runs: snow in clear winter pictures of Sentinel-2.
Trees: ESA WorldCover and the darkness in those pictures. All of it lies open on S3. The credits below have to stay in the model.
Needs numpy, scipy, scikit-image, shapely, pyarrow and rasterio.
"""
import json, math, os, struct, sys
from concurrent.futures import ThreadPoolExecutor
os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
import numpy as np, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq, rasterio, shapely
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT
from rasterio.warp import Resampling
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import Delaunay, cKDTree
from skimage import measure, morphology
from skimage.draw import line as straight
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

VSCALE = 1.7     # how much taller than real
GRID = 32        # m between the corners of the ground
MARGIN = 95      # m of ground around the runs and lifts
FOOT = 80        # m from the lowest ground down to the bottom of the block
TREES = 6500     # at most, or phones get slow
REACH = 85       # m from its line on the map that a run can be wide to each side
NEAR = 3500      # m from the middle of the resort. A lift farther away with one of the names, such as "Pair 1", is another resort's
PIXEL = 5.0      # m of a picture's dot after stretching
# Clear winter days, by the satellite's map square
DAYS = {"53SQA": ["2024/3/S2B_53SQA_20240330_0_L2A", "2025/3/S2B_53SQA_20250325_0_L2A", "2024/3/S2A_53SQA_20240315_0_L2A"],
        "54STF": ["2024/3/S2A_54STF_20240315_0_L2A", "2024/2/S2A_54STF_20240214_0_L2A", "2026/3/S2B_54STF_20260317_0_L2A"],
        "54TWN": ["2023/3/S2A_54TWN_20230328_0_L2A", "2024/3/S2B_54TWN_20240327_0_L2A", "2026/4/S2C_54TWN_20260401_0_L2A"]}
SQUARE = {"Hakuba Valley": "53SQA", "Shiga Kogen": "54STF"}
CREDIT = ("Terrain: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. "
          "Lifts and run lines: © OpenStreetMap contributors, Overture Maps Foundation (ODbL). Run shapes and trees: contains modified Copernicus Sentinel data {years}; "
          "© ESA WorldCover project / contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (CC BY 4.0).")

who, picture = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
home = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "resorts", who)
source = json.load(open(f"{home}/source.json"))
whose = {lift: id for id, some in source.get("areas", {}).items() for lift in some}  # the resort of each lift, on a mountain that several share
if whose:
    source["lifts"] = {lift: name for some in source["areas"].values() for lift, name in some.items()}
text = open(f"{home}/resort.js").read()
lat, lon = json.loads("[" + text.split("\n  at: [")[1].split("]")[0] + "]")
area = text.split('area: "')[1].split('"')[0]
square = source.get("square") or SQUARE[area]


# ---- the map
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
AROUND = lon - 0.06, lat - 0.05, lon + 0.06, lat + 0.05
RELEASES = "overturemaps-us-west-2/release/"
release = max(f.path for f in s3.get_file_info(fs.FileSelector(RELEASES)) if f.type == fs.FileType.Directory)


def features(kind):
    """What the map holds around the resort: (name, class, tags, shape in degrees)."""
    west, south, east, north = AROUND
    def read(path):
        file = pq.ParquetFile(s3.open_input_file(path))
        names = [file.metadata.schema.column(i).path for i in range(file.metadata.num_columns)]
        at = {k: names.index(f"bbox.{k}") for k in ("xmin", "xmax", "ymin", "ymax")}
        found = []
        for n in range(file.metadata.num_row_groups):
            has = {k: file.metadata.row_group(n).column(i).statistics for k, i in at.items()}
            if has["xmin"].min > east or has["xmax"].max < west or has["ymin"].min > north or has["ymax"].max < south:
                continue
            table = file.read_row_group(n, columns=["geometry", "bbox", "names", "class", "source_tags"])
            side = lambda k: pc.struct_field(table["bbox"], k)
            found += table.filter(pc.and_(pc.and_(pc.less(side("xmin"), east), pc.greater(side("xmax"), west)), pc.and_(pc.less(side("ymin"), north), pc.greater(side("ymax"), south)))).to_pylist()
        return found
    paths = [f.path for f in s3.get_file_info(fs.FileSelector(f"{release}/theme=base/type={kind}")) if f.path.endswith(".parquet")]
    with ThreadPoolExecutor(16) as pool:
        rows = [row for found in pool.map(read, paths) for row in found]
    return [((r["names"] or {}).get("primary") or "", r["class"], dict(r["source_tags"] or []), shapely.from_wkb(r["geometry"])) for r in rows]


RIDES = {"chair_lift", "gondola", "cable_car", "mixed_lift"}
aerial = [f for f in features("infrastructure") if f[1] in RIDES and f[3].geom_type == "LineString"]
near = lambda shape: math.hypot((shape.centroid.x - lon) * 111320 * math.cos(math.radians(lat)), (shape.centroid.y - lat) * 111132) < NEAR
mine = [f for f in aerial if f[0] in source["lifts"] and near(f[3])]
missing = set(source["lifts"]) - {f[0] for f in mine}
assert not missing, f"not on the map: {missing}"
lows = shapely.total_bounds([f[3] for f in mine])
lat0, lon0 = round((lows[1] + lows[3]) / 2, 4), round((lows[0] + lows[2]) / 2, 4)
r0 = math.radians(lat0)
KX = 111412.84 * math.cos(r0) - 93.5 * math.cos(3 * r0)
KZ = 111132.95 - 559.85 * math.cos(2 * r0)
flat = lambda shape: shapely.transform(shapely.force_2d(shape), lambda c: np.c_[(c[:, 0] - lon0) * KX, -(c[:, 1] - lat0) * KZ])  # x east, z south, in m

own = unary_union([flat(f[3]) for f in mine])
others = unary_union([flat(f[3]) for f in aerial if f not in mine] or [Point(1e6, 1e6)])
lines = []
for name, kind, tags, shape in features("land_use"):
    if kind != "downhill" or shape.geom_type != "LineString" or name in source.get("skip", []):
        continue
    g = flat(shape)
    middle = g.interpolate(0.5, normalized=True)
    winding = g.length / max(1, Point(g.coords[0]).distance(Point(g.coords[-1])))
    ours = name in source.get("runs", []) or np.mean([own.distance(p) <= others.distance(p) for p in (g.interpolate(t, normalized=True) for t in np.linspace(0, 1, 9))]) > 0.5 and own.distance(middle) < 500
    major = winding < (2 if name else source.get("winding", 1.6)) and "林道" not in name and "迂回路" not in name and g.length > 150 and tags.get("piste:grooming") != "backcountry"
    if ours:
        print("run " if major else "out ", name or "-", tags.get("piste:difficulty"), round(g.length), round(winding, 2))
    if ours and major:
        lines.append(g)

# ---- the pictures, on a grid of latitude and longitude
x0, z0, x1, z1 = unary_union([own, *lines]).buffer(MARGIN + 320).bounds
W, E, N, S = x0 / KX + lon0, x1 / KX + lon0, lat0 - z0 / KZ, lat0 - z1 / KZ
ww, hh = round((x1 - x0) / PIXEL), round((z1 - z0) / PIXEL)
grid = from_bounds(W, S, E, N, ww, hh)


def seen(address, how=Resampling.bilinear):
    with rasterio.open(address) as file, WarpedVRT(file, crs="EPSG:4326", transform=grid, width=ww, height=hh, resampling=how) as warped:
        return warped.read(1)


def tile(base, step=1):
    la, lo = math.floor(lat0 / step) * step, math.floor(lon0 / step) * step
    return base.format(la=la, lo=lo)


root = f"https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/{square[:2]}/{square[2]}/{square[3:]}/"
with ThreadPoolExecutor(8) as pool:
    days = list(pool.map(lambda d: seen(f"{root}{d}/B04.tif").astype(float), DAYS[square]))
    cover = pool.submit(seen, tile("https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{la:02d}E{lo:03d}_Map.tif", 3), Resampling.nearest).result()
snow = np.median([d / np.percentile(d, 97) for d in days], 0)
bright = gaussian_filter(snow, 0.8)
dots = lambda p: np.stack([(p[:, 1] - z0) / PIXEL, (p[:, 0] - x0) / PIXEL], 1)
place = lambda rc: np.stack([rc[:, 1] * PIXEL + x0, rc[:, 0] * PIXEL + z0], 1)

name = tile("Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM")
with rasterio.open(f"https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif") as file:
    window = rasterio.windows.from_bounds(W - 0.004, S - 0.004, E + 0.004, N + 0.004, file.transform).round_offsets().round_lengths()
    ground, T = gaussian_filter(file.read(1, window=window, boundless=True).astype(float), 0.6), file.window_transform(window)


def height(p):
    p = np.atleast_2d(p)
    return map_coordinates(ground, [((-p[:, 1] / KZ + lat0) - T.f) / T.e - 0.5, ((p[:, 0] / KX + lon0) - T.c) / T.a - 0.5], order=1)


# ---- runs: the lines from the map, as wide as the snow in the pictures
seed = np.zeros((hh, ww), bool)
for g in lines:
    q = np.clip(dots(np.array([g.interpolate(s).coords[0] for s in np.arange(0, g.length, 4)])).round().astype(int), 0, [hh - 1, ww - 1])
    seed[q[:, 0], q[:, 1]] = True
away = distance_transform_edt(~seed) * PIXEL
seed = away < 11
run = morphology.opening(((bright > 0.62) & (away < REACH)) | seed, morphology.disk(2)) | seed
label = measure.label(run)
run = np.isin(label, np.unique(label[seed]))
run = gaussian_filter(run.astype(float), 1.3) > 0.5
run = measure.label(~run, connectivity=1)
small = np.bincount(run.ravel()) <= 60
small[0] = False
run = (run == 0) | small[run]  # tiny holes are filled
label = measure.label(run)
large = np.bincount(label.ravel()) >= 300
large[0] = False
run = large[label]
if picture:
    from PIL import Image
    gray = (np.clip(snow, 0, 1) ** 0.7 * 255).astype("uint8")
    rgb = np.stack([gray] * 3, -1)
    rgb[run ^ morphology.erosion(run)] = [255, 80, 0]
    for g in own.geoms if hasattr(own, "geoms") else [own]:
        a, b = dots(np.array([g.coords[0], g.coords[-1]])).round().astype(int)
        rgb[straight(*a, *b)] = [0, 160, 255]
    Image.fromarray(rgb).save(picture)
    sys.exit()
shape = Polygon()
for p in sorted((Polygon(place(c - 0.5)).buffer(0) for c in measure.find_contours(np.pad(run.astype(float), 1), 0.5) if len(c) > 8), key=lambda p: -p.area):
    shape = shape.symmetric_difference(p)  # holes are cut out, islands put back
shape = shape.buffer(-3).buffer(6).buffer(-3).simplify(2.5)

# ---- the ground: everything skied or ridden, and a margin
out = unary_union([shape, own]).buffer(MARGIN + 300).buffer(-300)
if out.geom_type != "Polygon":
    out = unary_union([shape, own]).buffer(MARGIN + 700).buffer(-700)
if out.geom_type != "Polygon":
    out = max(out.geoms, key=lambda p: p.area)
out = Polygon(out.exterior).simplify(6)
around = lambda ring, step: np.array([ring.interpolate(t).coords[0] for t in np.linspace(0, ring.length, max(4, round(ring.length / step)), endpoint=False)])
edge = around(out.exterior, 24)
rims = np.vstack([around(r, 11) for p in getattr(shape, "geoms", [shape]) for r in [p.exterior, *p.interiors] if r.length > 60])
rims = rims[shapely.contains_xy(out.buffer(-8), *rims.T)]
left, top, right, low = out.bounds
gx, gz = np.meshgrid(np.arange(left, right, GRID), np.arange(top, low, GRID * 0.87))
gx = gx + (np.arange(gx.shape[0]) % 2)[:, None] * GRID / 2
inner = np.stack([gx.ravel(), gz.ravel()], 1)
inner = inner[shapely.contains_xy(out.buffer(-14), *inner.T)]
inner = inner[cKDTree(rims).query(inner)[0] > 11]
outline, points = Polygon(edge), np.vstack([edge, inner, rims])
net = Delaunay(points)
faces = net.simplices[shapely.contains_xy(outline, *points[net.simplices].mean(1).T)]
a, b, c = (points[faces[:, k]] for k in range(3))
turn = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
faces, turn = faces[abs(turn) > 1], turn[abs(turn) > 1]
faces[turn > 0] = faces[turn > 0][:, ::-1]  # face up
tall = height(points)
on = LinearNDInterpolator(net, tall)
surface = lambda x, z: float(np.nan_to_num(on(x, z), nan=float(height((x, z))[0])))
corners = np.c_[points[:, 0], tall, points[:, 1]]
base = math.floor((tall.min() - FOOT) / 10) * 10.0

white = faces[shapely.contains_xy(shape, *points[faces].mean(1).T)]
used, index = np.unique(white, return_inverse=True)
runs = corners[used] + [0, 1.8, 0], index.reshape(-1, 3)

n = len(edge)
rim, foot = corners[:n], corners[:n].copy()
foot[:, 1] = base
centre = outline.centroid
walls = []
for k in range(n):
    m = (k + 1) % n
    walls += [[k, k + n, m], [m, k + n, m + n], [2 * n, m + n, k + n]]
walls, sides = np.array(walls), np.vstack([rim, foot, [[centre.x, base, centre.y]]])
u, v, w = sides[walls[0]]
nose = np.cross(v - u, w - u)
probe = (u + v + w) / 3 + nose / np.linalg.norm(nose) * 2
if shapely.contains_xy(outline, probe[0], probe[2]):
    walls = walls[:, ::-1]  # face out

# ---- trees: where the land cover says trees and the winter pictures are dark enough
rng = np.random.default_rng(7)
most = source.get("trees", TREES)
step = 15.5
gx, gz = np.meshgrid(np.arange(left, right, step), np.arange(top, low, step))
woods = np.stack([gx.ravel(), gz.ravel()], 1) + rng.uniform(-0.45, 0.45, (gx.size, 2)) * step
woods = woods[shapely.contains_xy(out.buffer(-12), *woods.T) & ~shapely.contains_xy(shape.buffer(9), *woods.T) & ~shapely.contains_xy(own.buffer(13), *woods.T)]
q = np.clip(dots(woods).astype(int), 0, [hh - 1, ww - 1])
dense = np.clip((0.66 - bright[q[:, 0], q[:, 1]]) / 0.2, 0, 1) * (cover[q[:, 0], q[:, 1]] == 10)
woods = woods[rng.random(len(woods)) < dense * 0.75]
possible = len(woods)
woods = woods[rng.permutation(possible)[:most]]
tree_v, tree_f = [], []
for i, (x, z) in enumerate(woods):
    y, r, tip, start = surface(x, z), rng.uniform(5.5, 8), rng.uniform(13, 21), rng.uniform(0, 6.28)
    tree_v += [[x, y + tip, z]] + [[x + r * math.cos(start + k * math.pi / 2), y - 3, z + r * math.sin(start + k * math.pi / 2)] for k in range(4)]
    tree_f += [[i * 5, i * 5 + 1 + (k + 1) % 4, i * 5 + 1 + k] for k in range(4)]


# ---- lifts: a cable and two stations each
def cable(p, r):
    v, f = [], []
    for i in range(len(p) - 1):
        along = (p[i + 1] - p[i]) / np.linalg.norm(p[i + 1] - p[i])
        side = np.cross(along, [0, 1, 0])
        side /= np.linalg.norm(side)
        over, k = np.cross(side, along), len(v)
        for q in (p[i] - along * r * 0.5, p[i + 1] + along * r * 0.5):
            v += [q + r * (math.cos(t) * side + math.sin(t) * over) for t in (np.arange(4) * math.pi / 2 + math.pi / 4)]
        for s in range(4):
            t = (s + 1) % 4
            f += [[k + s, k + 4 + s, k + t], [k + t, k + 4 + s, k + 4 + t]]
        f += [[k, k + 1, k + 2], [k, k + 2, k + 3], [k + 4, k + 6, k + 5], [k + 4, k + 7, k + 6]]
    return np.array(v), np.array(f)


def station(x, z, s, h):
    y, q = surface(x, z), [(-s, -s), (s, -s), (s, s), (-s, s)]
    f = [[4, 6, 5], [4, 7, 6]]
    for k in range(4):
        m = (k + 1) % 4
        f += [[k, k + 4, m], [m, k + 4, m + 4]]
    return np.array([[x + i, y - 12, z + j] for i, j in q] + [[x + i, y + h, z + j] for i, j in q]), np.array(f)


def joined(pieces):
    v, f, count = [], [], 0
    for corners_, faces_ in pieces:
        v.append(corners_)
        f.append(faces_ + count)
        count += len(corners_)
    return np.vstack(v), np.vstack(f)


nodes = [("terrain", corners, faces, "rock", {}), ("base", sides, walls, "side", {}), ("runs", *runs, "run", {}), ("trees", np.array(tree_v), np.array(tree_f), "tree", {"count": len(woods)})]
for local, kind, tags, line in mine:
    line = np.array(flat(line).coords)
    grand = kind in ("gondola", "cable_car")
    v, f = joined([cable(np.array([[x, surface(x, z) + 12, z] for x, z in line]), 4.5 if grand else 3)] + [station(*line[k], 13, 14) for k in (0, -1)])
    ends = sorted(round(float(height(line[k])[0])) for k in (0, -1))
    nodes.append((source["lifts"][local], v, f, "gondola" if grand else "lift", {"name_ja": local, "kind": kind, "bottom_m": ends[0], "top_m": ends[1], **({"area": whose[local]} if whose else {})}))

# ---- the file
COLORS = {"rock": [0.36, 0.42, 0.45], "side": [0.12, 0.14, 0.16], "run": [0.93, 0.96, 1], "tree": [0.13, 0.27, 0.23], "lift": [0.95, 0.55, 0.12], "gondola": [0.9, 0.12, 0.12]}
body, views, accessors, meshes, parts = b"", [], [], [], []


def add(values, target, kind, shape_):
    global body
    raw = values.tobytes()
    views.append({"buffer": 0, "byteOffset": len(body), "byteLength": len(raw), "target": target})
    body += raw + b"\0" * (-len(raw) % 4)
    accessors.append({"bufferView": len(views) - 1, "componentType": kind, "count": len(values) if shape_ == "VEC3" else values.size, "type": shape_,
                      **({"min": values.min(0).tolist(), "max": values.max(0).tolist()} if shape_ == "VEC3" else {})})
    return len(accessors) - 1


for title, v, f, color, extras in nodes:
    assert len(v) < 65536, title
    p, i = add((v * [1, VSCALE, 1]).astype("<f4"), 34962, 5126, "VEC3"), add(f.astype("<u2").ravel(), 34963, 5123, "SCALAR")
    meshes.append({"name": title, "primitives": [{"attributes": {"POSITION": p}, "indices": i, "material": list(COLORS).index(color)}]})
    parts.append({"name": title, "mesh": len(meshes) - 1, "extras": extras})
def shares():
    """Which resort each cell of 25 m belongs to: that of the nearest lift or run, and a run belongs to the resort whose lifts are the nearest along most of it. As [how many cells, which resort] in a row."""
    ids, step = list(source["areas"]), 25
    lifts = [(flat(f[3]), ids.index(whose[f[0]])) for f in mine]
    owner = lambda g: np.bincount([min(lifts, key=lambda l: l[0].distance(p))[1] for p in (g.interpolate(s, normalized=True) for s in np.linspace(0.05, 0.95, 15))]).argmax()
    dots_, owners = [], []
    for g, k in lifts + [(g, owner(g)) for g in lines]:
        some = [g.interpolate(s).coords[0] for s in np.arange(0, g.length + 1, 12)]
        dots_ += some
        owners += [k] * len(some)
    x, z = math.floor(left / step) * step, math.floor(top / step) * step
    wide, high = math.ceil((right - x) / step), math.ceil((low - z) / step)
    cx, cz = np.meshgrid(x + (np.arange(wide) + 0.5) * step, z + (np.arange(high) + 0.5) * step)
    cells = np.array(owners)[cKDTree(np.array(dots_)).query(np.c_[cx.ravel(), cz.ravel()])[1]]
    starts = np.r_[0, np.flatnonzero(np.diff(cells)) + 1]
    return {"ids": ids, "x": x, "z": z, "step": step, "wide": wide, "high": high, "cells": np.c_[np.diff(np.r_[starts, len(cells)]), cells[starts]].ravel().tolist()}


gltf = {"asset": {"version": "2.0", "copyright": CREDIT.format(years="{}-{}".format(*(f(d[:4] for d in DAYS[square]) for f in (min, max)))), "extras": {"units": "meters; x is east, z is south, y is altitude above sea level times vertical_scale", "vertical_scale": VSCALE,
                                                                     "origin_lat_lon": [lat0, lon0], "meters_per_degree_lat_lon": [KZ, KX], "grid_m": GRID, **({"areas": shares()} if whose else {})}},
        "scene": 0, "scenes": [{"name": who, "nodes": list(range(len(parts)))}], "nodes": parts, "meshes": meshes, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(body)}],
        "materials": [{"name": k, "doubleSided": k == "side", "pbrMetallicRoughness": {"baseColorFactor": [x ** 2.2 for x in v] + [1], "metallicFactor": 0, "roughnessFactor": 0.95}} for k, v in COLORS.items()]}
head = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode()
head += b" " * (-len(head) % 4)
with open(f"{home}/model.glb", "wb") as file:
    file.write(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(body), 0x004E4942) + body)
print(f"{who}: {out.area / 1e6:.1f} km2, runs {shape.area / 1e6:.2f} km2, {len(faces)} faces, {len(woods)} of {possible} trees, {tall.min():.0f} to {tall.max():.0f} m, base {base:.0f}")
