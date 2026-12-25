"""The base-world tool rack, components, turf and field."""
from PIL import Image

from pixels import (BARK, BRASS, EARTH, GILT, IRON, LEAF, OAK, RUBY, VIOLET, Pen, cube,
                    inks, project, ramp, shift, sprite, tile)
from blocks import mini
from materials import WHEAT


def components():
    return {
        "gold": sprite("""
            ........0000
            ......00566500
            ....00566655560
            ..0056665556430
            .05565555564320
            .06655556644320
            045666664433210
            03455643332100
            022344332100
            .012442100
            ...01100
            .....0
        """, inks(GILT)),
        "pick": sprite("""
            ....000000..b
            ...05554440beb
            ..0543333320cb
            .043222112320
            .02000..b21320
            .0.....bec0230
            ......becb.0330
            .....bfcb..0230
            ....becb...0130
            ...bdcb.....020
            ..becb......00
            .bfcb.......0
            becb
            bdb
            .b
        """, inks((BARK[0], BARK[1], BARK[2], OAK[3], OAK[4], OAK[5]), OAK)),
        "ironPick": sprite("""
            .....00000..bb
            ...00566650beb
            ..0565544340cb
            .054321102430
            032100..bd0430
            00.....bfc0130
            ......becb.0430
            .....bfcb..0240
            ....becb....040
            ...bdcb.....030
            ..becb......020
            .beeb.......00
            bfcb
            bdb
            .b
        """, inks(IRON, OAK)),
        "gear": sprite("""
            ......0000
            ......0550
            ..00.005400.00
            .06504455440450
            .05454322345430
            ..04321aa12320
            005431aeea134400
            05542ad..da23540
            04432ac..ca23430
            003321abba123200
            ..034321123430
            .04234333443220
            .04302343220320
            ..00.003200.00
            ......0320
            ......0000
        """, inks(BRASS, IRON)),
        "circuit": sprite("""
            .......p.p.p
            .....0m0m0m00
            ...00444444430p
            .0044p2p233230m
            0543pp2p2pp320p
            0433pbbbbp2320m
            043ppbeecpp320p
            04323bccb23320m
            03pppbbbbpp320
            0323p3p232300
            0233p3p2300
            0pmpmpm00
            .m.m.m
        """, inks(RUBY, IRON, GILT)),
        "star": sprite("""
            .......4
            .......5
            ..p...454...p
            ...n..353..n
            ....0345430
            ...035fgg530
            ..435ggegg534
            45555gefeg55554
            ..435ggegg534
            ...035ggf530
            ....0345430
            ...n..353..n
            ..p...454...p
            .......5
            .......4
        """, inks(GILT, VIOLET, p=VIOLET[5], n=VIOLET[3])),
    }


SOD = """
    44535555433445
    43345443455445
    55433455444344
    45435543455455
    33444455444434
    54454345534443
    44534554445554
    35544434544345
    44435444535444
    55454455345543
    54444445454444
    34555443443554
    44445434454354
    55445544544555
"""
PROFILE = """
    54444555445545
    43435443445443
    34423334434434
    2332c324332c33
    c23dec2332dd2c
    dc3fdcc32cddde
    ed2ccdecdfedde
    dcdddeeddcdddc
    ddecddcdeddebe
    cddedddcbccdee
    ddfdeecdddcced
    edcddcddedeecc
    ddddcceedebded
    cddeddccdddcbd
"""


def turf():
    return cube(tile(SOD, inks(shift(LEAF, 1))), tile(PROFILE, inks(LEAF, EARTH)),
                tile(PROFILE, inks(shift(LEAF, -1), shift(EARTH, -1))).transpose(Image.Transpose.FLIP_LEFT_RIGHT),
                EARTH[0])


def small():
    return {
        **components(),
        "grass": mini("5545 56554554 565445565445 455655445455 54544554 4454",
                      "445445 344334 3252e3 ecddcd dceede dddcdd",
                      "344343 232334 c23c23 dccddc cdcccd ccdcbc", LEAF, EARTH),
    }


def crop_bed():
    """14-wide rows run along one axis, an exposed irrigation trench between the furrows."""
    p = Pen()
    water = ramp("122a43 184677 1a6697 228cc4 58c9ee 9eeaff")
    soil = inks(EARTH, water)
    left = tile("455445cc554445 333333cb333333 22b332cb233223 332222bb223323", soil)
    right = tile("34343434343343 22232333223222 23222222222232 22122121221221", soil)
    top = tile(" ".join(["343343de343343", "443343ed433433", "334324fe344334",
                          "323233ed323433", "434433ee343443", "434433de343443",
                          "443343ef333433"]*2), soil)
    project(p, 16, 12, top, left, right)
    return p


def field():
    p = crop_bed()
    blades = inks(WHEAT, LEAF)
    left = ".4.6. 25454 .455. 3.43e .44d. .d4.e .d3d. d.3d. ..2.."
    right = "..5.. .3654 44553 .535f .e4e. d.4d. .d3.f ..3d. ..2.."
    for offset in (0, 4, 8, 12):
        for i in range(3):
            x = 14 - offset + 5*i
            y = 5 + offset//2 + (5*i)//2
            p.stamp(x, y, right if (i+offset//4) % 2 else left, blades)
    p.stamp(14, 17, ".5. 454 344 .3d e3d .3.", blades)
    return p.rim(EARTH[0])
