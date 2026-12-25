"""Integer pixel tools and the Craftiverse swatches. This module never reads external images."""
from __future__ import annotations

from PIL import Image, ImageDraw


def ramp(hexes):
    return tuple("#" + token for token in hexes.split())


# Each scale starts with its own ink, then crevice, shadow, body, light and rim.
OAK = ramp("392331 603626 91512c b8743d d99a53 f0c279 ffe4a0")
BARK = ramp("291d26 452b24 67412b 845231 a86d38 cc9043 e9b561")
PINE = ramp("231d29 392637 57313b 784345 a65740 d98249 ffb459")
ROCK = ramp("252333 3c3949 585667 747581 92949b b3b5b3 d6d8ce")
IRON = ramp("1d2435 31394c 515d71 77889a a2b3bd d3e0de fcfbe8")
GILT = ramp("4a252c 793420 b65621 dd8526 fabb36 ffe676 fffac5")
BRASS = ramp("34212c 62372b 945030 c57a38 e4a543 f2ce69 fff2ad")
EMBER = ramp("421529 771b24 b82c1d ec4d1d ff8b20 ffd04d fff6ab")
RUBY = ramp("390f23 6e1322 9f1220 cf1c1a f63b22 ff7850 ffc385")
JADE = ramp("102c36 145052 19716b 24a58c 47d5a5 89efc0 d3ffe1")
ICE = ramp("172e4a 20547a 2485ae 38b9d7 77e1f2 b6f6ff f1ffff")
VIOLET = ramp("271936 402551 633481 9652c2 bb86f0 e8b6ff fff1ff")
LEAF = ramp("242b24 324124 4a6729 65932e 90bb3a bcdc58 eaf38b")
EARTH = ramp("2d1a25 462828 673832 8d5135 ad7046 cd905a e7b576")
CLEAR = (0, 0, 0, 0)


def inks(*scales, **custom):
    out = {}
    for letters, colors in zip(("0123456789", "abcdefghij", "klmnopqrst", "uvwxyzABCD"), scales, strict=False):
        out.update(zip(letters, colors))
    return {**out, **custom}


class Pen:
    """Small transparent canvas. All stamps use literal pixels; dots leave the prior layer intact."""
    def __init__(self, w=32, h=None, bg=CLEAR):
        self.im = Image.new("RGBA", (w, h or w), bg)
        self.d = ImageDraw.Draw(self.im)

    def box(self, c, x, y, w, h):
        if w < 1 or h < 1:
            raise ValueError((x, y, w, h))
        self.d.rectangle((x, y, x+w-1, y+h-1), c)

    def dot(self, c, *xy):
        self.d.point(xy, c)

    def line(self, c, *xy):
        self.d.line(xy, c, width=1)

    def stamp(self, x, y, grid, colors):
        for j, row in enumerate(grid.split()):
            for i, token in enumerate(row):
                if token != ".":
                    if not (0 <= x+i < self.im.width and 0 <= y+j < self.im.height):
                        raise ValueError(f"Stamp clipped at {x+i},{y+j}: {row}")
                    self.d.point((x+i, y+j), colors[token])

    def paste(self, img, x, y):
        self.im.alpha_composite(img, (x, y))

    def rim(self, ink, bottom=None):
        """One orthogonal pixel around the combined silhouette, including holes between moving parts."""
        mask = self.im.getchannel("A")
        for color, dx, dy in ((ink, 0, -1), (ink, 1, 0), (ink, -1, 0), (bottom or ink, 0, 1)):
            pos = (dx, dy, dx+self.im.width, dy+self.im.height)
            shadow = Image.new("RGBA", self.im.size)
            shadow.paste(color, pos, mask)
            shadow.alpha_composite(self.im)
            self.im = shadow
        self.d = ImageDraw.Draw(self.im)
        return self.im


def sprite(grid, colors, x=None, y=None, size=16):
    rows = grid.split()
    p = Pen(size)
    x = (size-max(map(len, rows)))//2 if x is None else x
    y = (size-len(rows))//2 if y is None else y
    p.stamp(x, y, grid, colors)
    return p.im


def tile(grid, colors):
    """An explicitly painted face; enforce fixed row widths for material maps."""
    rows = grid.split()
    w = len(rows[0])
    if any(len(row) != w for row in rows):
        raise ValueError([(len(row), row) for row in rows])
    p = Pen(w, len(rows))
    p.stamp(0, 0, grid, colors)
    return p.im


def project(p, center, apex, top, left, right):
    """Step at exactly 2:1. Native side pixels are sheared by whole rows, no filtering."""
    n, h = left.size
    if not (top.size == (n, n) and left.size == right.size and n % 2 == 0):
        raise ValueError((top.size, left.size, right.size))
    out = p.im.load()
    for col in range(2*n):
        x = center - n + col
        step = min(col, 2*n-1-col)//2
        face = left if col < n else right
        base = apex + n//2
        for j in range(2*step+2):
            # Inverse isometric coordinates for a point in this column of the diamond.
            y = n//2-1-step+j
            u = min(n-1, max(0, y+(col-n+1)//2))
            v = min(n-1, max(0, y+(n-col)//2))
            pixel = top.getpixel((u, v))
            if pixel[3]:
                out[x, base-1-step+j] = pixel
        for j in range(h):
            pixel = face.getpixel((col % n, j))
            if pixel[3]:
                out[x, base+1+step+j] = pixel


def cube(top, left, right, edge):
    size = 16 if top.width == 6 else 32
    p = Pen(size)
    project(p, size//2, 2, top, left, right)
    return p.rim(edge)


def shift(colors, amount):
    return tuple(colors[max(0, min(len(colors)-1, i+amount))] for i in range(len(colors)))
