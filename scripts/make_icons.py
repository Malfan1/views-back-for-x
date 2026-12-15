#!/usr/bin/env python3
"""Generate the 16/32/48/128 px eye icons into ../icons/ (pure standard library, no Pillow).

Run:  python3 scripts/make_icons.py
The PNGs are committed, so you only need this if you want to change the design.
"""
import os
import struct
import zlib

BG = (79, 70, 229)        # indigo
WHITE = (255, 255, 255)
SS = 6                    # supersampling per axis for smooth edges


def inside_eye(x, y):
    """x, y in [-1, 1]. Almond-shaped eye outline."""
    ax = abs(x * 1.0)
    if ax > 0.78:
        return False
    half_height = 0.40 * (1 - (ax / 0.78) ** 1.7)
    return abs(y) <= half_height


def inside_circle(x, y, r):
    return x * x + y * y <= r * r


def inside_rounded_square(x, y, radius=0.44):
    # x, y in [-1, 1]; corners rounded with `radius` (in the same units)
    ax, ay = abs(x), abs(y)
    k = 1 - radius
    if ax <= k or ay <= k:
        return ax <= 1 and ay <= 1
    return (ax - k) ** 2 + (ay - k) ** 2 <= radius ** 2


def pixel(px, py, size):
    """Average colour of one pixel (RGBA) using SS x SS samples."""
    r = g = b = a = 0.0
    for sy in range(SS):
        for sx in range(SS):
            x = ((px + (sx + 0.5) / SS) / size) * 2 - 1
            y = ((py + (sy + 0.5) / SS) / size) * 2 - 1
            if not inside_rounded_square(x, y):
                continue
            colour = BG
            if inside_eye(x, y):
                colour = WHITE
                if inside_circle(x, y, 0.26):
                    colour = BG
                    if inside_circle(x + 0.09, y + 0.09, 0.07):   # small highlight
                        colour = WHITE
            r += colour[0]; g += colour[1]; b += colour[2]; a += 255
    n = SS * SS
    if a == 0:
        return (0, 0, 0, 0)
    covered = a / 255.0
    return (round(r / covered), round(g / covered), round(b / covered), round(a / n))


def write_png(path, size):
    raw = bytearray()
    for py in range(size):
        raw.append(0)  # filter type 0
        for px in range(size):
            raw.extend(pixel(px, py, size))

    def chunk(tag, data):
        body = tag + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
    os.makedirs(out, exist_ok=True)
    for s in (16, 32, 48, 128):
        write_png(os.path.join(out, f"icon-{s}.png"), s)
        print("wrote", f"icon-{s}.png")
