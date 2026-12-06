"""Apply the January review decisions to ranked evidence and export the approve-list.

Run from application: python3 research/exit-labels/january-review.py CANDIDATES_JSONL INVENTORY_JSON
"""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode

root = Path('research/exit-labels')
prior = {row['exitId']: row for row in json.loads((root / 'pilot.json').read_text())}
inventory = {station['id']: station for station in json.loads(Path(sys.argv[2]).read_text())}
mta = 'https://data.ny.gov/resource/i9wp-a4ja.json?'
nyc = 'https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/'
osm = 'https://www.openstreetmap.org/node/'
big = 'https://www.dougandadrienne.info/subway/station.php?stopId='
avenue_a = 'https://apps.cio.ny.gov/apps/mediacontact/public/view.cfm?parm=0337406E-BDE4-14E9-D247EF6126595228'
sir = 'https://www.nycsubway.org/wiki/SIRT_Staten_Island_Rapid_Transit'
hudson_facts = 'https://assets1.cbsnewsstatic.com/i/cbslocal/wp-content/uploads/sites/14578484/2015/09/no-7-extension-fact-sheet.pdf#page=1'
hudson_opening = 'https://apps.cio.ny.gov/apps/mediaContact/public/view.cfm?parm=DC2ED663-5056-907F-6F9734336DC62D8A_42B8610D-FBDF-B7E8-343E4386CD037FBB'
eighth = 'https://www.nycsubway.org/wiki/BMT_Sea_Beach_Line#8th_Avenue'
tottenville = 'https://en.wikipedia.org/wiki/Tottenville_station#Exits'

duplicate = 'The source describes two physical exits at the same corner. No verified distinction.'
# Manual dispositions after reviewing all the ranked pairs and station pages.
holds = {
    '278': {3: 'Two historical records within 1.5 m disagree on the street and corner.',
            5: 'Escalator and stair share the Parsons Boulevard corner. Station page lists several same-corner points.',
            6: 'Escalator and stair share the Parsons Boulevard corner. Station page lists several same-corner points.'},
    '327': {1: 'Historical record says Broadway, but the MTA point is next to the West Broadway stairs. The older station page repeats the Broadway description.'},
    '409': {3: 'Current street easement and older stair do not have an unambiguous match.'},
    '32': {1: duplicate, 2: duplicate},
    '150': dict.fromkeys(range(1, 7), 'OSM, NYC DOT and the station page agree on the corner but give identical descriptions for pairs of stairs.'),
    '264': {4: 'OSM marks the matched entrance closed, while current MTA data lists entry and exit. No independent current operational confirmation.'},
    '432': {2: 'Historical streets are blank and OSM has no close entrance. The station page alone does not establish this physical match.',
            4: duplicate, 5: duplicate},
    '119': {**dict.fromkeys(range(1, 5), duplicate),
            **dict.fromkeys(range(5, 9), 'The state identifies two Avenue A access groups but does not distinguish all four individual stair records.')},
    '202': {1: duplicate, 2: duplicate},
    '399': {1: 'The same corner serves a street easement and a separate passage. The source does not give a distinguishing description.',
            2: 'The separate passage lacks a verified public endpoint and shares the southwest corner description.',
            4: 'The historic stair and current street easement endpoints differ. The corner alone does not establish identity.',
            6: 'OSM names the station only and older records do not identify this street easement.'},
    '513': dict.fromkeys(range(1, 5), 'The source confirms the Giffords Lane and Giffords Glen access groups but does not distinguish their paired physical points.'),
    'complex-615': {3: duplicate, 4: duplicate},
    '169': {6: 'Neither the historical layer nor the station page identifies the current easement endpoint.'},
    '318': {1: 'An indoor passage and a nearby named Penn Plaza entrance do not have an exact physical match.',
            3: 'Current and historical easement endpoints differ by more than 11 m beside adjacent exits.',
            4: 'The historic point is more than 10 m from the current street easement. No verified endpoint.',
            5: 'The nearest OSM point says 33 St while NYC DOT names 34 St. Withheld pending physical confirmation.',
            8: 'The historical corner is plausible but the street easement endpoint differs by about 10 m.',
            9: 'The historical and current street easement endpoints differ by nearly 9 m in a dense entrance cluster.',
            11: 'No historical or OSM record confirms the current passage endpoint.'},
}
# Hand-reviewed normalized labels and atypical matches. H and O identify the evidence source.
overrides = {
    ('251', 2): ('H', 'McDonald Av & Avenue U (SW corner)', 'The exact current and historical stair coordinates and independent corner listing agree. OSM marks the approach about 12 m away and is supplementary only.'),
    ('55', 5): ('H', 'Brighton 7 St & Brighton Beach Rd (NE corner)', 'The exact current stair and historical stair agree. The station page distinguishes Beach Road from Beach Avenue.'),
    ('278', 4): ('H', 'Parsons Blvd & Archer Av (SW corner)', 'Historical stair and escalator are co-located and agree with the current combined entrance.'),
    ('318', 2): ('O', '7 Av & 33 St (NW corner)', 'Current mapped street easement closely matches the named OSM point and is corroborated by the station page.'),
    ('399', 3): ('O', 'Lexington Av & E 68 St (NW corner)', 'Named OSM stair and historical record both match the physical point.'),
    ('399', 5): ('O', 'Lexington Av & E 68 St (NE corner)', 'Named OSM stair and historical record both match the physical point.'),
    ('368', 3): ('H', 'Morrison Av & Westchester Av (NE corner)', 'Historical field omits the suffix. The adjacent records and station page establish Westchester Avenue.'),
    ('432', 1): ('H', 'Westchester Av & 160 St (SW corner)', 'Historical field omits the avenue suffix. The neighboring station-page entry uses Westchester Avenue.'),
    ('169', 1): ('H', 'St Johns Ln & Laight St (SE corner)', 'Matches historical St. John La and the corresponding station-page entrance.'),
    ('181', 1): ('H', 'Stuyvesant Av & Fulton St (NW corner)', 'Manual exception to distance limits. The historic stair and station page identify this approach and the OSM point corroborates the position approximately.'),
    ('169', 3): ('H', 'Thompson St & Canal St (NE corner)', 'Manual exception to historical distance limit. The independent station page agrees and the OSM entrance is within 5 m.'),
    ('443', 1): ('H', 'Baychester Av & Tillotson Av (NW corner)', 'Duplicate reviewed. This is the two-way portal and the other point is independently identified as exit-only by MTA.'),
    ('443', 2): ('H', 'Baychester Av & Tillotson Av (NW corner)', 'Duplicate reviewed. Current MTA flags this physically separate portal as exit-only and OSM corroborates the same intersection.'),
}
for n, corner in enumerate(('SW', 'SE', 'NW', 'NE'), 1):
    overrides['392', n] = ('O', f'Lexington Av & E 125 St ({corner} corner)',
                           'Named OSM description corroborated by a separately matched historical corner record.')
for n, corner in ((2, 'SW'), (4, 'SE'), (5, 'NE')):
    overrides['261', n] = ('H', f'71 Av & Queens Blvd ({corner} corner)',
                           'Historical street recorded as 71st. Used the full street name confirmed by the station name and intersection context.')
independent = {
    ('55', 8): ('Brighton Beach Ave & Brighton 7 St (NE corner)', 'Independently researched',
                'https://nyctransit.us/subway/station/brighton-beach#elevators-escalators',
                'The equipment listing identifies ES346 from the northeast corner to the mezzanine, matching the sole escalator in the MTA entrance inventory.'),
    ('143', 1): ('Broadway & W 207 St (SW corner)', 'Independently researched',
                 'https://www.google.com/maps/dir/?api=1&origin=59+St-Columbus+Circle+Station&destination=Inwood+Bagels+New+York&travelmode=transit',
                 'Google Maps A train directions to Inwood Bagels direct riders to the SW corner. Apple Look Around shows the stair along W 207 St.'),
    ('143', 3): ('Broadway & W 207 St (NE corner)', 'Independently researched',
                 'https://www.google.com/maps/dir/?api=1&origin=59+St-Columbus+Circle+Station&destination=613+W+207th+St+New+York&travelmode=transit',
                 'Google Maps and Apple Maps A train directions to 613 W 207th St both direct riders to the NE corner. The historical NYC DOT record says SW corner.'),
    ('71', 2): ('7 Av & 62 St', 'Eighth Avenue station exit description', eighth,
                'The independently documented reopened western station house is matched by the current MTA point and nearby OSM entrance.'),
    ('471', 1): ('W 34 St & Hudson Blvd East', 'MTA extension fact sheet', hudson_facts,
                 'The main entrance at W 34 St is the southern point and matches the current MTA and OSM positions.'),
    ('471', 2): ('W 35 St & Hudson Blvd East', 'MTA opening announcement', hudson_opening,
                 'The opening announcement places the secondary entrance at W 35 St, matching the northern point.'),
    ('71', 2): ('7 Av (station house)', 'nycsubway.org', eighth,
                'The reopened 7 Av entrance is the western station house. The current MTA point matches an OSM entrance within 2 m.'),
    ('522', 1): ('Main St & Utah St (NW corner)', 'Independently researched',
                 'https://www.google.com/maps/dir/?api=1&origin=St+George+Staten+Island+Railway&destination=40.51314,-74.25083&travelmode=transit',
                 'Google transit directions name the Utah Street stair at the southeast end of the overpass. Apple Maps gives a generic station exit instruction.'),
    ('522', 2): ('Main St & Ellis St (SW corner)', 'Independently researched',
                 'https://www.google.com/maps/dir/?api=1&origin=St+George+Staten+Island+Railway&destination=40.51350,-74.25117&travelmode=transit',
                 'Google transit directions name the Ellis Street stair at the northwest end of the overpass. Apple Maps gives a generic station exit instruction.'),
    ('522', 3): ('Bentley St', 'Wikipedia', tottenville,
                 'The station layout identifies the Bentley Street ramp. It matches the only MTA ramp and is at the Bentley Street end.'),
    ('522', 4): ('Bentley St', 'Independently researched',
                 'https://www.google.com/maps/dir/?api=1&origin=St+George+Staten+Island+Railway&destination=40.51203,-74.25280&travelmode=transit',
                 'Google transit directions identify the Bentley Street approach. The MTA inventory identifies this adjacent point as a stair and the neighboring point as a ramp.'),
}
for number, cross_street, position in (
    (1, 6, 'north side, west stair'),
    (2, 6, 'south side, west stair'),
    (3, 6, 'north side, east stair'),
    (4, 6, 'south side, east stair'),
    (6, 7, 'south side, west stair'),
    (7, 7, 'south side, east stair'),
):
    panorama = 'cj8FTyPFCdbu3u4TCha_Lw' if cross_street == 6 else 'yzraqT5bMTXFKy4pE8Ibxg'
    independent['55', number] = (
        f'Brighton Beach Ave near Brighton {cross_street} St ({position})',
        'Independently researched',
        f'https://www.google.com/maps/@?api=1&map_action=pano&pano={panorama}',
        'Street View shows the separate stair landings. The MTA points distinguish the west and east stairs on this side of the avenue.',
    )
alternative = {'119': ('New York State MTA announcement', avenue_a), '513': ('nycsubway.org', sir),
               '522': ('nycsubway.org', sir)}

def source(name, url, **extra):
    return dict(name=name, url=url, **extra)


def street(value):
    value = re.sub(r'(\d+)(st|nd|rd|th)\b', r'\1', value, flags=re.I)
    for pattern, replacement in ((r'\b(?:Avenue|Ave)\b(?! [A-Z]$)', 'Av'),
                                 (r'\bStreet\b', 'St'), (r'\bRoad\b', 'Rd'),
                                 (r'\bBoulevard\b', 'Blvd'), (r'\bFrwy\b', 'Fwy'),
                                 (r'\bSaint Nicholas\b', 'St Nicholas')):
        value = re.sub(pattern, replacement, value, flags=re.I)
    return value


def historical_label(h):
    parts = [h.get(k) for k in ('North_South_Street', 'East_West_Street', 'Corner')]
    if all(parts) and parts[2] in ('NE', 'NW', 'SE', 'SW'):
        first, second = map(street, parts[:2])
        return f'{first} & {second} ({parts[2]} corner)'


records = []
for line in Path(sys.argv[1]).read_text().splitlines():
    row = json.loads(line)
    eid, key, number = row['exitId'], row['stationId'], row['number']
    if eid in prior:
        records.append(dict(prior[eid], date=row['date'], stationId=key, services=row['services']))
        continue
    candidate = (key, number)
    historical = row['nyc'][0] if row['nyc'] else {}
    node = row['osm'][0] if row['osm'] else {}
    official = row['mta'][0] if row['mta'] else {}
    supports = []
    if official:
        where = "station_id='{station_id}' AND entrance_latitude={entrance_latitude} AND entrance_longitude={entrance_longitude}".format(**official)
        supports.append(source('MTA Open Data', mta + urlencode({'$where': where}), distanceMetres=official['metres']))
    if historical and historical['metres'] <= 20:
        record = str(historical['OBJECTID'])
        parts = (historical.get(k) or '' for k in ('North_South_Street', 'East_West_Street', 'Corner'))
        supports.append(source('NYC Department of Transportation', nyc + record, recordId=record,
                               originalText=' / '.join(parts), distanceMetres=historical['metres']))
    if node and node['metres'] <= 20:
        tags = node['tags']
        record = str(node['id'])
        supports.append(source('OpenStreetMap', osm + record, recordId=record,
                               originalText=tags.get('name') or tags.get('description') or '',
                               distanceMetres=node['metres']))
    station = inventory[key]
    stop = station.get('gtfsStopId') or station['metadata']['gtfsStopIds'][0]
    supports.append(source('Big Apple Subway Map', big + stop))
    if key in alternative:
        supports.append(source(*alternative[key]))
    primary = None
    label = historical_label(historical)
    note = holds.get(key, {}).get(number)
    method = 'Ranked spatial candidates, manual review'
    if not note and (not official or official['metres'] > 1 or official['entrance_type'] != row['type']):
        note = 'No exact current MTA identity and type match.'
    if not note and candidate in independent:
        label, name, url, note_pass = independent[candidate]
        primary = source(name, url)
        method = 'Manual review of independently documented site and current positions'
    elif not note:
        if candidate in overrides:
            kind, label, note_pass = overrides[candidate]
        elif label and historical['metres'] <= 8 and node and node['metres'] <= 10 and (
            historical['Entrance_Type'] == row['type'] or
            (historical['Entrance_Type'], row['type']) == ('Door', 'Station House')
        ):
            kind = 'H'
            note_pass = 'MTA identity, historical entrance and OSM position agree. Reviewed against the station exit listing.'
        else:
            kind = None
            note = 'Available sources did not establish a distinct current entrance label at this point.'
        if kind:
            primary_name = 'OpenStreetMap' if kind == 'O' else 'NYC Department of Transportation'
            primary = next(item for item in supports if item['name'] == primary_name)
    if primary in supports:
        supports.remove(primary)
    records.append({
        'date': row['date'], 'stationId': key, 'station': row['station'], 'services': row['services'],
        'exitId': eid, 'type': row['type'], 'coordinates': row['coordinates'], 'label': label,
        'primarySource': primary, 'supplementarySources': supports,
        'verificationStatus': 'accepted' if primary else 'withheld', 'verificationMethod': method,
        'lastVerified': '2026-12-05', 'researchNotes': note if not primary else note_pass,
        'approvedForPublication': bool(primary),
    })

def write(path, data):
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

assert len({row['exitId'] for row in records}) == len(records) == sum(len(s['exits']) for s in inventory.values())
write(root / 'january.json', records)
public_path = Path('src/data/published-exit-labels.json')
osm_path = Path('src/data/openstreetmap-exit-labels.json')
public_labels = json.loads(public_path.read_text())
osm_file = json.loads(osm_path.read_text())
for row in records:
    eid = row['exitId']
    public_labels.pop(eid, None)
    osm_file['labels'].pop(eid, None)
    if row['approvedForPublication']:
        primary = row['primarySource']
        collection = osm_file['labels'] if primary['name'] == 'OpenStreetMap' else public_labels
        collection[eid] = {'label': row['label'], 'primarySource': {k: primary[k] for k in ('name', 'url')}}
write(public_path, public_labels)
write(osm_path, osm_file)

print(Counter(row['primarySource']['name'] if row['primarySource'] else 'withheld' for row in records))
with (root / 'january-exit-validation.csv').open('w', newline='') as file:
    writer = csv.writer(file)
    writer.writerow(['Ballot opens', 'Station', 'Lines', 'Exit ID', 'Type', 'Latitude', 'Longitude',
                     'Decision', 'Label or candidate', 'Primary source', 'Primary URL', 'Evidence', 'Notes'])
    for row in records:
        primary = row['primarySource'] or {}
        writer.writerow([row['date'], row['station'], '/'.join(row['services']), row['exitId'], row['type'],
                         row['coordinates']['latitude'], row['coordinates']['longitude'],
                         'Pass' if row['approvedForPublication'] else 'Withheld', row['label'] or '',
                         primary.get('name', ''), primary.get('url', ''),
                         ' | '.join(f"{item['name']}: {item['url']}" for item in row['supplementarySources']),
                         row['researchNotes']])
