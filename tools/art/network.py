"""Data network. Violet traces bridge recessed sockets in a cool porcelain shell."""
from pixels import GILT, ICE, IRON, VIOLET, Pen, cube, inks, ramp, shift, sprite, tile
from props import plinth
from industry import SLATE

CERAMIC = ramp("191a32 303151 535079 747498 9c9ebc d2d4e6 f3f7ff")


def small():
    return {
        "chip": sprite("""
            ...p.p.p.p.p
            ...m.m.m.m.m
            ..01111111110
            pm14525252541mp
            ..12eCCCCCe21
            pm155CgggfC41mp
            ..12eCgfgeC21
            pm144CggffC41mp
            ..12eCffffC21
            pm145CCCCCC41mp
            ..12e4e4e4e21
            pm14525252541mp
            ..01111111110
            ...m.m.m.m.m
            ...p.p.p.p.p
        """, inks(CERAMIC, VIOLET, GILT, C=VIOLET[2])),
        "cpu": sprite("""
            .......55
            .....554445
            ...5543ee4355
            .5543efgge4345
            .344433ee43322
            .1d34443332cd1
            .1ddc3342cdcc1
            .453cc11ccd322
            .14543cbd34421
            .2c44544332dc1
            .43dc3442cdc22
            .33432ddc23421
            ...334322221
            .....33221
            .......21
        """, inks(CERAMIC, VIOLET)),
        "drive": sprite("""
            .....00000000
            ....0666666650
            ...05632222240
            ..0563dggfed30
            .05643dffed230
            056544dddc2230
            06443444444320
            05322222222320
            05433mmmmm3320
            04422ppppp2220
            043bbccddecc10
            0331111111110
            .01121212120
            ...0p0p0p0
        """, inks(CERAMIC, ICE, GILT)),
        "dense": sprite("""
            .....000000
            ...00efffdd00
            ..0feeddcdeed0
            .0fedcddeedced0
            0feddd000cdddc0
            0fedd0...0edbc0
            0edbc0...0debd0
            0dedc0...055550
            0edcd0...044440
            0dedd0...0ccbc0
            065550...0dedc0
            054430....0000
            0dccb0
            0eedc0
            .0000
        """, inks(IRON, VIOLET)),
        "bus": sprite("""
            ....0000
            ...056540
            ..0565443000
            .05542234443nn
            05541bb13331ppp
            0441bffb1331000
            041beffeb334nn
            031beffeb333ppp
            031bdeedb231000
            0321bccb1233nn
            .03211112322ppp
            ..0322222100000
            ...0122110
            ....0110
        """, inks(CERAMIC, VIOLET, GILT)),
    }


CONDUITS = """
    45444444444454
    51222222222215
    421ee111111124
    4211e1111ee124
    4211eeeee1e124
    4211edffdee124
    42eeefggfe1124
    4211efggfeee24
    42eeedffde1124
    4211eeeee11124
    4211e1111ee124
    421ee111111124
    51222222222215
    45444444444454
"""
TOP = """
    55555555555555
    54222222222245
    52111111111125
    521deeeeeed125
    521e111111e125
    521e1dffd1e125
    521e1fggf1e125
    521e1fggf1e125
    521e1dffd1e125
    521e111111e125
    521deeeeeed125
    52111111111125
    54222222222245
    55555555555555
"""


def network():
    return cube(tile(TOP, inks(shift(CERAMIC, 1), VIOLET)), tile(CONDUITS, inks(CERAMIC, VIOLET)),
                tile(CONDUITS, inks(shift(CERAMIC, -1), shift(VIOLET, -1))), CERAMIC[0])


def processor():
    p = Pen()
    for n, y in ((12, 15), (12, 10), (12, 5)):
        plinth(p, 16, y, n, 3, CERAMIC, [5, 3, 2])
        for i in range(10):
            v = min(i, 9-i)
            p.box(VIOLET[5 if v > 1 else 3], 5+i, y+9+i//2, 1, 2)
            p.box(VIOLET[4 if v > 1 else 2], 17+i, y+13-i//2, 1, 2)
    plinth(p, 16, 5, 8, 2, SLATE)
    plinth(p, 16, 4, 6, 3, VIOLET)
    p.stamp(12, 5, "...55. .556655 45666654 .455554 ...44", inks(VIOLET))
    return p.rim(CERAMIC[0])


def provider():
    p = Pen()
    plinth(p, 16, 12, 12, 6, CERAMIC, [5, 4, 2, 2, 3, 1])
    for x in (9, 15, 21):
        p.line(SLATE[0], x-5, 19, x+3, 15)
    # Three staggered pattern cards with a clipped corner and individually punched tracks.
    for i in range(3):
        x, y = 6+i*4, 2+i*3
        p.stamp(x, y, """
            ..55555555444
            .565555555554
            5651111111154
            5614444444414
            5614k44k44k14
            5614444444414
            5614k44k44k14
            5614444444414
            5614k44k44k14
            5614444444414
            5411111111114
            5444444444444
            2222222222222
        """, inks(CERAMIC, k=VIOLET[2]))
        p.dot(VIOLET[5], x+7, y+4, x+4, y+6, x+10, y+8)
    p.line(CERAMIC[6], 4, 18, 15, 24, 27, 18)
    p.line(CERAMIC[1], 4, 19, 15, 25, 27, 19)
    p.line(VIOLET[5], 7, 22, 12, 25)
    p.dot(ICE[5], 22, 24, 23, 23)
    return p.rim(CERAMIC[0])


def large():
    return {"network": network(), "cpu": processor(), "provider": provider()}
