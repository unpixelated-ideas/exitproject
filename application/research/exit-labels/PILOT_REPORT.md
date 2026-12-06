# Exit labels · Five-station pilot

Research reviewed on December 5, 2026. **Nine of 14 exits have accepted candidates. Four need review and one remains unresolved. All candidates await publication approval.**

## Coverage

The denominator for every percentage is the **14 existing votable exits** in the specified five stations. Two elevators at 135 St matched the official inventory and are excluded from the pilot. Source rows below assign each exit to its primary result, even when several sources corroborated the label.

| Metric | Count | Share |
|---|---:|---:|
| Stations examined | 5 | |
| Votable exits examined | 14 | 100% |
| Current MTA inventory matches | 14 | 100% |
| Usable MTA descriptive labels | 0 | 0% |
| Accepted with OSM as primary | 4 | 28.6% |
| Accepted with historical NYC DOT as primary | 3 | 21.4% |
| Required independent research for the candidate | 3 | 21.4% |
| Accepted with independent research as primary | 2 | 14.3% |
| Successfully validated | 9 | 64.3% |
| Remaining unresolved, including needs review | 5 | 35.7% |
| Exits with duplicate or ambiguous candidates | 5 | 35.7% |
| Materially conflicting historical records | 2 | 14.3% |

The five ambiguous cases are two duplicate pairs of stairs and one ambiguous passage. The two material conflicts are the historical 135 St NE stair point near the current elevator and the Fort Washington Avenue name attached to the lower Bennett Avenue portal. The 190 St and 191 St records also show historical versus current type differences. These are documented separately from the material conflict count because the coordinates and setting identify the same access point.

## Exit-by-exit findings

Coordinates below are the existing ballot coordinates, rounded to six decimal places. The [pilot ledger](pilot.json) includes direct evidence links, source wording where available, source match distances, verification status, and notes. Match distances in the ledger use the historical attribute coordinates, which can differ slightly from the ArcGIS geometry.

### 135 St (2, 3)

| Exit ID | Coordinates | Candidate | Primary evidence | Supporting evidence | Result and notes |
|---|---|---|---|---|---|
| `438-40.814032--73.941120` | 40.814032, -73.941120 | Lenox Av & 135 St (SW corner) | [OpenStreetMap](https://www.openstreetmap.org/node/3584417292) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27438%27+AND+entrance_latitude%3D40.8140321+AND+entrance_longitude%3D-73.9411204), [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/1055), [Big Apple Subway Map](https://www.dougandadrienne.info/subway/station.php?stopId=224) | **Accepted**. OSM separates the stair from the nearby elevator. |
| `438-40.814316--73.940910` | 40.814316, -73.940910 | Lenox Av & 135 St (NW corner) | [OpenStreetMap](https://www.openstreetmap.org/node/3584417290) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27438%27+AND+entrance_latitude%3D40.814316+AND+entrance_longitude%3D-73.94091), [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/1056), [Big Apple Subway Map](https://www.dougandadrienne.info/subway/station.php?stopId=224) | **Accepted**. One stair matched on this corner. |
| `438-40.813913--73.940829` | 40.813913, -73.940829 | Lenox Av & 135 St (SE corner) | [OpenStreetMap](https://www.openstreetmap.org/node/3584417291) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27438%27+AND+entrance_latitude%3D40.8139129+AND+entrance_longitude%3D-73.9408289), [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/1713), [Big Apple Subway Map](https://www.dougandadrienne.info/subway/station.php?stopId=224) | **Accepted**. Three sources support the corner. |
| `438-40.814286--73.940560` | 40.814286, -73.940560 | Lenox Av & 135 St (NE corner) | [OpenStreetMap](https://www.openstreetmap.org/node/3584417289) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27438%27+AND+entrance_latitude%3D40.8142863+AND+entrance_longitude%3D-73.94056), [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/1714), [Big Apple Subway Map](https://www.dougandadrienne.info/subway/station.php?stopId=224) | **Accepted**. Historical NE stair is approximately 12 m away and much closer to the current elevator. The current stair, named OSM node, and station page agree on the corner. Historical point excluded as a physical match. |

### 190 St (A)

| Exit ID | Coordinates | Candidate | Primary evidence | Supporting evidence | Result and notes |
|---|---|---|---|---|---|
| `145-40.858902--73.934222` | 40.858902, -73.934222 | Fort Washington Av at Margaret Corbin Circle | [nycsubway.org](https://www.nycsubway.org/wiki/IND_8th_Avenue_Line#190th_Street) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27145%27+AND+entrance_latitude%3D40.858902+AND+entrance_longitude%3D-73.9342217), [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/279), [OpenStreetMap](https://www.openstreetmap.org/node/2072447252) | **Accepted**. Higher Fort Tryon Park approach. The OSM node is about 20 m east at the same approach and names the station only. Omitted the historical SE corner and used the independently documented circle landmark. |
| `145-40.858899--73.932702` | 40.858899, -73.932702 | Bennett Av near 192 St | [nycsubway.org](https://www.nycsubway.org/wiki/IND_8th_Avenue_Line#190th_Street) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27145%27+AND+entrance_latitude%3D40.858899+AND+entrance_longitude%3D-73.932702), [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/278), [OpenStreetMap](https://www.openstreetmap.org/node/2840467429) | **Accepted**. Lower tunnel portal. Historical coordinates are exact but Fort Washington Ave is on the upper approach. OSM identifies a lower level. Used the factual Bennett Avenue location independently described by nycsubway.org. |

### 191 St (1)

| Exit ID | Coordinates | Candidate | Primary evidence | Supporting evidence | Result and notes |
|---|---|---|---|---|---|
| `300-40.856413--73.932605` | 40.856413, -73.932605 | Broadway & 190 St (pedestrian tunnel) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/731) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27300%27+AND+entrance_latitude%3D40.856413+AND+entrance_longitude%3D-73.932605), [OpenStreetMap](https://www.openstreetmap.org/node/7578364013), [NYC DOT 191st Street Tunnel notice](https://www.nyc.gov/html/dot/html/pr2023/dot-search-artists-beautify-street.shtml) | **Accepted**. DOT confirms the Broadway tunnel mouth. Historical record says Ramp while MTA says Station House. Exact coordinates and tunnel context establish the same access point. |
| `300-40.855374--73.929536` | 40.855374, -73.929536 | St Nicholas Av & 191 St (SW corner) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/730) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27300%27+AND+entrance_latitude%3D40.855374+AND+entrance_longitude%3D-73.929536), [OpenStreetMap](https://www.openstreetmap.org/node/7578364011), [NYC DOT 191st Street Tunnel notice](https://www.nyc.gov/html/dot/html/pr2023/dot-search-artists-beautify-street.shtml) | **Accepted**. Historical Door aligns exactly with the current Station House. DOT corroborates St Nicholas Avenue and OSM maps the entrance. |

### York St (F)

| Exit ID | Coordinates | Candidate | Primary evidence | Supporting evidence | Result and notes |
|---|---|---|---|---|---|
| `235-40.701380--73.986655` | 40.701380, -73.986655 | Jay St & York St (SW corner) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/548) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%27235%27+AND+entrance_latitude%3D40.70138+AND+entrance_longitude%3D-73.986655), [OpenStreetMap](https://www.openstreetmap.org/node/3134691329), [Big Apple Subway Map](https://www.dougandadrienne.info/subway/station.php?stopId=F18) | **Accepted**. Unique staircase and exact historical attribute coordinates. The OSM note describes train service without naming the exit. |

### Astoria–Ditmars Blvd (N, W)

| Exit ID | Coordinates | Candidate | Primary evidence | Supporting evidence | Result and notes |
|---|---|---|---|---|---|
| `1-40.774937--73.912345` | 40.774937, -73.912345 | 31 St & 23 Av (NW corner) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/4) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%271%27+AND+entrance_latitude%3D40.7749371+AND+entrance_longitude%3D-73.9123447), [OpenStreetMap](https://www.openstreetmap.org/node/3116424746), [Wikipedia](https://en.wikipedia.org/wiki/Astoria%E2%80%93Ditmars_Boulevard_station#Exits), [NYC Department of City Planning](https://www.nyc.gov/assets/planning/download/pdf/plans-studies/zoning-for-accessibility/applicability_maps/qn01.pdf#page=3) | **Needs review**. Same historical label as the other west-side stair. The stair sits well away from the intersection. Verify the walking approach before using a corner label. |
| `1-40.774809--73.912162` | 40.774809, -73.912162 | 31 St & 23 Av (NE corner) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/2) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%271%27+AND+entrance_latitude%3D40.7748094+AND+entrance_longitude%3D-73.9121624), [OpenStreetMap](https://www.openstreetmap.org/node/3116424745), [Wikipedia](https://en.wikipedia.org/wiki/Astoria%E2%80%93Ditmars_Boulevard_station#Exits), [NYC Department of City Planning](https://www.nyc.gov/assets/planning/download/pdf/plans-studies/zoning-for-accessibility/applicability_maps/qn01.pdf#page=3) | **Needs review**. Same historical label as the other east-side stair. Check whether a clear and useful distinction can be verified on the ground. |
| `1-40.775172--73.912058` | 40.775172, -73.912058 | 31 St & 23 Av (NW corner) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/1) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%271%27+AND+entrance_latitude%3D40.775172+AND+entrance_longitude%3D-73.9120581), [OpenStreetMap](https://www.openstreetmap.org/node/3116424740), [Wikipedia](https://en.wikipedia.org/wiki/Astoria%E2%80%93Ditmars_Boulevard_station#Exits), [NYC Department of City Planning](https://www.nyc.gov/assets/planning/download/pdf/plans-studies/zoning-for-accessibility/applicability_maps/qn01.pdf#page=3) | **Needs review**. Near the intersection, but the historical wording also identifies the other west-side stair. |
| `1-40.775048--73.911877` | 40.775048, -73.911877 | 31 St & 23 Av (NE corner) | [NYC Department of Transportation](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/3) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%271%27+AND+entrance_latitude%3D40.7750479+AND+entrance_longitude%3D-73.911877), [OpenStreetMap](https://www.openstreetmap.org/node/3116424736), [Wikipedia](https://en.wikipedia.org/wiki/Astoria%E2%80%93Ditmars_Boulevard_station#Exits), [NYC Department of City Planning](https://www.nyc.gov/assets/planning/download/pdf/plans-studies/zoning-for-accessibility/applicability_maps/qn01.pdf#page=3) | **Needs review**. Near the intersection, but the historical wording also identifies the other east-side stair. |
| `1-40.774910--73.911988` | 40.774910, -73.911988 | Ditmars Plaza Mini Mall | [Wikipedia](https://en.wikipedia.org/wiki/Astoria%E2%80%93Ditmars_Boulevard_station#Exits) | [MTA Open Data](https://data.ny.gov/resource/i9wp-a4ja.json?%24where=station_id%3D%271%27+AND+entrance_latitude%3D40.7749098+AND+entrance_longitude%3D-73.9119884), [NYC Department of City Planning](https://www.nyc.gov/assets/planning/download/pdf/plans-studies/zoning-for-accessibility/applicability_maps/qn01.pdf#page=3) | **Unresolved**. Independent station description identifies an enclosed bridge to the mall. MTA maps an easement but does not say whether the point represents the public street door, interior access, or bridge. OSM and historical DOT pilot records do not identify it. Confirm public access and the intended physical endpoint. |


## Method and findings

1. Start with the existing ballot inventory and exclude Elevator exactly as the ballot does. Match the five station IDs against current MTA rows using coordinates and entrance type. Current MTA coordinates agree with the project to within ID rounding. The current schema supplies station names and types but has no exit name, street, intersection or corner field.
2. Retrieve OSM entrance objects for each station area. Compare coordinates, station context, level and tags. The four 135 St descriptions come from the named nodes matched individually to the stairs. Other OSM nodes establish locations or levels but lack street-level descriptions suitable for this project. The OSM 190 St upper node is corroboration for the approach only.
3. Query historical NYC DOT by station area. Compare the returned street and corner attributes, record geometry and type against current points. A coordinate match is evidence of identity, but does not validate the street text. Keep an original when it differs from public wording.
4. Check station pages, the NYC DOT tunnel notice and the NYC Planning easement map where appropriate. Review all 14 rows individually and withhold ambiguous entries. The machine steps retrieve source records and help compare distances. All acceptance and suppression decisions were manual. The passage had no usable spatial corroboration beyond MTA and required manual research.

Normalize intersection labels as `Street & Street (NE corner)` when a corner is supported. Use a street and landmark for portals or station houses where that better identifies the route. Do not add route direction, corner, or street-level access without evidence. Retain source wording in the ledger.

The MTA inventory is a strong identity anchor. OSM contributed high-quality names where individually mapped, but node coverage and detail vary. NYC DOT adds structured geography and can be queried efficiently, but contains duplicate corner descriptions and the Bennett Avenue mismatch. For the next pilot, retrieve OSM and historical DOT in parallel after establishing identity from MTA. Select the primary source after review. Use an official site plan or dated on-site evidence for grade-separated entrances, duplicate stairs, and interior easements. Avoid inferring stair names from offset coordinates alone.

## Source access and reuse

- [MTA dataset](https://data.ny.gov/Transportation/MTA-Subway-Entrances-and-Exits-2024/i9wp-a4ja). Checked the actual 15-field schema and queried all 16 current records across the five stations. A Socrata request combining the hidden row ID with a wildcard returned HTTP 400. The filtered request without it succeeded. Record-specific links use a station/coordinate filter.
- [OpenStreetMap terms](https://www.openstreetmap.org/copyright). One Overpass host returned a non-JSON response and another returned HTTP 502. A regional instance returned empty results. The main OSM API returned the node data for all five station areas. The map already credits OSM contributors. Before releasing OSM-derived labels, include OSM contributor and ODbL attribution appropriate to the label dataset and assess whether the published collection is an adapted database requiring an ODbL offer. The per-record link and existing basemap credit have distinct roles. The pilot does not publish an OSM-derived label dataset.
- [NYC DOT historical layer](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0). All five station queries succeeded. The public endpoint's copyright field is blank. Candidate wording restates basic geographic facts. Verify any dataset-specific distribution conditions before exporting historical records in bulk.
- Independent sites were used for factual geographic evidence. Candidate wording does not republish prose, maps or photos. The Astoria planning map and public station descriptions support the general layout. The passage endpoint and public access still need confirmation.

## Resume and approval checkpoint

- Complete. Optional card and map label rendering, linked attribution, language strings, source validation guard, and a development-only preview. The production label allowlist is empty. The preview offers mixed, all, none, long, duplicate and RTL scenarios using local number selections.
- Complete. Five pilot stations and 14 votable exits reviewed. The ledger includes the IDs, evidence, decisions and outstanding checks. Use it to resume without repeating the first batch.
- To reproduce source queries, run `python3 research/exit-labels/fetch.py /tmp/exit-label-pilot` from `application`. The script retrieves live data and source records can change. The saved ledger is the record of the pilot's decisions.
- To reopen the preview, run the local Vite dev server and visit [the preview](http://127.0.0.1:5173/#/exit-label-preview). The preview route and candidate data are excluded from the production build.
- Pending. Approve individual candidates before populating the production allowlist. Resolve OSM publication requirements before any OSM-derived export. Confirm the Astoria passage endpoint and either verify useful per-stair descriptions or keep the four duplicate candidates suppressed.
- Pending. Explicit authorization is required before Experiment 2. No stations beyond the initial five were researched.

## Verification

- TypeScript, targeted ESLint, and production build passed. All 51 tests passed, including checks that the pilot covers exactly the existing votable inventory and that unapproved records are absent from public label data. Inspected the build for preview and research-ledger content.
- In the in-app browser, checked every pilot station, label counts for mixed/all/none/long/duplicate scenarios, number assignment and selection, map marker text, source-link keyboard focus and activation, Escape dismissal, light and dark appearances, all 26 subway themes, English/Spanish/Korean attribution, RTL layout, and phone/tablet viewport widths.
- Browser accessibility-tree and keyboard checks were completed. Physical iPhone/iPad touch and spoken screen-reader output were unavailable in this session.

## Publication decision · December 5, 2026

Approved all nine accepted candidates for the regular voting interface. The pilot ledger records approval for each exit. The five Astoria–Ditmars entries remain withheld. Keep the four OpenStreetMap-derived labels in their own downloadable ODbL dataset with contributor credit and a license link. The voting interface links to that dataset when displaying OSM-derived labels. Experiment 2 still awaits authorization.
