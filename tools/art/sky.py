"""End of the base path. Violet glass, a brass armillary, a sky beam and the floating citadel."""
from pixels import BRASS, EARTH, GILT, ICE, IRON, LEAF, RUBY, VIOLET, Pen, inks, ramp
from props import column, plinth, spark
from industry import SLATE

IVORY = ramp("2e2b41 514858 897478 b79d8e ddcaaf f4e4c5 fffada")


def portal():
    p = Pen()
    plinth(p, 16, 18, 10, 2, SLATE, trim=VIOLET)
    p.stamp(4, 2, """
        .........544444
        .......5433222234
        .....553322pp222234
        ....543221pffp122233
        ...4532212pggp2122233
        ..453211dceffecd112223
        .54321deeeeeeffeed12223
        .4321eeeddddddeffed1223
        5431eedccccccdddeffd1223
        432dedccbaabbccddeee1223
        332edccbaddeedbbddee1222
        ppeddcbaceffeedbbdeed1pp
        pgeddcbaefccdedabdeedfep
        ppeddcbbeecaacdabcddd1pp
        332fedcabeeddbbacdddd122
        432fedcaabbbbaccddded223
        332feedcaaaaacccdeeed122
        433feeddcccccdddeeefd122
        432deeeeddddeeeeffedc223
        4321deffffffffffeedc1223
        54432ddeeffffffeddc12343
        44332ccdeeeeeeedcc122233
        333221ccddddddddc1122222
    """, inks(SLATE, VIOLET, GILT))
    p.line(VIOLET[4], 8, 25, 16, 27, 23, 25)
    spark(p, 3, 7, VIOLET)
    spark(p, 27, 4, GILT)
    p.dot(VIOLET[6], 2, 17, 29, 20, 11, 15, 14, 18, 22, 10)
    return p.rim(SLATE[0])


def collector():
    p = Pen()
    plinth(p, 16, 16, 10, 4, SLATE, trim=BRASS)
    column(p, 16, 17, [(6, 4), (7, 3), (8, 3), (8, 2), (6, 1)], VIOLET)
    # Splayed tines, with one quartz facet caught in the gap.
    fluke = """
        .55
        4553
        4532
        4532
        4532
        4543
        34432
        .4532
        .45332
        .345432
        ..345432
        ...34554322
        ....2344543
        ......12233
    """
    p.stamp(3, 6, fluke, inks(BRASS))
    other = " ".join(row.ljust(11, ".")[::-1] for row in fluke.split())
    p.stamp(18, 6, other, inks(BRASS))
    p.stamp(11, 2, """
        .....5
        ....665
        ...66554
        ..6655443
        .665554443
        5665544443
        5555444332
        .554433332
        .54443332
        ..433332
        ..43332
        ...332
        ....3
    """, inks(VIOLET))
    p.stamp(12, 19, "..pp ..pp .pffp pffggp .peep ..pp", inks(BRASS, ICE, GILT))
    spark(p, 8, 4, ICE)
    spark(p, 23, 10, VIOLET)
    p.dot(VIOLET[6], 15, 16, 15, 18, 17, 17, 22, 4)
    return p.rim(SLATE[0])


def fusion():
    p = Pen()
    # Two inclined induction rings cross behind and in front of the suspended star.
    for xy in ((6, 21, 8, 12, 14, 5, 21, 3, 25, 5, 26, 9),
               (5, 9, 6, 4, 11, 3, 15, 5, 22, 11, 25, 20)):
        for off, tone in ((2, 1), (1, 3), (0, 5)):
            p.line(BRASS[tone], *(v+(off if j % 2 else 0) for j, v in enumerate(xy)))
    for x, pal in ((5, ICE), (27, VIOLET)):
        column(p, x, 10, [(2, 5), (3, 4), (3, 3), (3, 2), (3, 1), (3, 4), (3, 3),
                          (3, 2), (3, 1), (2, 3)], pal)
    p.stamp(8, 6, """
        .......p
        .......f
        ......pfp
        ...p..p6p..p
        ....pp565pp
        ....p56665p
        ..pp5666665pp
        pff666666666ffp
        ..pp5666665pp
        ....p56665p
        ....pp565pp
        ...p..p6p..p
        ......pfp
        .......f
    """, inks(GILT, p=GILT[4], f=GILT[5]))
    plinth(p, 16, 18, 10, 2, SLATE, trim=VIOLET)
    for xy in ((5, 16, 7, 21, 13, 23, 22, 19, 27, 13),
               (4, 13, 9, 18, 16, 22, 22, 23, 26, 21, 27, 17)):
        for off, tone in ((2, 1), (1, 3), (0, 5)):
            p.line(BRASS[tone], *(v+(off if j % 2 else 0) for j, v in enumerate(xy)))
    p.stamp(13, 20, ".2222. 35ff43 35gg43 .3222.", inks(BRASS, ICE))
    return p.rim(SLATE[0])


def beacon():
    p = Pen()
    for n, y in ((14, 13), (10, 13), (6, 13)):
        plinth(p, 16, y, n, 3, IVORY, trim=GILT)
    plinth(p, 16, 10, 6, 7, ICE, trim=IRON)
    p.stamp(10, 10, """
        .....56
        ...555566
        .6544445566
        654333334456
        654333334456
        456443344564
        435664456633
        433556665323
        43.335533..3
        3....55....3
    """, inks(ICE))
    for i, top in enumerate((5, 2, 4, 2, 3, 6)):
        p.line(ICE[(3, 4, 6, 6, 5, 3)[i]], 13+i, top, 13+i, 15)
    p.dot(ICE[6], 12, 15, 19, 15, 10, 9, 24, 6, 21, 12)
    spark(p, 22, 9, ICE)
    spark(p, 9, 5, GILT)
    return p.rim(SLATE[0])


def city():
    p = Pen()
    p.stamp(3, 18, """
        ..eeeeeeeeeeefeeffeeee
        .eeeddffffeeeeeddddeeee
        ddeeeddddeeedddccccddddd
        .55444444444333333332222
        ..443323333222322333222
        ....24332cc3222212221
        .....3322cb31111221
        .......331c2211211
        .......2211211.21
        .........32111.2
        ..........211
        ...........1
    """, inks(EARTH, LEAF))
    # High central hall, stepped roof, tiny flag and two outlying turrets.
    p.stamp(9, 2, """
        ......pdddd
        ......pddd
        .....poo
        .....ppo
        ....pqppo
        ...pqppoon
        ..pqqppoonn
        .ppqppoooonn
        .55555554443
        ..654554433
        ..65b55b433
        ..65b55b433
        ..555555444
        ..544444333
        .56555555443
        .55542224443
        .65421112343
        .65421112343
        .65421112343
    """, inks(IVORY, RUBY, GILT))
    for x, y in ((3, 10), (21, 8)):
        p.stamp(x, y, """
            ...p
            ..pqo
            .pqppn
            pqppoon
            5555544
            6544433
            65b4b33
            65b4b33
            5544433
            5433433
            6544433
        """, inks(IVORY, ICE, GILT))
    for x, y in ((7, 18), (20, 18), (2, 19), (26, 17)):
        p.stamp(x, y, ".4. 554 443 322", inks(LEAF))
    p.stamp(2, 21, "...56 ..5666 55665555 .45444", inks(IRON))
    p.stamp(21, 22, "....56 .556665 556555555 .4444", inks(IRON))
    return p.rim(SLATE[0])
