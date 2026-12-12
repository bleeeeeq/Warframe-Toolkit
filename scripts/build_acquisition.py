#!/usr/bin/env python3
"""Gera data/acquisition_auto.json a partir da base publica warframe-drop-data.

Uso:
    python scripts/build_acquisition.py

Usa so a biblioteca padrao do Python. Le data/items.json (gerado por build_catalog.py),
baixa https://drops.warframestat.us/data/all.json e procura blueprints/pecas dos itens do catalogo em:
drops de inimigos, recompensas de missao, sortie, bounties, Zariman, Entrati Lab, The Hex, Syndicates...
Itens Prime ficam de fora (o site ja mostra "Relic Drop"). Vendors, Quests, Market e Dojo
continuam manuais em data/acquisition.json.
"""
import json
import re
import sys
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL = "https://drops.warframestat.us/data/all.json"
MAX_LINES = 5

# secao da base -> categoria mostrada no site
SECTIONS = {
    "missionRewards": "Mission Reward",
    "keyRewards": "Mission Reward",
    "transientRewards": "Mission Reward",
    "sortieRewards": "Sortie",
    "cetusBountyRewards": "Cetus Bounty",
    "solarisBountyRewards": "Orb Vallis Bounty",
    "deimosRewards": "Cambion Drift",
    "zarimanRewards": "Zariman",
    "entratiLabRewards": "Entrati Lab",
    "hexRewards": "The Hex",
    "syndicates": "Syndicate",
}
SKIP_KEYS = {"rewards", "items", "mods", "enemies", "_id", "rotation"}


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def load_drops(path=None):
    if path:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (warframe-toolkit)"})
    return json.load(urllib.request.urlopen(req, timeout=120))


def clean_enemy(name: str) -> str:
    return re.sub(r"\s*\((?:Level|Lv)[^)]*\)", "", name).strip()


def pct(v):
    if not isinstance(v, (int, float)):
        return ""
    return f" ({v:g}%)"


class Matcher:
    """Encontra qual item do catalogo um nome da base representa (prefixo por palavras, o mais longo vence)."""

    def __init__(self, items):
        self.items = items
        self.by_norm = {norm(i["name"]): i["name"] for i in items if "Prime" not in i.get("cats", [])}
        self.first = defaultdict(list)
        for n in self.by_norm:
            self.first[n.split(" ")[0]].append(n)

    def find(self, raw_name: str):
        n = norm(raw_name)
        if n in self.by_norm:
            return self.by_norm[n]
        if "blueprint" not in n:
            return None
        words = n.split(" ")
        best = None
        for cand in self.first.get(words[0], []):
            cw = cand.split(" ")
            if words[: len(cw)] == cw and len(words) - len(cw) <= 4:
                if best is None or len(cand) > len(best):
                    best = cand
        return self.by_norm[best] if best else None


def walk(node, path, out, section):
    """Percorre qualquer estrutura aninhada e anota (item, caminho, chance) onde achar um nome de item."""
    if isinstance(node, dict):
        name = node.get("itemName") or node.get("item") or node.get("blueprintName")
        if isinstance(name, str):
            out.append((name, list(path), node.get("chance"), node))
        for k, v in node.items():
            if isinstance(v, (dict, list)):
                walk(v, path + ([k] if k not in SKIP_KEYS else []), out, section)
    elif isinstance(node, list):
        for el in node:
            label = []
            if isinstance(el, dict):
                for key in ("enemyName", "objectiveName", "bountyLevel", "stage", "missionName", "name"):
                    if isinstance(el.get(key), str):
                        label = [el[key]]
                        break
            walk(el, path + label, out, section)


def main():
    items = json.loads((ROOT / "data" / "items.json").read_text(encoding="utf-8"))["items"]
    drops = load_drops(sys.argv[1] if len(sys.argv) > 1 else None)
    m = Matcher(items)
    found = defaultdict(dict)  # item -> {linha: chance}
    unmatched = []

    def add(item, base, chance):
        # mesma fonte em varias faixas de nivel vira uma linha so, com a maior chance
        c = chance if isinstance(chance, (int, float)) else -1
        if base not in found[item] or c > found[item][base]:
            found[item][base] = c

    # 1) inimigos que dropam blueprint
    for e in drops.get("blueprintLocations", []):
        item = m.find(e.get("blueprintName") or e.get("itemName") or "")
        if not item:
            if "blueprint" in norm(e.get("blueprintName") or ""):
                unmatched.append(e.get("blueprintName"))
            continue
        for en in e.get("enemies", []):
            add(item, f"Enemy Drop: {clean_enemy(en['enemyName'])}", en.get("chance"))
    for e in drops.get("enemyBlueprintTables", []):
        for it in e.get("items", []):
            item = m.find(it.get("itemName", ""))
            if item:
                add(item, f"Enemy Drop: {clean_enemy(e['enemyName'])}", it.get("chance"))

    # 2) missoes, bounties, syndicates, etc.
    for section, label in SECTIONS.items():
        data = drops.get(section)
        if not data:
            continue
        rows = []
        walk(data, [], rows, section)
        for raw, path, chance, node in rows:
            item = m.find(raw)
            if not item:
                continue
            path = [re.sub(r"\s+", " ", p) for p in path]
            where = ", ".join(p if len(p) > 1 else f"Rotation {p}" for p in path[:3])
            if section == "syndicates":
                st = node.get("standing")
                where = path[0] if path else ""
                if st:
                    where += f", {st:,} standing" if isinstance(st, int) else f", {st} standing"
            add(item, f"{label}: {where}".rstrip(": ").strip(), chance)

    result = {}
    for item, lines in sorted(found.items()):
        ordered = sorted(lines.items(), key=lambda kv: -kv[1])
        result[item] = [l + (pct(c) if c >= 0 and not l.startswith("Syndicate") else "") for l, c in ordered[:MAX_LINES]]

    out = {"_help": "Gerado por scripts/build_acquisition.py. Nao edite a mao: use data/acquisition.json (tem prioridade).", "items": result}
    (ROOT / "data" / "acquisition_auto.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")

    non_prime = [i for i in items if "Prime" not in i.get("cats", [])]
    print(f"Itens do catalogo (sem Prime): {len(non_prime)}")
    print(f"Com origem automatica: {len(result)}")
    print("\nExemplos:")
    for name in list(result)[:12]:
        print(f"  {name}: {result[name]}")
    if unmatched:
        print(f"\nBlueprints da base sem item correspondente no catalogo ({len(unmatched)}), primeiros 15:")
        for n in unmatched[:15]:
            print("  ", n)
    print("\nArquivo: data/acquisition_auto.json")


if __name__ == "__main__":
    main()
