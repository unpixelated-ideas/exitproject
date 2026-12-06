"""Save independently documented station exits for review, using only ballot GTFS IDs."""
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

stations = json.loads(Path(sys.argv[1]).read_text())
root = Path(sys.argv[2])
root.mkdir(parents=True, exist_ok=True)

def fetch(stop):
    url = 'https://www.dougandadrienne.info/subway/station.php?' + urlencode({'stopId': stop})
    try:
        with urlopen(Request(url, headers={'User-Agent': 'Exit Project source verification'}), timeout=12) as response:
            html = response.read().decode('utf-8', errors='replace')
        text = unescape(re.sub('<[^>]+>', ' ', html[html.find('Enter/exit at:'):])) if 'Enter/exit at:' in html else ''
        text = '\n'.join(re.sub(r'\s+', ' ', line).strip() for line in text.splitlines() if line.strip())
        (root / f'{stop}.txt').write_text(text)
    except OSError as error:
        print(stop, error, flush=True)

stops = {stop for station in stations for stop in (
    [station['gtfsStopId']] if station.get('gtfsStopId') else station['metadata']['gtfsStopIds'])}
with ThreadPoolExecutor(max_workers=5) as pool:
    list(pool.map(fetch, sorted(stops)))
