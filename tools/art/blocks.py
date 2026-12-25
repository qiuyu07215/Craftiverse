"""Native 14 by 14 faces and separately painted six-texel material studies for the cost row."""
from pixels import (BARK, BRASS, EMBER, IRON, OAK, ROCK, Pen, cube, inks, project, ramp, shift, tile)

DUNE = ramp("75503e 996a44 b98a56 d3ab6c e8c782 f6dc98 fff1bc fff7d2")
ASH = ramp("39272b 644032 936035 b68049 d3a565 e8c484 f8deaa")
COPPER = ramp("4c2e31 71402e 985034 bd693f e39057 f8bb7e ffe1ae")
GLASS = ramp("214059 33708a 51a0b4 7dcbd8 b6eaf0 dffff8 ffffff")

# Uneven cambium around the cut, bark flaking in long vertical ribbons.
END = """
    22232232232222
    24554545555542
    25443333334452
    25344555553442
    24355333454352
    25353444554342
    25354333454352
    25354453454352
    24355444454352
    25345555554352
    25433343333452
    24554445555452
    24455554554542
    22222333222222
"""
TRUNK = """
    24321334223431
    34331434223421
    34331333223421
    24322332213421
    23312323213322
    23213314213332
    13213414213233
    34213413223343
    34312413123332
    34321322134321
    24331322134221
    23321332134212
    23212332133213
    13212322123212
"""
BOARDS = """
    55444555525554
    44444434424444
    22222222222222
    55525555554455
    44424444444444
    34424443344444
    22222222222222
    55455555555255
    44444344444244
    22222222222222
    55555525554555
    44444424444444
    44334423444443
    22222222222222
"""
RUBBLE = """
    23443315544134
    32233145333143
    44111433321343
    43235521213222
    32143331345543
    11433322433323
    54232214233312
    33311144222113
    23214433114453
    12145333134333
    53333221233322
    43321154421344
    32135443321433
    21143233211332
"""
BED = """
    43333444433334
    33344333433443
    34343333334433
    34443323333433
    33333223344332
    42332333444333
    44333334443334
    33333443333344
    33344433323343
    34443323332333
    43333333333334
    33344433344333
    34433333343333
    33333344433233
"""
GRAINS = """
    55556555556555
    54555565555555
    55555555445556
    56545555555555
    55554565555655
    65555555545555
    55566555555456
    55555554555555
    45555545566554
    56545555555555
    55554555655555
    55555555555465
    55556545555555
    45555555455554
"""
MASONRY = """
    45555555421555
    44444444321444
    44334444321434
    44333344321433
    43333333321333
    33333333221333
    11111111111111
    55521555555554
    44421444444443
    43421444434443
    44321444333443
    43321433333343
    33321333333333
    11111111111111
"""


def rock_ore(side):
    depth = (1, 0, -1)[side]
    p = Pen(14)
    p.paste(tile(BED, inks(shift(ROCK, depth))), 0, 0)
    colors = inks(shift(COPPER, depth))
    chips = [
        [(2, 3, ".11. 1561 1421 .31."), (8, 1, "151 131"), (6, 8, "..11. .1651 15431 1321."),
         (11, 7, "15 31"), (2, 10, "14 31")],
        [(1, 1, ".11. 1641 1531 .21."), (8, 2, "..1. 1561 1431 .21."), (6, 6, "151 121"),
         (1, 8, ".111 1651 1421 .11."), (10, 10, ".11 151 131"), (5, 12, "31")],
        [(2, 2, "161 131"), (8, 1, ".11 151 131"), (5, 5, ".111. 16551 15421 .331."),
         (1, 10, "15 31"), (10, 9, ".11 151 141 .1.")],
    ]
    for x, y, grid in chips[side]:
        p.stamp(x, y, grid, colors)
    return p.im


def timber():
    p = Pen()
    p.paste(cube(tile(END, inks(ASH)), tile(TRUNK, inks(BARK)), tile(TRUNK, inks(shift(BARK, -1))), BARK[0]), 0, 0)
    for i, shade in enumerate((2, 5, 4, 3, 5, 4, 3)):
        r = 14-2*i
        for step in range(r//2):
            w = r-2*step
            p.box(ASH[shade], 16-w, 8-step, 2*w, 2+2*step)
    p.dot(ASH[4], 11, 6, 12, 6, 22, 10, 23, 10, 18, 7, 17, 9)
    p.line(BARK[2], 6, 11, 10, 10)
    return p.im


def textured(grid, material, steps=(1, 0, -1)):
    faces = [tile(grid, inks(shift(material, step))) for step in steps]
    return cube(*faces, material[0])


def glass(n=14):
    # Only the ribs and specular slashes are opaque. Back corners are visible through the pane.
    p = Pen(32 if n == 14 else 16)
    c = p.im.width // 2
    y = 2 + n//2
    p.line(GLASS[0], c-1, 2, c-1, n+1)
    p.line(GLASS[1], c, 3, c, n+1)
    for j in range(n):
        step = j//2
        left, right = c-n+j, c+n-1-j
        for x, dark in ((left, 0), (right, 1)):
            p.dot(GLASS[1-dark], x, y+n-step-1)
            if n == 14:
                # Dark outer bevel keeps the clear top and side rims visible on pale slots.
                p.dot(GLASS[1-dark], x, y-step-2)
            p.dot(GLASS[(4 if n == 14 else 3)-dark], x, y-step-1)
            p.dot(GLASS[5-dark], x, y+step)
            p.dot(GLASS[2-dark], x, y+n+step)
            if n == 14:
                p.dot(GLASS[3-dark], x, y+n-1+step)
    for j, tone in ((c-n, 4), (c-1, 4), (c, 2), (c+n-1, 3)):
        offset = n//2-1 if j in (c, c-1) else 0
        p.line(GLASS[tone], j, y+offset, j, y+offset+n-1)
    palette = inks(GLASS)
    if n == 14:
        p.line(GLASS[1], 1, 8, 1, 22)
        p.line(GLASS[0], 30, 8, 30, 22)
        p.stamp(8, 5, "...55 .55", palette)
        p.stamp(4, 11, "....5..4 ...5..4 ..5..4 .5", palette)
        p.stamp(8, 20, "...5 ..5 .5", palette)
        p.stamp(19, 14, ".....4..2 ....4..2 ...4..2 ..4 .4", palette)
        p.stamp(23, 19, "...4 ..4 .4", palette)
        p.line(GLASS[6], 2, 9, 2, 13)
        p.line(GLASS[5], 15, 15, 15, 17)
        p.dot(GLASS[6], 3, 8, 14, 15, 6, 10, 7, 10, 16, 2)
    else:
        p.line(GLASS[2], 2, 6, 2, 10)
        p.line(GLASS[1], 13, 5, 13, 10)
        p.dot(GLASS[6], 2, 5, 7, 7, 5, 7, 4, 8, 11, 7, 10, 8)
    return p.im


TABLE_TOP = """
    11111111111111
    15555455555551
    15233233233241
    15355255245241
    14344244244241
    15222222222231
    15355245255241
    14344244244241
    15222222222241
    15355255255231
    14344244244241
    14222222222231
    14344444344441
    11111111111111
"""
TABLE_FRONT = """
    54444554555445
    33233333333323
    11111111111111
    3a5554555555a3
    3a4bbbb44444a3
    3a4bffb4bbb4a3
    3a4beeb4bfb4a3
    2a4bdbb4bdb4a2
    3a42b4b42b43a3
    3a42b2b42b43a3
    3a32b2b42b33a3
    2a31b1b31b33a2
    2a1111111111a2
    21122111112212
"""
TABLE_SIDE = """
    54455544545544
    33333333322333
    11111111111111
    3a5545554555a3
    3a44bbbbbb44a3
    2a4bfeeeee43a2
    3a4bccc2bb43a3
    3a44432b4444a3
    3a34432b4344a3
    2a33432b4443a2
    3a44432b3444a3
    3a34331b3334a3
    2a1111111111a2
    21122111112212
"""
FURNACE = """
    55445455545554
    43222222222234
    43100000000133
    41444444444324
    22225555442222
    33253111145233
    42531000013524
    25310000c01352
    24100cdce00142
    2410cdeefdc142
    241defffgfe142
    231cccccccc132
    35555445554554
    32222223222222
"""
OVEN_SIDE = """
    44554325445543
    34333324333443
    32223232222322
    23455445442334
    32333443432443
    42233322322433
    22222234332222
    55552444323554
    43432233223443
    33222222222332
    22235444332222
    45524333432455
    44324334332433
    33222332222222
"""
BLAST_TOP = """
    44444544544444
    45555555555554
    45122222222154
    45233333333254
    45210101010254
    45210101010254
    45210101010254
    45210101010254
    45210101010254
    45210101010254
    45222222222254
    45111111111154
    45555555555554
    44444544544444
"""
BLAST = """
    56555555555565
    4f3222222223f4
    43211111111234
    43233333333234
    33122222222133
    42ggiiiggigg24
    42111111111124
    42104040404124
    42104040404124
    421b3c3d3c3124
    421d3e3f3d3124
    43111111111134
    4f5554545555f4
    33222222222233
"""
BLAST_SIDE = """
    56555555555565
    4f3433333333f4
    43222222222234
    43245545554234
    43231111113234
    43233333333234
    33231111113233
    43233333333234
    43231111113234
    43233333333234
    43222222222234
    43434343434334
    4f5554555555f4
    33222222222233
"""


def utility():
    bench = cube(tile(TABLE_TOP, inks(OAK)), tile(TABLE_FRONT, inks(OAK, IRON)),
                 tile(TABLE_SIDE, inks(shift(OAK, -1), shift(IRON, -1))), BARK[0])
    # Lay the three-by-three inlay along the diamond, so one-pixel lines stay connected.
    worktop = Pen()
    worktop.paste(bench, 0, 0)
    for row in range(3, 15):
        w = 2*min(row-2, 15-row)
        worktop.box(OAK[1], 16-w, row, w*2, 1)
    for row in range(3):
        for column in range(3):
            x, y = 16+4*(column-row), 5+2*(column+row)
            for i in (-1, 0, 1):
                w = 2 if not i else 1
                worktop.box(OAK[4 if i == 0 else 5 if i < 0 else 3], x-w, y+i, 2*w, 1)
    furnace = cube(tile(BED, inks(shift(ROCK, 1))), tile(FURNACE, inks(ROCK, EMBER)),
                   tile(OVEN_SIDE, inks(shift(ROCK, -1))), ROCK[0])
    hot = inks(IRON, EMBER, f=BRASS[5], g=BRASS[2], i=BRASS[3])
    blast = cube(tile(BLAST_TOP, inks(shift(IRON, 1))), tile(BLAST, hot),
                 tile(BLAST_SIDE, inks(shift(IRON, -1), f=BRASS[3])), IRON[0])
    return {"bench": worktop.im, "kiln": furnace, "smelt": blast}


def mini(top, left, right, material, second=IRON, **accent):
    """Paint the six rows of the top diamond directly, so individual marks survive at 16 px."""
    palette = inks(material, second, **accent)
    rows = top.split()
    if list(map(len, rows)) != [4, 8, 12, 12, 8, 4]:
        raise ValueError("Wrong silhouette for miniature block top: " + top)
    p = Pen(16)
    project(p, 8, 2, Pen(6).im, tile(left, palette), tile(right, palette))
    for y, row in enumerate(rows, 2):
        p.stamp(8 - len(row)//2, y, row, palette)
    return p.rim(material[0])


def small():
    return {
        "wood": mini("2222 23ffff32 2efccddccfe2 2decffffced2 23eeee32 2222",
                     "231342 231342 231232 241232 241342 231342",
                     "213122 213122 212123 212123 213122 213122", BARK, OAK),
        "plank": mini("5565 33653355 336533563355 653365335433 65335533 5433",
                      "554455 433344 222122 455554 443433 212222",
                      "443344 333223 111111 443434 233322 111111", OAK),
        "stone": mini("5534 54345534 534453443455 345334534344 54344334 3343",
                      "543255 431244 154321 243154 322243 442132",
                      "323133 232321 321234 143221 332132 212323", ROCK),
        "ore": mini("4545 5554ff45 45fg454ed554 54ed454554f5 43554ee4 4454",
                    "4fe433 3dc34f 34344c 43f334 4ed4f3 3c3344",
                    "3dc232 2c23e2 3322d3 2ec332 3d23dc 232322", ROCK, COPPER),
        "sand": mini("7666 66766656 667656667666 566666566766 66566665 6566",
                     "555455 545555 555554 554555 555545 455555",
                     "443444 444434 344444 444344 444444 434443", DUNE),
        "glass": glass(6),
        "brick": mini("5554 54443355 554433555544 443355544433 35554433 4433",
                      "555525 444424 111111 525555 424444 111111",
                      "442444 332333 111111 444424 333323 111111", ROCK),
        "bench": mini("1551 15511551 155115511551 111441144111 11144111 1111",
                      "555555 211112 3ff4f3 3cb4b3 3b44b3 311113",
                      "444444 111111 2ddd32 233b32 233b32 211112", OAK),
        "kiln": mini("5455 45444345 544333334455 454343434344 45433443 3443",
                     "545554 410014 354453 40cd04 4efged 322223",
                     "334324 443233 322322 234334 432432 323323", ROCK, EMBER),
        "smelt": mini("6556 65211256 652121212255 552212121255 55211255 4554",
                      "555555 421124 433334 403034 4e3e34 322223",
                      "444444 321123 333333 321123 333333 222222", IRON, EMBER),
    }


def base():
    return {
        "wood": timber(), "plank": textured(BOARDS, ASH),
        "stone": textured(RUBBLE, ROCK), "ore": cube(*(rock_ore(i) for i in range(3)), ROCK[0]),
        "sand": textured(GRAINS, DUNE, (1, 0, -1)), "glass": glass(),
        "brick": textured(MASONRY, ROCK), **utility(),
    }
