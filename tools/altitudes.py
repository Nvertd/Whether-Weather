"""Lists what stands or runs at which altitude of a resort, to choose its altitudes from (docs/new-resort.md):

    python tools/altitudes.py 36.7596 137.8463 [km around it, 2.5 without]

Prints every lift with both ends, every named run and every named building on the slopes, from the top down. Needs numpy, pyarrow, rasterio and shapely.
Lifts, runs and buildings: OpenStreetMap and others through Overture Maps. Altitudes: Copernicus DEM GLO-30, which sees roofs and treetops, so they are right to about 10 m.
A published altitude of the resort is better than one from here. The map also holds lifts that are gone, so compare with the resort's own list.
"""
import math, sys
from concurrent.futures import ThreadPoolExecutor
import pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq, rasterio, shapely

lat, lon = map(float, sys.argv[1:3])
km = float(sys.argv[3]) if len(sys.argv) > 3 else 2.5
up, right = km / 111, km / (111.3 * math.cos(math.radians(lat)))
WEST, SOUTH, EAST, NORTH = lon - right, lat - up, lon + right, lat + up
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
RELEASES = "overturemaps-us-west-2/release/"
release = max(f.path for f in s3.get_file_info(fs.FileSelector(RELEASES)) if f.type == fs.FileType.Directory)


def inside(kind, columns):
    """The features of one kind whose box touches the square around the resort."""
    def read(path):
        file = pq.ParquetFile(s3.open_input_file(path))
        names = [file.metadata.schema.column(i).path for i in range(file.metadata.num_columns)]
        at = {k: names.index(f"bbox.{k}") for k in ("xmin", "xmax", "ymin", "ymax")}
        found = []
        for n in range(file.metadata.num_row_groups):
            has = {k: file.metadata.row_group(n).column(i).statistics for k, i in at.items()}
            if has["xmin"].min > EAST or has["xmax"].max < WEST or has["ymin"].min > NORTH or has["ymax"].max < SOUTH:
                continue
            table = file.read_row_group(n, columns=["geometry", "bbox", "names", *columns])
            side = lambda k: pc.struct_field(table["bbox"], k)
            near = pc.and_(pc.and_(pc.less(side("xmin"), EAST), pc.greater(side("xmax"), WEST)), pc.and_(pc.less(side("ymin"), NORTH), pc.greater(side("ymax"), SOUTH)))
            found += table.filter(near).to_pylist()
        return found
    paths = [f.path for f in s3.get_file_info(fs.FileSelector(f"{release}/{kind}")) if f.path.endswith(".parquet")]
    with ThreadPoolExecutor(16) as pool:
        return [row for rows in pool.map(read, paths) for row in rows]


tiles = {}
def altitude(x, y):
    corner = math.floor(y), math.floor(x)
    if corner not in tiles:
        name = "Copernicus_DSM_COG_10_{}{:02d}_00_{}{:03d}_00_DEM".format("N" if corner[0] >= 0 else "S", abs(corner[0]), "E" if corner[1] >= 0 else "W", abs(corner[1]))
        with rasterio.open(f"https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif") as file:
            tiles[corner] = file.read(1), file.transform
    ground, place = tiles[corner]
    column, row = ~place * (x, y)
    return round(float(ground[min(int(row), ground.shape[0] - 1), min(int(column), ground.shape[1] - 1)]))


def called(row):
    names = row["names"] or {}
    english = dict(names.get("common") or []).get("en")
    return " / ".join(dict.fromkeys(n for n in (names.get("primary"), english) if n))


lines = []
for row in inside("theme=base/type=infrastructure", ["subtype", "class"]):
    shape = shapely.from_wkb(row["geometry"])
    if row["subtype"] == "aerialway" and shape.geom_type == "LineString":
        ends = sorted(((altitude(*p[:2]), p) for p in (shape.coords[0], shape.coords[-1])), key=lambda e: e[0])
        lines.append((ends[1][0], f"{ends[0][0]:>5}  lift   {called(row) or '(no name)'}, {row['class']}, from {ends[0][1][1]:.5f}, {ends[0][1][0]:.5f} to {ends[1][1][1]:.5f}, {ends[1][1][0]:.5f}"))
for row in inside("theme=base/type=land_use", ["subtype", "class"]):
    if row["subtype"] == "winter_sports" and called(row):
        heights = [altitude(*p[:2]) for p in shapely.get_coordinates(shapely.from_wkb(row["geometry"]))]
        lines.append((max(heights), f"{min(heights):>5}  run    {called(row)}"))
for row in inside("theme=places/type=place", ["confidence"]):
    spot = shapely.from_wkb(row["geometry"])
    if called(row) and (row["confidence"] or 0) > 0.5:
        lines.append((altitude(spot.x, spot.y), f"{'':>5}  place  {called(row)}, {spot.y:.5f}, {spot.x:.5f}"))
for top, text in sorted(set(lines), reverse=True):
    print(f"{top:>5} {text}")
