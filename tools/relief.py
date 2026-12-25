"""Makes the mountain shading, coast, lakes and rivers of Japan for the map of resorts: the files in relief/ (js/relief.js shows them).

    pip install numpy scipy pillow tifffile imagecodecs pyarrow shapely
    python3 tools/relief.py WORK     # WORK: a folder for about 1 GB of downloads

Sources, all on public servers:
- Heights: Copernicus DEM GLO-90 (bucket copernicus-dem-90m)
- Lakes and rivers: OpenStreetMap through Overture Maps (bucket overturemaps-us-west-2, theme base, type water)
- Coast: Natural Earth 1:10m, public domain
"""
import json, math, os, pickle, sys, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, shapely
from scipy import ndimage as nd
from shapely.geometry import shape
from shapely.ops import linemerge, transform, unary_union
from PIL import Image, ImageDraw

HERE, WORK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1]
OVERTURE = "2026-12-16.0"
WEST, EAST, SOUTH, NORTH = 128, 146, 30, 46
SIZE, TOP = 14400, 74                    # the units of js/world.js
X0, Y0, X1, Y1 = 12300, 2400, 13050, 3250  # what the pictures cover, in units
TILE, FINE, COARSE = 50, 8, 2.5          # units in a tile, and px for each unit in the tiles and in the one picture of all
GRID = 20                                # steps in a unit for the lines
LAKE, RIVER = 0.5, 45                    # km² that a lake has at least, and km from end to end of a river

north = lambda lat: math.log(math.tan(math.pi / 4 + lat * math.pi / 360))
unit = lambda lon, lat: ((lon + 180) / 360 * SIZE, (north(TOP) - north(lat)) / (2 * math.pi) * SIZE)
to_units = lambda g: transform(lambda x, y, z=None: tuple(zip(*[unit(a, b) for a, b in zip(x, y)])) if hasattr(x, "__len__") else unit(x, y), g)

def fetch(url, path):
    if not os.path.exists(path):
        try: data = urllib.request.urlopen(url, timeout=120).read()
        except urllib.error.HTTPError: return False  # no tile where there is only sea
        with open(path, "wb") as f: f.write(data)
    return True

def heights():
    import tifffile
    os.makedirs(f"{WORK}/dem", exist_ok=True)
    def get(place):
        lat, lon = place
        name = f"Copernicus_DSM_COG_30_N{lat:02d}_00_E{lon:03d}_00_DEM"
        return place, fetch(f"https://copernicus-dem-90m.s3.amazonaws.com/{name}/{name}.tif", f"{WORK}/dem/{lat}_{lon}.tif")
    with ThreadPoolExecutor(16) as pool:
        there = [p for p, ok in pool.map(get, [(a, b) for a in range(SOUTH, NORTH) for b in range(WEST, EAST)]) if ok]
    wide, high = (X1 - X0) * FINE, (Y1 - Y0) * FINE
    lon = (X0 + (np.arange(wide) + .5) / FINE) / SIZE * 360 - 180
    lat = np.degrees(2 * np.arctan(np.exp(north(TOP) - (Y0 + (np.arange(high) + .5) / FINE) / SIZE * 2 * math.pi)) - math.pi / 2)
    z = np.zeros((high, wide), "float32")
    for a, b in there:
        rows, cols = np.where((lat >= a) & (lat < a + 1))[0], np.where((lon >= b) & (lon < b + 1))[0]
        if not len(rows) or not len(cols): continue
        d = nd.uniform_filter(tifffile.imread(f"{WORK}/dem/{a}_{b}.tif").astype("float32"), 3, mode="nearest")
        at = np.meshgrid((1 - (lat[rows] - a)) * d.shape[0] - .5, (lon[cols] - b) * d.shape[1] - .5, indexing="ij")
        z[np.ix_(rows, cols)] = nd.map_coordinates(d, at, order=1, mode="nearest")
    return z, 40075017 / SIZE / FINE * np.cos(np.radians(lat))

def shade(z, cell):
    """Light mostly from the north-west, as on printed maps. 0 on flat ground."""
    dy, dx = np.gradient(nd.gaussian_filter(z, .5))
    dx, dy = dx / cell[:, None] * -2.2, dy / cell[:, None] * -2.2
    flat, out = 1 / np.sqrt(dx * dx + dy * dy + 1), 0
    for azimuth, share in ((315, .65), (270, .2), (0, .15)):
        a, up = math.radians(azimuth), math.radians(45)
        out = out + share * ((dx * math.sin(a) * math.cos(up) - dy * math.cos(a) * math.cos(up) + math.sin(up)) * flat - math.sin(up))
    return out

def path(lines, close=False):
    """Lines in units as the text of an SVG path, in steps of 1 / GRID from the corner X0, Y0."""
    text = ""
    for line in lines:
        at, part = None, ""
        for x, y in line:
            p = (round((x - X0) * GRID), round((y - Y0) * GRID))
            if p == at: continue
            part += f"M{p[0]} {p[1]}" if at is None else ("l" if "l" not in part else "" if p[0] < at[0] else " ") + f"{p[0] - at[0]}{'' if p[1] < at[1] else ' '}{p[1] - at[1]}"
            at = p
        if "l" in part: text += part + ("z" if close else "")
    return text
polygons = lambda g: [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon"]
rings = lambda g: [r.coords for p in polygons(g) for r in [p.exterior, *p.interiors]]

def water(japan):
    import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
    kept = f"{WORK}/water.parquet"
    if not os.path.exists(kept):
        box = lambda k: pc.field("bbox", k)
        data = ds.dataset(f"overturemaps-us-west-2/release/{OVERTURE}/theme=base/type=water/", filesystem=fs.S3FileSystem(anonymous=True, region="us-west-2"), format="parquet")
        pq.write_table(data.to_table(columns=["subtype", "names", "geometry"], filter=(box("xmin") > WEST) & (box("xmin") < EAST) & (box("ymin") > SOUTH) & (box("ymin") < NORTH) & pc.field("subtype").isin(["lake", "reservoir", "river"])), kept)
    lakes, names, near = [], {}, shapely.prepared.prep(japan)
    for r in pq.read_table(kept, columns=["subtype", "names", "geometry"]).to_pylist():
        g, name = shapely.from_wkb(r["geometry"]), (r["names"] or {}).get("primary")
        if r["subtype"] != "river" and g.geom_type.endswith("Polygon"):
            if g.area * 111.3 ** 2 * math.cos(math.radians(g.centroid.y)) >= LAKE and near.intersects(g): lakes.append(g)
        elif r["subtype"] == "river" and name and g.geom_type.endswith("LineString"): names.setdefault(name, []).append(g)
    rivers = []
    for parts in names.values():  # rivers far apart can have the same name
        parts = [p for g in parts for p in getattr(g, "geoms", [g])]
        tree, seen = shapely.STRtree(parts), set()
        for i in range(len(parts)):
            if i in seen: continue
            todo, one = [i], []
            seen.add(i)
            while todo:
                j = todo.pop()
                one.append(parts[j])
                for k in tree.query(parts[j].buffer(.02)):
                    if int(k) not in seen: seen.add(int(k)); todo.append(int(k))
            whole = linemerge(one) if len(one) > 1 else one[0]
            a, b, c, d = whole.bounds
            if math.hypot((c - a) * 90, (d - b) * 111) >= RIVER and near.intersects(whole.centroid.buffer(.05)):
                # Only the main course: the pieces that are more than side arms.
                rivers.append(shapely.MultiLineString([p for p in getattr(whole, "geoms", [whole]) if p.length > .02]))
    return lakes, rivers

fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson", f"{WORK}/countries.json")
lands = {f["properties"]["ADM0_A3"]: shape(f["geometry"]) for f in json.load(open(f"{WORK}/countries.json"))["features"] if f["properties"]["ADM0_A3"] in ("JPN", "KOR", "PRK", "RUS", "CHN")}
box = shapely.box(WEST, SOUTH, EAST, NORTH)
japan = lands.pop("JPN").intersection(box)
fine = to_units(japan).simplify(.04)
others = to_units(unary_union([g.buffer(0).intersection(shapely.box(WEST - 5, SOUTH - 5, EAST + 10, NORTH + 5)) for g in lands.values()])).buffer(2)
sea = to_units(japan).buffer(7).difference(others).simplify(.5)  # hides the coarse coast of js/world.js

z, cell = heights()
light = shade(z, cell)
mask = Image.new("L", (z.shape[1], z.shape[0]))
for p in polygons(to_units(japan)): ImageDraw.Draw(mask).polygon([((x - X0) * FINE, (y - Y0) * FINE) for x, y in p.exterior.coords], fill=255)
light *= nd.gaussian_filter(np.asarray(mask, "float32") / 255, .7)
picture = Image.fromarray(np.clip(128 + light * 190, 0, 255).astype("uint8"))
os.makedirs(f"{HERE}/relief", exist_ok=True)
for name in os.listdir(f"{HERE}/relief"): os.remove(f"{HERE}/relief/{name}")
picture.resize((int((X1 - X0) * COARSE), int((Y1 - Y0) * COARSE)), Image.LANCZOS).save(f"{HERE}/relief/all.webp", quality=30, method=6)
tiles, land = [], np.asarray(mask)
for i in range((X1 - X0) // TILE):
    for j in range((Y1 - Y0) // TILE):
        a, b, s = i * TILE * FINE, j * TILE * FINE, TILE * FINE
        if not land[b:b + s, a:a + s].any(): continue
        picture.crop((a, b, a + s, b + s)).save(f"{HERE}/relief/{i}-{j}.webp", quality=45, method=6)
        tiles.append(f"{i}-{j}")

lakes, rivers = water(japan)
lakes = [to_units(g).simplify(.05) for g in lakes]
rivers = [to_units(g).simplify(.09) for g in rivers]
with open(f"{HERE}/relief/lines.json", "w") as f:
    json.dump({"at": [X0, Y0], "span": [X1 - X0, Y1 - Y0], "tile": TILE, "grid": GRID, "sea": path(rings(sea), True), "coast": path(rings(fine), True),
               "lakes": path([r for g in lakes for r in rings(g)], True), "rivers": path([p.coords for g in rivers for p in getattr(g, "geoms", [g])]), "tiles": tiles}, f, separators=(",", ":"))
sizes = {n: os.path.getsize(f"{HERE}/relief/{n}") // 1024 for n in os.listdir(f"{HERE}/relief")}
print("lakes", len(lakes), "rivers", len(rivers), "tiles", len(tiles), "KB:", sum(sizes.values()), "all.webp", sizes["all.webp"], "lines.json", sizes["lines.json"])
