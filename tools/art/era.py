"""Small materials and detailed working parts for the industrial campaign."""
from pixels import (BARK, BRASS, EARTH, EMBER, GILT, ICE, IRON, JADE, LEAF, OAK, ROCK, RUBY,
                    VIOLET, Pen, inks, ramp, sprite)
from props import column, lamp, pipe, plinth, spark, strut, window
from industry import SLATE, CLAY
from materials import AQUA

COPPER = ramp("421e2c 702f29 9e4231 cb653b e58654 ffb67c ffe1ae")
LINEN = ramp("362537 694439 977052 c5a16c e7ce92 ffe8b5 ffffdf")
ZINC = ramp("132833 244249 38645b 658e79 97b195 b4d3ab e6f5cf")
AZURE = ramp("191c39 2c3861 3c598e 5386c0 80b2db b4dcf3 efffff")
TIN = ramp("232139 414460 636488 8c91ac b0b4bf d6d0cb fff8dd")


def small():
    return {
        "sickle": sprite("""
            ....000000
            ..005666540
            .05443234540
            03200..02450
            00......0240
            ........0240
            .......00430
            ......045320
            .....bfc000
            ....becb
            ...bdbb
            ..becb
            .bfcb
            bdbb
            .bb
        """, inks(ROCK, OAK)),
        "gemPick": sprite("""
            .....00000..bb
            ...00566650beb
            .00554334540cb
            0453200033430
            0200...b023440
            00....bfc02340
            ......bdb.01340
            .....bepb..0240
            ....bfdb...0230
            ...becb....0120
            ..bdcb......010
            .bfcb.......00
            bpcb........0
            bcb
            .b
        """, inks(AQUA, BARK, GILT)),
        "copper": sprite("""
            .......00000
            .....00566650
            ...00565554450
            ..0655444465320
            .05544456643220
            065555654333210
            04556643332100
            024433332100
            0123432100
            .0012200
            ...000
        """, inks(COPPER)),
        "rotor": sprite("""
            .....000...00
            ....05650.0fe0
            ....045500fec0
            ....03440ecb0
            .000.0241420
            05654030ccb000
            0454330fgdb5640
            .01223bfecb4320
            ..0000bbcc2110
            ....052010000
            ...05db0340
            ..0fcb.04530
            .0edb..03540
            .0bb....010
            ..0......0
        """, inks(BRASS, IRON)),
        "relay": sprite("""
            ........0000
            .....00056540
            ...00565653650
            ..056665546530
            ..05663665bb0
            .0556631150
            .046566ea60
            .3566abdb50
            0566aeef540
            04666562540
            03555335530
            .0345655320
            .024543210
            ..011100
            ...00
        """, inks(LINEN, JADE)),
        "zinc": sprite("""
            .....0000
            ....056650.00
            ...05645300450
            ..005442115340
            .0664421343420
            05432334333120
            0432156552120
            0220544365440
            .105533254320
            .034321223210
            ..0220022100
            ...00..000
        """, inks(ZINC)),
        "certus": sprite("""
            .......00
            ......0650
            .....065540
            .....065340
            ....0654340
            ....0654330.0
            .00.0554320050
            06400544310550
            06540534305430
            .0540533255320
            .043403154320
            ..0324252310
            ...02153210
            ....011100
            .....000
        """, inks(ramp("24213c 3e4574 6178ab 8bafe3 c3ddfd e3f3ff ffffff"))),
        "osmium": sprite("""
            .......00000
            ......0566540
            ...0000443430
            ..06653044220
            .0555421542100
            .04332213444530
            055220565344320
            04411044432210
            0320053322100
            .0103431110
            ...0211000
            ....000
        """, inks(AZURE)),
        "tin": sprite("""
            .......00
            ....0006500
            ...065543530
            ..0544354220
            .054222310440
            .0321655543320
            05555443442120
            0433222321110
            032106554210
            .0000532210
            .....01100
            ......00
        """, inks(TIN)),
    }


def villager():
    # A straw hat with a bent sprig, a teal work coat, ears and a red neckerchief.
    p = Pen()
    p.stamp(4, 2, """
        ....................ll
        ..................lppk
        .................lpok
        .......4555544..lok
        .....45665554443n
        ....4655554433323
        ....5544543333322
        ...4eeedddddccbb21
        ..45665555544443321
        .56555665554444333221
        444433333322222222211
        .2211111111111111111
    """, inks(OAK, RUBY, LEAF))
    p.stamp(6, 13, """
        ...12223333322221
        ..1215555554443221
        ..2235422555224321
        .451456005450043244
        .341456005450043233
        ..1125555444443321
        ...21555423334321
        ....122544333221
        ...anpbb22222bbpna
        ..afeppebbbbeeepcba
        .afedbppppepppbbccba
        .aeddcbpppppbddbdcba
        .adccbdbbpbbddcbccba
        ..abbbddbdcddccbbba
        ...b1132222223211b
        ...cdbcbbbbbbccbcc
        ...bccccbbbbbbcccb
    """, inks(EARTH, JADE, RUBY))
    p.box(BRASS[5], 14, 27, 4, 2)
    p.box(BRASS[2], 15, 27, 2, 1)
    return p.rim(BARK[0])


def cottage():
    p = Pen()
    plinth(p, 16, 14, 12, 4, ROCK, [4, 4, 3, 2])
    plinth(p, 16, 10, 12, 6, OAK, [4, 3, 4, 3, 3, 2])
    for x, y in [(5, 15), (14, 19), (25, 15)]:
        p.box(BARK[1], x, y, 2, 7)
        p.line(BARK[3], x, y, x, y+6)
    window(p, 19, 17)
    p.stamp(8, 18, "11111 15431 15431 14321 14351 14321 14321 11111", inks(BARK))
    column(p, 22, 4, [(3, 5), (3, 2), (2, 3), (2, 4), (2, 2), (2, 4)], ROCK)
    # Ridge recedes uphill to the right. Both gable and projecting eaves are visible.
    for i in range(13):
        y = 9 - i//2
        p.line(CLAY[1], 3+i, y+8, 10+i, y, 17+i, y+8)
        for j in range(8):
            p.box(CLAY[4 if i % 4 else 3], 10+i-j, y+j, 1, 2)
            p.box(CLAY[3 if j % 3 else 2], 10+i+j, y+j, 1, 2)
        p.box(CLAY[5], 10+i, y, 2, 1)
    for j in range(8):
        p.box(OAK[4], 10-j, 10+j, j*2+1, 1)
        p.box(BARK[2], 10, 10+j, 1, 1)
    p.line(CLAY[5], 2, 17, 10, 8, 18, 17)
    p.line(BARK[1], 2, 18, 10, 9, 18, 18, 29, 12)
    p.box(JADE[2], 5, 24, 3, 2)
    p.dot(LEAF[5], 4, 24, 6, 23, 7, 24)
    return p.rim(SLATE[0])


def windmill():
    p = Pen()
    plinth(p, 16, 17, 10, 3, ROCK)
    column(p, 17, 9, [(4, 4)]*4+[(5, 5)]*4+[(6, 4)]*5+[(7, 4)]*4+[(8, 3)]*2, LINEN)
    for j in range(7):
        p.box(CLAY[4 if j % 2 else 3], 16-j, 4+j, j+2, 1)
        if j:
            p.box(CLAY[2], 18, 4+j, j, 1)
    p.box(CLAY[1], 10, 11, 15, 2)
    window(p, 14, 22, BARK, BRASS)
    # Four linen sails. Rotate the lattice coordinates, not a rendered bitmap.
    for arm in range(4):
        for v, row in enumerate([".33333333344", "...566666653", "....56665553", ".....4555553", "......111111"]):
            for u, code in enumerate(row):
                if code == ".":
                    continue
                x, y = u+1, -(u//2)+v
                for _ in range(arm):
                    x, y = -y, x
                p.dot((BARK if v == 0 or u == 11 or v == 4 else LINEN)[int(code)], 15+x, 14+y)
    p.stamp(12, 11, ".1111 145541 153321 143321 132211 .1111", inks(BRASS))
    return p.rim(BARK[0])


def steam():
    p = Pen()
    plinth(p, 16, 12, 14, 4, SLATE, trim=BRASS)
    column(p, 23, 3, [(4, 4), (4, 2), (3, 1), (3, 3), (2, 3), (2, 4), (2, 4), (2, 2), (3, 4), (3, 3)], IRON)
    pipe(p, [(24, 12), (24, 18), (14, 20)])
    column(p, 13, 5, [(4, 5), (6, 5), (7, 4), (8, 4), (8, 2), (9, 5), (9, 3)]+
           [(8, 4)]*7+[(9, 3), (9, 2), (8, 2)], COPPER)
    p.stamp(8, 8, """
        .11111
        1566651
        1566051
        1550451
        1344431
        .11111
    """, inks(IRON))
    p.stamp(5, 16, """
        ..444444
        .41111114
        41cdddc114
        31deffec13
        21efggfe12
        2111111112
        .23232322
    """, inks(IRON, EMBER))
    p.stamp(16, 14, """
        ....44444
        ..455533334
        .452..3..234
        .52.4.3.4.23
        45...131...3
        43331fgf1332
        33...1ec1..2
        .32.3.2.2.22
        .32...2..222
        ..233322222
        ....22222
    """, inks(BRASS, IRON))
    p.line(IRON[6], 22, 19, 25, 22, 28, 22)
    p.line(IRON[3], 22, 20, 25, 23, 28, 23)
    return p.rim(SLATE[0])


def generator():
    p = Pen()
    plinth(p, 16, 12, 14, 4, SLATE, trim=GILT)
    # Two bus bars straddle a wound armature. The crank enters from the left.
    for x, y in [(13, 7), (23, 10)]:
        column(p, x, y-4, [(2, 4), (2, 2), (3, 5), (2, 2), (3, 4), (2, 2), (2, 3)], JADE)
    pipe(p, [(7, 18), (7, 12), (13, 10), (24, 13), (24, 18)], BRASS)
    for i in range(12):
        y = 10+i//3
        palette = IRON if i in [0, 1, 10, 11] else COPPER
        for j, c in enumerate((3, 5, 6, 5, 4, 4, 3, 4, 3, 2, 2, 1, 1)):
            p.dot(palette[max(1, c-(i%2))], 12+i, y+j)
    p.stamp(6, 10, """
        ...55555
        .55544445
        5543223345
        5432111234
        4321...123
        421.....12
        321.....12
        3211...112
        2321111122
        .23222222
        ..222222
    """, inks(IRON))
    strut(p, 3, 16, 11, 14, IRON)
    p.stamp(20, 16, "...45 ..465 .465 456665 ...55 ..45 .45 .5", inks(GILT))
    return p.rim(IRON[0])


def motor():
    p = Pen()
    plinth(p, 16, 14, 12, 4, IRON, trim=JADE)
    # Horizontal cylinder with blue-green cooling fins, junction box and long spindle.
    for i in range(14):
        palette = IRON if i in (0, 1, 12, 13) else JADE
        y = 6 + i//3
        for j, base in enumerate((3, 5, 6, 5, 4, 4, 4, 4, 3, 3, 3, 2, 2, 1)):
            p.dot(palette[max(1, base - (2 if i%3 == 2 else 0))], 8+i, y+j)
    p.stamp(3, 6, """
        ...444444
        ..45655544
        .4553322344
        .5532111223
        453132231123
        453134331123
        443133221123
        332122111123
        .3321111122
        .2322222122
        ..22222222
        ...111111
    """, inks(JADE))
    plinth(p, 17, 4, 4, 3, SLATE, trim=RUBY)
    p.stamp(18, 10, """
        ...55443
        ..5643343
        .563cc1233
        452cfeec123
        452cefdc123
        342cddcb123
        331bcccb123
        .331111122
        .232222222
        ..2222222
        ...11111
    """, inks(IRON, BRASS))
    strut(p, 22, 15, 29, 18, IRON)
    p.box(IRON[1], 28, 19, 2, 3)
    return p.rim(IRON[0])


def gearworks():
    p = Pen()
    plinth(p, 16, 12, 14, 4, BARK, trim=IRON)
    strut(p, 6, 4, 6, 17, IRON)
    strut(p, 5, 3, 21, 3, SLATE)
    column(p, 16, 6, [(4, 4), (4, 2), (3, 3), (2, 5), (2, 4), (3, 5), (3, 3), (2, 2)], IRON)
    p.stamp(6, 15, """
        .........555
        ....444..545...454
        ....4555545544453
        .454553222222354444
        .4553211eee21134442
        ..45331efggf213332
        44544221ddd122445544
        34445533323334543432
        22233455455554322222
        ..322334442332222
        .34222333332222232
        .2222...3232...222
        ........2222
    """, inks(BRASS, IRON))
    p.stamp(11, 10, "5554444 3432223 4555543 3322322 .44442 ..333", inks(IRON))
    spark(p, 21, 13, GILT)
    return p.rim(SLATE[0])


def excavator():
    p = Pen()
    # Treads and glass cabin under a jointed yellow boom with a toothed grab.
    for x, y in ((14, 20), (10, 24)):
        p.stamp(x, y, ".3333333333333 323232323232323 245222252225342 233122232221232 .1111111111111", inks(IRON))
    plinth(p, 19, 12, 10, 3, BRASS, trim=SLATE)
    p.stamp(15, 8, """
        ...4444444444
        ..45655554433
        .45bbbbbbbb32
        .45bggfbeeb32
        455bfedbedb32
        453befdbdeb32
        453bdedbccb32
        442bbbbbbbb32
        3455544444322
        2233333333211
    """, inks(GILT, ICE))
    strut(p, 16, 15, 10, 3, GILT)
    strut(p, 9, 3, 4, 16, BRASS)
    p.line(IRON[5], 12, 5, 9, 16)
    p.line(IRON[2], 13, 5, 10, 16)
    p.stamp(2, 16, "44444 565543 4433332 34322223 .323333555 .2222224432 ...12223232 ......2.2.2", inks(IRON))
    p.box(SLATE[1], 24, 4, 3, 5)
    p.line(IRON[4], 24, 4, 26, 4)
    return p.rim(SLATE[0])


def arc():
    p = Pen()
    plinth(p, 16, 12, 14, 4, SLATE, trim=ICE)
    column(p, 16, 11, [(10, 5), (12, 4), (12, 3), (11, 3), (11, 2), (12, 4), (12, 3)]+
           [(11, 3)]*5+[(10, 2), (9, 1)], IRON)
    p.stamp(6, 12, """
        ...22222222222222
        .22111ddddddddd1122
        211ddfeegffegffee112
        21deefggggggggffed12
        .21defggggfffefed12
        ...22222222222222
    """, inks(SLATE, ICE))
    for x, y in [(10, 5), (20, 5), (15, 2)]:
        column(p, x, y, [(2, 4), (3, 5), (3, 3), (2, 2), (2, 4), (2, 3), (2, 2)], SLATE)
        p.line(ICE[5], x, y+7, x-1, y+8, x+1, y+9, x, 15)
        p.dot(ICE[6], x-1, 15, x, 14)
    p.stamp(8, 19, "1111111111111111 1ff1ee1ee1dd1cc1 1ee1dd1dd1cc1cc1 1111111111111111", inks(SLATE, ICE))
    return p.rim(SLATE[0])


def lathe():
    p = Pen()
    plinth(p, 16, 12, 14, 4, IRON, trim=JADE)
    p.box(SLATE[1], 5, 17, 22, 4)
    for y in (17, 20):
        p.box(IRON[5], 5, y, 22, 1)
    p.stamp(3, 7, """
        ...555555
        .555444443
        4555544332
        4555443222
        3444432211
        3433322111
        3443322111
        3322322111
        3222222111
        2222221111
        1111111111
    """, inks(JADE))
    p.stamp(8, 8, ".5443 565332 443322 332212 433322 544322 .3332", inks(IRON))
    for x in range(12, 24):
        v = int(x in (13, 14, 17, 18, 21))
        for j, shade in enumerate(([4, 6, 5, 4, 3, 2] if v else [5, 4, 3, 2])):
            p.dot(COPPER[shade], x, 10-v+j)
    p.stamp(22, 8, "...554 ..54432 .453322 4533322 3433222 .322222 .333222 .322222 .222222", inks(IRON))
    p.stamp(12, 14, "...5 ..455 .23343 11111111 34444332 23333221 22222221", inks(SLATE))
    spark(p, 17, 8, GILT)
    p.stamp(11, 21, ".44444 4533332 43a1a22 431f122 32a1a22 .22222", inks(BRASS, IRON))
    return p.rim(SLATE[0])


def large():
    return {"villager": villager(), "hut": cottage(), "windmill": windmill(), "steam": steam(),
            "generator": generator(), "motor": motor(), "gearworks": gearworks(),
            "excavator": excavator(), "arc": arc(), "lathe": lathe()}
