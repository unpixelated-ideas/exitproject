"""Validate ballot exits against the saved source responses.

Run from application with the inventory JSON, ranked candidates JSONL, and
station page directory as arguments. Review new source snapshots before export.
"""
import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('inventory', type=Path)
parser.add_argument('candidates', type=Path)
parser.add_argument('station_pages', type=Path)
parser.add_argument('--batch', choices=('feb-march', 'apr-jun', 'jul-dec'), default='feb-march')
parser.add_argument('--publish', action='store_true')
args = parser.parse_args()
inventory_path, candidates_path, pages_path = args.inventory, args.candidates, args.station_pages
root = Path('research/exit-labels')
inventory = json.loads(inventory_path.read_text())
stations = {station['id']: station for station in inventory}
candidates = [json.loads(line) for line in candidates_path.read_text().splitlines()]
prior = {row['exitId']: row for row in json.loads((root / 'pilot.json').read_text())}
dot_url = 'https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0/'
osm_url = 'https://www.openstreetmap.org/node/'
map_url = 'https://www.dougandadrienne.info/subway/station.php?stopId='
mta_url = 'https://data.ny.gov/resource/i9wp-a4ja.json?'

def normalize(value):
    value = re.sub(r'(\d+)(st|nd|rd|th)\b', r'\1', value.lower())
    value = re.sub(r'\b(avenue|ave)\b', 'av', value)
    value = re.sub(r'\b(street|boulevard|road|parkway|freeway|place|lane|square|saint)\b',
                   lambda m: dict(street='st', boulevard='blvd', road='rd', parkway='pkwy',
                                  freeway='fwy', place='pl', lane='ln', square='sq', saint='st')[m[0]], value)
    value = re.sub(r'\b(east|west) (?=\d+ st\b)', '', value)
    return re.sub(r'[^a-z0-9& ]', '', value)

def display(value):
    value = re.sub(r'(\d+)(st|nd|rd|th)\b', r'\1', value, flags=re.I)
    return re.sub(r'\b(Ave|Avenue)\b(?! [A-Z]$)', 'Av', value, flags=re.I)

def intersection(record):
    return tuple(record.get(field) for field in ('North_South_Street', 'East_West_Street', 'Corner'))

def key_for(intersection_parts):
    a, b, c = intersection_parts
    if a and b and c and c.upper() in ('NE','NW','SE','SW'):
        return (*sorted((normalize(a), normalize(b))), c.lower())

def listing_matches(station, parts):
    first, second, corner = (normalize(value) for value in parts)
    variants = (f'{first} & {second} {corner} corner', f'{second} & {first} {corner} corner')
    matches = {}
    stops = station.get('metadata', {}).get('gtfsStopIds') or [station['gtfsStopId']]
    for stop in stops:
        page = pages_path / f'{stop}.txt'
        if page.exists():
            line = normalize(page.read_text().partition('\n')[0])
            matches[stop] = sum(len(re.findall(r'(?<![a-z0-9])' + re.escape(v) + r'(?! elevatorramp)', line))
                                for v in set(variants))
    return matches

def evidence(name, url, **extra):
    return dict(name=name, url=url, **extra)

station_labels = Counter((r['stationId'], key_for(intersection(r['nyc'][0])))
                         for r in candidates if r['nyc'] and r['nyc'][0]['metres'] <= 15)
node_matches = Counter((r['stationId'], r['osm'][0]['id'])
                       for r in candidates if r['osm'] and r['osm'][0]['metres'] <= 10)

# Record-specific overrides require a source that identifies the physical point.
wiki = 'https://en.wikipedia.org/wiki/'
q86 = wiki + '86th_Street_station_(Second_Avenue_Subway)#Exits'
south_ferry = wiki + 'South_Ferry/Whitehall_Street_station#Exits'
mta_access = 'https://www.mta.info/accessibility/stations'
lex59 = wiki + 'Lexington_Avenue/59th_Street_station#Exits'
west96 = wiki + '96th_Street_station_(IRT_Broadway–Seventh_Avenue_Line)#Exits'
east72 = wiki + '72nd_Street_station_(Second_Avenue_Subway)#Exits_and_ancillary_buildings'
east96 = wiki + '96th_Street_station_(Second_Avenue_Subway)#Exits_and_ancillary_buildings'
lex63 = wiki + 'Lexington_Avenue–63rd_Street_station#Exits'
stapleton = wiki + 'Stapleton_station#Exits'
independent = {
    ('477', 1): ('2 Av & E 69 St (NE corner)', 'Wikipedia', east72,
                 'The published layout identifies the southern stair/escalator, matching the current MTA point and nearby OSM entrance.'),
    ('477', 2): ('2 Av & E 70 St (SE corner)', 'Wikipedia', east72,
                 'The published layout identifies the northern of the two stair/escalator points on the east side of Second Avenue.'),
    ('477', 3): ('2 Av & E 72 St (SE corner)', 'Wikipedia', east72,
                 'The street-level portal for the elevator bank is on the southeast corner, matching the named OSM point. The ballot record is a street easement.'),
    ('477', 4): ('2 Av & E 72 St (NW corner)', 'Wikipedia', east72,
                 'The entrance layout identifies the separate building entry at the northwest corner, matching the current western street-easement point.'),
    ('223', 4): ('3 Av & E 63 St (SW corner)', 'Wikipedia', lex63,
                 'The published exit table identifies this as the southwest stair. The named OSM point corroborates it.'),
    ('223', 5): ('3 Av & E 63 St (SE corner)', 'Wikipedia', lex63,
                 'The published layout identifies the southeast building entrance, matching the current street easement and nearby mapped entrance.'),
    ('223', 6): ('3 Av & E 63 St (NE corner)', 'Wikipedia', lex63,
                 'The published exit table identifies one northeast stair. The named OSM point corroborates it.'),
    ('475', 1): ('2 Av & E 94 St (NE corner)', 'Wikipedia', east96,
                 'The station entrance table and named OSM point identify the northeast escalator plaza.'),
    ('475', 2): ('2 Av & E 94 St (SW corner)', 'Wikipedia', east96,
                 'The station entrance table and named OSM point identify the southwest building entrance.'),
    ('475', 3): ('2 Av & E 96 St (SW corner)', 'Wikipedia', east96,
                 'The station entrance table and named OSM point identify the combined stair and escalator at 96 St.'),
    ('503', 1): ('Bay St & Water St', 'Wikipedia', stapleton,
                 'The current stair and nearby OSM point match the southern approach described in the station layout.'),
    ('503', 2): ('Prospect St near Bay St', 'Wikipedia', stapleton,
                 'The current stair and nearby OSM point match the northern approach described in the station layout.'),
    ('complex-611', 40): ('Broadway Plaza between W 42 St and W 43 St', 'NY1',
                          'https://ny1.com/nyc/all-boroughs/news/2022/05/16/mta-unveils-new-entrance--artwork-at-times-square-subway-station',
                          'The opening report identifies the wide plaza stair, which matches the current MTA and nearby OSM point.'),
    ('108', 1): ('Metropolitan Av & Rentar Plaza (NW corner)', 'MTA', mta_access,
                 'The MTA guide identifies the one station-house entrance. The street point matches a nearby OSM entrance.'),
    ('130', 1): ('Wilson Av & Moffat St (station house)', 'MTA', mta_access,
                 'The MTA places the platform ramp at this station-house approach. The rail cut in the historical record is not a street.'),
    ('136', 1): ('Van Sinderen Av & New Lots Av', 'Transit', 'https://transitapp.com/en/region/nyc/nyc-subway/stations/new-lots-av-mtas-10346',
                 'The exit listing identifies one entrance at this intersection. The historical point and nearby OSM stair corroborate the location.'),
    ('189', 1): ('Grant Av near Pitkin Av', 'Wikimedia Commons',
                 'https://commons.wikimedia.org/wiki/File:Grant_Av_Pitkin_Av_td_02_-_IND_Station_House.jpg',
                 'Street-level photo identifies the sole station house on Grant Avenue north of Pitkin Avenue, consistent with the official point and OSM.'),
    ('203', 1): ('Beach 116 St between Newport Av and Rockaway Beach Blvd', 'MTA', mta_access,
                 'MTA identifies the station entrance along this block. The official point matches the named OSM entrance within 1 m.'),
    ('209', 1): ('Mott Av & Beach 22 St (station house)', 'MTA', mta_access,
                 'MTA identifies the station house at this intersection. The current point matches a nearby OSM entrance.'),
    ('220', 1): ('Frederick Douglass Blvd & W 156 St', 'Transit', 'https://transitapp.com/en/region/nyc/nyc-subway/stations/155-st-mtas-10207',
                 'The current listing identifies one entrance at this intersection. The old record and nearby OSM node confirm the position.'),
    ('222', 1): ('West Rd (station house)', 'MTA', mta_access,
                 'Official access guide identifies the station house on West Road, consistent with current MTA and OSM point locations.'),
    ('238', 1): ('9 St near Smith St (station house)', 'NYC Department of City Planning',
                 'https://www.nyc.gov/assets/planning/download/pdf/applicants/env-review/eas/20dcp080k-eas.pdf#page=20',
                 'A planning photo identifies the station entrance on 9 St. The official point closely matches an OSM entrance.'),
    ('299', 1): ('Hillside Av (station house)', 'MTA', mta_access,
                 'The MTA access guide places the station house on Hillside Avenue. The plotted point matches the OSM street entrance.'),
    ('380', 1): ('Jerome Av & Bedford Park Blvd', 'Lehman College', 'https://lehman.edu/admissions/maps-and-directions/',
                 'The campus directions and historical exit agree on the intersection and railway line. The small offsets do not support naming a corner.'),
    ('442', 1): ('Dyre Av & Light St (NE corner)', 'Wikipedia', wiki + 'Eastchester–Dyre_Avenue_station#Exits',
                 'The description identifies the only station house on the northeast corner. The historical corner record exactly matches the MTA point.'),
    ('444', 1): ('E Gun Hill Rd & Seymour Av (station house)', 'MTA', mta_access,
                 'MTA names the street-level station house. It is the sole votable entrance, and its OSM node matches the exact historical point.'),
    ('446', 1): ('Esplanade & Paulding Av (station house)', 'Bronx Community Board 11',
                 'https://www.nyc.gov/site/bronxcb11/resources/subway-train-stations.page',
                 'The community board identifies the intersection, and the historical point exactly matches the MTA station house.'),
    ('502', 1): ('Victory Blvd (station house)', 'Wikipedia', wiki + 'Tompkinsville_station#Exits',
                 'The station layout identifies the Victory Boulevard station house as the public entrance, distinct from the emergency-only Hannah Street access.'),
    ('505', 1): ('Clove Rd (station house approach)', 'Wikipedia', wiki + 'Grasmere_station#Exits',
                 'The station description identifies the sole public approach on the south side of Clove Road.'),
    ('complex-621', 1): ('Van Sinderen Av & Fulton St (station house)', 'NYC Mayor’s Office',
                         'https://www.nyc.gov/mayors-office/news/2023/05/mayor-adams-mta-new-investments-public-space-good-jobs-affordable-housing-around',
                         'The complex-level MTA result exactly matches the ballot station house. The station project description and historical record identify the intersection.'),
    ('310', 5): ('Broadway median at W 95 St (station house)', 'Wikipedia', west96,
                 'The station layout identifies separate doors at 95 St and 96 St. This is the southern current station-house point.'),
    ('310', 6): ('Broadway median at W 96 St (station house)', 'Wikipedia', west96,
                 'The station layout identifies separate doors at 95 St and 96 St. This is the northern current station-house point.'),
    ('476', 1): ('2 Av & E 83 St (NE corner)', 'Wikipedia', q86,
                 'Station layout identifies the separate building entrance at 83 St. The named OSM point corroborates it.'),
    ('476', 2): ('E 86 St (east of Yorkshire Towers driveway)', 'Wikipedia', q86,
                 'The site description places two sidewalk escalator banks on opposite sides of the driveway. This is the eastern MTA point.'),
    ('476', 3): ('E 86 St (west of Yorkshire Towers driveway)', 'Wikipedia', q86,
                 'The site description places two sidewalk escalator banks on opposite sides of the driveway. This is the western MTA point.'),
    ('514', 1): ('Eltingville Blvd (Tottenville-bound platform)', 'Wikipedia', wiki + 'Eltingville_station#Exits',
                 'The station layout identifies the single eastern stair to Eltingville Boulevard, separate from the western Richmond Avenue pair.'),
    ('complex-635', 5): ('Peter Minuit Plaza (by the ferry terminal)', 'NYC environmental review',
                        'https://www.nyc.gov/html/oec/downloads/pdf/dme_projects/11DME007M/DGEIS/11DME007M_DGEIS_15_Transportation.pdf#page=71',
                        'The plaza gateway is the sole current combined stair/escalator at this complex and matches the position by Whitehall Terminal.'),
    ('complex-635', 8): ('State St near Pearl St (Battery side)', 'Wikipedia', south_ferry,
                        'The exit listing identifies one stair southwest of State Street near Pearl. It matches the isolated western ballot point.'),
}
osm_decisions = {
    ('304', 1): ('Broadway & W 145 St (NW corner)', 3584388996),
    ('304', 2): ('Broadway & W 145 St (SE corner)', 3584388998),
    ('304', 3): ('Broadway & W 145 St (NE corner)', 3584388997),
    ('complex-613', 5): ('Lexington Av & E 59 St (SW corner)', 2296577486),
    ('complex-613', 7): ('Lexington Av & E 59 St (SE street entrance)', 2296577485),
    ('complex-613', 11): ('Lexington Av & E 60 St (SE street entrance)', 2296577489),
    ('complex-619', 1): ('Broadway & Houston St (SE corner)', 7142969928),
    ('complex-619', 2): ('Broadway & Houston St (NE corner)', 5799471979),
    ('complex-619', 6): ('Lafayette St & Houston St (SE corner)', 7142969896),
    ('complex-619', 7): ('Lafayette St & Houston St (NE corner)', 7142969904),
    ('complex-619', 10): ('Bleecker St & Mulberry St (SW corner)', 7142969918),
    ('complex-619', 11): ('Bleecker St & Mulberry St (SE corner)', 7142969917),
    ('complex-612', 14): ('Lexington Av & E 53 St (SE corner)', 2297255262),
    ('complex-612', 16): ('3 Av & E 53 St (SE corner)', 2165157808),
    ('complex-612', 19): ('3 Av & E 53 St (NW corner)', 1290043838),
    ('complex-612', 20): ('3 Av & E 53 St (SW corner)', 1290043789),
}
manual_holds = {
    ('complex-619', 12): 'The nearby named OSM node and historical record disagree about the streets. A distinct corner label needs further confirmation.',
    **{('complex-602', number): 'No matching entrance in the current MTA station or complex response. Historical and mapped points alone do not confirm the current ballot record.'
       for number in (1, 2, 3, 4)},
}

def review(row):
    station = stations[row['stationId']]
    exit_key = (row['stationId'], row['number'])
    current = next(iter(row['mta']), {})
    historic = next(iter(row['nyc']), {})
    node = next(iter(row['osm']), {})
    parts = intersection(historic)
    corner_key = key_for(parts)
    label = f'{display(parts[0])} & {display(parts[1])} ({parts[2].upper()} corner)' if corner_key and historic['metres'] <= 15 else None
    matches = listing_matches(station, parts) if label else {}
    supports = []
    if current:
        query = "station_id='{station_id}' AND entrance_latitude={entrance_latitude} AND entrance_longitude={entrance_longitude}".format(**current)
        supports.append(evidence('MTA Open Data', mta_url + urlencode({'$where': query}), distanceMetres=current['metres']))
    historical_source = None
    for record in row['nyc']:
        if record['metres'] <= 20:
            source = evidence('NYC Department of Transportation', dot_url + str(record['OBJECTID']),
                              distanceMetres=record['metres'],
                              originalText=' / '.join(part or '' for part in intersection(record)))
            if record is historic:
                historical_source = source
            supports.append(source)
    for candidate in row['osm']:
        if candidate['metres'] <= 20 and candidate['type'] == 'node':
            tags = candidate['tags']
            supports.append(evidence('OpenStreetMap', osm_url + str(candidate['id']),
                                     distanceMetres=candidate['metres'],
                                     originalText=tags.get('name') or tags.get('description') or ''))
    for stop in station.get('metadata', {}).get('gtfsStopIds') or [station['gtfsStopId']]:
        if (pages_path / f'{stop}.txt').exists():
            supports.append(evidence('Big Apple Subway Map', map_url + stop, cornerMatches=matches.get(stop, 0)))
    if row['stationId'] == 'complex-612':
        supports.append(evidence('Subway Today station exit listing', 'https://subway.today/city/nyc/stop/630/51-st'))
    if row['stationId'] == 'complex-613':
        supports.append(evidence('Wikipedia station exit listing', lex59))
    if row['stationId'] == '304':
        supports.append(evidence('Wikipedia station exit listing', wiki + '145th_Street_station_(IRT_Broadway–Seventh_Avenue_Line)#Exits'))

    primary = None
    previous = prior.get(row['exitId'])
    if exit_key in manual_holds:
        reason = manual_holds[exit_key]
    elif not current or current['metres'] > 1 or current['entrance_type'] != row['type']:
        reason = 'No exact current MTA identity and entrance type match.'
    elif previous and previous['approvedForPublication']:
        primary, label = previous['primarySource'], previous['label']
        supports.extend(s for s in previous['supplementarySources'] if s['url'] not in {item['url'] for item in supports})
        reason = 'Previously approved pilot physical match. ' + previous['researchNotes']
    elif exit_key in independent:
        label, name, url, reason = independent[exit_key]
        primary = evidence(name, url)
    elif exit_key in osm_decisions:
        label, node_id = osm_decisions[exit_key]
        assert node['type'] == 'node' and node['metres'] <= 6 and node['tags'].get('name')
        assert node['id'] == node_id
        primary = next(s for s in supports if s['url'] == osm_url + str(node['id']))
        reason = 'Hand-reviewed named OSM node matched to the current MTA point and the documented street layout.'
    elif not label or historic['metres'] > 8:
        reason = 'No close historical record with a usable street and corner description.'
    elif (historic['Entrance_Type'], row['type']) not in ((row['type'], row['type']), ('Door', 'Station House')):
        reason = 'Historical and current entrance types differ. The physical endpoint needs confirmation.'
    elif station_labels[row['stationId'], corner_key] > 1 or max(matches.values(), default=0) > 1:
        reason = 'The same corner describes multiple exits. Sources do not reliably distinguish this point.'
    elif any(other['metres'] <= historic['metres'] + 2 and key_for(intersection(other)) != corner_key
             for other in row['nyc'][1:]):
        reason = 'A close competing historical point gives different or incomplete location information.'
    elif not node or node['metres'] > 10 or node_matches[row['stationId'], node['id']] > 1:
        reason = 'No distinct nearby OpenStreetMap entrance corroborates the physical point.'
    elif re.search(r'\b(closed|disused|abandoned)\b',
                   ' '.join(str(v) for v in node['tags'].values()), flags=re.I) or node['tags'].get('access') == 'no':
        reason = 'OpenStreetMap flags a possible closure or access restriction.'
    elif not any(matches.values()):
        reason = 'The station exit listing does not independently confirm this street and corner.'
    else:
        primary = historical_source
        reason = 'Current MTA point and type, historical corner, nearby OpenStreetMap entrance, and station exit listing agree.'

    return dict(date=row['date'], stationId=row['stationId'], station=station['name']['en'],
                services=row['services'], exitId=row['exitId'], type=row['type'],
                coordinates=row['coordinates'], label=label, primarySource=primary,
                supplementarySources=[s for s in supports if not primary or s['url'] != primary['url']],
                verificationStatus='accepted' if primary else 'withheld',
                verificationMethod='Record-level source and ballot inventory comparison',
                lastVerified='2026-12-05', researchNotes=reason, approvedForPublication=bool(primary))

records = [review(row) for row in candidates]
assert sorted(r['exitId'] for r in records) == sorted(e['id'] for s in inventory for e in s['exits'])
assert len({r['exitId'] for r in records}) == len(records)

def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

write_json(root / f'{args.batch}.json', records)
with (root / f'{args.batch}-exit-validation.csv').open('w', newline='') as file:
    writer = csv.writer(file)
    writer.writerow(['Ballot opens', 'Station', 'Lines', 'Exit ID', 'Type', 'Latitude', 'Longitude',
                     'Decision', 'Label or candidate', 'Source', 'Source URL', 'Other evidence', 'Reason'])
    for row in records:
        source = row['primarySource'] or {}
        writer.writerow([row['date'], row['station'], '/'.join(row['services']), row['exitId'], row['type'],
                         row['coordinates']['latitude'], row['coordinates']['longitude'],
                         'Pass' if row['approvedForPublication'] else 'Withheld', row['label'] or '',
                         source.get('name', ''), source.get('url', ''),
                         ' | '.join(s['name'] + ': ' + s['url'] for s in row['supplementarySources']), row['researchNotes']])

if args.publish:
    public_path = Path('src/data/published-exit-labels.json')
    osm_path = Path('src/data/openstreetmap-exit-labels.json')
    public_data = json.loads(public_path.read_text())
    osm_data = json.loads(osm_path.read_text())
    osm_labels = osm_data['labels']
    for row in records:
        exit_id = row['exitId']
        public_data.pop(exit_id, None)
        osm_labels.pop(exit_id, None)
        if row['approvedForPublication']:
            source = row['primarySource']
            target = osm_labels if source['name'] == 'OpenStreetMap' else public_data
            target[exit_id] = dict(label=row['label'], primarySource={k: source[k] for k in ('name', 'url')})
    write_json(public_path, public_data)
    write_json(osm_path, osm_data)
