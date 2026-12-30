import os
from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

SRC_DIR = Path(r"C:\Users\Administrator\.gemini\antigravity\brain\90a3a8f1-704d-4dee-8ac2-06c4fe18c28f")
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


def is_bg_pixel(r: int, g: int, b: int, bg_r: float, bg_g: float, bg_b: float, threshold: float) -> bool:
    dr = r - bg_r
    dg = g - bg_g
    db = b - bg_b
    dist = (dr * dr + dg * dg + db * db) ** 0.5
    # Also catch very soft neutral studio cast shadows right outside the board on pure white
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    sat = max(r, g, b) - min(r, g, b)
    if lum > 228 and sat < 18:
        return True
    return dist <= threshold


def remove_white_bg_floodfill(im: Image.Image, threshold: float = 42.0, soft_range: float = 28.0) -> Image.Image:
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # Sample average background from corners
    samples = []
    for x, y in [(4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5), (w // 2, 4), (w // 2, h - 5)]:
        samples.append(px[x, y][:3])
    bg_r = sum(s[0] for s in samples) / len(samples)
    bg_g = sum(s[1] for s in samples) / len(samples)
    bg_b = sum(s[2] for s in samples) / len(samples)

    # BFS flood fill from all border pixels
    visited = bytearray(w * h)
    bg_mask = bytearray(w * h)
    q = deque()

    def push(x: int, y: int):
        idx = y * w + x
        if not visited[idx]:
            visited[idx] = 1
            r, g, b, _ = px[x, y]
            if is_bg_pixel(r, g, b, bg_r, bg_g, bg_b, threshold):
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

    # Also detect interior enclosed white holes (like the handle hole!)
    # Any pixel inside a wooden handle hole is pure bright neutral white near bottom-left
    # Handle hole heuristic: connected component of bright neutral white (< 2500 px) surrounded by wood
    seen_inner = bytearray(w * h)
    for y in range(int(h * 0.65), h - 10):
        for x in range(10, int(w * 0.45)):
            idx = y * w + x
            if bg_mask[idx] or seen_inner[idx]:
                continue
            r, g, b, _ = px[x, y]
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sat = max(r, g, b) - min(r, g, b)
            if lum > 225 and sat < 18:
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
                                if nlum > 205 and nsat < 22:
                                    seen_inner[nidx] = 1
                                    iq.append((nx, ny))
                # Only treat small bright neutral islands as handle cutouts
                if 80 < len(comp) < 3500:
                    for ix, iy in comp:
                        bg_mask[iy * w + ix] = 1

    # Build alpha channel mask from foreground
    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            if bg_mask[row + x]:
                apx[x, y] = 0

    # Slight erosion (1px) to shave any white halo fringe, then gentle feather blur
    alpha_eroded = alpha.filter(ImageFilter.MinFilter(3))
    alpha_soft = alpha_eroded.filter(ImageFilter.GaussianBlur(0.8))
    # Keep solid interior intact so nothing turns translucent
    a_px = alpha.load()
    s_px = alpha_soft.load()
    e_px = alpha_eroded.load()
    for y in range(h):
        for x in range(w):
            if a_px[x, y] == 0:
                s_px[x, y] = 0
            elif e_px[x, y] == 255 and s_px[x, y] > 210:
                s_px[x, y] = 255

    # Decontaminate edge pixels slightly toward darker neighbor to eliminate white rim
    out = rgba.copy()
    opx = out.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            av = s_px[x, y]
            if 0 < av < 250:
                r, g, b, _ = opx[x, y]
                t = av / 255.0
                if t > 0.25:
                    nr = max(0, min(255, int((r - (1 - t) * bg_r) / t)))
                    ng = max(0, min(255, int((g - (1 - t) * bg_g) / t)))
                    nb = max(0, min(255, int((b - (1 - t) * bg_b) / t)))
                    opx[x, y] = (nr, ng, nb, av)
                else:
                    opx[x, y] = (r, g, b, av)
            else:
                r, g, b, _ = opx[x, y]
                opx[x, y] = (r, g, b, av)

    # Auto-crop tight to alpha bbox with balanced padding and re-center in square canvas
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


def make_preview_sheet(names):
    cols = 3
    rows = (len(names) + cols - 1) // cols
    cell = 360
    sheet = Image.new("RGB", (cols * cell, rows * cell), (243, 240, 236))  # #F3F0EC
    for i, name in enumerate(names):
        im = Image.open(OUT_DIR / f"{name}.webp").convert("RGBA")
        im.thumbnail((cell - 28, cell - 28), Image.Resampling.LANCZOS)
        x = (i % cols) * cell + (cell - im.width) // 2
        y = (i // cols) * cell + (cell - im.height) // 2
        sheet.paste(im, (x, y), im)
    preview_path = SRC_DIR / "cutouts_preview.png"
    sheet.save(preview_path)
    print("Preview saved:", preview_path)


def main():
    processed = []
    for name, fname in DISH_SOURCES.items():
        src = SRC_DIR / fname
        if not src.exists():
            print("MISSING:", src)
            continue
        im = Image.open(src)
        cut = remove_white_bg_floodfill(im, threshold=34.0)
        # Main high-res WebP (760x760 crisp on 2x retina mobile/desktop, compact for mobile data)
        main_im = cut.resize((760, 760), Image.Resampling.LANCZOS)
        out_path = OUT_DIR / f"{name}.webp"
        main_im.save(out_path, "WEBP", quality=84, method=6)
        print(f"OK {name}.webp: {os.path.getsize(out_path) // 1024} KB")
        processed.append(name)

    make_preview_sheet(processed)


if __name__ == "__main__":
    main()
