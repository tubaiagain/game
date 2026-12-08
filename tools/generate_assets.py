"""
16-bit Pixel Art Asset Generator for Pet Kingdom (宠物王国).
Generates crisp, palette-shaded pixel PNG files into assets/ using only Python stdlib.
"""
import math
import os
import struct
import zlib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(BASE_DIR, "assets")
PETS_DIR = os.path.join(ASSETS_DIR, "pets")


def ensure_dirs():
    os.makedirs(ASSETS_DIR, exist_ok=True)
    os.makedirs(PETS_DIR, exist_ok=True)


def hex_to_rgba(h):
    h = h.lstrip("#")
    if len(h) == 6:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)
    if len(h) == 8:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), int(h[6:8], 16))
    raise ValueError(f"Bad color: {h}")


class PixelCanvas:
    def __init__(self, width, height, fill=(0, 0, 0, 0)):
        self.w = width
        self.h = height
        self.pixels = bytearray(fill * (width * height))

    def set(self, x, y, color):
        if 0 <= x < self.w and 0 <= y < self.h:
            if isinstance(color, str):
                color = hex_to_rgba(color)
            idx = (y * self.w + x) * 4
            a = color[3]
            if a == 255:
                self.pixels[idx : idx + 4] = bytes(color)
            elif a > 0:
                bg_r, bg_g, bg_b, bg_a = self.pixels[idx : idx + 4]
                fa = a / 255.0
                ia = 1.0 - fa
                self.pixels[idx] = int(color[0] * fa + bg_r * ia)
                self.pixels[idx + 1] = int(color[1] * fa + bg_g * ia)
                self.pixels[idx + 2] = int(color[2] * fa + bg_b * ia)
                self.pixels[idx + 3] = min(255, int(a + bg_a * ia))

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            idx = (y * self.w + x) * 4
            return tuple(self.pixels[idx : idx + 4])
        return (0, 0, 0, 0)

    def rect(self, x, y, w, h, color):
        for py in range(y, y + h):
            for px in range(x, x + w):
                self.set(px, py, color)

    def ellipse(self, cx, cy, rx, ry, color):
        for py in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for px in range(int(cx - rx) - 1, int(cx + rx) + 2):
                dx = (px - cx) / max(0.5, rx)
                dy = (py - cy) / max(0.5, ry)
                if dx * dx + dy * dy <= 1.0:
                    self.set(px, py, color)

    def line(self, x0, y0, x1, y1, color):
        dx = abs(x1 - x0)
        dy = -abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx + dy
        while True:
            self.set(x0, y0, color)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def blit(self, src, dx, dy, flip_x=False):
        for sy in range(src.h):
            for sx in range(src.w):
                tx = (src.w - 1 - sx) if flip_x else sx
                c = src.get(tx, sy)
                if c[3] > 0:
                    self.set(dx + sx, dy + sy, c)

    def add_outline(self, outline_color="#1d1828"):
        oc = hex_to_rgba(outline_color)
        copy = bytes(self.pixels)
        for y in range(self.h):
            for x in range(self.w):
                idx = (y * self.w + x) * 4
                if copy[idx + 3] == 0:
                    has_neighbor = False
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < self.w and 0 <= ny < self.h:
                            nidx = (ny * self.w + nx) * 4
                            if copy[nidx + 3] > 128:
                                has_neighbor = True
                                break
                    if has_neighbor:
                        self.set(x, y, oc)

    def draw_grid(self, ox, oy, rows, palette, scale=1):
        for ry, row in enumerate(rows):
            for rx, ch in enumerate(row):
                if ch in palette and palette[ch] is not None:
                    c = palette[ch]
                    if scale == 1:
                        self.set(ox + rx, oy + ry, c)
                    else:
                        self.rect(ox + rx * scale, oy + ry * scale, scale, scale, c)

    def save_png(self, path):
        raw = bytearray()
        stride = self.w * 4
        for y in range(self.h):
            raw.append(0)
            raw.extend(self.pixels[y * stride : (y + 1) * stride])
        compressed = zlib.compress(bytes(raw), 9)

        def chunk(tag, data):
            return (
                struct.pack("!I", len(data))
                + tag
                + data
                + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
            )

        ihdr = struct.pack("!IIBBBBB", self.w, self.h, 8, 6, 0, 0, 0)
        png = (
            b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", compressed)
            + chunk(b"IEND", b"")
        )
        with open(path, "wb") as f:
            f.write(png)


def h_noise(x, y, seed=17):
    v = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
    return (v ^ (v >> 16)) & 0xFF


# ---------------------------------------------------------------------------
# 1. TILESET (32x32 tiles, 8 cols x 4 rows = 256x128)
# ---------------------------------------------------------------------------
def build_tileset():
    ts = PixelCanvas(256, 448)

    def draw_grass_base(tx, ty, variant=0):
        ox, oy = tx * 32, ty * 32
        base_cols = ["#5ab552", "#51a84a", "#63c158", "#489b42"]
        for y in range(32):
            for x in range(32):
                n = h_noise(x + variant * 31, y + variant * 17, 42)
                c = base_cols[0]
                if n < 50:
                    c = base_cols[1]
                elif n > 215:
                    c = base_cols[2]
                elif n > 245:
                    c = base_cols[3]
                ts.set(ox + x, oy + y, c)
        # Blade tufts
        tufts = [(5, 7), (19, 5), (12, 18), (25, 24)]
        if variant == 1:
            tufts = [(6, 10), (22, 14), (10, 26)]
        elif variant == 2:
            tufts = [(8, 6), (24, 9), (16, 22)]
        for bx, by in tufts:
            ts.set(ox + bx, oy + by, "#3d8838")
            ts.set(ox + bx - 1, oy + by - 1, "#79d867")
            ts.set(ox + bx + 1, oy + by - 1, "#79d867")
        if variant == 1:
            # Tiny wildflowers
            for fx, fy, fc in [(14, 10, "#fff078"), (24, 21, "#ffffff"), (7, 22, "#ffb3d9")]:
                ts.set(ox + fx, oy + fy, "#e07020")
                ts.set(ox + fx - 1, oy + fy, fc)
                ts.set(ox + fx + 1, oy + fy, fc)
                ts.set(ox + fx, oy + fy - 1, fc)
                ts.set(ox + fx, oy + fy + 1, fc)
        elif variant == 2:
            # Small pebbles / clover
            for px, py in [(9, 14), (21, 20)]:
                ts.rect(ox + px, oy + py, 3, 2, "#879b78")
                ts.set(ox + px, oy + py, "#b3c4a4")

    draw_grass_base(0, 0, 0)
    draw_grass_base(1, 0, 1)
    draw_grass_base(2, 0, 2)

    # (3, 0): Dirt Road (土路)
    ox, oy = 3 * 32, 0
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 99)
            c = "#d6a46c"
            if n < 55:
                c = "#c48f56"
            elif n > 210:
                c = "#e2b882"
            elif n > 244:
                c = "#ad7844"
            ts.set(ox + x, oy + y, c)
    # Soft pebble accents
    for px, py in [(6, 8), (21, 14), (11, 25), (26, 27)]:
        ts.rect(ox + px, oy + py, 2, 2, "#b47f49")
        ts.set(ox + px, oy + py, "#ebca98")

    # (4, 0) & (5, 0): Dark Shrub Tall Grass (深色灌木草丛 - 2 frames)
    for frame in range(2):
        ox, oy = (4 + frame) * 32, 0
        draw_grass_base(4 + frame, 0, 0)
        shift = 1 if frame == 1 else 0
        # Draw cluster of 4 deep dark emerald bushes
        clusters = [(9 + shift, 11), (21 - shift, 10), (10 - shift, 22), (22 + shift, 22), (16, 16)]
        for cx, cy in clusters:
            ts.ellipse(ox + cx, oy + cy + 1, 7, 6, "#163928")
            ts.ellipse(ox + cx, oy + cy, 6, 5, "#215a3b")
            ts.ellipse(ox + cx - 1, oy + cy - 1, 4, 3, "#2d7c4c")
            ts.set(ox + cx - 2, oy + cy - 2, "#4aa565")
            ts.set(ox + cx + 1, oy + cy - 2, "#4aa565")

    # (6, 0): Tree Stump Obstacle (树桩障碍)
    draw_grass_base(6, 0, 0)
    ox, oy = 6 * 32, 0
    stump = PixelCanvas(32, 32)
    # Shadow
    stump.ellipse(16, 26, 11, 4, "#2d5c2a")
    # Roots & Trunk
    stump.rect(8, 13, 16, 12, "#734224")
    stump.rect(6, 22, 4, 4, "#61361c")
    stump.rect(22, 22, 4, 4, "#61361c")
    stump.rect(10, 14, 3, 10, "#8c5330")
    stump.rect(19, 14, 3, 10, "#593018")
    # Top cut face (rings)
    stump.ellipse(16, 13, 9, 5, "#dfaf74")
    stump.ellipse(16, 13, 6, 3, "#c48d4f")
    stump.ellipse(16, 13, 3, 1, "#9c6633")
    # Moss patch on side
    stump.rect(8, 19, 4, 3, "#499c43")
    stump.set(9, 19, "#73cc5b")
    stump.add_outline("#24140e")
    ts.blit(stump, ox, oy)

    # (7, 0): Signpost with directional arrow prompts (路牌带方向箭头提示)
    draw_grass_base(7, 0, 0)
    ox, oy = 7 * 32, 0
    sign = PixelCanvas(32, 32)
    sign.ellipse(16, 28, 6, 2, "#2f612c")
    # Wooden post
    sign.rect(14, 8, 4, 20, "#754424")
    sign.rect(15, 9, 1, 18, "#9c6036")
    # Top arrow pointing RIGHT (→)
    sign.rect(7, 6, 16, 7, "#c98b4e")
    sign.rect(8, 7, 14, 5, "#e2a96a")
    # Right arrow tip
    sign.rect(23, 7, 2, 5, "#e2a96a")
    sign.rect(25, 8, 2, 3, "#e2a96a")
    sign.set(27, 9, "#e2a96a")
    # Arrow icon carved on board
    sign.line(11, 9, 21, 9, "#6a3b1c")
    sign.set(19, 8, "#6a3b1c")
    sign.set(19, 10, "#6a3b1c")
    # Lower arrow pointing LEFT (←)
    sign.rect(8, 15, 16, 6, "#b8783e")
    sign.rect(9, 16, 14, 4, "#d49658")
    sign.rect(6, 16, 2, 4, "#d49658")
    sign.set(5, 17, "#d49658")
    sign.set(5, 18, "#d49658")
    sign.line(10, 18, 19, 18, "#5d3217")
    sign.set(12, 17, "#5d3217")
    sign.set(12, 19, "#5d3217")
    sign.add_outline("#261710")
    ts.blit(sign, ox, oy)

    # Row 1: Highland Cliffs & Wooden Stairs
    # (0, 1): Highland Grass (slightly brighter elevated turf)
    ox, oy = 0, 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 71)
            c = "#70c95c"
            if n < 50:
                c = "#62b84e"
            elif n > 215:
                c = "#84da6a"
            ts.set(ox + x, oy + y, c)
    for bx, by in [(7, 9), (22, 17), (13, 25)]:
        ts.set(ox + bx, oy + by, "#4f9d40")
        ts.set(ox + bx + 1, oy + by - 1, "#98ea7d")

    # (1, 1): Cliff Top Overhang Edge (highland top -> cliff wall below)
    for y in range(32):
        for x in range(32):
            c = ts.get(x, 32 + y)
            ts.set(32 + x, 32 + y, c)
    ox, oy = 32, 32
    ts.rect(ox, oy + 24, 32, 4, "#3b7e34")
    ts.rect(ox, oy + 28, 32, 2, "#243b25")
    ts.rect(ox, oy + 30, 32, 2, "#6c5243")
    for x in range(0, 32, 4):
        ts.rect(ox + x, oy + 26 + ((x // 4) % 2), 3, 2, "#4f9c42")

    # (2, 1): Cliff Wall Face (高地悬崖峭壁)
    ox, oy = 64, 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 303)
            c = "#7b5c49"
            if y < 4:
                c = "#4e392d"  # overhang shadow
            elif n < 60:
                c = "#634838"
            elif n > 205:
                c = "#91705a"
            ts.set(ox + x, oy + y, c)
    # Stratified rock cracks
    for rx, ry, rw in [(2, 8, 12), (17, 10, 13), (5, 19, 16), (19, 24, 11)]:
        ts.rect(ox + rx, oy + ry, rw, 2, "#4b3528")
        ts.rect(ox + rx + 1, oy + ry + 2, rw - 2, 1, "#9e7c64")
    # Vertical fissure
    ts.line(ox + 15, oy + 4, ox + 15, oy + 28, "#4b3528")
    ts.line(ox + 3, oy + 12, ox + 3, oy + 29, "#543d2f")

    # (3, 1): Cliff Base (rock wall bottom meeting grass shadow)
    draw_grass_base(3, 1, 0)
    ox, oy = 96, 32
    for y in range(20):
        for x in range(32):
            n = h_noise(x, y, 304)
            c = "#745644" if n >= 70 else "#5c4233"
            if n > 210:
                c = "#8a6853"
            ts.set(ox + x, oy + y, c)
    ts.rect(ox, oy + 18, 32, 2, "#32221a")
    ts.rect(ox, oy + 20, 32, 4, "#356e30")  # Cast shadow on grass below

    # (4, 1): Cliff Left/Right border wall (vertical rocky ledge)
    draw_grass_base(4, 1, 0)
    ox, oy = 128, 32
    ts.rect(ox + 18, oy, 14, 32, "#755745")
    ts.rect(ox + 16, oy, 2, 32, "#32221a")
    ts.rect(ox + 12, oy, 4, 32, "#3b7634")

    # (5, 1): Wooden Stairs Upper (木质阶梯 上段)
    # (6, 1): Wooden Stairs Middle/Lower (木质阶梯 下段)
    for st_idx in range(2):
        ox, oy = (5 + st_idx) * 32, 32
        # Rocky base behind stairs
        for y in range(32):
            for x in range(32):
                ts.set(ox + x, oy + y, "#684c3c" if (x + y) % 5 else "#523b2e")
        # Side wooden rails
        ts.rect(ox + 2, oy, 4, 32, "#61381e")
        ts.rect(ox + 3, oy, 2, 32, "#87512d")
        ts.rect(ox + 26, oy, 4, 32, "#61381e")
        ts.rect(ox + 27, oy, 2, 32, "#87512d")
        # 4 crisp horizontal steps per tile
        for step in range(4):
            sy = oy + step * 8
            ts.rect(ox + 5, sy, 22, 6, "#c2844c")
            ts.rect(ox + 5, sy, 22, 2, "#e0a569")  # bright top lip
            ts.rect(ox + 5, sy + 6, 22, 2, "#4b2a15")  # deep riser shadow
            # Wood plank nails
            ts.set(ox + 7, sy + 3, "#5e361b")
            ts.set(ox + 24, sy + 3, "#5e361b")

    # (7, 1): Highland cliff right border
    draw_grass_base(7, 1, 0)
    ox, oy = 224, 32
    ts.rect(ox, oy, 14, 32, "#755745")
    ts.rect(ox + 14, oy, 2, 32, "#32221a")
    ts.rect(ox + 16, oy, 4, 32, "#3b7634")

    # Row 2: Chests, Big Tree (2x2), Water
    # (0, 2): Wild Treasure Chest Closed (野外宝箱)
    draw_grass_base(0, 2, 0)
    ox, oy = 0, 64
    ch_c = PixelCanvas(32, 32)
    ch_c.ellipse(16, 27, 10, 3, "#2c5b29")
    ch_c.rect(6, 11, 20, 15, "#8b4b24")
    ch_c.rect(7, 12, 18, 6, "#b86b35")  # lid
    ch_c.rect(6, 17, 20, 2, "#472410")  # lid seam
    # Golden straps & lock
    ch_c.rect(8, 11, 3, 15, "#f0c23c")
    ch_c.rect(21, 11, 3, 15, "#f0c23c")
    ch_c.rect(14, 16, 4, 5, "#ffe46b")
    ch_c.set(15, 18, "#45290a")
    ch_c.set(16, 18, "#45290a")
    ch_c.add_outline("#22120a")
    ts.blit(ch_c, ox, oy)

    # (1, 2): Wild Treasure Chest Opened
    draw_grass_base(1, 2, 0)
    ox, oy = 32, 64
    ch_o = PixelCanvas(32, 32)
    ch_o.ellipse(16, 27, 10, 3, "#2c5b29")
    # Open lid tilted back
    ch_o.rect(6, 6, 20, 7, "#6b3819")
    ch_o.rect(8, 6, 3, 7, "#d9a528")
    ch_o.rect(21, 6, 3, 7, "#d9a528")
    # Dark interior + glowing loot glint
    ch_o.rect(7, 13, 18, 5, "#2b160c")
    ch_o.rect(11, 14, 10, 3, "#ffd84d")
    ch_o.set(16, 12, "#fff9b0")
    # Base box
    ch_o.rect(6, 17, 20, 9, "#8b4b24")
    ch_o.rect(8, 17, 3, 9, "#f0c23c")
    ch_o.rect(21, 17, 3, 9, "#f0c23c")
    ch_o.add_outline("#22120a")
    ts.blit(ch_o, ox, oy)

    # (2,2)-(5,2): Big 2x2 Lush RPG Tree (spread across 4 tiles: TL, TR, BL, BR)
    tree = PixelCanvas(64, 64)
    # Shadow
    tree.ellipse(32, 56, 20, 6, "#2c5d29")
    # Trunk
    tree.rect(24, 34, 16, 22, "#6d4023")
    tree.rect(26, 34, 5, 22, "#8c542f")
    tree.rect(36, 34, 4, 22, "#512e17")
    # Canopy blobs
    for cx, cy, rx, ry, col in [
        (32, 24, 24, 18, "#1e5130"),
        (22, 26, 14, 12, "#24663b"),
        (42, 26, 14, 12, "#1f5a34"),
        (32, 18, 20, 14, "#2d7d47"),
        (27, 14, 13, 9, "#42a15b"),
        (37, 15, 11, 8, "#389151"),
        (30, 10, 8, 5, "#67c778"),
    ]:
        tree.ellipse(cx, cy, rx, ry, col)
    tree.add_outline("#152b1b")
    # Blit onto grass background in tiles (2,2), (3,2), (4,2), (5,2) -> TL, TR, BL, BR
    # Let's pack TL=(2,2), TR=(3,2), BL=(4,2), BR=(5,2)
    for idx, (sx, sy) in enumerate([(0, 0), (32, 0), (0, 32), (32, 32)]):
        draw_grass_base(2 + idx, 2, 0)
        ox, oy = (2 + idx) * 32, 64
        for py in range(32):
            for px in range(32):
                c = tree.get(sx + px, sy + py)
                if c[3] > 0:
                    ts.set(ox + px, oy + py, c)

    # (6,2) & (7,2): Water Pond Tiles (animated 2 frames)
    for f in range(2):
        ox, oy = (6 + f) * 32, 64
        for y in range(32):
            for x in range(32):
                wave = (x + y * 2 + f * 6) % 16
                c = "#3a89c9"
                if wave < 3:
                    c = "#56a8e8"
                elif wave == 8:
                    c = "#8cd4ff"
                ts.set(ox + x, oy + y, c)

    # Row 3: Useful overlay/special tiles
    # (0,3): Heal Spring / Camp Altar (治愈泉水)
    draw_grass_base(0, 3, 0)
    ox, oy = 0, 96
    sp = PixelCanvas(32, 32)
    sp.ellipse(16, 17, 13, 11, "#7c8899")
    sp.ellipse(16, 17, 10, 8, "#4ec4f0")
    sp.ellipse(15, 16, 6, 4, "#9ce8ff")
    sp.set(13, 14, "#ffffff")
    sp.set(19, 18, "#ffffff")
    sp.add_outline("#222a38")
    ts.blit(sp, ox, oy)

    # (1,3): Highland Cliff Corner / Flower Stone
    draw_grass_base(1, 3, 1)
    # (2,3): Dirt path vertical & edge decals for nice borders (we also composite borders procedurally)
    # Let's draw a cute rock obstacle in (2,3)
    draw_grass_base(2, 3, 0)
    rk = PixelCanvas(32, 32)
    rk.ellipse(16, 24, 11, 4, "#2d5d2b")
    rk.ellipse(16, 18, 10, 8, "#727b88")
    rk.ellipse(14, 15, 7, 5, "#94a0b0")
    rk.ellipse(12, 13, 4, 2, "#b8c4d4")
    rk.add_outline("#222630")
    ts.blit(rk, 64, 96)

    # -----------------------------------------------------------------------
    # Row 4 & 5: Village Cottages, Fences, Barrels, Crystals, Portals, Waterfall
    # -----------------------------------------------------------------------
    # (0,4)-(2,4) Roof Left, Mid, Right (bright golden yellow RPG roof)
    for col in range(3):
        ox, oy = col * 32, 4 * 32
        for y in range(32):
            for x in range(32):
                c = "#f2cf33" if y < 22 else "#d19e1d"
                if y < 5:
                    c = "#ffe86b"
                elif y >= 28:
                    c = "#7a5311"
                if (x + y) % 9 == 0 and y < 26:
                    c = "#fae055"
                ts.set(ox + x, oy + y, c)
        # Roof side eaves outline
        if col == 0:
            ts.rect(ox, oy, 3, 32, "#7a5311")
        if col == 2:
            ts.rect(ox + 29, oy, 3, 32, "#7a5311")

    # (3,4) Winged Potion Sign Roof Overlay (药水屋屋顶招牌)
    for y in range(32):
        for x in range(32):
            ts.set(3 * 32 + x, 4 * 32 + y, ts.get(1 * 32 + x, 4 * 32 + y))
    ox, oy = 3 * 32, 4 * 32
    # White pixel wings + glowing magenta potion bottle
    ts.ellipse(ox + 7, oy + 18, 6, 4, "#ffffff")
    ts.ellipse(ox + 25, oy + 18, 6, 4, "#ffffff")
    ts.ellipse(ox + 16, oy + 21, 6, 6, "#d936a8")
    ts.ellipse(ox + 15, oy + 19, 2, 2, "#ff99e0")
    ts.rect(ox + 14, oy + 12, 4, 4, "#aee8ff")

    # (0,5) Wall Window, (1,5) Wall Door, (2,5) Wall Right
    for col in range(3):
        draw_grass_base(col, 5, 0)
        ox, oy = col * 32, 5 * 32
        ts.rect(ox, oy, 32, 26, "#f2f5f7")
        ts.rect(ox, oy + 22, 32, 4, "#c5ced6")
        ts.rect(ox, oy + 26, 32, 2, "#2e353d")
        if col == 0 or col == 2:
            # Green-framed arched window
            ts.rect(ox + 9, oy + 6, 14, 12, "#2f7a3e")
            ts.rect(ox + 11, oy + 8, 10, 8, "#8be0ff")
            ts.rect(ox + 15, oy + 8, 2, 8, "#2f7a3e")
            ts.rect(ox + 11, oy + 11, 10, 2, "#2f7a3e")
        else:
            # Ornate golden wooden door
            ts.rect(ox + 8, oy + 4, 16, 22, "#875321")
            ts.rect(ox + 10, oy + 6, 12, 20, "#ba7b38")
            ts.rect(ox + 19, oy + 15, 2, 3, "#ffe46b")

    # (4,4): Wooden Fence (木栅栏)
    draw_grass_base(4, 4, 0)
    ox, oy = 4 * 32, 4 * 32
    fn = PixelCanvas(32, 32)
    fn.rect(0, 12, 32, 4, "#b8793e")
    fn.rect(0, 20, 32, 4, "#a36731")
    fn.rect(4, 6, 6, 22, "#875022")
    fn.rect(5, 7, 4, 18, "#c78548")
    fn.rect(22, 6, 6, 22, "#875022")
    fn.rect(23, 7, 4, 18, "#c78548")
    fn.add_outline("#29160b")
    ts.blit(fn, ox, oy)

    # (5,4): Wooden Barrel & Crate (木桶/木箱)
    draw_grass_base(5, 4, 0)
    ox, oy = 5 * 32, 4 * 32
    br = PixelCanvas(32, 32)
    br.ellipse(16, 27, 10, 3, "#2c5b29")
    br.ellipse(16, 17, 10, 10, "#995c2d")
    br.rect(7, 13, 18, 3, "#5e6875")
    br.rect(7, 20, 18, 3, "#5e6875")
    br.ellipse(16, 10, 8, 3, "#c9864d")
    br.add_outline("#22120a")
    ts.blit(br, ox, oy)

    # (6,4): Purple Crystal Cluster (紫色水晶花)
    draw_grass_base(6, 4, 0)
    ox, oy = 6 * 32, 4 * 32
    cr = PixelCanvas(32, 32)
    cr.ellipse(16, 25, 10, 3, "#2c5b29")
    for cx, ch, col, hi in [(11, 13, "#b845e6", "#f2b8ff"), (17, 17, "#d15cff", "#ffffff"), (22, 11, "#9a34c9", "#e29cff")]:
        for r in range(ch):
            w = min(4, 1 + r // 2)
            cr.rect(cx - w, 24 - ch + r, w * 2, 1, col)
            cr.rect(cx - 1, 24 - ch + r, 2, 1, hi)
    cr.add_outline("#2b0d3d")
    ts.blit(cr, ox, oy)

    # (7,4): Blue Silver Chest Closed & (7,5): Blue Silver Chest Open
    for opened, ry in [(False, 4), (True, 5)]:
        draw_grass_base(7, ry, 0)
        ox, oy = 7 * 32, ry * 32
        bc = PixelCanvas(32, 32)
        bc.ellipse(16, 27, 10, 3, "#2c5b29")
        if not opened:
            bc.rect(6, 11, 20, 15, "#235da8")
            bc.rect(7, 12, 18, 6, "#3b87e0")
            bc.rect(8, 11, 3, 15, "#d8e4f2")
            bc.rect(21, 11, 3, 15, "#d8e4f2")
            bc.rect(14, 16, 4, 5, "#ffe46b")
        else:
            bc.rect(6, 6, 20, 7, "#1e4b8a")
            bc.rect(7, 13, 18, 5, "#111b2b")
            bc.rect(11, 14, 10, 3, "#ffe46b")
            bc.rect(6, 17, 20, 9, "#235da8")
            bc.rect(8, 17, 3, 9, "#d8e4f2")
            bc.rect(21, 17, 3, 9, "#d8e4f2")
        bc.add_outline("#121d2e")
        ts.blit(bc, ox, oy)

    # (4,5): Glowing Blue Portal Door (蓝色传送门)
    draw_grass_base(4, 5, 0)
    ox, oy = 4 * 32, 5 * 32
    pd = PixelCanvas(32, 32)
    pd.rect(5, 3, 22, 27, "#58687a")
    pd.rect(7, 5, 18, 25, "#b3c5d9")
    pd.rect(9, 7, 14, 22, "#1c67b8")
    pd.ellipse(16, 18, 5, 8, "#5cd2ff")
    pd.ellipse(16, 17, 2, 5, "#e0f9ff")
    pd.add_outline("#18202b")
    ts.blit(pd, ox, oy)

    # (5,5): Pine Tree Top & (6,5): Pine Tree Bottom (2-tile tall pine)
    for ry, is_top in [(5, True), (6, False)]:
        draw_grass_base(5, ry, 0)
        ox, oy = 5 * 32, ry * 32
        pt = PixelCanvas(32, 32)
        if is_top:
            for tier in range(2):
                ty = 3 + tier * 11
                for r in range(13):
                    w = 2 + (r * (7 + tier * 3)) // 13
                    pt.rect(16 - w, ty + r, w * 2, 1, "#216e42" if r < 9 else "#14472a")
                    pt.rect(15 - w // 2, ty + r, max(1, w), 1, "#3ba160")
        else:
            pt.ellipse(16, 27, 10, 3, "#2c5b29")
            pt.rect(12, 14, 8, 13, "#6b3e20")
            pt.rect(13, 14, 3, 13, "#8f552e")
            for r in range(16):
                w = 4 + (r * 10) // 16
                pt.rect(16 - w, r, w * 2, 1, "#216e42" if r < 12 else "#14472a")
        pt.add_outline("#11291b")
        ts.blit(pt, ox, oy)

    # (6,5) & (6,6): Animated Cascading Waterfall (瀑布水流 2 frames)
    for f in range(2):
        ox, oy = 6 * 32, (5 + f) * 32
        for y in range(32):
            for x in range(32):
                stripe = (x // 4 + y + f * 4) % 8
                c = "#49a7eb"
                if stripe < 2:
                    c = "#8ee2ff"
                elif stripe == 4:
                    c = "#ffffff" if (x + y) % 3 == 0 else "#6cc8fa"
                ts.set(ox + x, oy + y, c)
        # Cliff bank edges
        ts.rect(ox, oy, 2, 32, "#2f5d85")
        ts.rect(ox + 30, oy, 2, 32, "#2f5d85")

    # Row 6: (0,6) Yellow-Green Ridge Turf, (1,6) Tall Cliff Ladder, (2,6) Waterfall Splash Base
    ox, oy = 0, 6 * 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 811)
            c = "#a6e043" if n < 190 else "#b9ed55"
            if n < 45:
                c = "#91cc33"
            ts.set(ox + x, oy + y, c)
    for bx, by in [(7, 9), (22, 19)]:
        ts.set(ox + bx, oy + by, "#72a822")
        ts.set(ox + bx + 1, oy + by - 1, "#d0fa75")

    # (1,6): Tall Cliff Ladder (黄绿藤木长梯)
    ox, oy = 1 * 32, 6 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, "#684c3c" if (x + y) % 5 else "#523b2e")
    ts.rect(ox + 6, oy, 3, 32, "#634019")
    ts.rect(ox + 23, oy, 3, 32, "#634019")
    for step in range(4):
        sy = oy + step * 8 + 1
        ts.rect(ox + 7, sy, 18, 5, "#b3c938")
        ts.rect(ox + 7, sy, 18, 2, "#d8ed5c")
        ts.rect(ox + 7, sy + 5, 18, 2, "#4a3316")

    # (2,6): Waterfall Foam Base (瀑布水花)
    ox, oy = 2 * 32, 6 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, "#56a8e8" if (x + y) % 4 else "#8cd4ff")
    ts.ellipse(ox + 16, oy + 12, 13, 7, "#d6f5ff")
    ts.ellipse(ox + 16, oy + 10, 9, 4, "#ffffff")

    # (3,6): Wooden Bridge over River (过河木桥)
    ox, oy = 3 * 32, 6 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, "#3a89c9" if (x + y) % 5 else "#56a8e8")
    # Top & bottom bridge rails
    ts.rect(ox, oy + 2, 32, 4, "#593218")
    ts.rect(ox, oy + 3, 32, 2, "#8c542b")
    ts.rect(ox, oy + 26, 32, 4, "#593218")
    ts.rect(ox, oy + 27, 32, 2, "#8c542b")
    # Vertical planks
    for px in range(0, 32, 6):
        ts.rect(ox + px, oy + 5, 5, 21, "#c78548")
        ts.rect(ox + px, oy + 5, 5, 2, "#e0a569")
        ts.rect(ox + px + 5, oy + 5, 1, 21, "#4a2912")
        ts.set(ox + px + 2, oy + 7, "#5e361b")
        ts.set(ox + px + 2, oy + 23, "#5e361b")

    # -----------------------------------------------------------------------
    # Row 7: Metal Ruins (金属遗迹: Floor, Wall, Pillar, Red Gem Pillar, Door, Chests)
    # -----------------------------------------------------------------------
    # (0,7): Metal Ruins Floor (冰蓝金属地板)
    ox, oy = 0, 7 * 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 919)
            c = "#8bc8eb" if n < 195 else "#9dd6f5"
            if n < 38:
                c = "#75b3d9"
            if x == 0 or y == 0:
                c = "#7ab9de"
            ts.set(ox + x, oy + y, c)
    # Subtle ancient crack detail
    ts.line(ox + 9, oy + 12, ox + 13, oy + 16, "#558cb3")
    ts.line(ox + 13, oy + 16, ox + 11, oy + 20, "#558cb3")

    # (1,7): Metal Ruins Wall Face (金属遗迹墙壁与符文带)
    ox, oy = 1 * 32, 7 * 32
    for y in range(32):
        for x in range(32):
            c = "#5a97bf" if y < 22 else "#417399"
            if y < 5:
                c = "#c9e7fa"
            elif y == 5 or y == 11:
                c = "#355e80"
            elif 6 <= y <= 10:
                c = "#78b6db" if (x % 4 != 0) else "#355e80"
            ts.set(ox + x, oy + y, c)
    ts.rect(ox, oy + 29, 32, 3, "#25445e")

    # (2,7): Metal Pillar Top/Shaft (白色银钢立柱)
    ox, oy = 2 * 32, 7 * 32
    ts.rect(ox, oy, 32, 32, "#8bc8eb")
    ts.rect(ox + 6, oy, 20, 32, "#cbe6f7")
    ts.rect(ox + 8, oy, 10, 32, "#f0f9ff")
    ts.rect(ox + 22, oy, 4, 32, "#6fa5c9")
    ts.rect(ox + 5, oy, 1, 32, "#2e4f6b")
    ts.rect(ox + 26, oy, 1, 32, "#2e4f6b")

    # (3,7): Metal Pillar Base with Red Core Gem (带红宝石核心立柱)
    for y in range(32):
        for x in range(32):
            ts.set(3 * 32 + x, 7 * 32 + y, ts.get(2 * 32 + x, 7 * 32 + y))
    ox, oy = 3 * 32, 7 * 32
    ts.rect(ox + 6, oy + 24, 20, 6, "#4d7ea3")
    ts.rect(ox + 6, oy + 30, 20, 2, "#233c52")
    ts.rect(ox + 12, oy + 10, 8, 10, "#5e92b8")
    ts.rect(ox + 14, oy + 12, 4, 5, "#ff4d2e")
    ts.rect(ox + 15, oy + 13, 2, 2, "#ffd180")

    # (4,7): Metal Ruins Portal Doorway (遗迹传送石门)
    ox, oy = 4 * 32, 7 * 32
    ts.rect(ox, oy, 32, 32, "#5a97bf")
    ts.rect(ox + 3, oy + 2, 26, 28, "#b8dcf2")
    ts.rect(ox + 6, oy + 5, 20, 25, "#2b5273")
    ts.rect(ox + 9, oy + 8, 14, 22, "#19334a")
    for sy in (14, 20, 26):
        ts.rect(ox + 9, oy + sy, 14, 2, "#558cb3")

    # (5,7) & (6,7): Blue Chest on Metal Floor (closed & open)
    for opened, col in [(False, 5), (True, 6)]:
        ox, oy = col * 32, 7 * 32
        for y in range(32):
            for x in range(32):
                ts.set(ox + x, oy + y, ts.get(x, 7 * 32 + y))
        bc = PixelCanvas(32, 32)
        bc.ellipse(16, 27, 10, 3, "#497ea3")
        if not opened:
            bc.rect(6, 11, 20, 15, "#235da8")
            bc.rect(7, 12, 18, 6, "#3b87e0")
            bc.rect(8, 11, 3, 15, "#d8e4f2")
            bc.rect(21, 11, 3, 15, "#d8e4f2")
            bc.rect(14, 16, 4, 5, "#ffe46b")
        else:
            bc.rect(6, 6, 20, 7, "#1e4b8a")
            bc.rect(7, 13, 18, 5, "#111b2b")
            bc.rect(11, 14, 10, 3, "#ffe46b")
            bc.rect(6, 17, 20, 9, "#235da8")
            bc.rect(8, 17, 3, 9, "#d8e4f2")
            bc.rect(21, 17, 3, 9, "#d8e4f2")
        bc.add_outline("#121d2e")
        ts.blit(bc, ox, oy)

    # -----------------------------------------------------------------------
    # Row 8-11: New Biome Tiles (Desert, Lava, Void, Capital, Steampunk, Sea, Temple)
    # -----------------------------------------------------------------------
    # (0,8) Desert Sand
    ox, oy = 0, 8 * 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 1001)
            wave = (x + y * 2) % 16
            c = "#edd07e" if wave < 10 else "#f7de94"
            if n < 35:
                c = "#deb75b"
            ts.set(ox + x, oy + y, c)

    # (1,8) Desert Cactus / Dune Obstacle
    for y in range(32):
        for x in range(32):
            ts.set(32 + x, 8 * 32 + y, ts.get(x, 8 * 32 + y))
    cx = PixelCanvas(32, 32)
    cx.ellipse(16, 27, 8, 2, "#c49f47")
    cx.rect(13, 8, 6, 19, "#369e4a")
    cx.rect(14, 9, 2, 17, "#63c96e")
    cx.rect(7, 13, 6, 4, "#369e4a")
    cx.rect(7, 9, 4, 5, "#369e4a")
    cx.rect(19, 15, 6, 4, "#369e4a")
    cx.rect(21, 11, 4, 5, "#369e4a")
    cx.add_outline("#193d20")
    ts.blit(cx, 32, 8 * 32)

    # (2,8) Volcanic Obsidian Floor
    ox, oy = 64, 8 * 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 1002)
            c = "#3a282c" if n < 185 else "#4f363c"
            if n < 35:
                c = "#291a1d"
            ts.set(ox + x, oy + y, c)
    ts.line(ox + 6, oy + 10, ox + 15, oy + 14, "#85382c")

    # (3,8) Glowing Magma Lava Pool
    ox, oy = 96, 8 * 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x // 2, y // 2, 1003)
            c = "#e84a1e" if n < 160 else "#ff8e2b"
            if n > 220:
                c = "#ffe266"
            elif n < 45:
                c = "#b82514"
            ts.set(ox + x, oy + y, c)

    # (4,8) Void Rift Purple Ground
    ox, oy = 128, 8 * 32
    for y in range(32):
        for x in range(32):
            n = h_noise(x, y, 1004)
            c = "#462f6b" if n < 190 else "#5a3d87"
            if n < 35:
                c = "#332152"
            ts.set(ox + x, oy + y, c)

    # (5,8) Void Rift Energy Fissure (blocked)
    ox, oy = 160, 8 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(128 + x, 8 * 32 + y))
    vc = PixelCanvas(32, 32)
    vc.ellipse(16, 17, 11, 10, "#211238")
    vc.ellipse(16, 17, 7, 6, "#a64dff")
    vc.ellipse(16, 16, 3, 3, "#8af7ff")
    vc.add_outline("#120821")
    ts.blit(vc, ox, oy)

    # (6,8) Cobblestone Plaza (王都/港口)
    ox, oy = 192, 8 * 32
    for y in range(32):
        for x in range(32):
            grid = (y % 8 == 0) or ((x + (4 if (y // 8) % 2 else 0)) % 8 == 0)
            c = "#8b929e" if grid else ("#cfd5de" if h_noise(x // 4, y // 4, 1005) > 128 else "#bfc6d1")
            ts.set(ox + x, oy + y, c)

    # (7,8) Castle / Temple Stone Wall
    ox, oy = 224, 8 * 32
    for y in range(32):
        for x in range(32):
            grid = (y % 8 == 0) or ((x + (4 if (y // 8) % 2 else 0)) % 8 == 0)
            c = "#48515e" if grid else ("#8c96a6" if y < 22 else "#6c7685")
            if y < 4:
                c = "#cfd6e0"
            ts.set(ox + x, oy + y, c)
    ts.rect(ox, oy + 29, 32, 3, "#2b323d")

    # (0,9) Castle Spire / Tower Roof
    ox, oy = 0, 9 * 32
    draw_grass_base(0, 9, 0)
    sp_c = PixelCanvas(32, 32)
    sp_c.rect(6, 16, 20, 14, "#c8d0db")
    sp_c.rect(12, 20, 8, 10, "#754724")
    for r in range(15):
        w = 2 + (r * 11) // 15
        sp_c.rect(16 - w, 2 + r, w * 2, 1, "#3578d4" if r > 3 else "#ffe259")
    sp_c.add_outline("#1e2838")
    ts.blit(sp_c, ox, oy)

    # (1,9) Autumn Golden Tree Top & (2,9) Autumn Tree Base
    for col, is_top in [(1, True), (2, False)]:
        draw_grass_base(col, 9, 0)
        ox, oy = col * 32, 9 * 32
        at = PixelCanvas(32, 32)
        if is_top:
            for cy, r in [(10, 8), (18, 11), (24, 12)]:
                at.ellipse(16, cy, r, 7, "#d97a26")
                at.ellipse(14, cy - 2, max(3, r - 3), 4, "#f5ae38")
        else:
            at.ellipse(16, 27, 10, 3, "#365c29")
            at.rect(12, 14, 8, 13, "#6b3e20")
            at.ellipse(16, 7, 12, 7, "#d97a26")
            at.ellipse(15, 5, 8, 4, "#f5ae38")
        at.add_outline("#3b1c0a")
        ts.blit(at, ox, oy)

    # (3,9) Brass Steampunk Wall / Gear
    ox, oy = 96, 9 * 32
    ts.rect(ox, oy, 32, 32, "#755132")
    ts.rect(ox, oy, 32, 5, "#cf9d4c")
    ts.rect(ox, oy + 26, 32, 6, "#422a17")
    ts.ellipse(ox + 16, oy + 15, 8, 8, "#d9a441")
    ts.ellipse(ox + 16, oy + 15, 3, 3, "#422a17")

    # (4,9) Brass Workshop Floor
    ox, oy = 128, 9 * 32
    for y in range(32):
        for x in range(32):
            c = "#918677" if (x % 16 == 0 or y % 16 == 0) else ("#b5aa98" if (x + y) % 7 else "#c4b9a7")
            ts.set(ox + x, oy + y, c)

    # (5,9) Wooden Harbor Pier Plank
    ox, oy = 160, 9 * 32
    for y in range(32):
        for x in range(32):
            c = "#52321b" if y % 8 == 0 else ("#bd854d" if (x + y) % 5 else "#a8703b")
            ts.set(ox + x, oy + y, c)

    # (6,9) Deep Ocean Water
    ox, oy = 192, 9 * 32
    for y in range(32):
        for x in range(32):
            wave = (x + y * 3) % 20
            c = "#1e5c9e" if wave > 3 else "#327dc4"
            ts.set(ox + x, oy + y, c)

    # (7,9) Sandy Beach Shore
    ox, oy = 224, 9 * 32
    for y in range(32):
        for x in range(32):
            c = "#f2dc96" if h_noise(x, y, 1009) > 60 else "#e0c372"
            ts.set(ox + x, oy + y, c)

    # (0,10) Ancient Temple Marble Floor
    ox, oy = 0, 10 * 32
    for y in range(32):
        for x in range(32):
            c = "#8a99ad" if (x % 16 == 0 or y % 16 == 0) else ("#d9e2ec" if h_noise(x, y, 1010) > 80 else "#c4d0de")
            ts.set(ox + x, oy + y, c)

    # (1,10) Radiant Light Sanctuary Floor
    ox, oy = 32, 10 * 32
    for y in range(32):
        for x in range(32):
            c = "#fff4bd" if (x + y) % 8 < 4 else "#f7e38d"
            ts.set(ox + x, oy + y, c)

    # (2,10) Radiant Crystal Pillar
    for y in range(32):
        for x in range(32):
            ts.set(64 + x, 10 * 32 + y, ts.get(32 + x, 10 * 32 + y))
    rc = PixelCanvas(32, 32)
    rc.rect(10, 6, 12, 22, "#7ee8ff")
    rc.rect(13, 8, 6, 18, "#ffffff")
    rc.rect(8, 24, 16, 4, "#e6b83c")
    rc.add_outline("#294a63")
    ts.blit(rc, 64, 10 * 32)

    # (3,10) Alchemy Vat / Furnace
    for y in range(32):
        for x in range(32):
            ts.set(96 + x, 10 * 32 + y, ts.get(128 + x, 9 * 32 + y))
    av = PixelCanvas(32, 32)
    av.ellipse(16, 20, 10, 8, "#cf5a2b")
    av.ellipse(16, 13, 7, 4, "#47eb96")
    av.ellipse(15, 12, 3, 2, "#c2ffe0")
    av.add_outline("#26150d")
    ts.blit(av, 96, 10 * 32)

    # (4,10) Desert Ruin Pillar
    for y in range(32):
        for x in range(32):
            ts.set(128 + x, 10 * 32 + y, ts.get(x, 8 * 32 + y))
    dp = PixelCanvas(32, 32)
    dp.rect(9, 6, 14, 22, "#d1a656")
    dp.rect(7, 5, 18, 4, "#ebd18d")
    dp.rect(7, 24, 18, 4, "#b8893c")
    dp.add_outline("#452e0d")
    ts.blit(dp, 128, 10 * 32)

    # (5,10) Ranch Windmill / Barn
    draw_grass_base(5, 10, 0)
    rb = PixelCanvas(32, 32)
    rb.rect(7, 13, 18, 15, "#e6d8c3")
    rb.rect(13, 19, 6, 9, "#874e24")
    rb.ellipse(16, 11, 10, 5, "#c94338")
    rb.line(6, 4, 26, 20, "#6b4220")
    rb.line(26, 4, 6, 20, "#6b4220")
    rb.add_outline("#24150d")
    ts.blit(rb, 160, 10 * 32)

    # (6,10) Volcanic Dark Encounter Bush
    ox, oy = 192, 10 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(64 + x, 8 * 32 + y))
    for cx, cy in [(10, 11), (21, 11), (10, 22), (21, 22), (16, 16)]:
        ts.ellipse(ox + cx, oy + cy, 6, 5, "#59221d")
        ts.ellipse(ox + cx - 1, oy + cy - 1, 4, 3, "#8c3529")

    # (7,10) Desert Encounter Scrub
    ox, oy = 224, 10 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(x, 8 * 32 + y))
    for cx, cy in [(10, 11), (21, 11), (10, 22), (21, 22), (16, 16)]:
        ts.ellipse(ox + cx, oy + cy, 6, 5, "#786e28")
        ts.ellipse(ox + cx - 1, oy + cy - 1, 4, 3, "#a89d3b")

    # (0,11) Void Encounter Crystal Bush
    ox, oy = 0, 11 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(128 + x, 8 * 32 + y))
    for cx, cy in [(10, 11), (21, 11), (10, 22), (21, 22), (16, 16)]:
        ts.ellipse(ox + cx, oy + cy, 6, 5, "#261242")
        ts.ellipse(ox + cx - 1, oy + cy - 1, 4, 3, "#7c3fc4")

    # (1,11) Autumn Forest Encounter Bush
    draw_grass_base(1, 11, 0)
    ox, oy = 32, 11 * 32
    for cx, cy in [(10, 11), (21, 11), (10, 22), (21, 22), (16, 16)]:
        ts.ellipse(ox + cx, oy + cy, 6, 5, "#874b1a")
        ts.ellipse(ox + cx - 1, oy + cy - 1, 4, 3, "#c47427")

    # -----------------------------------------------------------------------
    # Row 12-13: Indoor Mayor House (村长家室内素材)
    # -----------------------------------------------------------------------
    # (0,12) Black indoor void
    ts.rect(0, 12 * 32, 32, 32, "#07060b")

    # (1,12) Warm Golden-Ochre Indoor Floor
    ox, oy = 32, 12 * 32
    for y in range(32):
        for x in range(32):
            c = "#f2bf49" if (x + y) % 8 else "#e3ae39"
            if x % 16 == 0 or y % 16 == 0:
                c = "#d69c29"
            ts.set(ox + x, oy + y, c)

    # (2,12) Orange-Red Bedroom Rug
    ox, oy = 64, 12 * 32
    for y in range(32):
        for x in range(32):
            c = "#cf501d"
            if (x == 2 or x == 29 or y == 2 or y == 29):
                c = "#f5d793"
            elif (x + y) % 12 == 0:
                c = "#de5e28"
            ts.set(ox + x, oy + y, c)

    # (3,12) Indoor Wall with Window & Pink Curtains
    ox, oy = 96, 12 * 32
    ts.rect(ox, oy, 32, 32, "#fff5db")
    ts.rect(ox, oy, 32, 4, "#e0a534")
    ts.rect(ox, oy + 28, 32, 4, "#c98b24")
    ts.rect(ox + 8, oy + 7, 16, 16, "#75471e")
    ts.rect(ox + 10, oy + 9, 12, 12, "#fff9cc")
    ts.rect(ox + 15, oy + 9, 2, 12, "#75471e")
    ts.rect(ox + 10, oy + 14, 12, 2, "#75471e")
    ts.rect(ox + 6, oy + 7, 4, 17, "#d948a8")
    ts.rect(ox + 22, oy + 7, 4, 17, "#d948a8")

    # (4,12) Indoor Plain Cream-Gold Wall
    ox, oy = 128, 12 * 32
    ts.rect(ox, oy, 32, 32, "#fff5db")
    ts.rect(ox, oy, 32, 4, "#e0a534")
    ts.rect(ox, oy + 28, 32, 4, "#c98b24")

    # (5,12) Sky-Blue Bed on Rug/Floor
    ox, oy = 160, 12 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(64 + x, 12 * 32 + y))
    bd = PixelCanvas(32, 32)
    bd.rect(5, 3, 22, 26, "#8c5224")
    bd.rect(7, 5, 18, 6, "#ffffff")  # pillow
    bd.rect(7, 11, 18, 16, "#73c2ff")  # blue blanket
    bd.rect(7, 11, 18, 3, "#bde4ff")
    bd.add_outline("#29160a")
    ts.blit(bd, ox, oy)

    # (6,12) Bookshelf
    ox, oy = 192, 12 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    bk = PixelCanvas(32, 32)
    bk.rect(4, 3, 24, 26, "#8a5222")
    bk.rect(6, 6, 20, 8, "#382010")
    bk.rect(6, 17, 20, 8, "#382010")
    for bx, col in [(7, "#ff595e"), (11, "#ffca3a"), (15, "#8ac926"), (19, "#1982c4"), (23, "#6a4c93")]:
        bk.rect(bx, 7, 3, 7, col)
        bk.rect(bx, 18, 3, 7, col)
    bk.add_outline("#241308")
    ts.blit(bk, ox, oy)

    # (7,12) Indoor Potted Green Plant
    ox, oy = 224, 12 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    pp = PixelCanvas(32, 32)
    pp.rect(11, 19, 10, 9, "#b86b35")
    pp.rect(10, 17, 12, 3, "#d48448")
    pp.ellipse(16, 12, 8, 6, "#2c8a3d")
    pp.ellipse(15, 10, 5, 4, "#61cf6a")
    pp.add_outline("#1a2b18")
    ts.blit(pp, ox, oy)

    # (0,13) Grandfather Clock
    ox, oy = 0, 13 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    cl = PixelCanvas(32, 32)
    cl.rect(8, 2, 16, 28, "#8c4f20")
    cl.rect(10, 4, 12, 24, "#b86b30")
    cl.ellipse(16, 10, 5, 5, "#ffffff")
    cl.line(16, 10, 16, 7, "#1e1526")
    cl.line(16, 10, 19, 10, "#1e1526")
    cl.rect(14, 18, 4, 7, "#ffd43b")
    cl.add_outline("#241308")
    ts.blit(cl, ox, oy)

    # (1,13) Study Desk with Red Book
    ox, oy = 32, 13 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    dk = PixelCanvas(32, 32)
    dk.rect(4, 7, 24, 18, "#fff2c2")
    dk.rect(6, 24, 4, 5, "#9c602a")
    dk.rect(22, 24, 4, 5, "#9c602a")
    dk.rect(9, 10, 7, 6, "#d93636")
    dk.rect(19, 12, 5, 5, "#80c8ff")
    dk.add_outline("#2b190b")
    ts.blit(dk, ox, oy)

    # (2,13) Purple Dining Table
    ox, oy = 64, 13 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    tb = PixelCanvas(32, 32)
    tb.rect(4, 7, 24, 18, "#8847c9")
    tb.rect(6, 9, 20, 14, "#a866e8")
    tb.ellipse(16, 14, 4, 4, "#5cd66b")
    tb.set(15, 13, "#ffffff")
    tb.add_outline("#241138")
    ts.blit(tb, ox, oy)

    # (3,13) Nightstand with Pink Vase
    ox, oy = 96, 13 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    ns = PixelCanvas(32, 32)
    ns.rect(8, 14, 16, 14, "#a8652d")
    ns.ellipse(16, 10, 5, 5, "#ff78c8")
    ns.rect(14, 4, 4, 3, "#ffbae3")
    ns.add_outline("#29160a")
    ts.blit(ns, ox, oy)

    # (4,13) Indoor Exit Doormat
    ox, oy = 128, 13 * 32
    for y in range(32):
        for x in range(32):
            ts.set(ox + x, oy + y, ts.get(32 + x, 12 * 32 + y))
    ts.rect(ox + 4, oy + 8, 24, 18, "#b83b3b")
    ts.rect(ox + 6, oy + 10, 20, 14, "#e05858")

    # (5,13) & (6,13) Blue Chest on Indoor Rug (closed & open)
    for opened, col in [(False, 5), (True, 6)]:
        ox, oy = col * 32, 13 * 32
        for y in range(32):
            for x in range(32):
                ts.set(ox + x, oy + y, ts.get(64 + x, 12 * 32 + y))
        bc = PixelCanvas(32, 32)
        if not opened:
            bc.rect(6, 11, 20, 15, "#235da8")
            bc.rect(7, 12, 18, 6, "#3b87e0")
            bc.rect(8, 11, 3, 15, "#d8e4f2")
            bc.rect(21, 11, 3, 15, "#d8e4f2")
            bc.rect(14, 16, 4, 5, "#ffe46b")
        else:
            bc.rect(6, 6, 20, 7, "#1e4b8a")
            bc.rect(7, 13, 18, 5, "#111b2b")
            bc.rect(11, 14, 10, 3, "#ffe46b")
            bc.rect(6, 17, 20, 9, "#235da8")
            bc.rect(8, 17, 3, 9, "#d8e4f2")
            bc.rect(21, 17, 3, 9, "#d8e4f2")
        bc.add_outline("#121d2e")
        ts.blit(bc, ox, oy)

    ts.save_png(os.path.join(ASSETS_DIR, "tileset.png"))
    return ts


# ---------------------------------------------------------------------------
# 2. PET BATTLE SPRITES (Crisp 64x64 pixel art front & back, plus 80x80 Boss)
# ---------------------------------------------------------------------------
def draw_antenna_pet(back=False, variant="normal"):
    # variant: "normal" (植物 天线宝宝), "shadow" (幽冥 暗影天线灵), "platinum" (金属 白金天星兽)
    c = PixelCanvas(64, 64)
    if variant == "normal":
        body = "#52d170"
        shade = "#2f9c4b"
        hi = "#92f09a"
        belly = "#e8fcd4"
        tip = "#ffe84d"
        tip_hi = "#fffbb0"
        cheek = "#ff7b93"
        eye = "#1c1726"
        leaf = "#27853d"
        outline = "#152b1b"
    elif variant == "shadow":
        body = "#5b3b8c"
        shade = "#361e5c"
        hi = "#8f69c7"
        belly = "#cbb3f2"
        tip = "#52f7ff"
        tip_hi = "#d1ffff"
        cheek = "#ff55aa"
        eye = "#ff4466"
        leaf = "#251442"
        outline = "#120921"
    else:  # platinum
        body = "#b7c9db"
        shade = "#7388a1"
        hi = "#eef6ff"
        belly = "#ffe382"
        tip = "#5ce1ff"
        tip_hi = "#ffffff"
        cheek = "#66c2ff"
        eye = "#1c2b45"
        leaf = "#566a82"
        outline = "#1a2230"

    # Drop shadow (semi-transparent dark ellipse on floor)
    c.ellipse(32, 57, 16, 4, (0, 0, 0, 75))

    # Antenna stalk (curvy sprout)
    c.rect(30, 8, 4, 14, shade)
    c.rect(31, 9, 2, 12, body)
    if variant == "platinum":
        # Star core antenna
        c.ellipse(32, 8, 6, 6, tip)
        c.rect(24, 7, 16, 2, tip_hi)
        c.rect(31, 1, 2, 14, tip_hi)
    else:
        # Glowing bulb/sprout tip
        c.ellipse(32, 8, 5, 5, tip)
        c.ellipse(31, 7, 2, 2, tip_hi)
        # Leaf buds
        c.ellipse(26, 14, 4, 2, leaf)
        c.ellipse(38, 14, 4, 2, leaf)

    # Leaf ears
    c.ellipse(16, 30, 6, 4, shade)
    c.ellipse(17, 29, 4, 2, hi)
    c.ellipse(48, 30, 6, 4, shade)
    c.ellipse(47, 29, 4, 2, hi)

    # Feet
    c.ellipse(23, 53, 6, 4, shade)
    c.ellipse(41, 53, 6, 4, shade)
    c.ellipse(23, 52, 4, 2, body)
    c.ellipse(41, 52, 4, 2, body)

    # Main chubby pear-shaped body
    c.ellipse(32, 39, 17, 14, shade)
    c.ellipse(32, 37, 16, 13, body)
    c.ellipse(32, 28, 13, 11, body)
    # Highlight on head
    c.ellipse(28, 22, 8, 5, hi)

    # Tiny arms
    c.ellipse(15, 40, 4, 5, body)
    c.ellipse(49, 40, 4, 5, body)

    if not back:
        # Belly patch
        c.ellipse(32, 43, 10, 8, belly)
        if variant == "platinum":
            c.rect(30, 40, 4, 6, "#5ce1ff")
            c.rect(29, 42, 6, 2, "#5ce1ff")
        elif variant == "shadow":
            c.ellipse(32, 43, 4, 4, "#2b164d")
            c.set(32, 43, "#52f7ff")

        # Expressive big eyes
        c.ellipse(26, 30, 3, 4, eye)
        c.ellipse(38, 30, 3, 4, eye)
        c.set(25, 28, "#ffffff")
        c.set(37, 28, "#ffffff")
        c.set(27, 31, "#ffffff")
        c.set(39, 31, "#ffffff")
        # Rosy cheeks
        c.ellipse(20, 33, 2, 1, cheek)
        c.ellipse(44, 33, 2, 1, cheek)
        # Cute smile
        c.set(30, 34, outline)
        c.set(31, 35, outline)
        c.set(32, 35, outline)
        c.set(33, 35, outline)
        c.set(34, 34, outline)
    else:
        # Back view: leaf cape / back spots
        c.ellipse(32, 40, 9, 8, shade)
        c.ellipse(32, 37, 6, 5, leaf)
        c.ellipse(29, 25, 5, 3, hi)

    c.add_outline(outline)
    return c


def draw_cub_pet(back=False, variant="normal"):
    # variant: "normal" (小熊), "iron" (铁甲战熊), "nether" (幽冥暴熊)
    c = PixelCanvas(64, 64)
    if variant == "normal":
        fur = "#c97e42"
        shade = "#945424"
        hi = "#e8a566"
        snout = "#f7dfb6"
        scarf = "#e64545"
        scarf_s = "#a82424"
        eye = "#1c1310"
        outline = "#24140d"
    elif variant == "iron":
        fur = "#8fa5bf"
        shade = "#536780"
        hi = "#d6e6f7"
        snout = "#e8f2ff"
        scarf = "#3b8beb"
        scarf_s = "#1f59a8"
        eye = "#ffde59"
        outline = "#18212e"
    else:  # nether
        fur = "#4c3863"
        shade = "#2b1d3d"
        hi = "#7c5ca3"
        snout = "#9c87ba"
        scarf = "#bf3bff"
        scarf_s = "#6f1aa6"
        eye = "#ff4567"
        outline = "#12091c"

    c.ellipse(32, 57, 15, 4, (0, 0, 0, 75))

    # Ears
    c.ellipse(20, 17, 5, 5, shade)
    c.ellipse(20, 17, 4, 4, fur)
    c.ellipse(44, 17, 5, 5, shade)
    c.ellipse(44, 17, 4, 4, fur)
    if not back:
        c.ellipse(20, 18, 2, 2, snout)
        c.ellipse(44, 18, 2, 2, snout)

    # Legs
    c.ellipse(24, 52, 5, 5, shade)
    c.ellipse(40, 52, 5, 5, shade)
    c.ellipse(24, 51, 4, 4, fur)
    c.ellipse(40, 51, 4, 4, fur)

    # Torso
    c.ellipse(32, 42, 13, 11, shade)
    c.ellipse(32, 41, 12, 10, fur)

    # Arms
    c.ellipse(18, 41, 5, 6, fur)
    c.ellipse(46, 41, 5, 6, fur)
    if variant == "iron":
        # Steel shoulder pads
        c.ellipse(18, 37, 5, 3, hi)
        c.ellipse(46, 37, 5, 3, hi)

    # Head
    c.ellipse(32, 26, 14, 12, shade)
    c.ellipse(32, 25, 13, 11, fur)
    c.ellipse(29, 18, 8, 4, hi)

    # Bandana / Scarf
    c.rect(21, 33, 22, 4, scarf)
    c.rect(22, 36, 20, 2, scarf_s)
    c.rect(38, 35, 6, 5, scarf)

    if not back:
        # Belly patch
        c.ellipse(32, 44, 8, 6, snout)
        # Muzzle
        c.ellipse(32, 29, 6, 4, snout)
        # Cute nose
        c.rect(30, 27, 4, 2, "#291812")
        c.set(31, 27, "#5e3e33")
        # Mouth
        c.set(32, 29, outline)
        c.set(30, 30, outline)
        c.set(34, 30, outline)
        # Eyes
        c.ellipse(25, 24, 2, 3, eye)
        c.ellipse(39, 24, 2, 3, eye)
        c.set(24, 22, "#ffffff")
        c.set(38, 22, "#ffffff")
    else:
        # Cute round tail
        c.ellipse(32, 48, 4, 4, snout)
        # Back scarf knot
        c.rect(28, 33, 8, 5, scarf_s)

    c.add_outline(outline)
    return c


def draw_mama_bear(back=False):
    # 熊妈妈 (Lv.15 Evolution of 小熊) — larger, powerful, protective mother bear!
    c = PixelCanvas(64, 64)
    fur = "#b56934"
    shade = "#7a401a"
    hi = "#dc9154"
    cream = "#fae3be"
    apron = "#ff7888"
    apron_s = "#c94959"
    eye = "#1f140f"
    outline = "#22120a"

    c.ellipse(32, 59, 20, 4, (0, 0, 0, 80))

    # Big ears
    c.ellipse(17, 13, 6, 6, shade)
    c.ellipse(17, 13, 4, 4, fur)
    c.ellipse(47, 13, 6, 6, shade)
    c.ellipse(47, 13, 4, 4, fur)
    if not back:
        c.ellipse(17, 14, 2, 2, cream)
        c.ellipse(47, 14, 2, 2, cream)

    # Sturdy legs + claws
    c.ellipse(21, 53, 7, 6, shade)
    c.ellipse(43, 53, 7, 6, shade)
    c.ellipse(21, 52, 6, 5, fur)
    c.ellipse(43, 52, 6, 5, fur)

    # Big warm torso
    c.ellipse(32, 41, 18, 14, shade)
    c.ellipse(32, 40, 17, 13, fur)

    # Strong arms
    c.ellipse(13, 39, 6, 9, fur)
    c.ellipse(51, 39, 6, 9, fur)
    c.ellipse(12, 44, 4, 3, cream)
    c.ellipse(52, 44, 4, 3, cream)

    # Head
    c.ellipse(32, 22, 16, 13, shade)
    c.ellipse(32, 21, 15, 12, fur)
    c.ellipse(29, 13, 9, 4, hi)

    # Cozy neck ribbon / collar
    c.rect(19, 31, 26, 4, apron)
    c.rect(20, 34, 24, 2, apron_s)

    if not back:
        # Cream chest + apron heart pocket
        c.ellipse(32, 43, 12, 9, cream)
        c.rect(23, 42, 18, 10, apron)
        c.rect(24, 43, 16, 8, "#ff99a6")
        c.rect(29, 45, 6, 4, "#ffffff")  # pocket
        # Muzzle
        c.ellipse(32, 25, 7, 5, cream)
        c.rect(29, 22, 6, 3, "#2b160f")
        c.set(30, 22, "#6b4336")
        c.set(32, 25, outline)
        c.set(29, 26, outline)
        c.set(35, 26, outline)
        # Determined gentle eyes + eyelashes
        c.ellipse(24, 19, 3, 3, eye)
        c.ellipse(40, 19, 3, 3, eye)
        c.set(23, 18, "#ffffff")
        c.set(39, 18, "#ffffff")
        c.set(21, 17, outline)
        c.set(43, 17, outline)
        # Rosy cheek
        c.ellipse(19, 23, 2, 1, "#ff8799")
        c.ellipse(45, 23, 2, 1, "#ff8799")
    else:
        c.ellipse(32, 49, 5, 5, cream)
        c.rect(22, 40, 20, 4, apron)
        c.rect(29, 32, 6, 6, apron_s)

    c.add_outline(outline)
    return c


def draw_pumpkin_boss():
    # 首领南瓜怪 (80x80 large battle boss!)
    c = PixelCanvas(80, 80)
    c.ellipse(40, 73, 24, 5, (0, 0, 0, 90))

    # Swirling spooky cloak / vine body
    c.ellipse(40, 56, 20, 14, "#3b1b59")
    c.ellipse(40, 54, 18, 12, "#562980")
    # Jagged cloak hem
    for x in range(22, 58, 6):
        c.rect(x, 63, 4, 5, "#3b1b59")
    # Vine arms with glowing thorns
    c.line(22, 50, 10, 40, "#24592b")
    c.line(22, 51, 10, 41, "#38853f")
    c.ellipse(9, 39, 4, 4, "#38853f")
    c.line(58, 50, 70, 40, "#24592b")
    c.line(58, 51, 70, 41, "#38853f")
    c.ellipse(71, 39, 4, 4, "#38853f")

    # Giant pumpkin head
    c.ellipse(40, 34, 24, 19, "#c45414")
    c.ellipse(40, 33, 22, 18, "#eb7420")
    c.ellipse(40, 33, 14, 17, "#f78e2d")
    c.ellipse(40, 33, 6, 16, "#ffa842")
    # Vertical pumpkin ribs
    for rx in (24, 32, 48, 56):
        c.line(rx, 19, rx, 48, "#ad440c")

    # Twisted green crown stem
    c.rect(37, 8, 6, 10, "#2d6b34")
    c.rect(39, 6, 5, 5, "#429648")
    c.ellipse(32, 15, 5, 2, "#429648")
    c.ellipse(48, 15, 5, 2, "#429648")

    # Glowing Jack-o'-Lantern carved eyes & wicked grin!
    # Left & right triangle eyes
    for ex in (30, 50):
        c.rect(ex - 4, 29, 8, 4, "#ffe642")
        c.rect(ex - 2, 26, 4, 3, "#ffe642")
        c.rect(ex - 1, 29, 2, 3, "#ffffff")
    # Jagged carved mouth
    c.rect(27, 40, 26, 4, "#ffe642")
    c.rect(30, 43, 20, 3, "#ffaa1c")
    # Pumpkin teeth
    c.rect(32, 40, 3, 2, "#c45414")
    c.rect(45, 40, 3, 2, "#c45414")
    c.rect(38, 43, 4, 2, "#c45414")

    c.add_outline("#1a0b24")
    return c


# ---------------------------------------------------------------------------
# 3. OVERWORLD SPRITES (Hero, Mount, NPCs, Pet Followers, Overworld Boss)
# ---------------------------------------------------------------------------
def draw_humanoid(skin, hair, tunic, pants, hat=None, direction="down", frame=0):
    c = PixelCanvas(32, 32)
    step = 1 if frame == 1 else -1
    c.ellipse(16, 28, 7, 2, (0, 0, 0, 70))

    # Legs
    if direction in ("down", "up"):
        c.rect(11, 22 + (step if frame else 0), 4, 5, pants)
        c.rect(17, 22 - (step if frame else 0), 4, 5, pants)
    else:
        c.rect(13 + step, 22, 4, 5, pants)
        c.rect(15 - step, 22, 4, 5, pants)

    # Body
    c.rect(10, 14, 12, 9, tunic)
    if direction == "down":
        c.rect(13, 15, 6, 7, "#ffe082") if tunic == "#2c7ac9" else None
    # Arms
    if direction in ("down", "up"):
        c.rect(7, 15 + (1 if frame else 0), 3, 6, tunic)
        c.rect(22, 15 - (1 if frame else 0), 3, 6, tunic)
        c.rect(7, 20 + (1 if frame else 0), 3, 2, skin)
        c.rect(22, 20 - (1 if frame else 0), 3, 2, skin)
    else:
        c.rect(14, 15, 4, 6, tunic)

    # Head
    c.ellipse(16, 9, 6, 6, skin)
    if direction == "up":
        c.ellipse(16, 8, 6, 6, hair)
    elif direction == "down":
        c.rect(10, 3, 12, 5, hair)
        c.set(13, 10, "#1c1624")
        c.set(18, 10, "#1c1624")
    elif direction == "left":
        c.rect(12, 3, 10, 7, hair)
        c.set(12, 10, "#1c1624")
    else:
        c.rect(10, 3, 10, 7, hair)
        c.set(19, 10, "#1c1624")

    if hat:
        c.rect(9, 2, 14, 4, hat)
        if direction != "up":
            c.rect(10, 5, 12, 2, "#ffffff")

    c.add_outline("#1b1526")
    return c


def draw_mounted_hero(direction="down", frame=0):
    # Hero riding cute golden-feather Mount (疾风陆行鸟坐骑)
    c = PixelCanvas(32, 32)
    bob = -1 if frame == 1 else 0
    c.ellipse(16, 29, 9, 3, (0, 0, 0, 75))

    mount_body = "#f0be3e"
    mount_shade = "#c28621"
    wing = "#fff09c"
    beak = "#ff7838"

    # Mount legs
    c.rect(11, 24 + (1 if frame else 0), 2, 4, beak)
    c.rect(19, 24 - (1 if frame else 0), 2, 4, beak)
    # Mount body
    c.ellipse(16, 21 + bob, 9, 5, mount_shade)
    c.ellipse(16, 20 + bob, 8, 4, mount_body)
    c.ellipse(16, 20 + bob, 5, 2, wing)

    # Mount head & neck
    if direction == "down":
        c.ellipse(16, 15 + bob, 4, 4, mount_body)
        c.rect(14, 17 + bob, 4, 2, beak)
    elif direction == "left":
        c.ellipse(8, 15 + bob, 4, 4, mount_body)
        c.rect(3, 15 + bob, 3, 2, beak)
    elif direction == "right":
        c.ellipse(24, 15 + bob, 4, 4, mount_body)
        c.rect(26, 15 + bob, 3, 2, beak)
    else:
        c.ellipse(16, 15 + bob, 4, 3, mount_shade)

    # Rider sitting on top
    c.rect(12, 11 + bob, 8, 7, "#2c7ac9")
    c.ellipse(16, 7 + bob, 5, 5, "#ffd4b3")
    c.rect(10, 2 + bob, 12, 3, "#e34242")
    if direction == "down":
        c.set(14, 8 + bob, "#1b1526")
        c.set(18, 8 + bob, "#1b1526")
    elif direction == "left":
        c.set(13, 8 + bob, "#1b1526")
    elif direction == "right":
        c.set(19, 8 + bob, "#1b1526")

    c.add_outline("#1b1526")
    return c


def draw_overworld_pet(kind, frame=0):
    c = PixelCanvas(32, 32)
    bob = -1 if frame == 1 else 0
    c.ellipse(16, 27, 7, 2, (0, 0, 0, 70))

    if kind in ("antenna", "shadow_antenna", "platinum_antenna"):
        col = "#52d170" if kind == "antenna" else ("#5b3b8c" if kind == "shadow_antenna" else "#b7c9db")
        tip = "#ffe84d" if kind == "antenna" else ("#52f7ff" if kind == "shadow_antenna" else "#5ce1ff")
        c.rect(15, 5 + bob, 2, 5, col)
        c.ellipse(16, 5 + bob, 3, 2, tip)
        c.ellipse(16, 18 + bob, 8, 8, col)
        c.ellipse(16, 20 + bob, 5, 4, "#e8fcd4" if kind == "antenna" else "#cbb3f2")
        c.set(13, 15 + bob, "#1c1726")
        c.set(19, 15 + bob, "#1c1726")
    elif kind in ("cub", "iron_bear", "nether_bear"):
        col = "#c97e42" if kind == "cub" else ("#8fa5bf" if kind == "iron_bear" else "#4c3863")
        snout = "#f7dfb6" if kind == "cub" else ("#e8f2ff" if kind == "iron_bear" else "#9c87ba")
        c.ellipse(10, 10 + bob, 3, 3, col)
        c.ellipse(22, 10 + bob, 3, 3, col)
        c.ellipse(16, 17 + bob, 8, 8, col)
        c.ellipse(16, 21 + bob, 5, 4, snout)
        c.rect(11, 20 + bob, 10, 2, "#e64545" if kind == "cub" else "#3b8beb")
        c.set(13, 15 + bob, "#1c1310")
        c.set(19, 15 + bob, "#1c1310")
    elif kind == "mama_bear":
        c.ellipse(9, 8 + bob, 4, 4, "#b56934")
        c.ellipse(23, 8 + bob, 4, 4, "#b56934")
        c.ellipse(16, 17 + bob, 10, 9, "#b56934")
        c.ellipse(16, 21 + bob, 6, 5, "#ff7888")
        c.ellipse(16, 16 + bob, 4, 3, "#fae3be")
        c.set(12, 13 + bob, "#1f140f")
        c.set(20, 13 + bob, "#1f140f")

    c.add_outline("#1a1324")
    return c


def draw_turtle_mount(direction="down", frame=0):
    # Hero riding cute green-shelled 神龟坐骑 (避怪坐骑!)
    c = PixelCanvas(32, 32)
    bob = -1 if frame == 1 else 0
    c.ellipse(16, 29, 10, 3, (0, 0, 0, 75))

    shell = "#2ea854"
    shell_hi = "#6ae084"
    shell_rim = "#e8c45a"
    skin_t = "#7de8b2"

    # Turtle flippers
    step = 1 if frame == 1 else -1
    c.rect(7, 23 + step, 4, 4, skin_t)
    c.rect(21, 23 - step, 4, 4, skin_t)
    # Turtle shell
    c.ellipse(16, 21 + bob, 10, 6, shell_rim)
    c.ellipse(16, 20 + bob, 9, 5, shell)
    c.ellipse(15, 19 + bob, 5, 3, shell_hi)

    # Turtle head by direction
    if direction == "down":
        c.ellipse(16, 25 + bob, 3, 3, skin_t)
        c.set(15, 26 + bob, "#1b1526")
        c.set(17, 26 + bob, "#1b1526")
    elif direction == "left":
        c.ellipse(5, 20 + bob, 3, 3, skin_t)
        c.set(4, 19 + bob, "#1b1526")
    elif direction == "right":
        c.ellipse(27, 20 + bob, 3, 3, skin_t)
        c.set(28, 19 + bob, "#1b1526")

    # Hero rider on shell
    c.rect(12, 11 + bob, 8, 7, "#2c7ac9")
    c.ellipse(16, 7 + bob, 5, 5, "#ffd4b3")
    c.rect(10, 2 + bob, 12, 3, "#e34242")
    if direction == "down":
        c.set(14, 8 + bob, "#1b1526")
        c.set(18, 8 + bob, "#1b1526")
    elif direction == "left":
        c.set(13, 8 + bob, "#1b1526")
    elif direction == "right":
        c.set(19, 8 + bob, "#1b1526")

    c.add_outline("#1b1526")
    return c


def draw_god_bird_mount(direction="down", frame=0):
    # Hero riding 神行鸟（内测专属）— glowing azure-gold winged mythical bird!
    c = PixelCanvas(32, 32)
    flap = -2 if frame == 1 else 0
    c.ellipse(16, 30, 8, 2, (0, 0, 0, 55))

    body = "#38b6ff"
    shade = "#1b74c9"
    wing = "#ffffff"
    wing_tip = "#a6f0ff"
    crest = "#ffd43b"

    # Flapping wings
    c.ellipse(6, 17 + flap, 5, 3, wing_tip)
    c.ellipse(7, 16 + flap, 4, 2, wing)
    c.ellipse(26, 17 + flap, 5, 3, wing_tip)
    c.ellipse(25, 16 + flap, 4, 2, wing)

    # Bird body (hovering slightly higher)
    c.ellipse(16, 20 + flap // 2, 8, 5, shade)
    c.ellipse(16, 19 + flap // 2, 7, 4, body)

    # Bird head + golden crest
    if direction == "down":
        c.ellipse(16, 14 + flap // 2, 4, 3, body)
        c.rect(15, 16 + flap // 2, 2, 2, crest)
    elif direction == "left":
        c.ellipse(9, 14 + flap // 2, 4, 3, body)
        c.rect(4, 14 + flap // 2, 3, 2, crest)
    elif direction == "right":
        c.ellipse(23, 14 + flap // 2, 4, 3, body)
        c.rect(25, 14 + flap // 2, 3, 2, crest)
    else:
        c.ellipse(16, 14 + flap // 2, 4, 3, shade)

    # Hero rider
    by = flap // 2
    c.rect(12, 10 + by, 8, 7, "#2c7ac9")
    c.ellipse(16, 6 + by, 5, 5, "#ffd4b3")
    c.rect(10, 1 + by, 12, 3, "#e34242")
    if direction == "down":
        c.set(14, 7 + by, "#1b1526")
        c.set(18, 7 + by, "#1b1526")
    elif direction == "left":
        c.set(13, 7 + by, "#1b1526")
    elif direction == "right":
        c.set(19, 7 + by, "#1b1526")

    c.add_outline("#15233b")
    return c


def build_overworld_sprites():
    # Sheet: 8 cols x 7 rows of 32x32 = 256x224
    sheet = PixelCanvas(256, 224)
    dirs = ["down", "up", "left", "right"]
    # Row 0: Hero walking (4 dirs x 2 frames = 8 cells)
    for di, d in enumerate(dirs):
        for f in range(2):
            sp = draw_humanoid("#ffd4b3", "#3d2618", "#2c7ac9", "#344666", hat="#e34242", direction=d, frame=f)
            sheet.blit(sp, (di * 2 + f) * 32, 0)

    # Row 1: Mounted Hero (4 dirs x 2 frames)
    for di, d in enumerate(dirs):
        for f in range(2):
            sp = draw_mounted_hero(direction=d, frame=f)
            sheet.blit(sp, (di * 2 + f) * 32, 32)

    # Row 2: NPCs (Elder 0-1, Merchant 2-3, Scout 4-5)
    for f in range(2):
        sheet.blit(draw_humanoid("#f7cca8", "#e8e8ee", "#6d45a6", "#422a66", hat=None, direction="down", frame=f), f * 32, 64)
        sheet.blit(draw_humanoid("#ffd4b3", "#6b3f24", "#d6872d", "#4f3a29", hat="#3d8f4e", direction="down", frame=f), (2 + f) * 32, 64)
        sheet.blit(draw_humanoid("#ffd4b3", "#2b5b2e", "#45a654", "#364f3b", hat="#78c456", direction="down", frame=f), (4 + f) * 32, 64)

    # Row 3 & Row 4: Overworld Pet Followers (2 frames each)
    pet_kinds = ["antenna", "cub", "mama_bear", "shadow_antenna", "platinum_antenna", "iron_bear", "nether_bear"]
    for idx, pk in enumerate(pet_kinds):
        row = 3 + idx // 4
        col = (idx % 4) * 2
        for f in range(2):
            sheet.blit(draw_overworld_pet(pk, f), (col + f) * 32, row * 32)

    # Row 5: Turtle Mount (神龟避怪坐骑, 4 dirs x 2 frames)
    for di, d in enumerate(dirs):
        for f in range(2):
            sp = draw_turtle_mount(direction=d, frame=f)
            sheet.blit(sp, (di * 2 + f) * 32, 5 * 32)

    # Row 6: God Bird Mount (神行鸟 · 内测专属, 4 dirs x 2 frames)
    for di, d in enumerate(dirs):
        for f in range(2):
            sp = draw_god_bird_mount(direction=d, frame=f)
            sheet.blit(sp, (di * 2 + f) * 32, 6 * 32)

    sheet.save_png(os.path.join(ASSETS_DIR, "sprites_overworld.png"))

    # Overworld Boss Pumpkin Monster (96x48: 2 frames of 48x48)
    boss_ow = PixelCanvas(96, 48)
    for f in range(2):
        bob = -2 if f == 1 else 0
        c = PixelCanvas(48, 48)
        c.ellipse(24, 44, 15, 3, (0, 0, 0, 80))
        # Vine arms
        c.line(12, 28 + bob, 5, 22 + bob, "#2d6b34")
        c.ellipse(5, 21 + bob, 3, 3, "#429648")
        c.line(36, 28 + bob, 43, 22 + bob, "#2d6b34")
        c.ellipse(43, 21 + bob, 3, 3, "#429648")
        c.ellipse(24, 34 + bob, 13, 9, "#4d2373")
        c.ellipse(24, 21 + bob, 15, 12, "#eb7420")
        c.ellipse(24, 21 + bob, 8, 11, "#ffa13b")
        c.rect(22, 6 + bob, 4, 5, "#2d6b34")
        c.ellipse(19, 10 + bob, 3, 1, "#429648")
        c.ellipse(29, 10 + bob, 3, 1, "#429648")
        c.rect(16, 17 + bob, 4, 3, "#ffe642")
        c.rect(28, 17 + bob, 4, 3, "#ffe642")
        c.rect(17, 24 + bob, 14, 3, "#ffe642")
        c.rect(20, 24 + bob, 2, 1, "#c45414")
        c.rect(26, 24 + bob, 2, 1, "#c45414")
        c.add_outline("#1a0b24")
        boss_ow.blit(c, f * 48, 0)
    boss_ow.save_png(os.path.join(ASSETS_DIR, "boss_pumpkin.png"))


# ---------------------------------------------------------------------------
# 4. BATTLE BACKGROUNDS (240x140 crisp 16-bit stages, scaled cleanly on canvas)
# ---------------------------------------------------------------------------
def build_battle_backgrounds():
    # Grass Meadow Battle Stage (240x140)
    bg = PixelCanvas(240, 140)
    for y in range(140):
        for x in range(240):
            if y < 62:
                # Dithered blue sky
                t = y / 62.0
                if t < 0.35:
                    col = "#4ea4eb"
                elif t < 0.65:
                    col = "#6ebef7" if (x + y) % 2 == 0 or t > 0.45 else "#4ea4eb"
                else:
                    col = "#a6e1ff" if t > 0.8 or (x + y) % 2 == 0 else "#6ebef7"
            else:
                # Lush meadow field
                n = h_noise(x, y, 501)
                if y < 92:
                    col = "#64bd55" if n < 180 else "#74cf62"
                    if n < 35:
                        col = "#54aa46"
                else:
                    col = "#4aa13f" if n < 180 else "#5cb54e"
                    if n < 35:
                        col = "#3d8c34"
            bg.set(x, y, col)

    # Fluffy pixel clouds
    for cx, cy, rx, ry in [(42, 22, 18, 7), (54, 19, 14, 7), (170, 16, 22, 8), (185, 20, 14, 6)]:
        bg.ellipse(cx, cy + 2, rx, ry, "#cdeeff")
        bg.ellipse(cx, cy, rx - 1, ry - 1, "#ffffff")

    # Distant mountain ridge
    for x in range(240):
        mh = int(12 + 8 * math.sin(x * 0.04) + 5 * math.cos(x * 0.09))
        for y in range(62 - mh, 62):
            bg.set(x, y, "#6d9c92" if y > 62 - mh + 3 else "#89bab0")

    # Layered distant pine tree silhouettes & bright foliage clusters
    for tx in range(8, 240, 18):
        th = 18 + (tx * 7) % 10
        base_y = 62
        # 3 layered evergreen tiers
        for tier in range(3):
            ty_top = base_y - th + tier * 5
            tier_h = 8 + tier * 2
            for row in range(tier_h):
                w = 1 + (row * (4 + tier * 2)) // tier_h
                c = "#1e522e" if row > tier_h - 3 else ("#2f7842" if row > 2 else "#459956")
                bg.rect(tx - w, ty_top + row, w * 2, 1, c)
    # Soft bushes along treeline
    for bx in range(4, 240, 14):
        bh = 5 + (bx * 3) % 4
        bg.ellipse(bx, 61, 8, bh, "#2b6e3c")
        bg.ellipse(bx - 1, 59, 5, max(2, bh - 2), "#3e914e")

    # Small wildflower accents on meadow
    for fx, fy, fc in [(28, 76, "#fff078"), (92, 68, "#ffffff"), (215, 112, "#ff9ec4"), (142, 126, "#fff078")]:
        bg.set(fx, fy, "#e07020")
        bg.set(fx - 1, fy, fc)
        bg.set(fx + 1, fy, fc)
        bg.set(fx, fy - 1, fc)
        bg.set(fx, fy + 1, fc)

    # Enemy circular turf platform (top-right)
    bg.ellipse(178, 86, 44, 13, "#3c8533")
    bg.ellipse(178, 84, 41, 11, "#8ae068")
    bg.ellipse(178, 84, 34, 8, "#76cf59")

    # Player circular turf platform (bottom-left)
    bg.ellipse(64, 125, 52, 15, "#2f6e27")
    bg.ellipse(64, 122, 48, 13, "#7dd45e")
    bg.ellipse(64, 122, 40, 9, "#69bf4d")

    bg.save_png(os.path.join(ASSETS_DIR, "battle_bg_grass.png"))

    # Highland / Cavern Twilight Stage (240x140)
    hb = PixelCanvas(240, 140)
    for y in range(140):
        for x in range(240):
            if y < 60:
                t = y / 60.0
                if t < 0.35:
                    col = "#2b204d"
                elif t < 0.68:
                    col = "#593373" if t > 0.45 or (x + y) % 2 == 0 else "#2b204d"
                else:
                    col = "#a8526e" if t > 0.8 or (x + y) % 2 == 0 else "#593373"
            else:
                n = h_noise(x, y, 707)
                col = "#5e4a56" if n < 190 else "#735c69"
                if n < 40:
                    col = "#473741"
            hb.set(x, y, col)

    # Stars & glowing moon
    for sx, sy in [(25, 14), (72, 9), (122, 18), (205, 12), (145, 8)]:
        hb.set(sx, sy, "#fff4b8")
    hb.ellipse(196, 26, 10, 10, "#ffe48f")
    hb.ellipse(199, 24, 9, 9, "#2b204d")

    # Distant rocky highland peaks
    for x in range(240):
        mh = int(16 + 10 * math.sin(x * 0.035 + 1.2) + 6 * math.cos(x * 0.11))
        for y in range(60 - mh, 60):
            hb.set(x, y, "#3a2945" if y > 60 - mh + 2 else "#523b61")

    # Faceted glowing purple/cyan crystals on left & right cliff pillars
    for cx, cy in [(22, 74), (218, 68)]:
        for row in range(18):
            w = min(4, 1 + row // 2) if row < 8 else 4
            hb.rect(cx - w, cy - 16 + row, w * 2, 1, "#3ba5d9")
            hb.rect(cx - max(1, w // 2), cy - 15 + row, max(1, w), 1, "#82ecff")
        hb.set(cx, cy - 16, "#ffffff")
        # Secondary smaller crystal
        for row in range(11):
            w = min(3, 1 + row // 2) if row < 5 else 3
            hb.rect(cx + 5 - w, cy - 9 + row, w * 2, 1, "#8e52d9")
            hb.rect(cx + 5 - 1, cy - 8 + row, 2, 1, "#cfa6ff")

    # Enemy rocky platform (top-right)
    hb.ellipse(178, 86, 44, 13, "#382a33")
    hb.ellipse(178, 84, 41, 11, "#826878")
    hb.ellipse(178, 84, 34, 8, "#6e5665")

    # Player rocky platform (bottom-left)
    hb.ellipse(64, 125, 52, 15, "#32242d")
    hb.ellipse(64, 122, 48, 13, "#7a6170")
    hb.ellipse(64, 122, 40, 9, "#664f5d")

    hb.save_png(os.path.join(ASSETS_DIR, "battle_bg_highland.png"))

    # Desert / Island Sunlit Dunes Stage (240x140)
    db = PixelCanvas(240, 140)
    for y in range(140):
        for x in range(240):
            if y < 56:
                db.set(x, y, "#68c7ff" if y < 28 else "#b0e6ff")
            else:
                n = h_noise(x, y, 1201)
                db.set(x, y, "#edd07e" if n < 180 else "#f7de94")
    for x in range(240):
        mh = int(10 + 7 * math.sin(x * 0.03))
        for y in range(56 - mh, 56):
            db.set(x, y, "#d9af57")
    db.ellipse(178, 86, 44, 13, "#b58b3a")
    db.ellipse(178, 84, 41, 11, "#f5dc93")
    db.ellipse(64, 125, 52, 15, "#9c752c")
    db.ellipse(64, 122, 48, 13, "#ebd081")
    db.save_png(os.path.join(ASSETS_DIR, "battle_bg_desert.png"))

    # Volcanic / Dimensional Rift Stage (240x140)
    lb = PixelCanvas(240, 140)
    for y in range(140):
        for x in range(240):
            if y < 58:
                lb.set(x, y, "#24111c" if y < 28 else "#5e212e")
            else:
                n = h_noise(x, y, 1301)
                lb.set(x, y, "#3d2930" if n < 190 else "#523740")
    lb.ellipse(178, 86, 44, 13, "#26161c")
    lb.ellipse(178, 84, 41, 11, "#704a56")
    lb.ellipse(64, 125, 52, 15, "#211218")
    lb.ellipse(64, 122, 48, 13, "#66424d")
    lb.save_png(os.path.join(ASSETS_DIR, "battle_bg_lava.png"))


def build_world_map_bg():
    """Organic painterly fantasy continent world map background (720x460)."""
    w, h = 720, 460
    wm = PixelCanvas(w, h)

    def fbm(x, y):
        return (
            math.sin(x * 0.019 + y * 0.011) * 0.45
            + math.cos(x * 0.043 - y * 0.037) * 0.30
            + math.sin(x * 0.095 + y * 0.085) * 0.15
        )

    # Landmass centers (cx, cy, rx, ry, biome)
    masses = [
        (205, 85, 118, 66, "lava"),     # 龙穴
        (355, 112, 112, 65, "desert"),  # 沙漠
        (140, 185, 108, 88, "forest"),  # 预言神殿 & 树海
        (275, 178, 118, 76, "meadow"),  # 地龙牧场 & 寂静岭
        (430, 182, 115, 78, "woods"),   # 狩猎之森 & 翠微原野
        (345, 250, 128, 72, "plains"),  # 王都 & 彩虹山庄 & 蒸汽港
        (215, 290, 74, 52, "void"),     # 次元裂缝
        (518, 315, 86, 62, "metal"),    # 机械之城 & 金属遗迹
        (615, 182, 56, 38, "island"),   # 群岛
        (325, 365, 62, 42, "island"),   # 外部岛屿
        (415, 420, 42, 24, "light"),    # 光之岛
    ]

    biome_col = {
        "lava": (74, 42, 44),
        "desert": (222, 190, 115),
        "forest": (118, 166, 76),
        "meadow": (144, 194, 82),
        "woods": (88, 152, 68),
        "plains": (122, 182, 90),
        "void": (96, 70, 132),
        "metal": (136, 156, 114),
        "island": (106, 174, 84),
        "light": (224, 218, 146),
    }

    for y in range(h):
        ty = y / float(h)
        for x in range(w):
            n = fbm(x, y)
            best_val = -999.0
            sum_w = 0.0
            acc_r = 0.0
            acc_g = 0.0
            acc_b = 0.0
            for cx, cy, rx, ry, b in masses:
                dx = (x - cx) / rx
                dy = (y - cy) / ry
                d = 1.0 - math.sqrt(dx * dx + dy * dy) + n * 0.20
                if d > best_val:
                    best_val = d
                w_b = math.exp(max(-12.0, d * 7.0))
                col = biome_col[b]
                acc_r += col[0] * w_b
                acc_g += col[1] * w_b
                acc_b += col[2] * w_b
                sum_w += w_b

            if best_val > 0.04:
                shade = int(n * 16)
                river_d = abs((y - 165) - 22 * math.sin(x * 0.022))
                if river_d < 3.5 and 60 < x < 540 and y < 275:
                    wm.set(x, y, (68, 152, 212, 255))
                else:
                    br = int(acc_r / sum_w)
                    bg = int(acc_g / sum_w)
                    bb = int(acc_b / sum_w)
                    wm.set(
                        x,
                        y,
                        (
                            max(0, min(255, br + shade)),
                            max(0, min(255, bg + shade)),
                            max(0, min(255, bb + shade)),
                            255,
                        ),
                    )
            elif best_val > -0.02:
                # Warm sandy coastal rim
                wm.set(x, y, (232, 212, 152, 255))
            elif best_val > -0.10:
                # Shallow turquoise coastal water
                wm.set(x, y, (66, 148, 204, 255))
            else:
                # Deep ocean with subtle wave shimmer
                r = int(34 + 18 * (1 - ty))
                g = int(94 + 40 * (1 - ty))
                b = int(158 + 38 * (1 - ty))
                wave = 6 if ((x + y * 2) % 34 < 2 and (x // 16) % 2 == 0) else 0
                wm.set(x, y, (r + wave, g + wave, min(255, b + wave), 255))

    # Soft storybook clouds around edges
    clouds = [
        (35, 25, 58, 26), (112, 18, 46, 22), (585, 22, 68, 30), (685, 45, 50, 32),
        (28, 432, 62, 32), (105, 446, 52, 24), (635, 434, 72, 32), (700, 386, 40, 30),
    ]
    for cx, cy, rx, ry in clouds:
        wm.ellipse(cx, cy + 4, rx + 2, ry + 2, (194, 222, 244, 255))
        wm.ellipse(cx, cy, rx, ry, (244, 250, 255, 255))

    wm.save_png(os.path.join(ASSETS_DIR, "world_map_bg.png"))


def main():
    ensure_dirs()
    build_tileset()
    build_overworld_sprites()
    build_battle_backgrounds()
    build_world_map_bg()

    pets = {
        "antenna_front": draw_antenna_pet(back=False, variant="normal"),
        "antenna_back": draw_antenna_pet(back=True, variant="normal"),
        "cub_front": draw_cub_pet(back=False, variant="normal"),
        "cub_back": draw_cub_pet(back=True, variant="normal"),
        "mama_bear_front": draw_mama_bear(back=False),
        "mama_bear_back": draw_mama_bear(back=True),
        "shadow_antenna_front": draw_antenna_pet(back=False, variant="shadow"),
        "shadow_antenna_back": draw_antenna_pet(back=True, variant="shadow"),
        "platinum_antenna_front": draw_antenna_pet(back=False, variant="platinum"),
        "platinum_antenna_back": draw_antenna_pet(back=True, variant="platinum"),
        "iron_bear_front": draw_cub_pet(back=False, variant="iron"),
        "iron_bear_back": draw_cub_pet(back=True, variant="iron"),
        "nether_bear_front": draw_cub_pet(back=False, variant="nether"),
        "nether_bear_back": draw_cub_pet(back=True, variant="nether"),
        "pumpkin_boss_front": draw_pumpkin_boss(),
    }
    for name, canvas in pets.items():
        canvas.save_png(os.path.join(PETS_DIR, f"{name}.png"))
    print("Generated all pixel assets successfully!")


if __name__ == "__main__":
    main()
