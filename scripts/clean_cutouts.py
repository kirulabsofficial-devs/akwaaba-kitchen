import os
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

SRC_DIR = Path(r"C:\Users\Administrator\.gemini\antigravity\brain\90a3a8f1-704d-4dee-8ac2-06c4fe18c28f")
SCRATCH = SRC_DIR / "scratch"
OUT_DIR = Path(r"f:\DEVS\kirulabs\Restaurant\public\images")
OUT_DIR.mkdir(parents=True, exist_ok=True)

DISH_SOURCES = {
    "jollof-chicken": "jollof_chicken_1798664491597.jpg",
    "waakye": "waakye_final_1798664504804.jpg",
    "banku-tilapia": "banku_tilapia_v2_1798664494050.jpg",
    "suya-beef": "suya_beef_v2_1798664522492.jpg",
    "fufu-light-soup": "fufu_light_soup_1798664489377.jpg",
    "red-red": "red_red_refined_1798664507752.jpg",
}


def is_bg_or_cast_shadow(r: int, g: int, b: int, bg_r: float, bg_g: float, bg_b: float) -> bool:
    dr = r - bg_r
    dg = g - bg_g
    db = b - bg_b
    dist = (dr * dr + dg * dg + db * db) ** 0.5
    if dist <= 34.0:
        return True
    # Strip soft neutral studio cast shadows touching the white backdrop (boards/bowls are warm/dark)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    sat = max(r, g, b) - min(r, g, b)
    if lum > 172 and sat < 18:
        return True
    return False


def remove_bg_clean(im: Image.Image) -> Image.Image:
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    samples = [px[x, y][:3] for x, y in [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5)]]
    bg_r = sum(s[0] for s in samples) / len(samples)
    bg_g = sum(s[1] for s in samples) / len(samples)
    bg_b = sum(s[2] for s in samples) / len(samples)

    visited = bytearray(w * h)
    bg_mask = bytearray(w * h)
    q = deque()

    def push(x: int, y: int):
        idx = y * w + x
        if not visited[idx]:
            visited[idx] = 1
            r, g, b, _ = px[x, y]
            if is_bg_or_cast_shadow(r, g, b, bg_r, bg_g, bg_b):
                bg_mask[idx] = 1
                q.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)

    while q:
        cx, cy = q.popleft()
        if cx > 0:
            push(cx - 1, cy)
        if cx + 1 < w:
            push(cx + 1, cy)
        if cy > 0:
            push(cx, cy - 1)
        if cy + 1 < h:
            push(cx, cy + 1)

    # Clear enclosed handle hole in bottom-left walnut handle
    seen_inner = bytearray(w * h)
    for y in range(int(h * 0.68), h - 10):
        for x in range(10, int(w * 0.42)):
            idx = y * w + x
            if bg_mask[idx] or seen_inner[idx]:
                continue
            r, g, b, _ = px[x, y]
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sat = max(r, g, b) - min(r, g, b)
            if lum > 175 and sat < 20:
                comp = []
                iq = deque([(x, y)])
                seen_inner[idx] = 1
                while iq:
                    ix, iy = iq.popleft()
                    comp.append((ix, iy))
                    if len(comp) > 4000:
                        break
                    for nx, ny in ((ix - 1, iy), (ix + 1, iy), (ix, iy - 1), (ix, iy + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if not bg_mask[nidx] and not seen_inner[nidx]:
                                nr, ng, nb, _ = px[nx, ny]
                                nlum = 0.299 * nr + 0.587 * ng + 0.114 * nb
                                nsat = max(nr, ng, nb) - min(nr, ng, nb)
                                if nlum > 160 and nsat < 22:
                                    seen_inner[nidx] = 1
                                    iq.append((nx, ny))
                if 60 < len(comp) < 3500:
                    for ix, iy in comp:
                        bg_mask[iy * w + ix] = 1

    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            if bg_mask[row + x]:
                apx[x, y] = 0

    alpha_eroded = alpha.filter(ImageFilter.MinFilter(3))
    alpha_soft = alpha_eroded.filter(ImageFilter.GaussianBlur(0.8))
    a_px = alpha.load()
    e_px = alpha_eroded.load()
    s_px = alpha_soft.load()
    for y in range(h):
        for x in range(w):
            if a_px[x, y] == 0:
                s_px[x, y] = 0
            elif e_px[x, y] == 255 and s_px[x, y] > 210:
                s_px[x, y] = 255

    out = rgba.copy()
    out.putalpha(alpha_soft)

    bbox = alpha_soft.getbbox()
    if bbox:
        l, t, r, b = bbox
        cropped = out.crop((l, t, r, b))
        cw, ch = cropped.size
        side = int(max(cw, ch) * 1.08)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(cropped, ((side - cw) // 2, (side - ch) // 2))
        out = canvas

    return out


def rebuild_kelewele():
    bowl = Image.open(OUT_DIR / "fufu-light-soup.webp").convert("RGBA")
    bw, bh = bowl.size
    cx, cy = bw // 2, bh // 2
    inner_r = 250

    kelewele = Image.open(SCRATCH / "wm_kelewele_real.jpg").convert("RGB")
    kw, kh = kelewele.size
    side = min(kw, kh)
    kelewele = kelewele.crop(((kw - side) // 2, (kh - side) // 2, (kw + side) // 2, (kh + side) // 2))
    kelewele = ImageEnhance.Brightness(kelewele).enhance(1.06)
    kelewele = ImageEnhance.Color(kelewele).enhance(1.08)
    kelewele = ImageEnhance.Contrast(kelewele).enhance(1.04)
    kelewele = kelewele.resize((inner_r * 2 + 12, inner_r * 2 + 12), Image.Resampling.LANCZOS).convert("RGBA")

    vignette = Image.new("RGBA", kelewele.size, (0, 0, 0, 0))
    vd = ImageDraw.Draw(vignette)
    vw = vignette.size[0]
    vc = vw // 2
    for step in range(44):
        frac = step / 44.0
        rad = inner_r + 6 - step
        a = int(165 * ((1.0 - frac) ** 1.9))
        vd.ellipse((vc - rad, vc - rad, vc + rad, vc + rad), outline=(24, 14, 8, a), width=2)
    kelewele = Image.alpha_composite(kelewele, vignette)

    mask = Image.new("L", (bw, bh), 0)
    ImageDraw.Draw(mask).ellipse((cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2.2))

    food_layer = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    food_layer.paste(kelewele, (cx - kelewele.width // 2, cy - kelewele.height // 2))
    result = Image.composite(food_layer, bowl, mask)
    out_p = OUT_DIR / "kelewele.webp"
    result.save(out_p, "WEBP", quality=86, method=6)
    print(f"OK kelewele.webp ({os.path.getsize(out_p)//1024} KB)")


def rebuild_story():
    w, h = 960, 720
    bg = Image.new("RGBA", (w, h), (235, 228, 218, 255))
    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    for r in range(620, 0, -14):
        a = int(32 * (1 - r / 620))
        ld.ellipse((120 - r, 40 - r, 120 + r, 40 + r), fill=(255, 248, 236, a))
    bg = Image.alpha_composite(bg, light)

    def place(fname: str, cx: int, cy: int, target_size: int, angle: float = 0):
        nonlocal bg
        im = Image.open(OUT_DIR / fname).convert("RGBA")
        im = im.resize((target_size, target_size), Image.Resampling.LANCZOS)
        if angle:
            im = im.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        pad = 36
        sw, sh = im.width + pad * 2, im.height + pad * 2
        sil = Image.new("L", (sw, sh), 0)
        sil.paste(im.split()[-1], (pad, pad))
        sil_blur = sil.filter(ImageFilter.GaussianBlur(15)).point(lambda a: int(a * 0.25))
        shadow = Image.new("RGBA", (sw, sh), (44, 26, 14, 255))
        shadow.putalpha(sil_blur)
        sh_full = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        sh_full.alpha_composite(shadow, (cx - sw // 2 + 10, cy - sh // 2 + 18))
        bg = Image.alpha_composite(bg, sh_full)
        im_full = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        im_full.alpha_composite(im, (cx - im.width // 2, cy - im.height // 2))
        bg = Image.alpha_composite(bg, im_full)

    place("jollof-chicken.webp", 268, 242, 470, angle=-8)
    place("banku-tilapia.webp", 756, 224, 415, angle=13)
    place("fufu-light-soup.webp", 726, 560, 352, angle=-4)
    place("kelewele.webp", 272, 608, 295, angle=16)

    out_p = OUT_DIR / "our-story.webp"
    bg.convert("RGB").save(out_p, "WEBP", quality=86, method=6)
    print(f"OK our-story.webp ({os.path.getsize(out_p)//1024} KB)")


def safe_save_webp(im: Image.Image, out_p: Path, quality: int = 85):
    tmp = out_p.with_suffix(".tmp.webp")
    im.save(tmp, "WEBP", quality=quality, method=4)
    os.replace(tmp, out_p)


def main():
    for name, fname in DISH_SOURCES.items():
        im = Image.open(SRC_DIR / fname)
        cut = remove_bg_clean(im).resize((760, 760), Image.Resampling.LANCZOS)
        out_p = OUT_DIR / f"{name}.webp"
        safe_save_webp(cut, out_p, quality=85)
        print(f"OK {name}.webp ({os.path.getsize(out_p)//1024} KB)")
    rebuild_kelewele()
    rebuild_story()
    # Preview check
    sheet = Image.new("RGB", (4 * 250, 2 * 250), (243, 240, 236))
    names = list(DISH_SOURCES.keys()) + ["kelewele", "sobolo"]
    for i, n in enumerate(names):
        im = Image.open(OUT_DIR / f"{n}.webp").convert("RGBA")
        im.thumbnail((224, 224), Image.Resampling.LANCZOS)
        sheet.paste(im, ((i % 4) * 250 + (250 - im.width) // 2, (i // 4) * 250 + (250 - im.height) // 2), im)
    sheet.save(SCRATCH / "clean_dishes_sheet.png")
    print("DONE")


if __name__ == "__main__":
    main()
