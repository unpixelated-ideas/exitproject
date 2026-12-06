"""Fetch evidence for the pilot or a supplied ballot inventory.
Usage: python3 fetch.py OUTPUT_DIRECTORY [INVENTORY_JSON]."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

output = Path(sys.argv[1])
output.mkdir(parents=True, exist_ok=True)
mta = 'https://data.ny.gov/api'
nyc = 'https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/Subway_Entrances/MapServer/0'
stations = {'438': (40.8141, -73.941), '145': (40.8589, -73.93345),
            '300': (40.8559, -73.9311), '235': (40.70138, -73.986655),
            '1': (40.775, -73.9121)}
inventory = json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv) > 2 else []
source_ids = list(stations)
source_complexes = []
bounds = {}
if inventory:
    stations = {}
    source_ids = []
    for station in inventory:
        key = station['id']
        points = [exit['coordinates'] for exit in station['exits']]
        latitudes = [point['latitude'] for point in points]
        longitudes = [point['longitude'] for point in points]
        bounds[key] = (min(longitudes), min(latitudes), max(longitudes), max(latitudes))
        stations[key] = ((min(latitudes) + max(latitudes)) / 2, (min(longitudes) + max(longitudes)) / 2)
        station_ids = station.get('metadata', {}).get('stationIds')
        if not station_ids and key.startswith('complex-'):
            source_complexes.append(key.removeprefix('complex-'))
        else:
            source_ids.extend(station_ids or [station['stationId']])
where = 'station_id in (' + ','.join(repr(sid) for sid in sorted(set(source_ids))) + ')'
if source_complexes:
    where += ' OR complex_id in (' + ','.join(repr(cid) for cid in sorted(set(source_complexes))) + ')'
requests = {
    'mta-schema': f'{mta}/views/i9wp-a4ja.json',
    'mta-pilot': f'{mta}/resource/i9wp-a4ja.json?' + urlencode({
        '$where': where, '$limit': 5000}),
    'nyc-schema': f'{nyc}?f=json',
}

def fetch(item):
    name, urls = item
    if (output / f'{name}.json').exists():
        return
    for url in (urls if isinstance(urls, list) else [urls]):
        try:
            request = Request(url, headers={'User-Agent': 'Exit Project pilot research'})
            with urlopen(request, timeout=18) as response:
                data = json.load(response)
            if 'error' in data:
                raise ValueError(data['error'])
            if name.startswith('osm-'):
                data['elements'] = [element for element in data['elements']
                                    if element.get('tags', {}).get('railway') == 'subway_entrance']
            (output / f'{name}.json').write_text(json.dumps(data, indent=2) + '\n')
            print(f'{name}: saved', flush=True)
            return
        except (OSError, ValueError) as error:
            print(f'{name}: {error} ({url})', flush=True)

for station, (lat, lon) in stations.items():
    requests[f'nyc-{station}'] = f'{nyc}/query?' + urlencode({
        'geometry': ','.join(str(value) for value in (
            (bounds[station][0] - .0007, bounds[station][1] - .0007,
             bounds[station][2] + .0007, bounds[station][3] + .0007))) if station in bounds else f'{lon},{lat}',
        'geometryType': 'esriGeometryEnvelope' if station in bounds else 'esriGeometryPoint',
        'inSR': 4326, 'outSR': 4326, **({} if station in bounds else {'distance': 240}), 'units': 'esriSRUnit_Meter',
        'outFields': '*', 'f': 'json'})
    query = f'[out:json][timeout:12];nwr["railway"="subway_entrance"](around:240,{lat},{lon});out center;'
    west, south, east, north = bounds.get(station, (lon, lat, lon, lat))
    bbox = f'{west - .0015},{south - .001},{east + .0015},{north + .001}'
    requests[f'osm-{station}'] = [
        f'https://api.openstreetmap.org/api/0.6/map.json?bbox={bbox}',
        *[
        f'https://{host}/api/interpreter?' + urlencode({'data': query})
        for host in ('overpass.kumi.systems', 'overpass-api.de')]]
with ThreadPoolExecutor(max_workers=5) as pool:
    list(pool.map(fetch, requests.items()))
