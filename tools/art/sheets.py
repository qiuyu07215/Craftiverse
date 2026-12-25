"""Read back the saved PNGs. Public plates contain only original art, private plates add Java views."""
from argparse import ArgumentParser
from contextlib import nullcontext
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from catalog import ROOT, PRIVATE, batches, catalog, icon_file

PAPER = "#111d2b"
CARD = "#233447"
TEXT = "#fff5d8"
MUTED = "#bbcfdf"
ACCENT = "#ffd477"
MINT = "#98e5d3"


def font(size, strong=False):
    paths = [os.getenv("ART_FONT"),
             "C:/Windows/Fonts/msyhbd.ttc" if strong else "C:/Windows/Fonts/msyh.ttc",
             "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/System/Library/Fonts/PingFang.ttc"]
    for p in paths:
        if p and Path(p).is_file():
            return ImageFont.truetype(p, size)
    raise SystemExit("Set ART_FONT to a local font with Chinese coverage. It is used for captions only.")


def overview(groups):
    """All originals in registry order, with no item labels to give away the silhouettes."""
    items = [entry for group in groups for entry in group["items"]]
    cols, cell, pad, top = 12, 84, 24, 88
    rows = (len(items) + cols - 1) // cols
    width = pad * 2 + cols * cell
    page = Image.new("RGB", (width, top + rows * cell + pad), PAPER)
    d = ImageDraw.Draw(page)
    d.text((pad+4, 21), "CRAFTIVERSE    /    云上工坊", ACCENT, font(26, True))
    d.text((width-pad-4, 32), f"原创物品图谱     ·     {len(items)} 项     /     64 px", MINT, font(16), anchor="rt")
    d.rectangle((pad+4, 69, width-pad-5, 70), CARD)
    for i, entry in enumerate(items):
        x, y = pad + i % cols * cell, top + i // cols * cell
        d.rectangle((x+3, y+3, x+cell-4, y+cell-4), "#1e3043")
        with Image.open(icon_file(entry, max(entry["sizes"]))) as source:
            src = source.resize((64, 64), Image.Resampling.NEAREST)
            page.paste(src, (x+10, y+10), src)
    filename = ROOT / "docs" / "art" / "overview.png"
    page.save(filename)
    print(filename.relative_to(ROOT))


def variants(groups):
    """Compare the independently drawn 16 and 32 pixel versions at equal magnification."""
    items = [e for group in groups for e in group["items"] if e["sizes"] == [16, 32]]
    if not items:
        return
    cols, width, height = 3, 320, 164
    rows = (len(items) + cols-1) // cols
    page = Image.new("RGB", (cols*width+24, rows*height+104), PAPER)
    d = ImageDraw.Draw(page)
    heading, label, small = font(24, True), font(17, True), font(14)
    d.text((20, 12), "CRAFTIVERSE    /    双尺寸绘制对照", ACCENT, heading)
    d.text((21, 51), "左侧 16 px 小图与中间 32 px 大图均按最近邻放大至 96 px    ·    右侧为实际槽位尺寸", MUTED, small)
    for i, entry in enumerate(items):
        x, y = (i % cols)*width + 16, (i // cols)*height + 86
        d.rectangle((x, y, x+width-9, y+height-9), CARD)
        d.text((x+12, y+6), entry["name"], TEXT, label)
        d.text((x+24+d.textlength(entry["name"], label), y+10), entry["id"], MINT, small)
        for j, size in enumerate(entry["sizes"]):
            ax, ay = x + 10 + j*112, y+40
            d.rectangle((ax, ay, ax+103, ay+103), "#162535")
            with Image.open(icon_file(entry, size)) as source:
                enlarged = source.resize((96, 96), Image.Resampling.NEAREST)
                page.paste(enlarged, (ax+4, ay+4), enlarged)
                page.paste(source, (x+268-size//2, y+53+j*44), source)
    filename = ROOT / "docs" / "art" / "variants.png"
    page.save(filename)
    print(filename.relative_to(ROOT))


def plate(n, batch, client=None):
    width, height = (404 if client else 292), 214
    count = len(batch["items"])
    cols = 3 if count % 4 and not count % 3 else 4
    rows = (count + cols - 1) // cols
    page = Image.new("RGB", (width * cols + 24, rows * height + 114), PAPER)
    d = ImageDraw.Draw(page)
    heading, normal, code, small = font(24, True), font(17, True), font(15), font(13)
    d.text((20, 12), f"CRAFTIVERSE    /    {n:02d}     {batch['title']}", ACCENT, heading)
    caption = "原创像素细节 128 px    ·    游戏 32 px    ·    浅底 64 px    ·    有小图时加列 16 px"
    if client:
        caption = f"仅限本机    /    Java {client.version} 离屏参考    ·    类比仅作色材与形态参考    /    " + caption
    d.text((21, 51), caption, MUTED, code)

    def stamp(src, x, y, size):
        crop = src.resize((size, size), Image.Resampling.NEAREST)
        page.paste(crop, (x, y), crop)

    for i, entry in enumerate(batch["items"]):
        x, y = (i % cols) * width + 16, (i // cols) * height + 88
        d.rectangle((x, y, x + width-9, y + height-9), CARD)
        d.rectangle((x, y, x+2, y+33), MINT if "ref" not in entry else ACCENT)
        label = entry["name"]
        d.text((x+11, y+6), label, TEXT, normal)
        d.text((x+22+d.textlength(label, normal), y+8), entry["id"], MINT, code)
        sizes = entry["sizes"]
        d.text((x+width-18, y+8), " / ".join(map(str, sizes)), MUTED, code, anchor="rt")
        src = Image.open(icon_file(entry, max(sizes))).convert("RGBA")
        pos = x + 10
        if client:
            name = entry.get("ref", entry["key"].split(":")[1])
            ref = client.render(name)
            d.rectangle((pos, y+39, pos+101, y+174), "#192838")
            stamp(ref, pos+3, y+60, 96)
            d.text((pos, y+180), ("原版 " if "ref" not in entry else "类比 ") + name, MUTED, small)
            pos += 112
        else:
            d.text((pos, y+180), entry["key"], MUTED, small)
        d.rectangle((pos, y+39, pos+135, y+174), "#162535")
        stamp(src, pos+4, y+43, 128)
        d.rectangle((pos+147, y+39, pos+258, y+121), "#e3dfd1")
        stamp(src, pos+171, y+48, 64)
        stamp(src, pos+150, y+135, 32)
        d.text((pos+186, y+141), "32", MINT, small)
        if 16 in sizes:
            stamp(Image.open(icon_file(entry, 16)).convert("RGBA"), pos+218, y+143, 16)
            d.text((pos+238, y+141), "16", MINT, small)
    out = PRIVATE / "sheets" if client else ROOT / "docs" / "art"
    out.mkdir(exist_ok=True, parents=True)
    filename = out / f"sheet-{n:02d}.png"
    page.save(filename)
    print(filename.relative_to(ROOT))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--batch", type=int)
    parser.add_argument("--jar", help="Also render a private comparison using this client")
    parser.add_argument("--local", action="store_true", help="Use CRAFTIVERSE_JAR or auto-discovery")
    args = parser.parse_args()
    groups = catalog()
    client = nullcontext()
    if args.jar or args.local:
        from references import Client
        client = Client(args.jar)
    with client as current:
        for number, group in batches(groups, args.batch):
            plate(number, group)
            if current:
                plate(number, group, current)
        if args.batch is None:
            overview(groups)
            variants(groups)
