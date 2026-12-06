"""Rank evidence for manual review. Usage: january-candidates.py INVENTORY FETCH_DIRECTORY."""
import json
import math
import sys
from pathlib import Path

inventory = json.loads(Path(sys.argv[1]).read_text())
root = Path(sys.argv[2])


def load(name, default):
    path = root / f'{name}.json'
    return json.loads(path.read_text()) if path.exists() else default


def distance(point, lat, lon):
    return round(111195 * math.hypot(
        point['latitude'] - float(lat),
        (point['longitude'] - float(lon)) * math.cos(math.radians(float(lat))),
    ), 2)


def nearest(point, candidates, lat, lon, limit):
    return sorted((dict(item, metres=distance(point, item[lat], item[lon])) for item in candidates
                   if item.get(lat) is not None and item.get(lon) is not None),
                  key=lambda item: item['metres'])[:limit]


mta = load('mta-pilot', [])
for station in inventory:
    key = station['id']
    ids = station.get('metadata', {}).get('stationIds')
    if not ids and key.startswith('complex-'):
        current = [item for item in mta if item['complex_id'] == key.removeprefix('complex-')]
    else:
        current = [item for item in mta if item['station_id'] in (ids or [station['stationId']])]
    history = [entry['attributes'] for entry in load(f'nyc-{key}', {}).get('features', [])]
    osm = load(f'osm-{key}', {}).get('elements', [])
    for number, exit in enumerate(station['exits'], 1):
        coords = exit['coordinates']
        print(json.dumps({
            'station': station['name']['en'], 'stationId': key, 'date': station['date'],
            'services': station['services'], 'number': number, 'exitId': exit['id'], 'type': exit['type'],
            'coordinates': coords,
            'mta': nearest(coords, current, 'entrance_latitude', 'entrance_longitude', 2),
            'nyc': nearest(coords, history, 'Latitude', 'Longitude', 2),
            'osm': nearest(coords, osm, 'lat', 'lon', 3),
        }, ensure_ascii=False))
