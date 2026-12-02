# Mapped beaches and dunes

Search for the names below or select the mapped footprint when zoomed in. The data snapshot contains 19 beach and dune footprints in seven regions. OpenStreetMap supplies the boundaries, beach substrate tags and directed coastline used to face the water. The six terrain types and the regional palettes interpret those features using habitat records. The scene relief, tide level and plant positions are procedural. [OpenStreetMap contributors and ODbL 1.0](https://www.openstreetmap.org/copyright)

| Search | Coordinates | Map and habitat evidence |
| --- | --- | --- |
| Cape Cod sandy beach | 42.026099, −70.042817 | [Beach](https://www.openstreetmap.org/way/83258865) · [Cape Cod beaches](https://www.nps.gov/caco/learn/nature/beaches.htm) · [Massachusetts coastal plants](https://www.mass.gov/info-details/coastal-landscaping-in-massachusetts-plant-list) |
| Cape Cod foredunes | 42.027285, −70.091282 | [Dune sands](https://www.openstreetmap.org/way/83146791) · [Cape Cod vegetation](https://www.nps.gov/caco/learn/nature/plants.htm) |
| Cape Hatteras beach | 35.232199, −75.552742 | [Beach](https://www.openstreetmap.org/relation/5613271) · [Cape Hatteras plants](https://www.nps.gov/caha/learn/nature/plants.htm) |
| Tybee Island beach | 32.002543, −80.841598 | [Mid Beach](https://www.openstreetmap.org/way/1498439079) · [NOAA dune restoration](https://coast.noaa.gov/states/stories/tybee-island.html) · [Shoreline assessment](https://www.sas.usace.army.mil/Portals/61/TybeeDraftEAandFONSI_HIMSup31July2019.pdf#page=36) |
| Brighton shingle beach | 50.813181, −0.107963 | [Black Rock shingle](https://www.openstreetmap.org/way/904680097) · [Black Rock shingle plants](https://design.brighton-hove.gov.uk/news/2023/spiders-sea-kale-how-black-rocks-vegetated-shingle-thriving-0) |
| Dune du Pilat | 44.588508, −1.214199 | [Dune](https://www.openstreetmap.org/relation/2244861) · [Local dune habitat and plants](https://www.latestedebuch.fr/dune-du-pilat/) |
| Oregon Dunes | 43.906675, −124.128146 | [Dunefield](https://www.openstreetmap.org/relation/6846232) · [NRCS foredune ecology](https://edit.sc.egov.usda.gov/catalogs/esd/004A/R004AB201OR) |
| Mesquite Flat Sand Dunes | 36.662831, −117.111834 | [Dunes](https://www.openstreetmap.org/way/131820446) · [Death Valley flora](https://www.usgs.gov/geology-and-ecology-of-national-parks/ecology-death-valley-national-park-0) |

## Data and visual review

The snapshot was extracted from the OpenStreetMap 0.6 map API on December 2, 2026. It keeps selected closed ways and multipolygons, including interior holes, plus directed `natural=coastline` ways from the local extracts. Coordinates use longitude and latitude rounded to six decimal places. Source element IDs and the tags that informed classification are stored with each footprint. Clicks outside the imported boundaries follow the existing scene selection.

The comparison uses 640 × 360 Chromium WebGL captures, frozen wind and seed 73 unless labeled otherwise. The Cape Cod baseline showed a conifer stand and the Pilat baseline showed generic pale ground. The first mapped iteration produced a shoreline and distinct substrates, but Pilat's foreground hid the water and the inland and Oregon renders looked almost identical. Revised camera aim, less regular dune ridges, distinct sand color, shingle density and foreground plant placement were retained after inspection. A higher shoulder at Pilat frames the left side while leaving the water and the sandy space ahead visible in seeds 73 and 41. The seed 41 Cape Cod foredune showed an open center under the default lighting. The pinned Puget scene still rendered through its existing adapter.

The priority in this pass was landform selection and habitat fit. Shoreline distances are compressed in the scenes, the same painted sky is used across regions, and the high and inland dunes use illustrative terrain without surveyed elevations or distant relief. [Before and after renders](comparison.webp)
