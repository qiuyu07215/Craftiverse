"""Abstract game resources and teal industrial machinery. No numbers or letters baked into the art."""
from pixels import (EMBER, GILT, ICE, IRON, JADE, RUBY, VIOLET, Pen, inks,
                    cube, ramp, shift, sprite, tile)
from industry import SLATE
from blocks import COPPER
from props import column, pipe, plinth

NICKEL = ramp("172332 253746 3b5562 54717b 82a2a7 bcd2cd edfbec")
SALT = ramp("31384e 4c5369 73899b 9fb8c9 c6e0e8 e4f5f1 fffff9")
TAILINGS = ramp("362332 594039 77523d 9f734c bf905c dfb16c f4d697")
LIME = ramp("233226 39511c 56751f 89ab24 bbd739 e3f96d fcffb2")
COBALT = ramp("122045 163876 215ba9 3388d9 6ebffc b2edff efffff")


def minerals():
    return {
        "salt": sprite("""
            .......123
            ......15651
            ......16651
            ..122.14431.12
            ..16511121.1561
            ..1541565311541
            ..1331655311321
            .3212255431431
            15651143324551
            14543533214331
            .12211..2.121
            .....32....3
        """, inks(SALT)),
        "clump": sprite("""
            ......000
            .....05640
            ...00455430
            ..0544342300
            ..05333104540
            .0432221154320
            05632100343210
            04521154022200
            .01214543000530
            ..010443210.210
            ....032210
            .....0000
        """, inks(COPPER)),
        "shard": sprite("""
            ............00
            ..........0050
            ........005650
            ......00565540
            ....005665ed30
            ...056655ed30
            ...0655eed430
            ..0555edd4300
            ..055ed4430
            ..04de4430
            .03de4430
            .0ee3320
            03d3200
            02200
            000
        """, inks(IRON, COPPER)),
        "dirty": sprite("""
            ......0...2
            ....00430
            ...05643c0.30
            ..0d3342b0
            ..032c23220
            .0c5b2325430
            03d3255212cd0
            03322d211322210
            01221111001110
            .0000..0..2.
            ...2..3
        """, inks(TAILINGS, SLATE)),
        "powder": sprite("""
            ........43
            ......34543
            .....4564442
            ..34454455434
            .4554433343442
            354334544343322
            24333233323221
            .22122221211..3
            4..2.1.....32
        """, inks(IRON)),
    }


def gases():
    # Distinguish a twin ampoule, a round blue reservoir, a ribbed green cartridge and a tall flask.
    return {
        "hydrogen": sprite("""
            ...111...111
            ..34543.34543
            ...232...232
            ...141...141
            ..45543.45543
            .45gffe45gffe3
            .5gfedd5gfedd3
            .5gecfe5gecfe3
            .4edcec4edcec2
            .3432333432332
            .1cdecc1cdecc1
            ..3ddd2.3ddd2
            ..22222.22222
        """, inks(IRON, JADE)),
        "oxygen": sprite("""
            .....1111
            ....345543
            ....233332
            .....4543
            ....2eeee2
            ...4fgffed2
            ..4fggffeed2
            .4fgffdcdedd2
            .4ggfdcfeedc2
            .4gfdceddcdc2
            .3fdcdecbdcc2
            ..2ecddcccb1
            ...2edcccc1
            ....344332
            ....122221
        """, inks(IRON, COBALT)),
        "chlorine": sprite("""
            ....222222
            ...45555543
            ...33333332
            ....bdddcb
            ...dfffeeed
            ..dfgfffeedc
            ..efeeededdc
            ..efeffdeddc
            ..efeeddeddc
            ..efeedddcdc
            ..efecddcccb
            ..deecdbcccb
            ..cdcccbccbb
            ...34444432
            ....222222
        """, inks(NICKEL, LIME), x=1),
        "hcl": sprite("""
            ....455554
            ....122221
            .....5443
            .....5443
            .....54c3
            ....54cd32
            ....54ecb2
            ...55cdccb2
            ...5feddccb
            ..5feddeedc2
            ..5gfeedded2
            .5ffeddcdecc2
            .4eedccccbbb2
            23433333333221
            .112222222211
        """, inks(IRON, VIOLET)),
    }


def small():
    return {**minerals(), **gases()}


def wind():
    p = Pen()
    plinth(p, 16, 23, 6, 1, NICKEL)
    column(p, 16, 10, [(2, 4)]*10+[(3, 4)]*5+[(4, 3), (4, 2)], IRON)
    p.box(JADE[3], 13, 22, 6, 2)
    p.box(JADE[5], 13, 22, 2, 2)
    # Three asymmetric swept blades with wide roots, narrowing towards the tips.
    p.stamp(2, 2, """
        .............5
        ............654
        ...........6654
        ...........6544
        ...........6543
        ...........5543
        ...........4543
        ...........4433
        ...........3333
        .........5543334
        ......55566655455555
        ....555655444345666665
        ..65555443...34455566655
        .555443.......33444455565
        5443.............233344555
        ....................2233445
    """, inks(IRON))
    p.stamp(12, 10, ".4554. 45fgf4 4fgge4 3eedc3 .3222.", inks(NICKEL, JADE))
    p.dot(JADE[4], 15, 4, 6, 14, 24, 15)
    return p.rim(SLATE[0])


def enrich():
    # Deep hopper and staggered, bright mesh screens, with ore still visible at the rim.
    p = Pen()
    plinth(p, 16, 13, 12, 5, NICKEL, trim=JADE)
    for x in (5, 23):
        p.box(SLATE[1], x, 8, 4, 14)
        p.box(IRON[4], x, 8, 2, 14)
    column(p, 16, 8, [(10, 3), (9, 2), (8, 2), (7, 1), (6, 2), (5, 1)], SLATE)
    for i in (19, 16, 13):
        column(p, 16, i, [(7, 4), (8, 3), (7, 1)], JADE)
        for x in (10, 14, 18):
            p.line(IRON[5], x, i, x+2, i+1)
    p.stamp(3, 2, """
        .........fggfe..44
        ......54effeedd45543
        ....65444ddccee53433
        ..66555333322233232344
        65544222233222333222334455
        55445555555555555544443333
        .322222222222222222222211
    """, inks(NICKEL, COPPER))
    p.stamp(13, 22, "444443 311113 2decd2 .1211", inks(NICKEL, GILT))
    return p.rim(SLATE[0])


def reservoir(p, x, y, h, color):
    """A glass sight tube. Its shoulders and the bubbles are not a downscaled model."""
    column(p, x, y, [(3, 4), (4, 3), (4, 2)], NICKEL)
    column(p, x, y+3, [(3, 4)] + [(4, 3)]*(h-8) + [(3, 2)], color)
    p.line(color[5], x-3, y+4, x-3, y+h-6)
    p.dot(color[6], x-2, y+4, x, y+6, x+1, y+h-6)
    column(p, x, y+h-3, [(4, 4), (4, 3), (3, 2)], NICKEL)


def split():
    p = Pen()
    plinth(p, 16, 14, 12, 4, NICKEL, trim=COBALT)
    pipe(p, [(7, 11), (7, 6), (10, 4), (21, 4), (24, 6), (24, 11)], IRON)
    reservoir(p, 7, 8, 16, COBALT)
    reservoir(p, 24, 8, 16, JADE)
    p.stamp(12, 7, """
        ....55
        ...5653
        ..5653
        .5653
        5655555
        55555554
        ...5554
        ..554
        .554
        .53
        3
    """, inks(GILT))
    p.stamp(12, 20, "...4 ..454 .45444 45gf343 4fede33 .34332 ..322", inks(COBALT, ICE))
    return p.rim(SLATE[0])


def purify():
    p = Pen()
    plinth(p, 16, 14, 12, 4, NICKEL, trim=JADE)
    # Tall vat, ceramic filter layers and a clear water level with bubbles.
    column(p, 16, 6, [(9, 3)]*14, JADE)
    p.box(NICKEL[2], 7, 8, 2, 14)
    p.box(NICKEL[3], 23, 8, 2, 14)
    p.box(ICE[2], 10, 10, 12, 7)
    p.stamp(10, 10, """
        434444344334
        355433344433
        355334433332
        353343533552
        343334333332
        343533355322
        233433333222
    """, inks(ICE))
    for y in (17, 20, 23):
        column(p, 16, y, [(9, 4), (9, 2), (8, 1)], NICKEL)
        p.line(JADE[4], 14, y+1, 19, y+1)
    column(p, 16, 4, [(7, 5), (9, 4), (10, 3), (10, 2), (9, 2)], NICKEL)
    p.stamp(11, 2, ".4444444 455555554 432222222 344444443", inks(JADE))
    p.line(IRON[6], 8, 6, 12, 6)
    return p.rim(SLATE[0])


def crusher():
    p = Pen()
    # Red flywheel on the side of an asymmetric jaw crusher.
    plinth(p, 16, 14, 12, 4, SLATE, trim=JADE)
    p.stamp(4, 4, """
        555555554........455554
        543333343........433343
        .43222243.......4432243
        .432212443......4332143
        .4322112443....43322143
        ..432211243....4322143
        ..4322112443..43321143
        ...432211243.44321143
        ...432211244343221143
        ....4322112434321143
        ....4332112423211143
        .....43321142321143
        .....44321123211143
        .....34433223233343
        .....23333444433333
        ......223222222223
    """, inks(NICKEL))
    for i in range(4):
        p.line(IRON[5], 12+i, 6+i*2, 13+i, 6+i*2)
        p.line(IRON[5], 19-i, 6+i*2, 20-i, 6+i*2)
    p.stamp(4, 14, """
        ...55555
        ..5433344
        .542222234
        54214341233
        4314fff3123
        4314edc3123
        43233333223
        .332222223
        ..2333333
        ...22222
    """, inks(RUBY, IRON))
    p.stamp(16, 19, "54444443 33333332 21212121 21212121 11111111", inks(JADE))
    return p.rim(SLATE[0])


def electric():
    top = """
        35555555555553
        55222222222255
        52233333333225
        523334eee43325
        52334efgfe4325
        52334fgggf4325
        52334efgfe4325
        523334eee43325
        52333333333325
        52221212121225
        52321212121325
        52333333333325
        55222222222255
        35555555555553
    """
    door = """
        55555444445555
        42111111111124
        41eeeeeeeeee14
        41111111111114
        41233333333214
        41311111111314
        4131mnnoon1314
        4131oopqqo1314
        4131pqqqqp1314
        41312222221314
        41233333333214
        41111111111114
        45444444444454
        33333333333333
    """
    vents = """
        55555444445555
        42111111111124
        41eeeeeeeeee14
        41111111111114
        41333133133314
        41313133131314
        41313133131314
        41313133131314
        41313133131314
        41313133131314
        41333133133314
        41111111111114
        45444444444454
        33333333333333
    """
    return cube(tile(top, inks(shift(NICKEL, 1), JADE)), tile(door, inks(NICKEL, JADE, EMBER)),
                tile(vents, inks(shift(NICKEL, -1), shift(JADE, -1))), SLATE[0])


def factory():
    p = Pen()
    # A bank of three parallel smelting bays with a pitched clerestory and unequal stacks.
    plinth(p, 16, 15, 12, 3, SLATE)
    for x, y in ((22, 2), (27, 5)):
        column(p, x, y, [(2, 5), (2, 2), (2, 3), (2, 3), (2, 2), (2, 4), (2, 3),
                         (2, 2), (2, 3), (2, 3), (2, 3)], NICKEL)
        p.box(JADE[4], x-2, y+2, 4, 1)
    for x, y in ((19, 8), (11, 11), (3, 14)):
        for j in range(9):
            p.box(NICKEL[2], x+j, y+2-j//3, 1, 13)
            p.box(NICKEL[5], x+j, y+2-j//3, 1, 1)
        p.stamp(x, y, """
            ......555
            ...555eee
            555eeeeee
            eeeeeeddd
            333333333
            421111124
            413333314
            413nnn314
            413ppp314
            413333314
            411111114
            454444454
            222222222
        """, inks(NICKEL, JADE, EMBER))
    p.line(IRON[5], 4, 17, 10, 15)
    return p.rim(SLATE[0])


def evap():
    p = Pen()
    plinth(p, 16, 17, 10, 3, SLATE, trim=JADE)
    for y in (17, 12, 7, 2):
        plinth(p, 16, y, 8, 5, COPPER, [5, 3, 3, 3, 2])
        for i in range(4):
            p.dot(COPPER[1], 12+i, y+7+i//2, 18+i, y+9-i//2)
    p.stamp(10, 3, "....ee ...eeffe .deeffffec ceedddeedcc .cddeedcc ...cddc .....c", inks(COPPER, ICE))
    pipe(p, [(9, 9), (6, 10), (6, 21), (9, 23)], NICKEL)
    p.line(JADE[3], 23, 7, 23, 24)
    p.dot(JADE[5], 23, 9, 23, 11, 23, 19)
    return p.rim(SLATE[0])


def brine():
    p = Pen()
    # Low, open tank, two rods and a lime sight glass. The waterline breaks around the rods.
    plinth(p, 16, 10, 14, 6, NICKEL, [4, 2, 3, 3, 2, 1], trim=LIME)
    plinth(p, 16, 11, 12, 1, COBALT)
    p.line(ICE[5], 6, 17, 12, 20, 15, 20)
    p.line(ICE[5], 15, 14, 22, 17)
    for x, y in ((9, 6), (21, 4)):
        column(p, x, y, [(2, 5), (3, 3), (3, 2), (2, 3), (2, 4), (2, 4), (2, 3),
                         (2, 3), (2, 3), (2, 3), (2, 2)], NICKEL)
        p.box(LIME[4], x-2, y+3, 4, 2)
        p.dot(LIME[6], x-2, y+3)
    p.stamp(12, 8, "....5 .5.4 .4 ...56 4..4 ..3 .54", inks(ICE))
    p.stamp(12, 18, "..45 .4654 455443 444343 .3332", inks(LIME))
    return p.rim(SLATE[0])


def infuse():
    p = Pen()
    plinth(p, 16, 16, 10, 4, NICKEL, trim=VIOLET)
    # Branched channel and separate viewports for the two input streams.
    pipe(p, [(6, 6), (6, 4), (13, 4), (16, 8), (19, 4), (26, 4), (26, 6)], NICKEL)
    pipe(p, [(6, 17), (6, 20), (13, 20), (18, 20), (26, 20), (26, 16)], NICKEL)
    reservoir(p, 6, 6, 12, JADE)
    reservoir(p, 26, 6, 12, LIME)
    p.stamp(11, 7, """
        ....ef
        ...fggf
        ...fggf
        ...eeed
        ...eeed
        ..455443
        .45554433
        .55444332
        5543333332
        6543333332
        6533332232
        5433222221
        5433222221
        .43322211
        .34322111
        ..332211
        ..eeeeee
        ..ddccdd
    """, inks(VIOLET, NICKEL))
    p.dot(VIOLET[6], 13, 15, 14, 14, 15, 20, 18, 19)
    return p.rim(SLATE[0])


def inject():
    p = Pen()
    # Opposed banks, a central pressure chamber and two heavy side pistons.
    plinth(p, 16, 16, 10, 4, NICKEL, trim=JADE)
    plinth(p, 16, 7, 8, 10, NICKEL)
    column(p, 16, 3, [(4, 5), (5, 3), (5, 2), (4, 1), (4, 3), (4, 3),
                      (4, 2), (4, 1), (5, 4), (5, 2)], VIOLET)
    p.box(NICKEL[1], 11, 13, 10, 10)
    p.box(VIOLET[2], 12, 14, 8, 8)
    p.stamp(12, 14, "....54 ...564 ..5643 .5643 .543. 442 32 1", inks(COPPER))
    for x in (2, 23):
        p.box(IRON[1], x, 15, 7, 6)
        p.box(IRON[4], x, 16, 7, 2)
        p.box(IRON[2], x, 19, 7, 1)
    for x in (4, 27):
        column(p, x, 12, [(2, 4), (2, 3), (2, 3), (2, 2), (2, 2), (2, 4), (2, 3),
                          (2, 2), (2, 4), (2, 2), (2, 2)], NICKEL)
        p.line(JADE[4], x-1, 14, x-1, 20)
    return p.rim(SLATE[0])


def large():
    return {"wind": wind(), "enrich": enrich(), "split": split(), "purify": purify(),
            "crusher": crusher(), "electric": electric(), "factory": factory(), "evap": evap(),
            "brine": brine(), "infuse": infuse(), "inject": inject()}
