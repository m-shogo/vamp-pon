"""Repair the 14 in-game cells of the U48 Yui sheet without redrawing her (Human 2026-12-14).

usage: fix-player-yui-cells.py <original player-yui.png> <output png>

1. fill the hole cut into the lantern flame   2. remove white cut-out leftovers beside the hair
3. remove the glow crumb beside the lantern    4. turn grey floor scraps into a soft dark shadow
5. walk_l_01 had no lantern: use walk_r_01 mirrored
6. hurt_r_00 and recoil_r_00 faced left: mirror them   7. lift the navy cloak so it reads at night
"""
import struct, sys, zlib

SIZE = 180


def read(path):
    data, i, idat = open(path, 'rb').read(), 8, b''
    while i < len(data):
        n, = struct.unpack('>I', data[i:i + 4]); kind = data[i + 4:i + 8]; body = data[i + 8:i + 8 + n]
        if kind == b'IHDR':
            w, h, depth, colour = struct.unpack('>IIBB', body[:10])
            assert (depth, colour, body[12]) == (8, 6, 0), 'expected 8-bit RGBA'
        if kind == b'IDAT': idat += body
        i += 12 + n
    raw, stride, rows, prev = zlib.decompress(idat), w * 4, [], bytearray(w * 4)
    for y in range(h):
        f, line = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for x in range(stride):
            a = line[x - 4] if x > 3 else 0; u = prev[x]; q = prev[x - 4] if x > 3 else 0
            if f == 1: p = a
            elif f == 2: p = u
            elif f == 3: p = (a + u) // 2
            elif f == 4:
                e = a + u - q; d = (abs(e - a), abs(e - u), abs(e - q))
                p = a if d[0] <= d[1] and d[0] <= d[2] else u if d[1] <= d[2] else q
            else: p = 0
            line[x] = (line[x] + p) & 255
        prev = line; rows.append([tuple(line[x:x + 4]) for x in range(0, stride, 4)])
    return rows


def write(path, rows):
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    raw = b''.join(b'\0' + b''.join(bytes(p) for p in r) for r in rows)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', len(rows[0]), len(rows), 8, 6, 0, 0, 0))
                           + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


FLAME = (255, 238, 176, 255)
HAIR_EDGE = (44, 26, 22, 255)
CLEAR = (0, 0, 0, 0)
# cell: column, row, flame hole boxes, hair leftover boxes, (glow crumb box)
CELLS = {
    'idle_l_00': (2, 0, [(49, 147, 52, 153)], [(46, 67, 51, 77)], (28, 138, 37, 158)),
    'idle_l_01': (6, 0, [(40, 142, 45, 148)], [(42, 71, 47, 81)], (20, 130, 28, 152)),
    'idle_r_01': (7, 0, [(134, 142, 139, 148)], [(132, 71, 137, 81)], (151, 130, 159, 152)),
    'walk_l_00': (4, 1, [(47, 147, 48, 152)], [(48, 75, 53, 86)], (28, 138, 36, 157)),
    'walk_r_00': (2, 1, [(135, 148, 137, 153)], [(130, 75, 136, 85)], (147, 138, 155, 157)),
    'walk_r_01': (3, 1, [(133, 150, 136, 155)], [(126, 75, 132, 87)], (146, 141, 154, 159)),
    'attack_r_00': (2, 2, [(40, 139, 44, 144)], [(62, 74, 67, 84)], None),
    'attack_l_00': (1, 2, [(127, 134, 130, 138)], [(107, 75, 111, 85), (112, 86, 116, 93)], None),
    'attack_l_01': (5, 2, [(109, 135, 113, 142)], [(104, 74, 111, 85)], None),
    'hurt_l_00': (1, 3, [], [(36, 85, 41, 95)], None),
    'recoil_l_00': (5, 3, [], [(53, 77, 58, 90)], None),
    'hurt_r_00': (2, 3, [], [(33, 85, 41, 98)], None),
    'recoil_r_00': (6, 3, [], [(35, 82, 40, 91)], None),
}


def inside(x, y, box, grow=0):
    return box[0] - grow <= x <= box[2] + grow and box[1] - grow <= y <= box[3] + grow


def repair(cell, flames, hairs, crumb):
    out = [r[:] for r in cell]
    for y in range(SIZE):
        for x in range(SIZE):
            r, g, b, a = cell[y][x]; lo, hi = min(r, g, b), max(r, g, b)
            if any(inside(x, y, box, 1) for box in flames) and (a < 255 or hi < 130):
                out[y][x] = FLAME
            elif crumb and inside(x, y, crumb):
                out[y][x] = CLEAR
            elif a and any(inside(x, y, box) for box in hairs) and b >= r - 5 and hi > 70:
                out[y][x] = HAIR_EDGE[:3] + (a,)
            elif a and y >= 163 and hi > 40 and hi - lo < 45 and b >= r:
                out[y][x] = (14, 14, 28, min(a, 130))
            elif a and b > r + 12 and b >= g and 34 < b < 150 and y < 163:  # navy cloth, not its outline
                k = 1 + 0.42 * min(1, (b - 34) / 30)
                out[y][x] = (min(255, round(r * k)), min(255, round(g * k * 1.04)), min(255, round(b * k)), a)
    return out


def main(source, target):
    sheet = read(source)
    get = lambda c, r: [row[c * SIZE:(c + 1) * SIZE] for row in sheet[r * SIZE:(r + 1) * SIZE]]
    done = {}
    for name, (c, r, flames, hairs, crumb) in CELLS.items():
        cell = repair(get(c, r), flames, hairs, crumb)
        done[(c, r)] = [row[::-1] for row in cell] if name in ('hurt_r_00', 'recoil_r_00') else cell
    done[(5, 1)] = [row[::-1] for row in done[(3, 1)]]  # walk_l_01
    for (c, r), cell in done.items():
        for y in range(SIZE): sheet[r * SIZE + y][c * SIZE:(c + 1) * SIZE] = cell[y]
    write(target, sheet)


if __name__ == '__main__':
    main(*sys.argv[1:3])
