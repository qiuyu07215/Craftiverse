"""The kitchen garden. Hand-planted rows, staggered dice, bread, painted earthenware and hot food."""
from pixels import (BARK, EMBER, IRON, JADE, LEAF, OAK, RUBY,
                    Pen, cube, inks, ramp, shift, sprite, tile)
from blocks import ASH, mini
from props import column, plinth, strut
from industry import SLATE
from sky import IVORY

LOAM = ramp("261c28 3d262d 54312d 704431 945b35 b77c4a d9a060")
ROOT = ramp("532031 8a331c b85512 e97a17 fd9e1e ffc653 fff09b")


def small():
    return {
        "compost": sprite("""
            .....ee...ee
            .....dec.defd
            ......dc.dd
            ...124343233
            ...13222221
            ....533334
            ...25444332
            ..2544444332
            .2554eedee432
            .5454cddfd4331
            154444cdc43221
            1433344c433231
            .1332333332221
            ..11222221111
        """, inks(ASH, LEAF)),
        "soil": mini("4544 45333gf4 34egf33fe434 4434eedc4534 4343e343 3444",
                     "433443 332333 243233 333243 232233 323232",
                     "334333 232232 323222 221322 232233 212122", LOAM, LEAF),
        "veg": sprite("""
            ............d
            .........e.dfd
            .........edfcd
            ........dced.dee
            ......000cbdeed
            .....05543bcd
            ....056555320
            ...0554334430
            ...054433420
            ..045554320
            ..04334320
            .05443220
            .043220
            04320
            0320
            00
        """, inks(ROOT, LEAF)),
        "cut": sprite("""
            .....ee....44
            ...eefeec.6554
            ...ddedcc.44332
            ...dcdcc..33322
            ....bcc..d.22
            ..554..qpp3
            .56554.noon.edd
            .44432.nmnm.cdc
            .43332..mm..ccb
            ..222....54
            ......0543432
            ......033322
        """, inks(ROOT, LEAF, RUBY)),
        "soup": sprite("""
            .....s...s
            ....t.....t
            .....t...st
            ......s..s
            ...111111111
            .13544doq45531
            1556ppdffde4551
            15445dd44opp451
            144554444555441
            .1334444443321
            .1243333333221
            ..12333332221
            ...112222211
            .....11111
        """, inks(OAK, LEAF, RUBY, s=IRON[3], t=IRON[4])),
        "pot": sprite("""
            ....5.....5..3
            ...5..5..5..43
            ....5..5..5.32
            ......5....43
            ...334444443
            .344eeefeed43
            554555555554455
            131333333333131
            .1244333333221
            ..24433333222
            ..23333322221
            ...222222221
            ...01111110
        """, inks(IRON, EMBER)),
    }


DIRT = """
    33343323344334
    42333322333323
    33354433323443
    33334233334333
    43532223333323
    33433324323333
    23334334333244
    23323333323333
    33433324333233
    43332333443323
    33333323333343
    33233444433333
    23333433323343
    33323232233233
"""
MULCH = """
    44543344433443
    33444554434443
    53334334333443
    43443543343544
    33233334443333
    34433344433443
    43334433433453
    43543334543433
    34433443334433
    44434433443533
    43334443533344
    43443333435444
    54333444433443
    43343343543434
"""


def soil():
    p = Pen()
    p.paste(cube(tile(MULCH, inks(LOAM)), tile(DIRT, inks(LOAM)),
                 tile(DIRT, inks(shift(LOAM, -1))), LOAM[0]), 0, 0)
    for x, y in ((6, 13), (18, 15), (25, 11)):
        p.stamp(x, y, "44 .54 .3 .44.4 ..543 ..3 ...4", inks(LOAM))
    p.stamp(10, 4, "........465 .......4553 .454..4542 46554.432 .345333 ...233 .....3", inks(LEAF))
    return p.im


def heap():
    p = Pen()
    plinth(p, 16, 3, 12, 14, BARK, [4, 3, 2, 3, 4, 3, 1, 3, 3, 2, 1, 3, 3, 2])
    plinth(p, 16, 4, 10, 1, LOAM, [1])
    p.stamp(6, 3, """
        .........ee...ee
        .......eeffdeefe
        .....ededddfdde
        ....44eeeddeddd54
        ..445443eddc354443
        .4533334ddc23445533
        34334e33cc4333432233
        .33ecdf3334eee33233
        ...dee43334edd3322
        .....3323333322
        .......222222
    """, inks(LOAM, LEAF))
    for i in range(12):
        y = 10+i//2
        for j, x in enumerate((4+i, 27-i)):
            for k in (0, 4, 8):
                p.dot(ASH[5-j], x, y+k)
                p.dot(BARK[1], x, y+k+3)
    for x, y in ((4, 10), (14, 15), (25, 10)):
        strut(p, x, y, x, y+13, ASH)
    return p.rim(LOAM[0])


def garden():
    p = Pen()
    plinth(p, 16, 12, 14, 4, ASH, trim=BARK)
    plinth(p, 16, 13, 12, 1, LOAM, [1])
    # The three species are individually placed to leave a dark path between beds.
    for x, y in ((12, 4), (17, 7), (22, 9)):
        p.stamp(x, y, """
            ...5
            .4544.4
            45434.55
            .3434253
            ..43233
            .e3c3ed
            efd3efd
            .cc33c
            ...2
        """, inks(LEAF, RUBY))
    for x, y in ((7, 10), (12, 13), (17, 15)):
        p.stamp(x, y, "....4 .5.34 4525334 .32323 ..2eed ..dec ...c", inks(LEAF, ROOT))
    for x, y in ((3, 14), (7, 17), (12, 20)):
        p.stamp(x, y, ".45344 45f5543 34e5433 .34232 ..222", inks(LEAF, JADE))
    return p.rim(LOAM[0])


def board():
    p = Pen()
    plinth(p, 16, 12, 14, 4, ASH)
    strut(p, 23, 5, 23, 18, BARK)
    # Chute and moving cutter above the scored end-grain board.
    strut(p, 10, 5, 27, 5, OAK)
    p.stamp(10, 8, """
        45544444333444
        55333344333343
        54333344333343
        54333443333443
        54334433334443
        54344333344443
        .6555555555554
        ..66666666665
    """, inks(IRON))
    p.dot(IRON[1], 12, 10, 13, 10, 23, 10)
    p.stamp(5, 13, """
        ....dd.ee
        ..ededeed
        ..deeccb
        ...b5644
        ...45433
        ..45432..5544
        .33432...4332..54
        .c432..5..22...43
        ..2...344..ee
        ......322.dddc
    """, inks(ROOT, LEAF))
    p.line(OAK[3], 18, 24, 23, 21)
    p.line(OAK[5], 18, 23, 23, 20)
    return p.rim(BARK[0])


def pot():
    p = Pen()
    for x in (3, 9, 16):
        p.stamp(x+3, 2, ".5 5 4 .5 ..5 .4", inks(IRON))
    strut(p, 24, 4, 18, 14, OAK)
    for x in (2, 23):
        p.stamp(x, 14, "4444444 5222222 3....32 3222222 2333332", inks(IRON))
    column(p, 16, 11, [(8, 4), (10, 5), (11, 3), (11, 2), (11, 1), (10, 3), (10, 2), (10, 3),
                       (10, 3), (10, 3), (10, 3), (10, 2), (9, 2), (9, 2), (8, 2), (7, 1)], IRON)
    p.stamp(6, 10, """
        .....5555555555
        ..5544322222223455
        .5432deefffddeede24
        543deefqqffgddgged34
        43defffppeeeffggfed3
        .344ddeeedffffeddd3
        ..3444444444444443
        ....333333333333
    """, inks(IRON, EMBER, LEAF))
    p.line(IRON[5], 8, 17, 23, 17)
    p.dot(IRON[5], 9, 19, 22, 19, 8, 21)
    p.line(IRON[4], 9, 20, 9, 22)
    p.box(IRON[1], 9, 26, 3, 2)
    p.box(IRON[1], 20, 26, 3, 2)
    return p.rim(SLATE[0])


def feast():
    p = Pen()
    for x, y in ((4, 16), (24, 13), (13, 20)):
        strut(p, x, y, x, y+9, BARK)
    for i in range(28):
        y = 15 - min(i//2, 7) + max(0, (i-14)//2)
        # Short red linen cloth with ivory check, sloping in the direction of the table.
        end = 16+min(i, 27-i)//2
        x = 2+i
        for j in range(y, end+1):
            u, v = (i+2*j)//5, (i-2*j)//5
            p.dot((IVORY[5], RUBY[4], RUBY[3], RUBY[2])[(u%2)+2*(v%2)], x, j)
        p.box(RUBY[2 if i > 13 else 3], x, end+1, 1, 3)
        p.dot(IVORY[4], x, end+3)
    p.stamp(9, 7, """
        ....344544
        ..455355243
        .45544354333
        .543334323211
        43232232211gg
        15544433221gg
        .155555554443
        ...33333333
    """, inks(ASH, IVORY))
    for x, y in ((5, 12), (19, 14), (12, 18)):
        p.stamp(x, y, ".eeedd. 5efgpee5 45555554 .333333", inks(IVORY, LEAF, ROOT))
    for x, y in ((7, 6), (23, 4)):
        p.stamp(x, y, ".f. efe .d. 655 655 654 443 232", inks(IVORY, EMBER))
    return p.rim(BARK[0])


def large():
    return {"soil": soil(), "heap": heap(), "garden": garden(), "board": board(), "pot": pot(), "feast": feast()}
