"""Small, textured parts used to build different workshop scenes at native resolution."""
from pixels import BARK, BRASS, EMBER, IRON, OAK, ROCK, Pen, inks, project, shift, tile


def plinth(p, cx, y, n, h, colors=IRON, bands=None, *, trim=None):
    """Isometric base, wall or cap. y is the apex of its top surface."""
    if bands is None:
        bands = [4] + [3]*(h-2) + [2] if h > 1 else [3]
    if len(bands) != h or n % 2 or cx < n or cx+n > p.im.width or y+n+h > p.im.height:
        raise ValueError((cx, y, n, h, bands))
    top = Pen(n, bg=colors[4])
    for j in range(n):
        top.dot(colors[5], 0, j, j, 0)
        top.dot(colors[3], n-1, j, j, n-1)
    faces = []
    for light in (0, -1):
        palette = shift(colors, light)
        wall = Pen(n, h)
        for j, index in enumerate(bands):
            wall.box(palette[index], 0, j, n, 1)
        if trim and h >= 3:
            wall.box(trim[4+light], 0, h-2, n, 1)
        if h >= 5:
            for u in (1, n-2):
                wall.dot(palette[5], u, 1)
                wall.dot(palette[1], u, 2)
        faces.append(wall.im)
    project(p, cx, y, top.im, *faces)


def column(p, cx, y, profile, colors=IRON, *, rim_light=True):
    """Turn a painted half-profile into a ribbed shaft. (radius, shade) for each horizontal row."""
    for j, (w, shade) in enumerate(profile):
        if not (0 < w <= cx and cx+w <= p.im.width and 0 <= y+j < p.im.height):
            raise ValueError((cx, y, j, w))
        p.box(colors[shade], cx-w, y+j, 2*w, 1)
        p.box(colors[max(0, shade-1)], cx+w//3, y+j, w-w//3, 1)
        if w >= 2:
            p.dot(colors[max(0, shade-2)], cx+w-1, y+j)
            p.box(colors[min(6, shade+1)], cx-w+int(w>2), y+j, max(1, w//2), 1)
            if w >= 4 and shade >= 4 and rim_light:
                p.dot(colors[6], cx-w+1, y+j)


def strut(p, x0, y0, x1, y1, material=BARK):
    """Narrow timber beam with steel pin. Caller chooses the slope."""
    if abs(x1-x0) > abs(y1-y0):
        for j, shade in enumerate((5, 3, 2, 0)):
            p.line(material[shade], x0, y0+j, x1, y1+j)
        p.dot(IRON[4], x0+1, y0+1, x1-1, y1+1)
    else:
        for i, shade in enumerate((4, 3, 2, 0)):
            p.line(material[shade], x0+i, y0, x1+i, y1)
        p.dot(IRON[4], x0+1, y0+1, x1+1, y1-1)


def pipe(p, points, material=BRASS):
    """Stepped elbow pipe, 4 pixels across, with a warm highlight on the upper edge."""
    for dx, dy, tone, width in ((0, 0, 0, 5), (0, 0, 2, 3), (0, 0, 4, 2), (-1, -1, 5, 1)):
        p.d.line([(x+dx, y+dy) for x, y in points], material[tone], width, joint="curve")


def log(p, x, y, length=9):
    # Cut end faces left. The bark runs uphill to the right and wraps around the split.
    for i in range(length-1, -1, -1):
        for j, tone in enumerate((1, 4, 3, 2, 3, 2, 1)):
            p.box(BARK[tone], x+3+i, y+j-i//2, 4, 1)
    p.stamp(x, y, """
        ..1111
        .155541
        15433441
        15354321
        15333321
        .144421
        ..1111
    """, inks(OAK))


def spark(p, x, y, colors, core=6):
    p.dot(colors[3], x, y-1, x+1, y, x, y+1, x-1, y)
    p.dot(colors[core], x, y)


def fire(p, x, y, colors=EMBER):
    p.stamp(x, y, """
        .....3
        ....34
        ....43
        ..3.43.3
        .3435433
        .34455434
        334565544
        3456665543
        2456666542
        .24555542
    """, inks(colors))


def window(p, x, y, frame=ROCK, light=EMBER):
    p.stamp(x, y, """
        .000
        0eee0
        0fgf0
        0fef0
        0ede0
        12221
    """, inks(frame, light))


def lamp(p, x, y):
    p.stamp(x, y, "11111 .323. 2ege2 2fgf2 2efe2 .121.", inks(BRASS, EMBER))
