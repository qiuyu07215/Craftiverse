"""Create-inspired machines built around shafts, teeth, stamped brass and exposed working parts."""
from pixels import (BARK, BRASS, EMBER, GILT, ICE, IRON, JADE, OAK, ROCK, RUBY, Pen, inks,
                    ramp, sprite)
from props import column, fire, plinth, strut
from industry import SLATE

BELT = ramp("191725 2b2130 3f3037 5c4543 80594b a1765c c99a71")


def small():
    return {
        "sheet": sprite("""
            ........000
            ......005650
            ....005566550
            ..005555655550
            005555565544440
            0654456554444430
            0354455544443320
            .03555544433220
            ..035554332200
            ...035433200
            ....033200
            .....000
        """, inks(IRON)),
        "alloy": sprite("""
            ........000
            ......0055500
            ....0056655550
            ..00555nppn4430
            .0555npeeen4310
            0544npffeep3210
            04344nffeep210
            034444nppn210
            023334333210
            .012343210
            ...01110
            ....000
        """, inks(BRASS, JADE, GILT)),
        "frame": sprite("""
            ........00000
            .......0666ee0
            ......065554430
            .....06541111430
            ....06541....140
            ...06e41....1420
            ..06e41....1420
            .06541....1420
            06541....1420
            054111111420
            04334444420
            .0222ee220
            ..0000000
        """, inks(IRON, BRASS)),
        "module": sprite("""
            ........00000
            .......0ggg440
            .....55fffeddd0
            ...5.5433355bdb0
            ...555444343bdb0
            ...54bffb434bcb0
            .5543foof455bb0
            .5533fppf433b0
            0ged4beeb3350
            0fd4544333550
            0dd455433cc0
            .0ccd44bcc0
            ..0bbbbb00
            ...00000
        """, inks(BRASS, IRON, JADE)),
        "ironDust": sprite("""
            .........e
            ........ed
            ....e..dee..d
            ....de.dfe.dd
            ...deddffedefd
            ...defeffffeed
            ..deeffggffedc
            ..cddfffgffdc
            ....0056500...4
            ...045455543
            .0055554333340
            054434334333230
            032333211122210
            .0111000000000
        """, inks(IRON, EMBER)),
        "wheel": sprite("""
            .....00000
            ...005554400
            ..04533333440
            .0432..3..2340
            .03243.3.43230
            053.243332..230
            043..3bbb3..230
            043333bfe333330
            033..3bdc3..230
            .032.233323.20
            .02432.3.23320
            ..02333333220
            ...c0222220c
            ..egffdddefggd
            .cdcceffffdcc
        """, inks(OAK, ICE)),
    }


def wheel():
    p = Pen()
    # Wide side paddles seen obliquely behind a lattice of oak spokes.
    for x, y, w, h in ((11, 2, 10, 4), (19, 5, 7, 5), (23, 11, 6, 7),
                       (22, 18, 6, 5), (16, 22, 7, 4), (5, 20, 6, 5), (3, 5, 7, 5)):
        p.box(BARK[1], x, y, w, h)
        p.box(OAK[3], x, y+1, w-1, h-2)
        p.line(OAK[5], x, y, x+w-2, y)
        p.dot(IRON[4], x+w-2, y+1)
    strut(p, 11, 4, 11, 24, OAK)
    strut(p, 4, 12, 22, 12, OAK)
    for i in (0, 1, 2):
        p.line(OAK[4-i], 6+i, 7, 19+i, 20)
        p.line(OAK[4-i], 6+i, 20, 19+i, 7)
    # The outer bands are hand-stepped, with an open annulus.
    p.stamp(2, 3, """
        ........5555555
        .....5554444444333
        ....554433333333332
        ...5443322...2222322
        ..54432.........22322
        .54432...........2232
        .5432.............2322
        .543..............2332
        5542...............2322
        5432...............2322
        5432...............2322
        5432...............2322
        5432...............2322
        4532...............2322
        .543..............2332
        .5432.............2322
        .45432...........2232
        ..45432.........22322
        ...4543322...2222322
        ....454433333333332
        .....4444433333222
        ........3332222
    """, inks(OAK))
    p.stamp(9, 10, """
        ..55555
        .54dfed3
        54defed33
        54dffcbb3
        44decbbb3
        .4332222
        ..33222
    """, inks(BRASS, IRON))
    p.stamp(2, 22, """
        .e...............d......dd
        ...ef..d........efg....d
        .fgffeddd...efgfefffede
        deeeeefgfeefggedddeefggfed
        .cdccdeeeffedddcccccddddeed
        ....ccdddeeddcc.....cc
        ........ccccc
    """, inks(IRON, ICE))
    return p.rim(SLATE[0])


def roller():
    p = Pen()
    plinth(p, 16, 15, 12, 3, SLATE, trim=BRASS)
    plinth(p, 16, 17, 8, 1, IRON)
    for x in (5, 23):
        strut(p, x, 7, x, 21, BARK)
        p.box(BRASS[4], x, 18, 3, 2)
    plinth(p, 16, 2, 10, 5, BARK, trim=BRASS)
    p.stamp(10, 4, ".....44 ...45544 .455665544 344555543332 .223433332 ...22332 .....2", inks(IRON))
    column(p, 16, 10, [(4, 5), (5, 4), (5, 3), (4, 2)], BRASS)
    column(p, 16, 14, [(3, 4), (3, 3), (3, 4), (3, 3)], IRON)
    column(p, 16, 18, [(6, 5), (7, 4), (7, 3), (7, 2), (6, 1)], IRON)
    p.line(IRON[6], 10, 23, 15, 25, 22, 22)
    p.dot(GILT[5], 8, 22, 23, 22, 13, 26, 21, 24)
    return p.rim(SLATE[0])


def crush():
    p = Pen()
    for x, y in ((13, 3), (2, 12)):
        for dx, dy in ((5, -1), (11, 0), (14, 4), (15, 9), (12, 13), (6, 14), (0, 10), (-1, 5), (1, 1)):
            p.stamp(x+dx, y+dy, "554 443 332", inks(ROCK))
        p.stamp(x, y, """
            .....55444
            ..545443334443
            .54453333223342
            .433443322221321
            5554344332321131
            543444aaaa3322221
            43343aeffeb331221
            53243aeccdba32311
            34443aebbdba32121
            543233addba23221
            .434433aa3231221
            .34334423321321
            ..332342211122
            ...331223321
            .....22211
        """, inks(ROCK, BRASS))
        p.stamp(x+1, y+12, ".1133..13 ..232233333 ..33221332 ....21122", inks(SLATE))
    p.dot(ROCK[4], 4, 6, 9, 5, 21, 23, 22, 24, 25, 20, 26, 19)
    p.dot(ROCK[6], 5, 6, 10, 4, 21, 22, 25, 19)
    return p.rim(SLATE[0])


def fan():
    p = Pen()
    plinth(p, 14, 4, 12, 13, BARK, trim=IRON)
    p.stamp(3, 8, """
        ...333333333
        ..45555555543
        .4552222222543
        454221111122433
        442110000011233
        431100000001132
        431100000001132
        431100000001132
        431100000001132
        431100000001132
        442110000011233
        454221111122433
        .4552222222543
        ..34444444432
        ...222222222
    """, inks(IRON))
    p.stamp(5, 10, """
        ..6554
        ..5543...4
        ...543..54
        4...43.554
        554.55554
        4555dfd34
        .344ded44554
        ..55433.4554
        .555.43...44
        .54..443
        .4...454
        ......44
    """, inks(BRASS, IRON))
    fire(p, 20, 12)
    p.line(IRON[3], 20, 22, 28, 22)
    p.line(IRON[5], 19, 23, 27, 23)
    return p.rim(SLATE[0])


def mixer():
    p = Pen()
    # The rotating cage sits inside the rim. The brass basin is wider at its rolled lip.
    strut(p, 22, 5, 22, 25, BARK)
    column(p, 15, 17, [(9, 3), (11, 4), (12, 5), (12, 3), (11, 2),
                       (11, 3), (11, 3), (10, 3), (10, 3), (9, 2),
                       (8, 2), (7, 1)], BRASS)
    p.box(BRASS[1], 6, 18, 18, 2)
    p.box(JADE[3], 7, 19, 16, 1)
    p.stamp(9, 10, """
        .....454
        .....454
        ...4555544
        ..543323344
        .54..43..43
        54..54...433
        53..54....33
        43..43...432
        .43..43.432
        ..43.43432
        ...444432
    """, inks(IRON))
    p.line(BRASS[5], 6, 21, 23, 21)
    p.line(BRASS[2], 8, 26, 21, 26)
    strut(p, 12, 5, 26, 5, OAK)
    column(p, 15, 2, [(6, 5), (8, 4), (8, 3), (8, 2), (7, 1), (5, 2),
                      (5, 4), (5, 3), (4, 2)], SLATE)
    p.line(BRASS[4], 8, 4, 21, 4)
    for x in (9, 13, 17, 21):
        p.box(BRASS[3], x, 3, 2, 3)
        p.dot(BRASS[6], x, 3)
    return p.rim(SLATE[0])


def deployer():
    p = Pen()
    # An articulated brass gripper with three fingers, raised thumb and an exposed cuff pin.
    plinth(p, 21, 2, 8, 5, BARK, trim=BRASS)
    for i, tone in enumerate((1, 4, 5, 4, 3, 2, 1)):
        p.line(IRON[tone], 19+i, 9, 11+i, 17)
    p.stamp(10, 9, """
        ......55
        .....5643
        ....565543
        ...56545443
        ..5653444543
        .565334534543
        .4533453334543
        ..334533333454
        ...3533432344
        ....33322334
        .....222233
        ......2222
    """, inks(BRASS))
    p.stamp(2, 11, """
        ......54
        .....5642
        .....5532
        ....554321
        ...55443421
        ...543444421
        .554433454421
        56421544435432
        54215544334332
        32.15431233432
        ...5431.443332
        ..5642.5543232
        ..542.5442.2431
        ..21.5542.4532
        .....432.5542
        .....21..432
        .........21
    """, inks(GILT))
    p.stamp(15, 11, ".111. 1efed 1fgfc 1dec1 .111.", inks(BRASS, IRON))
    return p.rim(SLATE[0])


def assembly():
    p = Pen()
    for x, y in ((5, 22), (22, 18), (14, 20)):
        strut(p, x, y, x, y+6, SLATE)
    for i in range(26):
        y = 19-i//3
        x = 3+i
        p.box(BELT[2], x, y, 1, 8)
        p.box(BELT[4] if i % 4 else BELT[1], x, y, 1, 4)
        p.dot(BELT[5], x, y+4)
        p.dot(BELT[0], x, y+7)
    for x in (3, 13, 23):
        p.stamp(x, 22-(x-3)//3, ".232. 34dd3 3ded2 2dd22 .121.", inks(SLATE, BRASS))
    for x in (4, 21):
        y = 7 if x == 4 else 2
        strut(p, x, y, x, y+11, BARK)
        column(p, x+4, y, [(3, 5), (4, 4), (4, 3), (4, 2), (3, 1)], BRASS)
        column(p, x+4, y+5, [(2, 4), (2, 4), (2, 3), (2, 2)], IRON)
    p.stamp(5, 15, "...55 .55554 5434432 332222", inks(IRON))
    p.stamp(13, 12, "..55 .45534 54bb54 54cc34 .3433 ..33", inks(BRASS, IRON))
    p.stamp(22, 11, ".55. 56654 5ege4 44d32 .332", inks(BRASS, JADE))
    return p.rim(SLATE[0])


def train():
    p = Pen()
    # Emerald shunter. Separately stepped roof, cab, lamp, chimney, connecting rod and hubs.
    p.stamp(2, 6, """
        .................6555555554
        .................5433333333
        .....455555......1111111111
        .....333333.......eeeeeddd
        ......4332........ebfffebd
        ......4332..554...ebfgfebd
        ......2332..232...ebffdebd
        ....55555555555555ebccbeed
        ...454ddddeeddddddeeeeeedd
        ..454eeedeeedeeddeeccccccd
        ..344dddddeddedeededdddccd
        ..334cccddcccddccceeddcccd
        ..223bbbbbbbbbbbbeeccccccd
        .4333222222222222222222222
        344444444444444444444444443
        .11111111111111111111111111
        331.3333..33333..333333
        221.2222..22222..222222
    """, inks(SLATE, JADE))
    p.stamp(2, 14, ".554. 56664 46654 .432.", inks(GILT))
    for x in (5, 13, 21):
        p.stamp(x, 21, ".3443. 453334 43dd32 33dc32 233332 .2222.", inks(RUBY, IRON))
    p.line(IRON[5], 7, 24, 24, 23)
    p.line(IRON[2], 7, 25, 24, 24)
    p.stamp(6, 2, ".......544 ....455543 ..45543 .4433 333", inks(IRON))
    p.line(BRASS[4], 7, 15, 19, 15)
    p.line(BRASS[5], 7, 19, 27, 19)
    return p.rim(SLATE[0])


def large():
    return {"wheel": wheel(), "roller": roller(), "crush": crush(), "fan": fan(), "mixer": mixer(),
            "deployer": deployer(), "assembly": assembly(), "train": train()}
