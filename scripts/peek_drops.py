import json
import pprint
import urllib.request

URL = "https://drops.warframestat.us/data/all.json"
req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (warframe-toolkit)"})
d = json.load(urllib.request.urlopen(req, timeout=60))

print({k: (type(v).__name__, len(v)) for k, v in d.items()})
for k in ("blueprintLocations", "enemyBlueprintTables", "miscItems"):
    v = d.get(k)
    if isinstance(v, list) and v:
        print("\n=====", k)
        pprint.pprint(v[0])