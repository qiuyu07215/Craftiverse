"""Registry reader shared by the drawing and review commands. No game client required."""
from __future__ import annotations

import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets" / "icons"
PRIVATE = ROOT / ".art-local"


def catalog():
    # Ask Node for the actual game names, including recipe-only IDs.
    result = subprocess.check_output([
        "node", "-e", "process.stdout.write(JSON.stringify([require('./icon-registry'),require('./engine').names]))"
    ], cwd=ROOT)
    groups, names = json.loads(result)
    seen, keys = set(), set()
    for group in groups:
        for entry in group["items"]:
            item, key = entry["id"], entry["key"]
            if item in seen or key in keys or not re.fullmatch(r"[a-z0-9_]+:[a-z0-9_]+", key):
                raise ValueError(f"Duplicate ID or invalid resource: {item} / {key}")
            seen.add(item)
            keys.add(key)
            entry["name"] = names[item] if item in names else entry["label"]
    absent = names.keys() - seen
    if absent:
        raise ValueError(f"Missing game items: {absent}")
    return groups


def icon_file(entry, size):
    namespace, slug = entry["key"].split(":")
    return ASSETS / namespace / str(size) / (slug + ".png")


def batches(groups, batch=None):
    if batch is not None and not 1 <= batch <= len(groups):
        raise ValueError(f"Batch must be 1–{len(groups)}")
    return [(n, group) for n, group in enumerate(groups, 1) if batch is None or batch == n]
