"""Produce the original RGBA artwork, or check a checkout without writing any files."""
from argparse import ArgumentParser

from PIL import Image

from catalog import ASSETS, catalog, icon_file, batches


def drawings(number):
    if number == 1:
        import blocks
        import materials
        return {16: {**blocks.small(), **materials.base()}, 32: blocks.base()}
    if number == 2:
        import industry as i
        import sky
        import workshop
        return {16: workshop.small(), 32: {
            "grass": workshop.turf(), "shop": i.shop(), "logger": i.logger(), "quarry": i.quarry(),
            "mine": i.mine(), "field": workshop.field(), "mill": i.mill(), "grid": i.grid(),
            "redMine": i.red_drill(), "deep": i.deep(), "brickworks": i.brick_kiln(),
            "glassworks": i.glassworks(), "press": i.circuit_plant(), "portal": sky.portal(),
            "starMine": sky.collector(), "fusion": sky.fusion(), "beacon": sky.beacon(), "city": sky.city(),
        }}
    if number == 3:
        import transmission
        import network
        return {16: {**transmission.small(), **network.small()}, 32: {**transmission.large(), **network.large()}}
    if number == 4:
        import refining
        return {16: refining.small(), 32: refining.large()}
    if number == 5:
        import garden
        import thermal
        return {16: {**garden.small(), **thermal.small()}, 32: {**garden.large(), **thermal.large()}}
    if number == 6:
        import curios
        import dragons
        return {16: {**curios.small(), **dragons.small()},
                32: {"astral": curios.altar(), "relic": curios.relic(), **dragons.large()}}
    if number == 7:
        import era
        return {16: era.small(), 32: era.large()}
    if number == 8:
        import expedition
        return {16: expedition.small(), 32: {"observatory": expedition.observatory()}}
    raise ValueError(f"No artwork for batch {number}")


def validate(name, image, size):
    if image.mode != "RGBA" or image.size != (size, size):
        raise ValueError(f"{name} must be {size}px RGBA")
    alpha = image.getchannel("A").getcolors()
    if {a for _, a in alpha} != {0, 255}:
        raise ValueError(f"{name} must have a cutout and binary alpha")
    if image.getcolors(49) is None:
        raise ValueError(f"{name} exceeds 48 colors")
    if any(any(pixel[:3]) for _, pixel in image.getcolors() if not pixel[3]):
        raise ValueError(f"{name} has hidden RGB data")


def generate(batch=None, check=False):
    written = set()
    seen = {}
    for n, group in batches(catalog(), batch):
        inventory = drawings(n)
        expected = {(e["id"], size) for e in group["items"] for size in e["sizes"]}
        actual = {(name, size) for size, items in inventory.items() for name in items}
        if actual != expected:
            raise ValueError(f"Batch {n}, missing {expected-actual}, extra {actual-expected}")
        for entry in group["items"]:
            for size in entry["sizes"]:
                name = entry["id"]
                image = inventory[size][name]
                filename = icon_file(entry, size)
                validate(name, image, size)
                if image.tobytes() in seen:
                    raise ValueError(f"Duplicate art: {name} and {seen[image.tobytes()]}")
                seen[image.tobytes()] = name
                if not check:
                    filename.parent.mkdir(exist_ok=True, parents=True)
                    image.save(filename, compress_level=9)
                with Image.open(filename) as stored:
                    if stored.format != "PNG" or stored.mode != "RGBA" or stored.n_frames != 1 or \
                            stored.size != image.size or stored.tobytes() != image.tobytes():
                        raise ValueError(f"Rebuild {filename} from the drawing source")
                written.add(filename)
        print(f"{n:02d}  {len(group['items'])} IDs, {len(expected)} PNG")
    if not batch:
        extra = set(ASSETS.rglob("*.png")) - written
        if extra:
            raise ValueError(f"Unregistered PNGs: {extra}")
    print("Checked" if check else "Generated and re-read", len(written), "files. Review the contact sheets separately.")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--batch", type=int)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    generate(args.batch, args.check)
