"""Heat and power. Oxidised frames, exposed copper windings and incandescent cores."""
from pixels import BRASS, EMBER, GILT, IRON, ROCK, RUBY, Pen, inks, ramp, sprite
from props import column, fire, pipe, plinth
from blocks import COPPER
from industry import SLATE

STEEL = ramp("231b2c 3c2d3b 544352 72606a 97838a c5afab fbe5cf")


def small():
    return {
        "rf": sprite("""
            ..........23
            .........254
            ......3.355
            ....43.455..4
            ...43.4653..34
            ..43.4663....34
            ..3.566655552.3
            .3.555555554..2
            .3.22246553..32
            .23..35553..32
            ..32.4553..32
            ...33554..32
            ....454..22
            ...353
            ..33
        """, inks(GILT)),
        "cell": sprite("""
            ....455554
            ....322223
            ..4555555554
            .433222222334
            .41eedddddd13
            .31deefeedc13
            .31defggfdc13
            .31dfgggfec13
            .31defgfedc13
            .31deefeedc13
            .31cddedccb13
            .433222222334
            ..4555555543
            ..2322222232
        """, inks(IRON, RUBY)),
        "slag": sprite("""
            ...11...11
            ..1431.1331
            .14332114321
            .132233c22321
            133cd321322221
            14332211d3211
            12321cd3211..12
            .112222211.121
            ...11111
        """, inks(STEEL, EMBER)),
        "augment": sprite("""
            .......0000
            .....00566500
            ....0565345540
            ...056535334410
            ..05643dd433420
            .05433dfdd33210
            0553dddfefd220
            043dffedfdd20
            032cddfddc20
            023333cc320
            .054543320
            .05454320
            ..343320
            ...2220
        """, inks(BRASS, RUBY)),
    }


def dynamo():
    p = Pen()
    plinth(p, 16, 13, 12, 5, STEEL, trim=COPPER)
    pipe(p, [(7, 17), (5, 13), (5, 11), (10, 9)], COPPER)
    column(p, 20, 3, [(5, 4), (5, 2), (4, 3), (4, 3), (4, 2)], STEEL)
    for i in range(3):
        column(p, 20, 8+3*i, [(6, 4), (6, 3), (5, 1)], COPPER)
    p.stamp(6, 10, """
        ...455554
        ..43333334
        .431gggg134
        431gggggg134
        431ggggdg134
        431gggdgg134
        .431gdgg134
        ..43333334
        ...222222
    """, inks(BRASS, IRON, d=RUBY[3]))
    p.stamp(9, 20, "5444444444443 4111111111113 31cdefffedc13 3111111111113 3222222222223",
            inks(STEEL, EMBER))
    p.stamp(6, 2, "....55 .555554 565544 .3443 ...43 ..43 ...3", inks(IRON))
    p.line(STEEL[2], 17, 4, 22, 4)
    return p.rim(STEEL[0])


def pulver():
    p = Pen()
    plinth(p, 16, 15, 12, 3, SLATE, trim=COPPER)
    p.stamp(8, 3, """
        4555555544444444
        5422222222222223
        4544444444444443
        .45333333333332
        ..453333333332
        ...4533333322
        ....43333322
        ....42222222
        ....33333322
    """, inks(STEEL))
    p.box(STEEL[3], 6, 12, 20, 9)
    p.stamp(4, 11, """
        ...455543
        ..55444443
        .4532222233
        45321eee1233
        4431efgfe133
        4321egbge123
        3321efgfe123
        33221eee1233
        .2322222232
        ..22333322
        ...222222
    """, inks(IRON, COPPER))
    p.stamp(15, 10, "555555555544 322222222223 3ececececec3 3dcdcdcdcdc3 3cccccccccc3 322222222223",
            inks(STEEL, COPPER))
    p.stamp(15, 16, "445555555544 423333333332 32eeeeeeee32 322222222222 212121212121",
            inks(STEEL, COPPER))
    p.stamp(13, 21, "3322222222233 .11111111111 .44333333333 ..554445434 ...3433333", inks(IRON))
    p.dot(IRON[5], 18, 26, 19, 26, 17, 28, 23, 25, 16, 27)
    return p.rim(STEEL[0])


def red_furnace():
    p = Pen()
    plinth(p, 16, 16, 10, 4, STEEL, trim=RUBY)
    for x in (4, 24):
        column(p, x+1, 7, [(2, 4), (3, 3), (3, 2), (2, 4), (2, 3),
                            (2, 3), (2, 2), (3, 3), (3, 2), (2, 3)]*2, STEEL)
        p.box(RUBY[3], x, 10, 2, 14)
        p.line(RUBY[5], x, 11, x, 23)
    p.stamp(7, 3, """
        ...455555555554
        ..55443333333443
        .5433eeeeeeee3343
        453eeddddeeeeddd43
        43eee34444443dcd33
        43de3455555543dc33
        43de3111111113dc33
        43de31ddeddd13dc33
        43de3111111113dc33
        43de3433333343dc33
        43ddccccccccccdc33
        43cd2222222222dc33
        432211111111112233
        432100000000001233
        432100000000001233
        432100000000001233
        432100000000001233
        432100000000001233
        432100000000001233
        433322222222223333
        344455555555554443
        233333333333333332
    """, inks(STEEL, RUBY))
    fire(p, 11, 12)
    p.line(EMBER[2], 11, 22, 20, 22)
    p.line(EMBER[5], 14, 22, 18, 22)
    return p.rim(STEEL[0])


def induct():
    p = Pen()
    plinth(p, 16, 16, 12, 2, STEEL)
    # Tall hot crucible wound with copper. The top surface follows the bowl lip.
    column(p, 16, 6, [(10, 5), (11, 4), (12, 3), (12, 2), (12, 2), (11, 3),
                      (10, 2)] + [(9, 2)]*11 + [(8, 1), (7, 1)], STEEL)
    for k in range(3):
        y = 12+4*k
        p.line(COPPER[2], 5, y+1, 8, y+3, 20, y+4, 26, y+2)
        p.line(COPPER[4], 5, y, 8, y+2, 20, y+3, 26, y+1)
        p.line(COPPER[5], 6, y-1, 9, y+1, 20, y+2, 26, y)
    p.stamp(5, 5, """
        .....44444444444
        ...5443333333333444
        .54322344444444322334
        5432456554455555443233
        4324555445544665544323
        4322355566655555443322
        .44322234444333332232
        ...3344333333333343
        .....22222222222
    """, inks(EMBER))
    p.stamp(9, 2, ".....4 ..3..4.....4 .4..45.....4 ....56..5.45", inks(EMBER))
    p.dot(EMBER[5], 4, 4, 24, 3, 26, 5)
    for x in (4, 27):
        column(p, x, 11, [(2, 5), (2, 3), (2, 2), (2, 2), (2, 3), (2, 3), (2, 2), (2, 2),
                           (2, 3), (2, 4), (2, 3), (2, 2), (2, 1)], IRON)
        p.line(RUBY[4], x, 14, x, 20)
    p.stamp(12, 19, ".444444. 45222243 43edde33 43edde33 43222233 .322223.", inks(STEEL, EMBER))
    return p.rim(STEEL[0])


def large():
    return {"dynamo": dynamo(), "pulver": pulver(), "rfKiln": red_furnace(), "induct": induct()}
