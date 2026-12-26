"""Works out a resort's temperature correction from past winters: the numbers of `history` in resorts/<id>/resort.js.
What they mean and how the page uses them: docs/temperature.md.

  pip install numpy s3fs omfiles
  python3 tools/temperature.py happo-one                 with the readings in tools/readings/
  python3 tools/temperature.py happo-one --download      asks the Japan Meteorological Agency for the readings first

Place and station come from the resort's file (needs node). Readings: one month per request. Forecasts: Open-Meteo's open archive on
Amazon S3 (https://github.com/open-meteo/open-data), which starts at the end of 2023. Takes about 2 minutes."""
import argparse, calendar, csv, datetime as dt, json, os, subprocess, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import s3fs
from omfiles import OmFileReader

SLOPE = ("a0343", 1224, (36.617, 138.592))  # a station on a slope, not in a hollow, to see where the correction ends: Kusatsu
MONTHS = (11, 12, 1, 2, 3, 4)
START, END = dt.date(2023, 11, 1), dt.date.today() - dt.timedelta(days=1)
ZONE = 9                            # hours ahead of UTC
CLOUD, WIND = (20, 80), 3           # where the conditions part: % and m/s
FEW = 24                            # a condition with few hours is pulled toward the average, as if it had this many average ones
AHEAD = (1, 2, 3, 6, 9, 12, 18, 24, 36)

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "readings")
LEVELS = (950, 925, 900, 850, 800, 700)
# first latitude and longitude, steps, columns, hours in a file
GRIDS = {
    "jma_msm": (22.4, 120, 0.05, 0.0625, 481, 114),
    "ncep_gfs013": (-0.11714935 * 1535 / 2, -180, 0.11714935, 0.1171875, 3072, 481),
    "ncep_gfs025": (-90, -180, 0.25, 0.25, 1440, 481),
}
fs = s3fs.S3FileSystem(anon=True, default_block_size=65536, default_cache_type="none")


def place(resort):
    """The middle of a resort, and its station as the agency's download page numbers it, with its altitude."""
    show = f'import r from "./resorts/{resort}/resort.js"; console.log(JSON.stringify([r.at, [r.station.archive, r.station.m]]))'
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", show], cwd=os.path.dirname(os.path.dirname(HERE)), check=True, capture_output=True, text=True).stdout)


def download(station):
    rows = []
    day = START
    while day <= END:
        last = min(END, day.replace(day=calendar.monthrange(day.year, day.month)[1]))
        if day.month in MONTHS:
            form = dict(stationNumList=json.dumps([station]), aggrgPeriod="9", elementNumList='[["201",""]]', interAnnualType="1",
                        ymdList=json.dumps([str(v) for v in (day.year, last.year, day.month, last.month, day.day, last.day)]), option="[]", downloadFlag="true",
                        rmkFlag="1", disconnectFlag="1", youbiFlag="0", fukenFlag="0", kijiFlag="0", csvFlag="1", jikantaiFlag="0", jikantaiList="[]", ymdLiteral="1")
            with urllib.request.urlopen("https://www.data.jma.go.jp/risk/obsdl/show/table", urllib.parse.urlencode(form).encode(), timeout=60) as answer:
                text = answer.read().decode("shift_jis")
            for row in csv.reader(text.splitlines()):
                if len(row) >= 3 and row[0][:2] == "20" and row[1] and row[2] == "8":  # 8: passed the quality check
                    rows.append((dt.datetime.strptime(row[0], "%Y/%m/%d %H:%M:%S"), row[1]))
            time.sleep(1.5)
        day = last + dt.timedelta(days=1)
    with open(os.path.join(HERE, f"{station}.csv"), "w") as f:
        f.write("time,temp\n" + "".join(f"{t:%Y-%m-%dT%H},{float(v):g}\n" for t, v in rows))


def readings(station):
    with open(os.path.join(HERE, f"{station}.csv")) as f:
        return {row["time"]: float(row["temp"]) for row in csv.DictReader(f)}


def cell(grid, at):
    south, west, dy, dx, columns, _ = GRIDS[grid]
    y, x = round((at[0] - south) / dy), round((at[1] - west) / dx)
    return y, x, y * columns + x


def read(path, spot, rows=slice(None)):
    y, x, i = spot
    file = OmFileReader.from_fsspec(fs, f"openmeteo/data/{path}")
    if path.endswith("HSURF.om"):
        return float(np.asarray(file[y:y + 1, x:x + 1]).ravel()[0])
    return np.asarray(file[y:y + 1, x:x + 1, :] if len(file.shape) == 3 else file[i:i + 1, :]).ravel()


def series(grid, name, spot, hours, pool):
    size = GRIDS[grid][5]
    def one(chunk):
        try:
            return chunk, read(f"{grid}/{name}/chunk_{chunk}.om", spot)
        except FileNotFoundError:
            return chunk, None
    out = np.full(len(hours), np.nan)
    for chunk, values in pool.map(one, sorted(set((hours // size).tolist()))):
        if values is not None:
            here = hours // size == chunk
            out[here] = values[hours[here] % size]
    return out


def step(z, t, a, b):
    """How much warmer the forecast is at `b` than at `a` metres, from its temperatures `t` at the heights `z` of the pressure levels."""
    def at(m):
        n = np.clip((z <= m).sum(0) - 1, 0, len(z) - 2)  # below the lowest or above the highest level, the nearest two go on
        pick = lambda v, k: np.take_along_axis(v, k[None], 0)[0]
        return pick(t, n) + (pick(t, n + 1) - pick(t, n)) * (m - pick(z, n)) / (pick(z, n + 1) - pick(z, n))
    return at(b) - at(a)


def forecasts(spot, metres, hours, pool):
    levels = [np.array([series("ncep_gfs025", f"{what}_{p}hPa", cell("ncep_gfs025", spot), hours, pool) for p in LEVELS]) for what in ("geopotential_height", "temperature")]
    out = {}
    for grid in ("jma_msm", "ncep_gfs013"):
        where = cell(grid, spot)
        ground = read(f"{grid}/static/HSURF.om", where)
        t, cloud, u, v = (series(grid, name, where, hours, pool) for name in ("temperature_2m", "cloud_cover", "wind_u_component_10m", "wind_v_component_10m"))
        out[grid] = dict(ground=ground, temp=t + step(*levels, ground, metres), cloud=cloud, wind=np.hypot(u, v))
    return out


def table(error, group, use, size):
    use = use & np.isfinite(error)
    mean = error[use].mean()
    return np.array([(error[use & (group == g)].sum() + FEW * mean) / ((use & (group == g)).sum() + FEW) for g in range(size)])


def main():
    args = argparse.ArgumentParser()
    args.add_argument("resort", help="its id, such as happo-one")
    args.add_argument("--download", action="store_true")
    args = args.parse_args()
    at, valley_at = place(args.resort)
    if args.download:
        for station in (valley_at[0], SLOPE[0]):
            download(station)
    low, high = readings(valley_at[0]), readings(SLOPE[0])
    times = sorted(low)
    local = [dt.datetime.strptime(t, "%Y-%m-%dT%H") for t in times]
    hours = np.array([calendar.timegm(t.timetuple()) // 3600 - ZONE for t in local])
    winter = np.array([t.year - (t.month < 7) for t in local])
    part = np.array([t.hour // 3 for t in local])
    valley, slope = (np.array([s.get(t, np.nan) for t in times]) for s in (low, high))
    say = lambda e: f"off by {np.nanmean(abs(e)):.2f}, bias {np.nanmean(e):+.2f}"
    with ThreadPoolExecutor(24) as pool:
        here, there = forecasts(at, valley_at[1], hours, pool), forecasts(SLOPE[2], SLOPE[1], hours, pool)

    history = {"cells": {}, "endsAt": SLOPE[1], "cloud": CLOUD, "wind": WIND}
    for grid, f in here.items():
        error = f["temp"] - valley
        full = grid == "jma_msm"  # days ahead, the forecast cloud no longer tells how far off a night is, so only the hour counts
        group = part * 6 + np.digitize(f["cloud"], CLOUD) * 2 + (f["wind"] >= WIND) if full else part
        size = 48 if full else 8
        tried = np.full(len(error), np.nan)
        for w in np.unique(winter):  # each winter with the numbers from the others
            tried[winter == w] = (error - table(error, group, winter != w, size)[group])[winter == w]
        print(f"\n{grid}: grid cell at {f['ground']:.0f} m\n  as forecast   {say(error)}\n  corrected     {say(tried)}")
        for w in np.unique(winter):
            print(f"    {w}/{(w + 1) % 100}: {say(error[winter == w])}; corrected {say(tried[winter == w])}")
        final = table(error, group, np.ones(len(error), bool), size)
        history["cells"]["jma_msm" if full else "gfs_global"] = round(f["ground"])
        history["first" if full else "later"] = (final.reshape(8, 6) if full else final).round(1).tolist()
        print("  slope station", say(there[grid]["temp"] - slope))
        if full:
            rest, up = -tried, slope - there[grid]["temp"]
            keeps = [[0, 1.0]]
            for n in AHEAD:
                a, b = rest[:-n], rest[n:]
                ok = (hours[n:] - hours[:-n] == n) & np.isfinite(a + b)
                k = (a[ok] * b[ok]).sum() / (a[ok] ** 2).sum()
                keeps.append([n, max(0, round(float(k), 2))])  # below zero is only noise
                print(f"  {n:2} h after a reading: {k:.2f} of the rest is left; off by {abs(b[ok]).mean():.2f} without it, {abs(b[ok] - k * a[ok]).mean():.2f} with it")
            history["keeps"] = keeps
            ok = np.isfinite(rest + up)
            print(f"  on the slope: forecast {say(-up[ok])}; reading + forecast difference {say((there[grid]['temp'] - error - slope)[ok])};"
                  f" with the corrected difference {say((rest - up)[ok])}; share of the rest that shows there {(rest[ok] * up[ok]).sum() / (rest[ok] ** 2).sum():.2f}")
    print("\n" + json.dumps(history))


if __name__ == "__main__":
    main()
