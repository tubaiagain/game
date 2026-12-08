"""
Generates 64x64 front & back 16-bit pixel art sprites for all 20 Pet Kingdom 4 Platinum pets,
their regular evolutions, and their special mutation forms.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_assets import PixelCanvas, PETS_DIR, ensure_dirs


def draw_round_plant(kind, back=False):
    c = PixelCanvas(64, 64)
    c.ellipse(32, 57, 16, 4, (0, 0, 0, 75))
    palettes = {
        "p01": ("#74e070", "#42a845", "#c4ffbd", "#fff7b8", "#1a3b1e"),
        "p01_evo": ("#ff8cc6", "#c9498c", "#ffd9ec", "#9ef5a2", "#3b1429"),
        "p01_mut": ("#8f61c9", "#512c82", "#e3c9ff", "#52f7ff", "#1c0e33"),
        "p02": ("#3da852", "#1e6e31", "#8cf099", "#e06040", "#112b17"),
        "p02_evo": ("#755233", "#472d18", "#58c964", "#ffde59", "#1f130a"),
        "p03": ("#e04868", "#96213d", "#ffadc2", "#6be068", "#2e0d16"),
        "p03_mut": ("#8c9eb5", "#4c5f78", "#d6e6fa", "#ff4d6d", "#18212e"),
        "p04": ("#45d988", "#1f8c52", "#c2ffe0", "#ffe666", "#113020"),
    }
    body, shade, hi, accent, out = palettes[kind]

    if kind in ("p01", "p01_evo", "p01_mut"):
        # Fluffy dandelion / bellflower / ghost mushroom
        if kind == "p01_mut":
            c.ellipse(32, 42, 11, 11, "#e8ddf7")
            c.ellipse(32, 24, 18, 11, body)
            c.ellipse(25, 22, 4, 3, accent)
            c.ellipse(39, 22, 4, 3, accent)
        else:
            c.ellipse(32, 38, 16, 15, shade)
            c.ellipse(32, 36, 15, 14, body)
            c.ellipse(32, 19, 13, 10, hi)
            if kind == "p01_evo":
                c.ellipse(20, 18, 5, 6, body)
                c.ellipse(44, 18, 5, 6, body)
        c.ellipse(24, 53, 5, 3, shade)
        c.ellipse(40, 53, 5, 3, shade)
    elif kind in ("p02", "p02_evo"):
        # Thorny vine / Ancient treant
        c.ellipse(32, 36, 18, 18, shade)
        c.ellipse(32, 34, 16, 16, body)
        c.ellipse(28, 25, 10, 7, hi)
        c.line(15, 38, 7, 26, shade)
        c.line(49, 38, 57, 26, shade)
        c.ellipse(8, 25, 4, 4, accent)
        c.ellipse(56, 25, 4, 4, accent)
        c.rect(22, 49, 6, 7, shade)
        c.rect(36, 49, 6, 7, shade)
    elif kind in ("p03", "p03_mut"):
        # Carnivorous flower / Steel-toothed flytrap
        c.rect(29, 34, 6, 20, "#389c46")
        c.ellipse(20, 48, 8, 4, "#49b859")
        c.ellipse(44, 48, 8, 4, "#49b859")
        c.ellipse(32, 24, 19, 14, shade)
        c.ellipse(32, 23, 17, 12, body)
        c.ellipse(24, 18, 4, 3, hi)
        c.ellipse(40, 18, 4, 3, hi)
        if not back:
            c.rect(22, 27, 20, 6, "#2b0d17")
            for tx in range(23, 42, 4):
                c.rect(tx, 27, 2, 3, "#ffffff")
    else:
        # P04 世界树灵: Radiant emerald-gold dryad
        c.ellipse(32, 38, 15, 16, shade)
        c.ellipse(32, 36, 14, 14, body)
        c.ellipse(32, 16, 14, 9, hi)
        c.ellipse(32, 9, 6, 5, accent)
        c.ellipse(15, 30, 5, 8, body)
        c.ellipse(49, 30, 5, 8, body)

    if not back and kind not in ("p03", "p03_mut"):
        c.ellipse(26, 33, 3, 4, "#1c1526")
        c.ellipse(38, 33, 3, 4, "#1c1526")
        c.set(25, 31, "#ffffff")
        c.set(37, 31, "#ffffff")
        c.set(31, 38, out)
        c.set(32, 38, out)
    c.add_outline(out)
    return c


def draw_beast(kind, back=False):
    c = PixelCanvas(64, 64)
    c.ellipse(32, 57, 17, 4, (0, 0, 0, 75))
    palettes = {
        "b01": ("#f26f38", "#b54218", "#ffd4a8", "#ffe85c", "#2b1208"),
        "b01_evo": ("#ff4824", "#ab1e0d", "#ffeb85", "#ffffff", "#2b0c08"),
        "b01_mut": ("#6b3ea8", "#3c1c69", "#a3f7ff", "#ff4f79", "#170a29"),
        "b02": ("#9c592e", "#693718", "#d68d5c", "#f5d7b0", "#211108"),
        "b02_evo": ("#6e4326", "#3d2210", "#c4946c", "#e6c35c", "#1a0e06"),
        "b03": ("#d8e8f5", "#8aa9c4", "#ffffff", "#4ea8de", "#182838"),
        "b03_mut": ("#59b8ff", "#246eb8", "#e0f7ff", "#ffd43b", "#112338"),
        "b04": ("#f5a92e", "#b86b14", "#ffe382", "#c93824", "#2b1605"),
    }
    body, shade, hi, acc, out = palettes[kind]

    # Tail / Mane
    if kind in ("b01", "b01_evo", "b01_mut"):
        c.ellipse(47, 42, 9, 6, acc)
        c.ellipse(49, 41, 6, 4, body)
        if kind == "b01_evo":
            c.ellipse(17, 42, 8, 5, acc)
            c.ellipse(32, 48, 8, 5, acc)
    elif kind == "b04":
        # Royal lion mane
        c.ellipse(32, 26, 20, 18, acc)

    # Ears
    c.ellipse(19, 14, 5, 7, shade)
    c.ellipse(45, 14, 5, 7, shade)
    c.ellipse(19, 14, 3, 5, body)
    c.ellipse(45, 14, 3, 5, body)

    # Legs + Torso + Head
    c.ellipse(23, 52, 6, 5, shade)
    c.ellipse(41, 52, 6, 5, shade)
    c.ellipse(32, 41, 15, 12, shade)
    c.ellipse(32, 40, 14, 11, body)
    c.ellipse(32, 26, 14, 12, body)
    c.ellipse(29, 19, 8, 4, hi)

    if kind == "b03_mut":
        # Sky wings
        c.ellipse(11, 34, 7, 4, hi)
        c.ellipse(53, 34, 7, 4, hi)

    if not back:
        c.ellipse(32, 43, 9, 7, hi)
        c.ellipse(32, 30, 6, 4, hi)
        c.rect(30, 27, 4, 2, "#24140e")
        c.ellipse(25, 24, 2, 3, "#1a110e")
        c.ellipse(39, 24, 2, 3, "#1a110e")
        c.set(24, 22, "#ffffff")
        c.set(38, 22, "#ffffff")
        if kind == "b03":
            # Sabertooth fangs
            c.rect(28, 32, 2, 4, "#ffffff")
            c.rect(34, 32, 2, 4, "#ffffff")
    c.add_outline(out)
    return c


def draw_metal(kind, back=False):
    c = PixelCanvas(64, 64)
    c.ellipse(32, 57, 16, 4, (0, 0, 0, 75))
    palettes = {
        "m01": ("#9db2c9", "#5c718a", "#e1eefc", "#f5b83d", "#1b2430"),
        "m01_evo": ("#728ca8", "#3d526b", "#cde3fa", "#ff5e3b", "#141d29"),
        "m01_mut": ("#63d2ff", "#2578b8", "#e0f9ff", "#ffe259", "#0f2338"),
        "m02": ("#c96c3b", "#823c18", "#f0a373", "#ffd44d", "#29140a"),
        "m02_evo": ("#a83224", "#5c160e", "#ff912b", "#ffe459", "#240a07"),
        "m03": ("#b8d4f0", "#6489b0", "#ffffff", "#4ce6ff", "#162638"),
        "m03_mut": ("#68b878", "#2f6e3d", "#d4e8f7", "#ff6188", "#13291b"),
        "m04": ("#d4e4f5", "#7a94b0", "#ffffff", "#ffd84d", "#192433"),
    }
    body, shade, hi, acc, out = palettes[kind]

    if kind in ("m01", "m01_evo", "m01_mut"):
        # Clockwork sphere / UFO disc
        c.rect(30, 8, 4, 9, acc)
        c.ellipse(32, 8, 6, 3, acc)
        c.ellipse(32, 35, 16, 15, shade)
        c.ellipse(32, 33, 15, 14, body)
        c.ellipse(27, 25, 7, 5, hi)
        if kind == "m01_mut":
            c.ellipse(32, 38, 22, 6, hi)
    elif kind in ("m02", "m02_evo"):
        # Heavy armored golem
        c.rect(18, 46, 9, 10, shade)
        c.rect(37, 46, 9, 10, shade)
        c.ellipse(32, 34, 18, 16, shade)
        c.ellipse(32, 32, 16, 14, body)
        c.ellipse(13, 33, 6, 9, body)
        c.ellipse(51, 33, 6, 9, body)
        c.rect(25, 15, 14, 5, acc)
    elif kind in ("m03", "m03_mut"):
        # Floating sword spirit
        c.rect(28, 10, 8, 36, body)
        c.rect(30, 10, 4, 34, hi)
        c.rect(18, 36, 28, 5, acc)
        c.rect(29, 41, 6, 11, shade)
        c.ellipse(32, 26, 9, 9, acc)
    else:
        # M04 白金圣龙: Platinum dragon
        c.ellipse(12, 28, 10, 7, hi)
        c.ellipse(52, 28, 10, 7, hi)
        c.ellipse(32, 39, 16, 14, shade)
        c.ellipse(32, 38, 15, 13, body)
        c.ellipse(32, 20, 12, 10, hi)
        c.rect(23, 8, 3, 7, acc)
        c.rect(38, 8, 3, 7, acc)

    if not back:
        c.ellipse(26, 28, 3, 3, acc)
        c.ellipse(38, 28, 3, 3, acc)
        c.set(26, 28, "#ffffff")
        c.set(38, 28, "#ffffff")
    c.add_outline(out)
    return c


def draw_nether(kind, back=False):
    c = PixelCanvas(64, 64)
    c.ellipse(32, 57, 16, 4, (0, 0, 0, 75))
    palettes = {
        "g01": ("#6b42a8", "#3a1e66", "#b88cff", "#ffe047", "#150926"),
        "g01_evo": ("#47277d", "#241047", "#9261e0", "#52f7ff", "#110721"),
        "g01_mut": ("#8592a6", "#454f5e", "#d2dce8", "#ff477e", "#161b24"),
        "g02": ("#e8e0d5", "#a39686", "#ffffff", "#9c47e0", "#24192e"),
        "g02_evo": ("#4a296e", "#26123d", "#f5e8ff", "#ff4f8b", "#130721"),
        "g03": ("#3a2f4f", "#1e172b", "#756396", "#ffe347", "#0d0814"),
        "g03_mut": ("#291d42", "#140c24", "#5c428f", "#52f7ff", "#0a0512"),
        "g04": ("#3c1c59", "#1d0b2e", "#9454d4", "#ff3b5c", "#0c0414"),
    }
    body, shade, hi, acc, out = palettes[kind]

    # Ghostly cloak/tail
    c.ellipse(32, 42, 16, 13, shade)
    c.ellipse(32, 39, 15, 12, body)
    for x in range(18, 46, 6):
        c.rect(x, 49, 4, 6, shade)

    if kind in ("g01", "g01_evo", "g01_mut"):
        # Lantern flame / chains
        c.ellipse(32, 23, 12, 11, body)
        c.ellipse(49, 34, 6, 8, acc)
        c.ellipse(49, 34, 3, 5, "#ffffff")
    elif kind in ("g02", "g02_evo"):
        # Mask phantom
        c.ellipse(32, 27, 15, 16, hi)
        c.ellipse(32, 27, 13, 14, body)
        if not back:
            c.rect(23, 29, 3, 8, "#52b8ff")
            c.rect(38, 29, 3, 8, "#52b8ff")
    elif kind in ("g03", "g03_mut"):
        # Shadow cat / leopard
        c.ellipse(20, 14, 4, 7, body)
        c.ellipse(44, 14, 4, 7, body)
        c.ellipse(32, 25, 13, 11, body)
        c.ellipse(48, 38, 6, 4, acc)
    else:
        # G04 深渊冥王: Crowned void lord
        c.ellipse(32, 24, 14, 12, body)
        c.rect(22, 9, 4, 7, acc)
        c.rect(30, 7, 4, 9, acc)
        c.rect(38, 9, 4, 7, acc)

    if not back:
        c.ellipse(26, 25, 3, 3, acc)
        c.ellipse(38, 25, 3, 3, acc)
        c.set(26, 25, "#ffffff")
        c.set(38, 25, "#ffffff")
    c.add_outline(out)
    return c


def draw_flying(kind, back=False):
    c = PixelCanvas(64, 64)
    c.ellipse(32, 57, 15, 4, (0, 0, 0, 75))
    palettes = {
        "f01": ("#5cb8ff", "#2c7ac9", "#d6f2ff", "#ffd43b", "#132942"),
        "f01_evo": ("#2ea878", "#176948", "#a8f7d1", "#ffe659", "#0c2b1e"),
        "f01_mut": ("#9eb3c9", "#546980", "#edf5ff", "#52e5ff", "#172230"),
        "f02": ("#6b479e", "#3b2261", "#b591eb", "#ff6188", "#160a29"),
        "f02_evo": ("#3a225c", "#1c0e33", "#885ec9", "#ff2e55", "#0e061c"),
        "f03": ("#f2a838", "#b56b14", "#ffe49e", "#ffffff", "#2b1605"),
        "f03_mut": ("#c96c2b", "#7a3910", "#ffd18c", "#ff453a", "#261005"),
        "f04": ("#ff6e38", "#bf2c1b", "#ffe866", "#ffffff", "#330d08"),
    }
    body, shade, hi, acc, out = palettes[kind]

    # Spread wings
    c.ellipse(13, 32, 11, 7, shade)
    c.ellipse(14, 30, 10, 5, body)
    c.ellipse(51, 32, 11, 7, shade)
    c.ellipse(50, 30, 10, 5, body)

    # Bird / Bat body & crest
    c.ellipse(32, 37, 12, 13, shade)
    c.ellipse(32, 36, 11, 12, body)
    c.ellipse(32, 22, 10, 9, body)
    c.ellipse(32, 12, 4, 5, acc)

    if not back:
        c.ellipse(32, 39, 7, 7, hi)
        c.ellipse(27, 22, 2, 3, "#1a1324")
        c.ellipse(37, 22, 2, 3, "#1a1324")
        c.set(26, 20, "#ffffff")
        c.set(36, 20, "#ffffff")
        c.rect(30, 24, 4, 3, acc)
    c.add_outline(out)
    return c


def main():
    ensure_dirs()
    groups = [
        (["p01", "p01_evo", "p01_mut", "p02", "p02_evo", "p03", "p03_mut", "p04"], draw_round_plant),
        (["b01", "b01_evo", "b01_mut", "b02", "b02_evo", "b03", "b03_mut", "b04"], draw_beast),
        (["m01", "m01_evo", "m01_mut", "m02", "m02_evo", "m03", "m03_mut", "m04"], draw_metal),
        (["g01", "g01_evo", "g01_mut", "g02", "g02_evo", "g03", "g03_mut", "g04"], draw_nether),
        (["f01", "f01_evo", "f01_mut", "f02", "f02_evo", "f03", "f03_mut", "f04"], draw_flying),
    ]
    count = 0
    for ids, fn in groups:
        for sid in ids:
            fn(sid, back=False).save_png(os.path.join(PETS_DIR, f"{sid}_front.png"))
            fn(sid, back=True).save_png(os.path.join(PETS_DIR, f"{sid}_back.png"))
            count += 2
    print(f"Generated {count} pet sprites for all 20 species + evolutions + mutations!")


if __name__ == "__main__":
    main()
