<div align="center">

# Brezgi, a Latvian village through time

This is a digital twin of the landscape around the Brezgi farmstead in Taurene, Latvia, shown at six moments from the end
of the last ice age to 2025. You fly or walk through it in the browser.

**Step in at [lv.brezgis.com](https://lv.brezgis.com).**

<img src="docs/demo.webp" alt="The same spot at Brezgi in AD 50, 950, 1860 and 2025, as the timeline moves along" width="100%">

</div>

> *“Senāk mežos te ganījās tauri. Izzuda tauri, tik palika vārds”*
> Kārlis Bormanis, 1925

<table>
<tr>
<td width="50%" align="center" valign="top">

<img src="docs/farm.webp" alt="An Early Iron Age farm by the river with a fire burning" width="100%">

Around AD 50, a small farm keeps its fire going beside the Gauja.

</td>
<td width="50%" align="center" valign="top">

<img src="docs/yard.webp" alt="Gliding over a wattle fence to a log storehouse on posts" width="100%">

Around AD 950, a wattle fence rings the log houses of a Latgalian farmstead.

</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">

<img src="docs/river.webp" alt="Gliding low over the river towards the wooded bank" width="100%">

You can fly low over the river and watch the trees reflected in it.

</td>
<td width="50%" align="center" valign="top">

<img src="docs/manor.webp" alt="The old manor house with its red roof, behind a field of grain" width="100%">

In 1860 the old manor house of Nēķens looks out over fields of grain.

</td>
</tr>
</table>

| Era | Scene |
|---|---|
| ~10,500 BC | Younger Dryas shrub tundra, reindeer and buried dead ice |
| ~AD 50 | A small Early Iron Age farm with burn plots and stone-ringed graves, aurochs in the forest meadows |
| ~AD 950 | A Latgalian farmstead, modelled on the Āraiši lake-fortress evidence |
| 1860 | The Brezgi viensēta under Nēķens manor, the mill pond and the old highway over Brežģa kalns |
| 1935 | Taurene, in independent Latvia, with farms from the agrarian reform and the old palace as a clinic |
| 2025 | Surveyed woodland and buildings, the Brežģa kalns tower and modern parish |

Each era has a short story with its sources, and **Look here** buttons that glide to its best sights. The whole interface,
including every era story, is in Latvian and English. The long **Chronicle & sources**, in the menu at the top right, is in
English.

## Controls

| Key | What it does |
|---|---|
| click the landscape | capture the mouse, then move it to look (Esc frees it) |
| `W` `A` `S` `D` or arrows | fly |
| `Space` · `Shift` · wheel | rise · descend · change the flying speed |
| `V` or the Walk button | switch to walking, where Shift sprints and Space jumps |
| `1`–`6` or `[` `]` | travel in time |
| `M` | open the map |

On a touch screen, drag the landscape to look and use the on-screen buttons to move.

## Real geography

- **Terrain**: bare-earth ground from the national airborne laser survey (LĢIA,
  flown here in October and November 2019, CC BY 4.0), 8.8 × 8.8 km covering
  Taurene and Brezģis, on a 4 m grid with a 1 m patch over Lejstupu pilskalns.
  The gravel pit and the cuttings of the post-war P30 are smoothed out, so every
  era shares a pre-modern surface.
- **Water**: the mapped courses of the Gauja and its brooks (OpenStreetMap),
  corrected against the survey. The river's width (5 to 12 m), its level at every
  station and the shore and level of eleven lakes are measured from it. The mill
  pond behind the weir below the manor is flooded at its surveyed level in the
  eras that have the weir.
- **2025**: woodland stands where the survey measured canopy, trees and buildings
  take their surveyed heights, and the ground wears Sentinel-2 summer colour
  sharpened with LĢIA's 25 cm orthophotos (`data/fetch-ortho.py`,
  `data/bake-ortho.py`).
- **Places**: the manor houses, granary, byre and brewery, the watermill, the
  old highway through Brežģis, the tavern and the Apšu church stand where the
  maps and the survey put them. See `research/historical-maps-audit.md`.
- **Animals**: freely licensed models (`assets-src/animals/SOURCES.md`). The
  mammals are rigged and walk, graze and run.

The buildings, vegetation and sound are generated procedurally.

The six scenes combine mapped geography with historical interpretation. The central farm is staged near Taurene, and it is
not a surveyed ancestral house at Brezģis. The modern era is an interpretation of 2025 made from inputs of 2019, 2020 and
2026. Each era explains its evidence, and [the accuracy review](research/accuracy-review.md) goes further.

## Run it

```sh
git clone https://github.com/brezgis/brezgis-lv.git
cd brezgis-lv
npm install
node build.mjs     # bundles the page into artifact/
node serve.mjs     # open http://localhost:4119
```

<details>
<summary>Rebuilding the terrain from the laser survey</summary>

The baked data is checked in. To rebuild it from the survey (about 30 GB of
downloads, reduced tile by tile to about 2 GB of rasters, Python with numpy,
scipy, scikit-image and shapely):

```bash
export LIDAR_CACHE=/some/big/disk
python3 data/fetch-lidar.py      # 100 LAS tiles -> 1 m rasters
python3 data/bake-lidar.py       # mosaic in the scene frame
python3 data/bake-premodern.py   # take out the pit and the P30 earthworks
python3 data/bake-hydro.py       # river, lakes, mill pond -> src/geodata.js
python3 data/bake-terrain.py     # -> src/heightmap.js
python3 data/bake-modern.py      # canopy and building heights -> src/lidar2025.js
python3 data/fetch-ortho.py      # 24 orthophoto sheets -> 1 m arrays (7.5 GB of downloads)
python3 data/bake-ortho.py       # 2025 ground texture -> src/sat2025.js
node data/bake-animals.mjs       # models -> src/animal-assets.js
```

</details>

<details>
<summary>Tests and verification screenshots</summary>

```bash
npm test             # hydrology invariants, rebuild, render all eras, geometry and desktop/touch input
npm run test:world   # chronology, ground contact, traffic, day/night exposure
npm run test:walk    # walking and flight regressions
npm run test:items   # every animal preset and building/prop model, labelled sheets
npm run test:environment # water topology, close views, tree fades and mapped details
npm run test:roads   # rendered road/terrain contact and plant clearance
```

Browser checks use `/usr/bin/google-chrome`; `CHROME_PATH` overrides that path
for `npm test`. Screenshots and the test report go into a fresh directory under
the system temporary directory, printed by the test runner.

The browser checks use `/usr/bin/google-chrome`, and `CHROME_PATH` overrides that path for `npm test`.

```bash
node data/shot2.mjs out.png "eraNow=2;view=muiza;time=0.9;wait=900"
node data/dbg.mjs out.png "era=1;time=0.42;cam=-410,200,-16;tgt=-730,187,715;hide=clouds;probe=1"
node data/walktest.mjs   # controls regression: arrows must walk
node data/multishot.mjs outdir "name|era|camx,agl,camz|tgtx,agl,tgtz" ...   # several shots, one boot
node data/profile.mjs 2 pagalms   # triangles and draw calls per scene branch
```

</details>

<details>
<summary>How the graphics work</summary>

The rendering techniques are adapted from LAAS (MIT,
[Braffolk/fable5-world-demo](https://github.com/Braffolk/fable5-world-demo)). They are re-implemented for WebGL and re-tuned
from its Estonian old-growth reference to the species of Vidzeme.

- **Trees** — parametric branching grammar (tropisms, crown envelopes,
  whorled/spiral phyllotaxis) meshed as parallel-transport bark tubes with
  root flare; real leaf/needle-spray twig meshes are rendered once at boot
  into a per-species atlas, then placed as alpha-tested cluster cards at the
  grammar's foliage anchors. Nine species: spruce, Scots pine, silver birch,
  pedunculate oak, black alder, small-leaved lime, apple, tundra dwarf
  shrub, snag. Far trees are whole-tree impostors captured from the same
  meshes.
- **Understory** — ferns (pinnate frond cards), mossy deadfall, stumps,
  glacial erratic boulders, lake-shore reed clumps.
- **Grass** — three camera-following bands of instanced blade clumps
  (~70k instances, ~350k blades) with cantilever tip² wind riding the same
  travelling gust field as the trees; midsummer flowers (meadowsweet,
  ox-eye daisy, buttercup).
- **Sky** — analytic dome + Rayleigh/Mie sun transmittance driving the
  light rig; per-pixel fbm cumulus billboards lit toward the sun; cirrus,
  dusk stars with a Milky Way band, and a fog-blended moraine horizon ring
  continuing the upland past the DEM edge.
- **Terrain** — the surveyed ground on a 1024² mesh, lit per pixel with the
  survey's own slopes (a relief texture) so ditches, banks and ramparts show,
  with 2 m ground along every shore and over the hillfort.

</details>

The cited research notes live in [`research/`](research/), and the write-up with its sources is [`WRITEUP.md`](WRITEUP.md).

## Credits and licences

The code is [MIT licensed](LICENSE). The data keeps its own terms.

- The LĢIA laser survey and orthophotos are CC BY 4.0.
- Sentinel-2 cloudless by EOX is CC BY 4.0.
- OpenStreetMap data is ODbL.
- The animal models are CC0 and CC BY 3.0, and are listed with their authors in
  [`assets-src/animals/SOURCES.md`](assets-src/animals/SOURCES.md).
