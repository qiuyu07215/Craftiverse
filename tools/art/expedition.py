"""Campaign gear, relics and star observatory. Pixel rows are authored at native size."""
from pixels import BRASS, EMBER, GILT, ICE, IRON, JADE, OAK, RUBY, VIOLET, Pen, inks, sprite
from props import column, plinth, spark
from industry import SLATE


def small():
    return {
        "sword": sprite("""
            ............000
            ...........0650
            ..........06540
            .........065430
            ........065430
            .......065430
            ..bb..065430
            .bpgb065430
            ..bpf65430
            ...bpe430
            ...bepe0
            ..bedbpb
            .bdb..bb
            bpb
            .b
        """, inks(IRON, OAK, GILT)),
        "shield": sprite("""
            .....000
            ...0056500
            .00554d44500
            0654cegfc4550
            053ccdfdcc340
            04ccdgfgdcc30
            04cdfgggfdc30
            04bccfgfccb30
            033bcdfdcb320
            .033bdfdb320
            .0233dfd3220
            ..0233e3220
            ...0233320
            ....02220
            .....000
        """, inks(IRON, JADE)),
        "blade": sprite("""
            .............0
            ...........0050
            ..........06550
            .........065430
            .......0065e20
            ......0654f330
            .....0654f200
            .bb.0654ff320
            .bfd654f320
            ..bfe43320
            ..bdepdb
            .b32bbbdb
            b42b..bfb
            b2b....bb
            .b
        """, inks(ICE, BRASS, VIOLET)),
        "echo": sprite("""
            ........0
            .......050
            .......0640
            .....005430
            ..0..055320
            .04005443210
            .05455443320
            .054430543210
            0543320653210
            0432200643210
            0322010543210
            .020cc032210
            ..0feec0110
            ...0cc0000
            ....00
        """, inks(EMBER, VIOLET)),
        "lens": sprite("""
            ......0000
            ....00565500
            ...054aaaa340
            ..04afggffea40
            .05aggfefeed30
            .04agfdddedc30
            .03afeddddcba0
            .023fedddcba30
            ..023edccba30
            ..0123aa33210
            .05612222100
            0543100000
            03210
            .010
            ..0
        """, inks(BRASS, ICE)),
        "chime": sprite("""
            .....000
            ....05.40
            ....04320
            ...0054500
            ..056655430
            ..054445320
            ..054333220
            ..043dff320
            .0543fge3320
            065433dd33220
            0455666554430
            .02222222220
            ..000eec000
            ....0ddc0
            .....000
        """, inks(GILT, VIOLET)),
        "plume": sprite("""
            ...........000
            .........005650
            .......00566540
            ......06565430
            .....0545f4430
            ....0655f3320
            ...0456e40230
            ..0655e43320
            ..044e43210
            .054e43210
            .03d03200
            ..ed100
            .fe0
            de0
            .0
        """, inks(JADE, BRASS)),
    }


def observatory():
    p = Pen()
    plinth(p, 16, 12, 14, 4, SLATE, trim=BRASS)
    column(p, 16, 14, [(8, 3)]*4+[(10, 5), (10, 3)]+[(9, 3)]*4+[(10, 2)], IRON)
    for x in (9, 14, 19):
        p.stamp(x, 20, ".1 141 151 131", inks(VIOLET))
    # A split violet dome and a brass telescope projecting above the slit.
    p.stamp(5, 7, """
        ........55511
        ......556541133
        ....5556542113433
        ...545554211233433
        ..54554432112333432
        .4545443321122333432
        .4544433221112333342
        344443332211112233432
        333333332211112223332
        444444443333333333332
        222222221111111111111
    """, inks(VIOLET))
    for i in range(11):
        for j, shade in enumerate((1, 5, 6, 4, 3, 2, 1)):
            p.dot((IRON if i in (2, 3, 8) else BRASS)[shade], 15+i, 10-i//2+j)
    p.stamp(23, 3, ".1111 15ff41 1fgfe1 1fed31 14dd21 .1221", inks(BRASS, ICE))
    spark(p, 6, 7, GILT)
    spark(p, 13, 3, GILT)
    return p.rim(SLATE[0])
