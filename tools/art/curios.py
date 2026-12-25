"""Desert, sea and astral keepsakes. The trophies use independent silhouettes at inventory scale."""
from pixels import BRASS, EMBER, GILT, ICE, JADE, VIOLET, Pen, inks, ramp, sprite
from props import column, plinth, spark
from industry import SLATE

CHITIN = ramp("311827 56262a 893f34 b76a44 d59559 f2c173 ffe4ad")
ABYSS = ramp("201830 382052 483a85 5658b9 7997e6 a5dffd e3ffff")
LAVA = ramp("340f25 6a142a a62125 dc3920 ed661c ffa128 ffff87")


def small():
    return {
        "fang": sprite("""
            ...........0
            ...........05
            ...........054
            ..........0543
            ..........0542
            .....0...05432
            .....05.055432
            .....044554321
            ..0...05433221
            ..05405543112
            ..0455543211
            ...0434211
            .005432210
            044322101
            032211
            .011
        """, inks(CHITIN)),
        "sigil": sprite("""
            .5..........5
            .43........34
            ..43......34
            ...43....34
            ....43..34
            .....4554
            ....054430
            ...044cc430
            ..044ceec430
            .054cfggfc430
            .033cefgec330
            ..024ceec320
            ...023cc320
            ....023320
            .....0440
            ......22
        """, inks(GILT, EMBER)),
        "pearl": sprite("""
            .......0
            ......050
            .....05540
            ....0565440
            ...056654430
            ..05665443320
            .0566554443320
            054444555443320
            .0434565444320
            ..03455443220
            ...033443220
            ....0323320
            .....03220
            ......020
            .......0
        """, inks(ICE)),
        "tide": sprite("""
            ......554
            .....5..43
            .....45543
            ......333
            ....defggfe
            ...efggffffed
            ..egffecc.gff
            .efgeec...ff
            .egfec..n...cg
            defedc..n..cge
            .efeedc..cgged
            ..deeefffeedc
            ...cddeeedcc
            .....ccbcc
            .......c
        """, inks(BRASS, JADE, ICE)),
        "eye": sprite("""
            ..........44
            ........45643
            .......45543
            ....64.4dg4..5
            .....54dgg4453
            ....456ggee43
            ..445dggfe32
            ...355ege32
            ....2fee552
            ...3efd3.43
            ..35ed2...2
            .35ed2
            .3432..4
            32
        """, inks(ABYSS, VIOLET)),
        "heart": sprite("""
            ..0000...0000
            .045440.045430
            056545404554430
            055334443333320
            044233545321320
            032345565412320
            .0224566654230
            .0123566543210
            ..01235543210
            ...012243210
            ....0113210
            .....01210
            ......010
            .......0
        """, inks(LAVA)),
    }


def altar():
    p = Pen()
    plinth(p, 16, 15, 12, 3, SLATE, trim=GILT)
    plinth(p, 16, 13, 8, 5, ABYSS, trim=VIOLET)
    for x in (6, 26):
        column(p, x, 11, [(2, 5), (3, 3), (3, 1), (2, 3), (2, 3), (2, 3),
                          (2, 3), (2, 3), (3, 2), (3, 3), (3, 1)], ABYSS)
        p.line(GILT[4], x-1, 14, x-1, 18)
        p.stamp(x-2, 6, "..6 .565 45654 .454 ..3", inks(VIOLET))
    p.stamp(10, 14, "..5544..5544 544554554443 555555555544 443333333332 332211112233", inks(GILT))
    p.stamp(10, 2, """
        .......6
        ......656
        .5....665...5
        ..54.5654.45
        ...555fgge5
        ...55fgge5
        44556ggg65544
        ....eggf55
        ...34ee5545
        ..43.3543.4
        .....345
        .....35
        .....3
    """, inks(VIOLET, ICE))
    spark(p, 10, 6, GILT)
    spark(p, 23, 12, VIOLET)
    return p.rim(SLATE[0])


def relic():
    p = Pen()
    plinth(p, 16, 20, 8, 2, SLATE, trim=GILT)
    column(p, 16, 18, [(5, 4), (4, 3), (4, 3), (3, 2), (3, 4), (4, 4), (5, 2)], BRASS)
    wing = """
        55
        465
        3565
        .45654
        .3455645
        .334555543
        ..334455543
        .5522334443
        .3445433332
        ..334554432
        ...22234433
        ...54442234
        ...33344432
        ....2233343
        ......33442
        .......2223
        .........22
    """
    p.stamp(2, 3, wing, inks(GILT))
    p.stamp(19, 3, " ".join(row.ljust(11, ".")[::-1] for row in wing.split()), inks(BRASS))
    p.stamp(9, 5, """
        ......55
        .....5654
        ....45ee54
        ...45fgge54
        ...54effe43
        .5433cddc3345
        543dedccdedd43
        43efgfddfgfe43
        43efffeefffe33
        43deefggfeed33
        .43defggfed33
        ..43deffed33
        ...43deed33
        ....43dd33
        .....4333
        ......33
    """, inks(BRASS, LAVA))
    spark(p, 15, 3, VIOLET)
    p.dot(GILT[6], 4, 17, 8, 10, 24, 10, 14, 24)
    return p.rim(SLATE[0])
