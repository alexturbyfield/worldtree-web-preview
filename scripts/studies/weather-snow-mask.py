"""Build the browser's snow-eligibility mask from NOAA PSL GHCN+CAMS air.mon.mean.nc."""

import json
import sys
from pathlib import Path

import netCDF4
import numpy as np


def main():
    with netCDF4.Dataset(sys.argv[1]) as source:
        time = source["time"]
        dates = netCDF4.num2date(time[:], time.units, getattr(time, "calendar", "standard"))
        air = source["air"]
        normals = []
        for month in range(1, 13):
            indices = [i for i, date in enumerate(dates) if 1991 <= date.year <= 2020 and date.month == month]
            if len(indices) != 30:
                raise ValueError(f"Expected 30 values for month {month}")
            normals.append(np.ma.mean(air[indices], axis=0))
        if air.units != "degK":
            raise ValueError(f"Expected degK, found {air.units}")
        if not np.allclose(source["lat"][:], 89.75 - np.arange(360) / 2):
            raise ValueError("Unexpected latitude grid")
        if not np.allclose(source["lon"][:], .25 + np.arange(720) / 2):
            raise ValueError("Unexpected longitude grid")
    coldest = np.ma.min(np.ma.stack(normals), axis=0) - 273.15
    # Monthly means above freezing still permit snow on the coldest days.
    eligible = np.ma.filled(coldest <= 7.5, False)
    runs = [np.flatnonzero(np.diff(np.r_[False, row, False])).tolist() for row in eligible]
    out = Path(__file__).resolve().parents[2] / "src/lib/forest/weather-snow-mask.json"
    out.write_text("[\n" + ",\n".join(json.dumps(row, separators=(",", ":")) for row in runs) + "\n]\n",
                   encoding="utf-8")
    for name, lat, lon in [("Puget", 47.5, -122.35), ("Atlanta", 33.75, -84.39), ("Sundarbans", 22.16, 89.11),
                           ("Borneo", 1.49, 112.82), ("Cordillera Blanca", -9.88, -77.19)]:
        print(name, coldest[int((90 - lat) * 2), int((lon % 360) * 2)])


if __name__ == "__main__":
    main()
