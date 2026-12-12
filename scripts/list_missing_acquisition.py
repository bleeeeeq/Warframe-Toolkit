#!/usr/bin/env python3
"""Lista os itens do catalogo que ainda nao tem 'Acquisition' (nem Prime, nem regra, nem entrada manual).
Uso:  python scripts/list_missing_acquisition.py            -> imprime, agrupado por tipo
      python scripts/list_missing_acquisition.py > faltam.txt  -> salva num arquivo para enviar/editar
"""
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
items = json.loads((ROOT / "data" / "items.json").read_text(encoding="utf-8"))["items"]
acq = json.loads((ROOT / "data" / "acquisition.json").read_text(encoding="utf-8"))
manual = {k.lower() for k in acq.get("items", {})}
auto_path = ROOT / "data" / "acquisition_auto.json"
if auto_path.exists():  # origens geradas por build_acquisition.py tambem contam
    manual |= {k.lower() for k in json.loads(auto_path.read_text(encoding="utf-8")).get("items", {})}
prefixes = [r["prefix"] for r in acq.get("rules", [])]

missing = defaultdict(list)
for it in items:
    n = it["name"]
    if n.lower() in manual or any(n.startswith(p) for p in prefixes):
        continue
    if "Prime" in it.get("cats", []) or it.get("src"):
        continue
    missing[it["type"]].append(n)

total = sum(len(v) for v in missing.values())
print(f"# {total} itens sem Acquisition ({len(items)} no catalogo)\n")
for t, names in sorted(missing.items()):
    print(f"## {t} ({len(names)})")
    print("\n".join(names))
    print()
