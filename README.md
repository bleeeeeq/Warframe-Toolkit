# Warframe Toolkit

A free, account-free set of Warframe tools that runs entirely in your browser. Plain HTML, CSS and JavaScript (ES modules): no server, no database, no build step. Your progress is saved in your browser (`localStorage`), and **Export / Import** gives you a code to back it up or move it to another device.

> Fan project, not affiliated with Digital Extremes. See the in-site **AI Disclaimer**: this site was built with the assistance of AI.

**Live site:** https://bleeeeeq.github.io/Warframe-Toolkit/

## Tools

| Route | What it does |
|---|---|
| `#/weekly` | **Weekly Tracker**: weekly tasks, shared Search Pulses, Cryobells, Netracells counter, Kuva list and custom tasks. Resets itself at the weekly reset (Monday 00:00 UTC). |
| `#/steelpath` | **Steel Path Honors**: this week's Teshin item (8-week rotation), mark as bought, upcoming weeks. |
| `#/circuit` | **Circuit Calendar**: Normal and Steel Path, current week, upcoming rotations, reward search and wishlist. |
| `#/rivens` | **Riven stat ranges**: min/max roll of every stat by weapon type and layout, stat icons, spliced stat combos, base value tables and a "How do Rivens work?" guide. |
| `#/appraiser` | **Riven Appraiser**: only a page that links to the external community site [Riven Appraiser](https://morrowshore.com/tool/riven/). No grading happens on this site. |
| `#/inventory` | **Inventory**: status per item, part counters and where to get each item. |
| `#/changelog` | **Patch notes** for the site. |

## Run locally

ES modules do not work when `index.html` is opened by double click. Use the VS Code **Live Server** extension, or from the project folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Publish on GitHub Pages

Repository → **Settings → Pages** → *Deploy from a branch* → `main` / `(root)`. No build is needed.

## Item catalog

`data/items.json` is generated from the community [WFCD warframe-items](https://github.com/WFCD/warframe-items) data:

```bash
python scripts/build_catalog.py
```

The workflow in `.github/workflows/update-catalog.yml` can do this automatically every week (enable **Settings → Actions → General → Workflow permissions → Read and write**).

Where to get each item lives in `data/acquisition.json` (written by hand) and `data/acquisition_auto.json` (from public drop data, built by `scripts/build_acquisition.py`). `scripts/list_missing_acquisition.py` lists items that still have no source.

## Project structure

```
index.html
assets/css/style.css            "Void" theme (colors in :root)
assets/img/                     favicon and app icon
assets/js/main.js               routes, hub, language/timezone, export/import, footer
assets/js/core/                 dom, i18n, store (localStorage), code (WFI1 codes), time, riven, statIcons, catalog, ui
assets/js/data/                 rotations, weekly tasks, riven base values, spliced combos, patch notes, links
assets/js/i18n/en.js            English strings
assets/js/tools/                one file per tool
data/                           item catalog and acquisition info
scripts/                        catalog and acquisition builders (Python, standard library only)
```

## How to add...

- **A language:** copy `assets/js/i18n/en.js` to a new file, translate the values and register it in `LANGS` in `core/i18n.js`. The selector lists it automatically.
- **A tool:** create `tools/new.js` exporting `{ id, icon, render(root, ctx) }`, add it to `TOOLS` in `main.js` and add `tool.new.title` / `tool.new.desc` to `en.js`.
- **A weekly task:** add `{ id }` to `data/weekly.js` and `weekly.task.<id>.name` / `.desc` to `en.js`.
- **A patch note:** add a block at the top of `assets/js/data/patchnotes.js`.
- **Footer links:** the feedback and Twitch URLs live in `assets/js/data/links.js`.

## Data worth double-checking

- **Steel Path Honors:** the 8-week order is confirmed; the Steel Essence costs came from a reference screenshot.
- **Circuit Steel Path:** 9 weeks, anchored on 2026-06-22 = week 9.
- **Circuit Normal:** the first 11 weeks of the 12-week cycle are known; week 12 is not confirmed, so the site asks for a one-time calibration.
- **Rivens:** rank 8 base values with the fixed 1.2× Disposition, checked against reference tables.

## Backup codes

Exported codes start with `WFI1`, are compressed and carry an integrity check (CRC32). Language, timezone and hidden cards stay on the device and are not part of the code.

## Credits and external links

- Item data: [WFCD warframe-items](https://github.com/WFCD/warframe-items) and public Warframe drop data.
- The Riven Appraiser page links to the community tool [Riven Appraiser](https://morrowshore.com/tool/riven/) for per-weapon riven ratings. It is a separate site, not part of and not affiliated with this project.
