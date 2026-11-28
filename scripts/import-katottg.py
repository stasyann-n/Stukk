"""Generate the local cities and city districts from a KATOTTG semicolon-delimited CSV."""

import argparse
import csv
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("csv", type=Path)
args = parser.parse_args()

def category(value):
    return value.strip().translate(str.maketrans("МКВО", "MKBO"))

with args.csv.open(encoding="utf-8-sig", newline="") as file:
    reader = csv.reader(file, delimiter=";")
    next(reader)
    rows = [tuple(cell.strip() for cell in row[:7]) for row in reader if len(row) >= 7]

regions = {region: name for region, _, _, _, _, kind, name in rows if category(kind) == "O"}
county_names = {county: name for _, county, _, _, _, kind, name in rows if category(kind) in ("P", "Р")}
cities = {}
for region, county, _, settlement, _, kind, name in rows:
    kind = category(kind)
    if kind == "M":
        cities[settlement] = {"id": settlement, "name": name, "region": regions[region], "county": county_names.get(county, ""), "districts": []}
    elif kind == "K":
        cities[region] = {"id": region, "name": name, "region": "", "county": "", "districts": []}

for _, _, _, settlement, district, kind, name in rows:
    if category(kind) == "B":
        cities[settlement]["districts"].append({"id": district, "name": name})

output = Path(__file__).resolve().parents[1] / "src/data/catalogs/cities.json"
with output.open("w", encoding="utf-8") as file:
    file.write("[\n")
    for index, city in enumerate(sorted(cities.values(), key=lambda item: item["id"])):
        file.write(("," if index else "") + json.dumps(city, ensure_ascii=False, separators=(",", ":")) + "\n")
    file.write("]\n")
print(f"{len(cities)} cities, {sum(len(city['districts']) for city in cities.values())} city districts")
