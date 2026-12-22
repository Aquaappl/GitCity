# Map data

`src/geodata.js` holds the main roads, freeways, water and hills of the 18 real cities. These scripts made it from OpenStreetMap roads (© OpenStreetMap contributors, ODbL 1.0), taken from the prepared city files in <https://github.com/anvaka/index-large-cities>.

You only need them to add or change a real city.

1. Put the city files listed in `cities.json` into `pbf/` as `<id>.pbf`, and add the city to `C` in `lib.py`.
2. `python3 blocks.py CITY` finds the areas without roads and draws them, numbered, to `w_CITY.jpg`.
3. Look at the picture and list in `spec.py` which numbers are water and which are hills, plus river lines and freeways.
4. `python3 shapes.py CITY` picks the longest continuous roads as main roads and simplifies every shape.
5. `python3 export.py` writes `src/geodata.js`.

Needs Python 3 with numpy, scipy, opencv-python and protobuf.
