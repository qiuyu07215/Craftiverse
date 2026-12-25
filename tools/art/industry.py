"""Base-world industry. Every building is shown by its work surface, machinery or site."""
from pixels import BARK, BRASS, EARTH, EMBER, GILT, ICE, IRON, OAK, ROCK, RUBY, Pen, inks, ramp
from props import column, fire, lamp, log, plinth, strut

SLATE = ramp("171729 292639 393949 494e5c 616775 7b8796 aeb7bb")
CLAY = ramp("361e2a 642a2a 934133 bb5434 d96e42 f59354 fdc373")


def shop():
    # A smith's horn anvil and orange-hot workpiece on a strapped stump.
    p = Pen()
    column(p, 16, 22, [(8, 3), (8, 2), (9, 4), (9, 3), (9, 3), (9, 2), (8, 1)], BARK)
    p.box(IRON[2], 7, 25, 18, 2)
    p.line(IRON[4], 8, 25, 19, 25)
    p.dot(IRON[5], 10, 25, 16, 25, 21, 25)
    strut(p, 17, 7, 7, 13, OAK)
    p.stamp(13, 2, """
         ..5555
         .56666555
         35445566655
         343333455555
         232222234443
         .11122222333
         ....1112222
         .......111
    """, inks(IRON))
    p.stamp(2, 11, """
        .........55555555555555555
        .......5556666655555444445
        ......45555544444333333334
        66555565555555556555444443
        34445554444444333333332222
        .2333443333333222222221111
        ...12222222221111111111
        ......11112221111111
        .........33332221111
        ........3444333221112
        .......5554443332221233
        ......344444444443333332
        ......222222222222111111
    """, inks(IRON))
    p.stamp(5, 10, "....234555555 ..34556666664 4566666654432 45544332221", inks(EMBER))
    p.dot(EMBER[4], 4, 7, 9, 4, 8, 9, 25, 10, 11, 6)
    return p.rim(SLATE[0])


def logger():
    p = Pen()
    fir = ramp("13252b 1a3b32 23533b 327348 58a050 8bc052 c4dc6a")
    for x, y, sizes in ((21, 6, [2, 4, 6]), (11, 2, [3, 5, 7])):
        strut(p, x-2, y+6, x-2, 23, BARK)
        for row, radius in enumerate(sizes):
            y0 = y+row*4
            for j in range(radius+1):
                w = j+1
                p.box(fir[4 if not row else 3], x-w, y0+j, w, 1)
                p.box(fir[2], x, y0+j, w, 1)
                if j > 1:
                    p.dot(fir[5], x-w+1, y0+j, x-1, y0+j-1)
                    p.dot(fir[1], x+w-2, y0+j)
            for j in range(-radius, radius, 2):
                p.box(fir[1 if j >= 0 else 2], x+j, y0+radius+1, 2, 1+j%3//2)
    log(p, 9, 14, 10)
    log(p, 14, 22, 10)
    log(p, 5, 22, 9)
    log(p, 14, 22, 0)
    return p.rim(SLATE[0])


def quarry():
    p = Pen()
    plinth(p, 16, 13, 14, 3, ROCK)
    plinth(p, 13, 12, 10, 3, ROCK)
    plinth(p, 10, 11, 6, 4, ROCK)
    plinth(p, 9, 13, 4, 3, EARTH)
    # Crane mast, brace, pulley, chains and an isolated block suspended over the terraces.
    strut(p, 7, 4, 7, 15)
    strut(p, 9, 12, 17, 4, OAK)
    strut(p, 5, 3, 26, 3, OAK)
    p.line(IRON[1], 24, 5, 24, 11)
    p.line(IRON[3], 23, 6, 23, 11)
    p.line(IRON[1], 23, 11, 18, 16)
    p.line(IRON[1], 24, 11, 28, 15)
    p.stamp(21, 2, ".1331 25663 25b43 .232.", inks(BRASS, IRON))
    plinth(p, 23, 13, 6, 6, IRON)
    p.line(IRON[0], 17, 16, 22, 19, 28, 16)
    p.line(IRON[1], 22, 19, 22, 24)
    p.line(ROCK[2], 6, 19, 15, 24)
    p.dot(ROCK[6], 9, 21, 13, 23, 16, 26, 11, 21, 4, 19, 11, 17)
    return p.rim(SLATE[0])


def mine():
    p = Pen()
    p.stamp(2, 4, """
        .........445554
        ......454533334445
        ....454334323353332
        ....34332244333233345
        ..454233444232233432334
        ..343433332111122233423
        .43232211111111111123344
        .343211000000000001122332
        34332110000000000001122233
        23223110000000000011112233
        433221110000000000011123332
        322211000000000000001112231
        323311000000000000001112221
        432231000000000000001111223
        223221000000000000000111333
        344231000000000000001112233
        233221110000000000111122233
        333211111111000001111122332
        223334221111111111222334323
        332233322211111122233222232
        22342333322332232223233322
    """, inks(SLATE))
    strut(p, 5, 10, 5, 23, OAK)
    strut(p, 21, 10, 21, 23, BARK)
    strut(p, 4, 8, 25, 8, OAK)
    p.line(BARK[3], 9, 14, 12, 11, 18, 11, 20, 13)
    p.line(BARK[1], 9, 15, 13, 11, 17, 11, 20, 14)
    for j in (19, 22, 25, 28):
        p.box(BARK[1], 10-(j-19)//2, j, j-9, 2)
        p.box(OAK[3], 10-(j-19)//2, j, j-9, 1)
    for x, dx in ((13, -5), (16, 5)):
        for i in range(2):
            p.line(IRON[5-i*3], x+i, 19, x+i+dx, 29)
    lamp(p, 17, 11)
    return p.rim(SLATE[0])


def mill():
    p = Pen()
    strut(p, 5, 17, 5, 27)
    strut(p, 23, 17, 23, 27)
    strut(p, 14, 20, 14, 29)
    strut(p, 3, 17, 27, 17, OAK)
    log(p, 13, 15, 10)
    # Unequal leading and trailing edges on the teeth. The hub is brass, the kerf is dark.
    p.stamp(4, 2, """
        ..........54..5
        ....6...6554454
        ....65556554445554
        ..6.6555544433343
        ..65555443333334545
        .565554333443333445
        .55554333455443334
        655543345bce44333444
        .5543334bffeb44333455
        .5443345bfgdb443334
        655443345ddd43333344
        .4544333444433332445
        ..4433333333333334
        .4454333333322223444
        .4.34432222223344
        ....34444334434334
        ....443444334.3..3
        ....4.33..3.3
    """, inks(IRON, BRASS))
    strut(p, 4, 17, 22, 23, OAK)
    log(p, 3, 20, 10)
    p.dot(OAK[5], 3, 11, 2, 14, 7, 13, 25, 8, 27, 11, 20, 17)
    return p.rim(SLATE[0])


def grid():
    p = Pen()
    for x, y, h in ((22, 5, 17), (8, 11, 17)):
        strut(p, x-1, y-1, x-1, y+h, BARK)
        strut(p, x-6, y, x+6, y, OAK)
        for pos in (-5, 4):
            p.stamp(x+pos, y-3, ".54. 4553 2332 .11.", inks(RUBY))
        p.stamp(x-2, y+h-4, "444444 233332 455544 344333 322222", inks(IRON))
    for x0 in (4, 13):
        p.line(RUBY[1], x0, 9, x0+5, 11, x0+10, 8, x0+14, 3)
        p.line(RUBY[4], x0, 8, x0+5, 10, x0+10, 7, x0+14, 2)
    strut(p, 3, 16, 14, 16, BARK)
    p.stamp(6, 16, "23332 45554 43443 32222 45554 33233", inks(RUBY))
    p.stamp(13, 15, """
        ......555
        .....5664
        ....5664
        ...5664
        ..5664
        .5666555555
        5555555554
        .....554
        ....554
        ...554
        ..554
        ..54
        .4
    """, inks(GILT))
    return p.rim(SLATE[0])


def red_drill():
    p = Pen()
    plinth(p, 16, 2, 10, 8, SLATE, trim=RUBY)
    plinth(p, 16, 3, 6, 2, RUBY)
    for x in (3, 23):
        column(p, x+3, 8, [(2, 5), (3, 3), (3, 4), (3, 3), (3, 2), (3, 4),
                            (3, 3), (3, 2), (2, 3), (2, 1)], RUBY)
        p.box(IRON[3], x, 11, 6, 2)
        p.box(IRON[5], x+1, 11, 2, 2)
    column(p, 16, 12, [(7, 3), (8, 5), (8, 4), (8, 3), (8, 2), (7, 1)], IRON)
    p.box(RUBY[2], 9, 14, 14, 2)
    p.box(RUBY[4], 10, 14, 8, 2)
    p.box(RUBY[6], 11, 14, 2, 1)
    p.stamp(9, 18, """
        22334445555443
        45555666554332
        55554432222221
        .322223345543
        .455666654432
        ..5544322221
        ...32234553
        ...45665432
        ....543221
        .....3453
        .....553
        ......4
    """, inks(IRON))
    return p.rim(SLATE[0])


def deep():
    p = Pen()
    strut(p, 3, 26, 28, 24, IRON)
    for x, y in ((8, 24), (22, 23)):
        p.stamp(x-3, y-2, ".2332. 244432 34cc32 33dc22 232221 .2111.", inks(SLATE, BRASS))
    p.stamp(3, 10, """
        6666655555555444444444444
        4544444444333333333333222
        1222222221111111111111112
        .34444333333333322222222
        .35433333333322222223332
        .34433333222222222223332
        ..443333322222222223332
        ..443333222222222223342
        ..43333322222222233332
        ...3433322222222333332
        ...443332222222233343
        ...35333222223333332
        ...3444444444444444
        ....22222222222222
    """, inks(IRON))
    p.line(IRON[5], 4, 11, 27, 9)
    p.line(IRON[1], 5, 13, 27, 11)
    p.stamp(5, 2, """
        .......dee
        ......egffe..344
        ....44fgede.44433
        ...443defdd323333
        .344323edc322deed33
        4553223222c3efffde43
        343defd23deeefedd332
        33effed234dedded23211
        .23ddd322233332221
        ....2221111111
    """, inks(SLATE, ICE))
    p.stamp(11, 14, ".ef. egef dffd .cc.", inks(SLATE, ICE))
    p.dot(IRON[6], 6, 14, 24, 14, 8, 20, 21, 20)
    return p.rim(SLATE[0])


def brick_kiln():
    p = Pen()
    profile = [(5, 5), (6, 4), (6, 3), (5, 1), (5, 3), (5, 3), (5, 2), (6, 4),
               (7, 3), (8, 2), (9, 3), (10, 3), (11, 2), (12, 4), (12, 3), (12, 2),
               (12, 3), (12, 3), (12, 2), (12, 4), (12, 3), (12, 2), (12, 3), (12, 3)]
    column(p, 16, 2, profile, CLAY)
    for i in range(1, 8):
        y = 2+i*3
        w = profile[i*3][0]
        for x in range(12+(i%2)*3-6, 28, 6):
            if abs(x-16) < w-1:
                p.line(CLAY[1], x, y+1, x, y+2)
                p.dot(CLAY[4], x+1, y+1)
        p.box(CLAY[1], 16-w, y, 2*w, 1)
    p.stamp(8, 13, """
        .....555555
        ...5544333444
        ..543111111234
        .54310000001234
        .43100000000123
        5421000000001223
        5321000000001223
        5321000000001223
        5321000000001223
        5321000000001223
        5321000000001223
    """, inks(ROCK))
    fire(p, 11, 15)
    column(p, 16, 25, [(13, 4), (13, 3), (13, 2), (12, 1)], ROCK)
    p.line(IRON[1], 12, 3, 19, 3)
    return p.rim(SLATE[0])


def glassworks():
    p = Pen()
    aqua = ramp("17354b 1a646d 218e96 42b8b8 83e6da c0fff3 ffffff")
    plinth(p, 16, 15, 12, 3, SLATE, trim=BRASS)
    for x, y in ((3, 5), (6, 8)):
        for i in range(10):
            p.box(aqua[3], x+i, y+i//2, 1, 14)
            p.box(aqua[5], x+i, y+i//2, 1, 1)
            p.dot(aqua[1], x+i, y+i//2+13)
        p.line(aqua[6], x, y+1, x, y+12)
        p.line(aqua[1], x+9, y+5, x+9, y+17)
        p.line(aqua[4], x+2, y+7, x+6, y+3)
    # Blowpipe and the hot gather changing from orange to pale turquoise.
    p.line(IRON[4], 20, 11, 28, 2)
    p.line(IRON[1], 21, 11, 29, 2)
    p.line(IRON[5], 19, 11, 27, 2)
    p.stamp(12, 9, """
        .........44
        ........5653
        .......3553
        ....444353
        ..45665543
        .4564444443
        456443333443
        464333233343
        464332222343
        453322222233
        44322222d232
        .4222ddedd2
        ..2defffed
        ....deeec
    """, inks(aqua, EMBER))
    p.dot(aqua[5], 26, 11, 26, 13, 28, 12)
    return p.rim(SLATE[0])


def circuit_plant():
    p = Pen()
    plinth(p, 16, 14, 12, 4, IRON, trim=BRASS)
    for x in (5, 23):
        strut(p, x, 7, x, 21, IRON)
        p.box(RUBY[3], x, 16, 3, 2)
        p.dot(RUBY[5], x, 16)
    p.stamp(7, 16, """
        ........444
        ......4444344
        ....445ppp42444
        ..4454322p2pp2344
        445p2p2mmm22p22334
        332ppp2mkk2pppp331
        .113222mmm2232311
        ...1133p2p33311
        .....11p2p211
        .......1111
    """, inks(RUBY, IRON, GILT))
    plinth(p, 16, 2, 12, 4, SLATE, trim=RUBY)
    for offset in (0, 3, 6):
        p.line(BRASS[4], 10+offset, 8-offset//2, 16+offset, 11-offset//2)
        p.dot(GILT[5], 10+offset, 8-offset//2)
    column(p, 16, 11, [(5, 5), (5, 3), (5, 2), (4, 1), (3, 4), (3, 2)], IRON)
    p.stamp(13, 17, "444444 53.4.4 53.4.4", inks(GILT))
    return p.rim(SLATE[0])
