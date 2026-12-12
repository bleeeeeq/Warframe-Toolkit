#!/usr/bin/env python3
"""
Gera data/items.json (o catalogo do jogo) a partir do projeto open source `warframe-items`.
Usa so a biblioteca padrao do Python: nao precisa instalar nada, nem de banco de dados.

Uso:
    python scripts/build_catalog.py               # baixa do GitHub e gera data/items.json
    python scripts/build_catalog.py --dir ./json  # usa JSONs locais
    python scripts/build_catalog.py --out outro.json

Para incluir/excluir tipos de item, edite SOURCES (e os classificadores logo acima).
Se nada mudou desde a ultima geracao, o arquivo nao e reescrito.
"""
import argparse
import datetime
import json
import re
import sys
import unicodedata
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

BASE_URL = "https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json/"
ROOT = Path(__file__).resolve().parent.parent


# ---------- classificadores: devolvem o tipo do item, ou None para IGNORAR a entrada ----------
def is_amp(entry: dict) -> bool:
    text = f"{entry.get('type', '')} {entry.get('category', '')}"
    return bool(re.search(r"\bamp\b", text, re.I))


def classify_warframe(e):
    return "necramech" if e.get("type") == "Necramech" else "warframe"


def classify_melee(e):
    return None if e.get("type") == "Zaw Component" else "melee"   # pecas de Zaw nao sao armas


def classify_pet(e):
    return None if e.get("type") in ("Pet Resource", "Pet Parts") else "companion"


def classify_amp(e):
    return "amp" if is_amp(e) else None


# (arquivo, tipo padrao, classificador ou None). Os tipos devem existir em TYPE_LABELS (assets/js/tools/inventory.js).
SOURCES = [
    ("Warframes.json",       "warframe",         classify_warframe),
    ("Primary.json",         "primary",          None),
    ("Secondary.json",       "secondary",        None),
    ("Melee.json",           "melee",            classify_melee),
    ("Archwing.json",        "archwing",         None),
    ("Arch-Gun.json",        "archgun",          None),
    ("Arch-Melee.json",      "archmelee",        None),
    ("Sentinels.json",       "companion",        None),
    ("Pets.json",            "companion",        classify_pet),
    ("SentinelWeapons.json", "companion_weapon", None),
    ("Misc.json",            "amp",              classify_amp),
]

PART_PATH_PREFIX = "/Lotus/Types/Recipes/"   # pecas e blueprints; recursos ficam em /Lotus/Types/Items/...
IGNORED_COMPONENTS = {   # so usado se um componente vier com 'name' em vez de 'uniqueName'
    "Orokin Cell", "Argon Crystal", "Control Module", "Gallium", "Morphics", "Neurodes",
    "Neural Sensors", "Plastids", "Polymer Bundle", "Rubedo", "Salvage", "Ferrite",
    "Nano Spores", "Alloy Plate", "Detonite Ampule", "Fieldron Sample", "Mutagen Sample",
    "Forma", "Credits", "Tellurium", "Cryotic", "Circuits", "Oxium", "Pustulite",
}


def riven_type(item_type: str, entry: dict):
    """Tipo de Riven da arma (rifle/shotgun/pistol/archgun/melee) ou None se a arma nao aceita Riven."""
    if item_type == "primary":
        return "shotgun" if entry.get("type") == "Shotgun" else "rifle"
    return {"secondary": "pistol", "melee": "melee", "archgun": "archgun"}.get(item_type)


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "item"


def camel_words(text: str) -> str:
    return re.sub(r"(?<=[a-z0-9])(?=[A-Z])", " ", text).strip()


def component_name(unique_name: str, item_name: str) -> str:
    """'/Lotus/.../SomaPrimeBarrel' + 'Soma Prime' -> 'Barrel'."""
    seg = unique_name.rstrip("/").split("/")[-1]
    compact = re.sub(r"[^A-Za-z0-9]", "", item_name)
    if len(seg) > len(compact) and seg.lower().startswith(compact.lower()):
        rest = seg[len(compact):]
    else:
        words = camel_words(seg).split()
        if len(words) >= 2 and words[-2] in ("Upper", "Lower"):
            rest = "".join(words[-2:])
        else:
            rest = words[-1] if words else seg
    rest = re.sub(r"(Component|Recipe)$", "", rest) or rest
    return camel_words(rest) or "Blueprint"


def extract_components(entry: dict):
    """[(nome, quantidade)] das pecas reais do item (sem recursos), juntando repetidas."""
    found = {}
    for comp in entry.get("components") or []:
        qty = max(1, min(int(comp.get("itemCount") or 1), 9))
        unique = comp.get("uniqueName")
        if unique:
            if not unique.startswith(PART_PATH_PREFIX):
                continue
            cname = component_name(unique, entry["name"])
        else:
            cname = comp.get("name")
            if not cname or cname in IGNORED_COMPONENTS:
                continue
        found[cname] = min(found.get(cname, 0) + qty, 9)
    return list(found.items())


def fetch(name: str, local_dir):
    """Lista do JSON, ou None se o arquivo nao existir."""
    try:
        if local_dir:
            path = local_dir / name
            if not path.is_file():
                return None
            return json.loads(path.read_text(encoding="utf-8"))
        with urllib.request.urlopen(BASE_URL + name, timeout=90) as resp:
            return json.load(resp)
    except urllib.error.HTTPError as ex:
        if ex.code == 404:
            return None
        raise


def build(local_dir):
    items, seen, per_type, missing_files = [], {}, Counter(), []
    for filename, default_type, clf in SOURCES:
        data = fetch(filename, local_dir)
        if data is None:
            missing_files.append(filename)
            continue
        for e in data:
            if not isinstance(e, dict) or not e.get("name"):
                continue
            t = clf(e) if clf else default_type
            if t is None:
                continue
            name = e["name"]
            base = slugify(name)
            if base in seen:
                if seen[base] == t:
                    continue                      # duplicata exata dentro do arquivo (ex.: Grimoire)
                slug = f"{base}-{t}"              # mesmo nome em tipos diferentes
                if slug in seen:
                    continue
            else:
                slug = base
            seen[slug] = t

            cats = []
            if name.endswith(" Prime") or e.get("isPrime"):
                cats.append("Prime")
            for prefix, label in (("kuva", "Kuva"), ("tenet", "Tenet"), ("coda", "Coda")):
                if name.lower().startswith(prefix + " "):
                    cats.append(label)
            if e.get("vaulted"):
                cats.append("Vaulted")

            item = {
                "slug": slug,
                "name": name,
                "type": t,
                "mr": int(e.get("masteryReq") or 0),
                "cats": cats,
                "parts": [[n, q] for n, q in extract_components(e)],
                "src": [],      # origens ("como obter"): ainda nao preenchido
            }
            rt = riven_type(t, e)
            if rt:
                item["rt"] = rt  # usado pela calculadora de Rivens
            if e.get("type") == "Bow":
                item["bow"] = True  # arcos tem a base de Fire Rate do Riven dobrada
            items.append(item)
            per_type[t] += 1
    items.sort(key=lambda i: i["name"].lower())
    return items, per_type, missing_files


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", type=Path, help="pasta com os JSONs locais")
    ap.add_argument("--out", type=Path, default=ROOT / "data" / "items.json")
    args = ap.parse_args()

    items, per_type, missing_files = build(args.dir)
    if not items:
        print("Nenhum item encontrado. Verifique a conexao ou a pasta --dir.", file=sys.stderr)
        return 1

    if args.out.is_file():
        try:
            old = json.loads(args.out.read_text(encoding="utf-8"))
            if old.get("items") == items and not old.get("sample"):
                print(f"Sem mudancas ({len(items)} itens). Arquivo mantido.")
                return 0
        except (ValueError, OSError):
            pass

    args.out.parent.mkdir(parents=True, exist_ok=True)
    payload = {"version": 1, "generated": datetime.date.today().isoformat(), "count": len(items), "items": items}
    args.out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    print("Itens por tipo:", dict(per_type))
    print(f"Total: {len(items)} itens -> {args.out} ({args.out.stat().st_size // 1024} KB)")
    if missing_files:
        print("Arquivos nao encontrados (pulados):", ", ".join(missing_files))
    return 0


if __name__ == "__main__":
    sys.exit(main())
