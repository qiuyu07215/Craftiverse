"""Private review only. Read models in memory, never extract, export or package textures."""
from __future__ import annotations

from hashlib import sha256
from io import BytesIO
import json
from math import cos, radians, sin, ceil, floor
import os
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from PIL import Image

from catalog import PRIVATE, icon_file

PREFIX = "assets/minecraft/"


def client_jar(option):
    if option or os.environ.get("CRAFTIVERSE_JAR"):
        return Path(option or os.environ["CRAFTIVERSE_JAR"]).expanduser().resolve(strict=True)
    # Reuse a previously selected non-default installation without publishing local paths.
    saved = PRIVATE / "reference-index.json"
    if saved.is_file():
        record = json.loads(saved.read_text(encoding="utf8"))
        jar = Path(record["jar"])
        if jar.is_file() and sha256(jar.read_bytes()).hexdigest() == record["sha256"]:
            return jar
    home = Path.home()
    versions = Path(os.environ.get("APPDATA", home)) / ".minecraft" / "versions"
    loom = home / ".gradle" / "caches" / "fabric-loom"
    candidates = []
    for jar in [*versions.glob("*/*.jar"), *loom.glob("*/minecraft-client.jar")]:
        try:
            with ZipFile(jar) as z:
                if "version.json" not in z.namelist() or PREFIX+"items/oak_log.json" not in z.namelist():
                    continue
                info = json.loads(z.read("version.json"))
                if info.get("stable"):
                    candidates.append((info["build_time"], jar))
        except (BadZipFile, KeyError, json.JSONDecodeError):
            # Launchers may leave incomplete downloads and non-client JARs in versions/.
            continue
    if not candidates:
        raise SystemExit("Specify --jar for a Java client with assets/minecraft/items/ (e.g. 1.21.11).")
    return max(candidates)[1]


def path(name):
    if ":" in name and not name.startswith("minecraft:"):
        raise ValueError("Only vanilla models can be used here")
    return name.split(":")[-1]


def static_model(node):
    """Resolve idle / first animation state, recording the selected leaf in the private index."""
    while True:
        kind = path(node["type"])
        if kind == "model":
            return node
        if kind == "condition":
            node = node["on_false"]
        elif kind == "select":
            # Untrimmed armour uses the fallback model. The trim cases refer
            # to dynamically generated atlas sprites, not stand-alone files.
            default = node.get("fallback") or node["cases"][0]["model"]
            if path(node["property"]) == "display_context":
                node = next((case["model"] for case in node["cases"]
                             if case["when"] == "gui" or
                             isinstance(case["when"], list) and "gui" in case["when"]), default)
            else:
                node = default
        elif kind == "range_dispatch":
            node = node["entries"][0]["model"]
        else:
            raise ValueError("No static preview for " + kind)


class Client:
    def __init__(self, jar):
        self.jar = client_jar(jar)
        self.z = ZipFile(self.jar)
        self.version = json.loads(self.z.read("version.json"))["id"]
        self.cache = {}
        self.entries = {}
        self.index = {}
        for folder, suffix in (("items", ".json"), ("models/item", ".json"), ("models/block", ".json"),
                               ("textures/item", ".png"), ("textures/block", ".png")):
            self.index[folder] = sorted(p[len(PREFIX):] for p in self.z.namelist()
                                        if p.startswith(PREFIX + folder + "/") and p.endswith(suffix))
        if not self.index["items"]:
            raise ValueError("This client lacks modern item definitions. Supply a newer --jar.")

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.z.close()

    def read(self, filename):
        return json.loads(self.z.read(PREFIX + filename))

    def model(self, name, record):
        chain = {}
        while name and path(name) != "builtin/generated":
            fname = "models/" + path(name) + ".json"
            if fname in chain:
                raise ValueError("Cyclic parent " + name)
            chain[fname] = self.read(fname)
            name = chain[fname].get("parent")
        record["parents"] = list(chain)
        # display contexts and texture variables inherit independently.
        resolved = {"textures": {}, "display": {}}
        for model in reversed(chain.values()):
            for k, v in model.items():
                if k in ("textures", "display"):
                    resolved[k].update(v)
                else:
                    resolved[k] = v
        return resolved

    def render(self, name, size=96):
        if name in self.cache:
            return self.cache[name]
        item_path = "items/" + name + ".json"
        leaf = static_model(self.read(item_path)["model"])
        record = {"definition": item_path, "model": leaf["model"], "textures": []}
        model = self.model(leaf["model"], record)
        variables = model["textures"]
        images = {}

        def texture(var):
            visited = set()
            while var.startswith("#"):
                if var in visited:
                    raise ValueError("Cyclic texture " + var)
                visited.add(var)
                var = variables[var[1:]]
            if var not in images:
                filename = "textures/" + path(var) + ".png"
                record["textures"].append(filename)
                with Image.open(BytesIO(self.z.read(PREFIX + filename))) as src:
                    # A vertical animation strip contributes frame zero only.
                    images[var] = src.crop((0, 0, src.width, src.width)).convert("RGBA")
            return images[var]

        target = Image.new("RGBA", (size, size))
        if "elements" in model:
            gui = model["display"]["gui"]
            record["gui"] = gui
            record["elements"] = len(model["elements"])
            tints = []
            for tint in leaf.get("tints", []):
                if path(tint["type"]) != "grass":
                    raise ValueError(tint)
                temp = tint["temperature"]
                grass = texture("colormap/grass")
                tints.append(grass.getpixel((int(255*(1-temp)), int(255*(1-temp*tint["downfall"]))))[:3])
            project(target, gui, model["elements"], texture, tints)
        else:
            if "layer0" not in variables:
                raise ValueError(f"No layers for {name}")
            for layer in sorted(k for k in variables if k.startswith("layer")):
                target.alpha_composite(texture(variables[layer]).resize(target.size, Image.Resampling.NEAREST))
        self.entries[name] = record
        self.cache[name] = target
        return target

    def audit(self, groups):
        """Detect accidentally shipped client textures, independent of PNG encoding.

        Exact comparison only. A clean result cannot establish authorship or visual quality.
        """
        def visible(image):
            rgba = image.convert("RGBA")
            rgba.paste((0, 0, 0, 0), mask=rgba.getchannel("A").point([255] + [0]*255))
            return rgba.size, rgba.tobytes()

        registered = {}
        for group in groups:
            for entry in group["items"]:
                for size in entry["sizes"]:
                    with Image.open(icon_file(entry, size)) as image:
                        registered[visible(image)] = f"{entry['key']}@{size}"
        paths = self.index["textures/item"] + self.index["textures/block"]
        frames = 0
        matches = []
        for filename in paths:
            with Image.open(BytesIO(self.z.read(PREFIX + filename))) as src:
                # A tall texture may pack several square frames vertically.
                step = src.width if src.height % src.width == 0 else src.height
                for y in range(0, src.height, step):
                    frame = src.crop((0, y, src.width, y+step))
                    frames += 1
                    key = registered.get(visible(frame))
                    if key:
                        matches.append((key, filename, y))
        if matches:
            raise ValueError(f"Client artwork found in registered files: {matches}")
        print(f"No exact visible-pixel matches: {len(registered)} icons, {len(paths)} textures, {frames} frames")
        return {"icons": len(registered), "textures": len(paths), "frames": frames, "exact_matches": 0}

    def index_all(self, groups, audit=False):
        mapping = {}
        for group in groups:
            for entry in group["items"]:
                name = entry.get("ref", entry["key"].split(":")[1])
                self.render(name)
                mapping[entry["id"]] = {"item": name, "role": "analogy" if "ref" in entry else "direct"}
        PRIVATE.mkdir(exist_ok=True)
        info = {
            "version": self.version, "jar": str(self.jar), "sha256": sha256(self.jar.read_bytes()).hexdigest(),
            "assets": self.index, "mapping": mapping, "resolved": self.entries,
        }
        if audit:
            info["audit"] = self.audit(groups)
        (PRIVATE / "reference-index.json").write_text(json.dumps(info, indent=2), encoding="utf8")
        print(f"Java {self.version} | {len(mapping)} mappings, {len(self.entries)} resolved models")
        print(" | ".join(f"{k}: {len(v)}" for k, v in self.index.items()))


def project(target, gui, elements, texture, tints):
    """Orthographic GUI view of the cuboids used by this catalog, with z test and nearest texels.

    GUI display transform comes from the model. The three face light levels are an approximation,
    not a screenshot of Java Edition. Refuse unsupported views instead of using a flat side image.
    """
    size = target.width
    pitch, yaw, roll = gui["rotation"]
    if not (0 < pitch < 90 and 180 < yaw < 270 and roll == 0):
        raise ValueError("Unsupported GUI angle: " + str(gui))
    cx, sx, cy, sy = cos(radians(pitch)), sin(radians(pitch)), cos(radians(yaw)), sin(radians(yaw))
    tx, ty, tz = gui.get("translation", [0, 0, 0])

    def vertex(xyz):
        x, y, z = [(v - 8) * m for v, m in zip(xyz, gui["scale"])]
        x, z = x * cy + z * sy, z * cy - x * sy
        y, z = y * cx - z * sx, y * sx + z * cx
        return (8 + x + tx) * size / 16, (8 - y - ty) * size / 16, z + tz

    pixels = target.load()
    depth = [[-1e6] * size for _ in range(size)]
    for part in elements:
        if "rotation" in part:
            raise ValueError("Rotated element not supported")
        a, b, c = part["from"]
        x, y, z = part["to"]
        # texture origin, positive U, positive V, default UV and diffuse light
        surfaces = {
            "north": ((x, y, c), (a, y, c), (x, b, c), [16-x, 16-y, 16-a, 16-b], .72),
            "east":  ((x, y, z), (x, y, c), (x, b, z), [16-z, 16-y, 16-c, 16-b], .85),
            "up":    ((a, y, c), (x, y, c), (a, y, z), [a, c, x, z], 1.0),
        }
        for face, (o, u, v, uv, light) in surfaces.items():
            if face not in part["faces"]:
                continue
            spec = part["faces"][face]
            src = texture(spec["texture"])
            tint = tints[spec["tintindex"]] if tints and "tintindex" in spec else (255, 255, 255)
            x0, y0, z0 = vertex(o)
            ux, uy, uz = [val - off for val, off in zip(vertex(u), (x0, y0, z0))]
            vx, vy, vz = [val - off for val, off in zip(vertex(v), (x0, y0, z0))]
            det = ux * vy - vx * uy
            if not det:
                continue
            ua, va, ub, vb = spec.get("uv", uv)
            xs, ys = [x0, x0+ux, x0+vx, x0+ux+vx], [y0, y0+uy, y0+vy, y0+uy+vy]
            for j in range(max(0, floor(min(ys))), min(size, ceil(max(ys)))):
                for i in range(max(0, floor(min(xs))), min(size, ceil(max(xs)))):
                    dx, dy = i+.5-x0, j+.5-y0
                    s, t = (dx*vy - dy*vx)/det, (dy*ux - dx*uy)/det
                    if not (-1e-7 <= s <= 1.0000001 and -1e-7 <= t <= 1.0000001):
                        continue
                    d = z0 + uz*s + vz*t
                    if d < depth[j][i] - 1e-7:
                        continue
                    for _ in range(spec.get("rotation", 0) // 90):
                        s, t = 1-t, s
                    pu = min(src.width-1, max(0, int((ua+s*(ub-ua))*src.width/16)))
                    pv = min(src.height-1, max(0, int((va+t*(vb-va))*src.height/16)))
                    val = src.getpixel((pu, pv))
                    if val[3]:
                        pixels[i, j] = (*[round(v*k*light/255) for v, k in zip(val, tint)], val[3])
                        depth[j][i] = d


if __name__ == "__main__":
    from argparse import ArgumentParser
    from catalog import catalog
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--jar")
    parser.add_argument("--audit", action="store_true", help="Check for exact matches to client texture frames")
    args = parser.parse_args()
    with Client(args.jar) as client:
        client.index_all(catalog(), audit=args.audit)
