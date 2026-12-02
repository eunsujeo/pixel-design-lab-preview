"""Build the original Refined Pixel fixed-width digit subset."""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

DIGITS = (
    "01110 11011 10011 10101 11001 11011 01110",
    "00100 01100 00100 00100 00100 00100 01110",
    "01110 11011 00011 00110 01100 11000 11111",
    "11110 00011 00011 01110 00011 00011 11110",
    "00110 01110 11010 11010 11111 00010 00010",
    "11111 11000 11000 11110 00011 00011 11110",
    "01110 11000 11000 11110 11011 11011 01110",
    "11111 00011 00110 00110 01100 01100 01100",
    "01110 11011 11011 01110 11011 11011 01110",
    "01110 11011 11011 01111 00011 00011 01110",
)


def draw(rows):
    pen = TTGlyphPen(None)
    for row, bits in enumerate(rows):
        col = 0
        while col < len(bits):
            start = col
            while col < len(bits) and bits[col] == "1":
                col += 1
            if col == start:
                col += 1
                continue
            left, right = 55 + start * 92, 55 + col * 92
            bottom, top = (6 - row) * 100, (7 - row) * 100
            pen.moveTo((left, bottom))
            pen.lineTo((left, top))
            pen.lineTo((right, top))
            pen.lineTo((right, bottom))
            pen.closePath()
    return pen.glyph()


def main():
    builder = FontBuilder(1000, isTTF=True)
    names = [f"digit{i}" for i in range(10)]
    glyphs = {".notdef": draw([])}
    glyphs.update({name: draw(rows.split()) for name, rows in zip(names, DIGITS)})
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap({ord(str(i)): name for i, name in enumerate(names)})
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({name: (570, glyph.xMin if name in names else 0)
                                    for name, glyph in glyphs.items()})
    builder.setupHorizontalHeader(ascent=850, descent=-150)
    builder.setupNameTable({"familyName": "Refined Measure", "styleName": "Regular",
                            "fullName": "Refined Measure Regular", "psName": "RefinedMeasure-Regular"})
    builder.setupOS2(sTypoAscender=850, sTypoDescender=-150, usWinAscent=850, usWinDescent=150)
    builder.setupPost()
    builder.font.flavor = "woff2"
    builder.save(Path(__file__).with_name("a-measure.woff2"))


if __name__ == "__main__":
    main()
