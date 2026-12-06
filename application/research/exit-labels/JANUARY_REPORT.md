# January 2027 exit label validation

Reviewed December 5, 2026. **141 of 186 votable exits passed (75.8%)** across 44 ballot entries. 30 stations have every exit labeled, 11 have some labeled, and 3 have none. The January 25 ballot is included because it opens in January.

Of the 141 passing January labels, 4 were already enabled in the pilot and 137 are newly enabled. The accepted January labels and three accepted pilot stations outside January are included in the local build.

| Primary evidence | January passes |
|---|---:|
| NYC Department of Transportation | 114 |
| OpenStreetMap | 11 |
| Independently researched | 12 |
| nycsubway.org | 1 |
| Wikipedia | 1 |
| MTA extension fact sheet | 1 |
| MTA opening announcement | 1 |


The current MTA records were used for inventory identity and entrance type. The detailed [exit-level CSV](january-exit-validation.csv) gives the exact ID, coordinates, decision, candidate, linked evidence and reason for every row. The [JSON ledger](january.json) retains the research details. Each row below is one ballot entry. The station lines use the ballot configuration.

| Opens | Station | Lines | Pass | Withheld |
|---|---|---|---:|---:|
| Jan 1 | 135 St | 2, 3 | 4 | 0 |
| Jan 1 | 207 St - Inwood | A | 5 | 0 |
| Jan 1 | Tottenville | SIR | 4 | 0 |
| Jan 1 | Kingston-Throop Avs | C | 4 | 0 |
| Jan 1 | Bergen St | F, G | 6 | 0 |
| Jan 1 | Grand Av-Newtown | M, R | 5 | 0 |
| Jan 1 | 23 St | 1 | 4 | 0 |
| Jan 1 | Morrison Av-Soundview | 6 | 3 | 0 |
| Jan 1 | Baychester Av | 5 | 2 | 0 |
| Jan 4 | Brighton Beach | B, Q | 8 | 0 |
| Jan 4 | 55 St | D | 3 | 0 |
| Jan 4 | 8 Av | N, W | 2 | 0 |
| Jan 4 | Jamaica Center-Parsons/Archer | E, J, Z | 3 | 3 |
| Jan 4 | Chambers St | 1, 2, 3 | 4 | 1 |
| Jan 4 | 183 St | 4 | 3 | 0 |
| Jan 4 | 125 St | 4, 5, 6 | 4 | 0 |
| Jan 4 | Spring St | 6 | 3 | 1 |
| Jan 4 | 34 St-Hudson Yards | 7 | 2 | 0 |
| Jan 11 | 36 St | D, N, R, W | 1 | 2 |
| Jan 11 | 18 Av | N, W | 2 | 0 |
| Jan 11 | 155 St | C | 0 | 6 |
| Jan 11 | Ralph Av | C | 3 | 0 |
| Jan 11 | Avenue I | F | 4 | 0 |
| Jan 11 | Woodhaven Blvd | M, R | 3 | 1 |
| Jan 11 | Houston St | 1 | 8 | 0 |
| Jan 11 | Prospect Av | 2, 5 | 2 | 3 |
| Jan 11 | 69 St | 7 | 2 | 0 |
| Jan 18 | 7 Av | B, Q | 2 | 0 |
| Jan 18 | Cypress Hills | J | 3 | 0 |
| Jan 18 | 1 Av | L | 0 | 8 |
| Jan 18 | Beach 105 St | A, S | 1 | 2 |
| Jan 18 | 182-183 Sts | B, D | 4 | 0 |
| Jan 18 | 65 St | M, R | 2 | 0 |
| Jan 18 | 68 St-Hunter College | 6 | 2 | 4 |
| Jan 18 | Great Kills | SIR | 0 | 4 |
| Jan 18 | 62nd Street / New Utrecht Avenue | D, N, R, W | 3 | 2 |
| Jan 25 | Canal St | A, C, E | 5 | 1 |
| Jan 25 | Utica Av | A, C | 4 | 0 |
| Jan 25 | Avenue U | F | 4 | 0 |
| Jan 25 | Forest Hills-71 Av | E, F, M, R | 5 | 0 |
| Jan 25 | Flushing Av | G | 2 | 0 |
| Jan 25 | 34 St-Penn Station | 1, 2, 3 | 4 | 7 |
| Jan 25 | Sterling St | 2, 5 | 2 | 0 |
| Jan 25 | Freeman St | 2, 5 | 4 | 0 |


## Validation and unresolved evidence

- Used the actual January ballot inventory, with elevators excluded by the same rule as the voting interface. All 186 coordinates matched the current MTA inventory for their station or constituent station, with differences below 0.1 m. The official dataset has no street or corner field.
- Ranked historical NYC DOT and OSM entrance points, then reviewed station, type, corner text, access grouping, close competing candidates and independent station pages. Geographic matches confirm identity. They are insufficient on their own when sources give incompatible street names, document an older entrance, or use the same description for different stairs.
- Published the two Baychester Av records with identical geographic labels after manual review because their access rules distinguish the two points and the historical source explicitly names both at the same corner. Withheld other undifferentiated duplicates.
- At Woodhaven Blvd, the source disagreement concerns current access, so the point remains in the ballot with no label. At 34 St–Penn Station, historical offsets, interior easements and one conflicting street description prevented several matches. At 1 Av, the state documents the Avenue A entrances by side of the street but does not distinguish all four newer stair records. At Tottenville, Google transit directions distinguish the two overpass stairs and identify the Bentley Street approach. The MTA inventory distinguishes the stair and ramp at Bentley Street by access type. Great Kills has documented access routes, but the available sources do not distinguish the individual ballot points.
- The older Big Apple Subway Map station pages are corroboration. Their pages explicitly state that they are no longer updated. Four accepted entrances use independently documented station layouts and current MTA points where the older sources were incomplete.
- All requested station areas returned current MTA, historical NYC DOT and OSM responses. Some areas had no usable records or entrance names. The downloadable OSM-derived label dataset includes contributor credit and its ODbL license, and the voting page links to it where used.

## Reproduce the review

Run these commands from `application` with Node and the project dependencies available.

```sh
node --import tsx research/exit-labels/january-inventory.ts > /tmp/january-inventory.json
python3 research/exit-labels/fetch.py /tmp/exit-january /tmp/january-inventory.json
python3 research/exit-labels/fetch-station-pages.py /tmp/january-inventory.json /tmp/exit-january/station-pages
python3 research/exit-labels/january-candidates.py /tmp/january-inventory.json /tmp/exit-january > /tmp/january-candidates.jsonl
```

Review any changed source results before rerunning `january-review.py`, which applies the recorded manual decisions and refreshes the January ledger, CSV and published records. Use a new evidence directory to fetch fresh snapshots. The current dataset and independent pages can change. The release is scoped to the January ballots.
