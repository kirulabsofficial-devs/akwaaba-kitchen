import os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

SRC_DIR = r"C:\Users\Administrator\.gemini\antigravity\brain\90a3a8f1-704d-4dee-8ac2-06c4fe18c28f"
SCRATCH = os.path.join(SRC_DIR, "scratch")
OUT_DIR = r"f:\DEVS\kirulabs\Restaurant\public\images"
os.makedirs(OUT_DIR, exist_ok=True)


def build_kelewele_bowl():
    """Place authentic Ghanaian kelewele inside the exact matte dark earthenware bowl from fufu-light-soup."""
    bowl = Image.open(os.path.join(OUT_DIR, "fufu-light-soup.webp")).convert("RGBA")
    bw, bh = bowl.size  # 760x760

    # Measure inner rim of bowl (centered ~380, 380, inner food circle ~radius 258px)
    cx, cy = bw // 2, bh // 2
    inner_r = 250

    kelewele = Image.open(os.path.join(SCRATCH, "wm_kelewele_real.jpg")).convert("RGB")
    # Center square crop & slightly brighten/warm to match studio daylight
    kw, kh = kelewele.size
    side = min(kw, kh)
    kelewele = kelewele.crop(((kw - side) // 2, (kh - side) // 2, (kw + side) // 2, (kh + side) // 2))
    kelewele = ImageEnhance.Brightness(kelewele).enhance(1.06)
    kelewele = ImageEnhance.Color(kelewele).enhance(1.08)
    kelewele = ImageEnhance.Contrast(kelewele).enhance(1.04)
    kelewele = kelewele.resize((inner_r * 2 + 12, inner_r * 2 + 12), Image.Resampling.LANCZOS).convert("RGBA")

    # Natural inner-bowl ambient occlusion vignette around kelewele rim so it sits deep inside the clay bowl
    vignette = Image.new("RGBA", kelewele.size, (0, 0, 0, 0))
    vd = ImageDraw.Draw(vignette)
    vw, vh = vignette.size
    v_cx, v_cy = vw // 2, vh // 2
    for step in range(44):
        frac = step / 44.0
        rad = inner_r + 6 - step
        alpha = int(165 * ((1.0 - frac) ** 1.9))
        vd.ellipse((v_cx - rad, v_cy - rad, v_cx + rad, v_cy + rad), outline=(24, 14, 8, alpha), width=2)
    kelewele = Image.alpha_composite(kelewele, vignette)

    # Soft circular mask slightly smaller than bowl outer rim so matte dark lip stays crisp
    mask = Image.new("L", (bw, bh), 0)
    ImageDraw.Draw(mask).ellipse((cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2.2))

    food_layer = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    food_layer.paste(kelewele, (cx - kelewele.width // 2, cy - kelewele.height // 2))
    result = Image.composite(food_layer, bowl, mask)

    out_path = os.path.join(OUT_DIR, "kelewele.webp")
    result.save(out_path, "WEBP", quality=85, method=6)
    print(f"SAVED kelewele.webp ({os.path.getsize(out_path)//1024} KB)")


def build_sobolo_cutout():
    """Place the real ruby iced hibiscus drink neatly inside a crisp top-down circular glass coaster frame."""
    size = 760
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    cx, cy = size // 2, size // 2

    # Rich dark walnut coaster disc matching the boards
    walnut_src = Image.open(os.path.join(SRC_DIR, "red_red_refined_1798664507752.jpg")).convert("RGB")
    wood_patch = walnut_src.crop((220, 220, 340, 340)).resize((560, 560), Image.Resampling.LANCZOS)
    wood_patch = ImageEnhance.Brightness(wood_patch).enhance(0.95).convert("RGBA")
    coaster_mask = Image.new("L", (size, size), 0)
    r_coaster = 240
    ImageDraw.Draw(coaster_mask).ellipse((cx - r_coaster, cy - r_coaster, cx + r_coaster, cy + r_coaster), fill=255)
    coaster_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    coaster_layer.paste(wood_patch, (cx - 280, cy - 280))
    canvas = Image.composite(coaster_layer, canvas, coaster_mask)

    # Subtle glass rim shadow on coaster
    sh = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((cx - 196, cy - 190, cx + 206, cy + 210), fill=(20, 10, 6, 125))
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    canvas = Image.alpha_composite(canvas, sh)

    # Real ruby hibiscus iced drink surface cropped cleanly from wm_hibiscus_1.jpg
    hib = Image.open(os.path.join(SCRATCH, "wm_hibiscus_1.jpg")).convert("RGB")
    hw, hh = hib.size
    # Crop directly into the luminous iced ruby liquid opening
    liq = hib.crop((int(hw * 0.34), int(hh * 0.45), int(hw * 0.72), int(hh * 0.74)))
    liq = ImageEnhance.Color(liq).enhance(1.16)
    liq = ImageEnhance.Contrast(liq).enhance(1.06)
    r_liq = 186
    liq = liq.resize((r_liq * 2, r_liq * 2), Image.Resampling.LANCZOS).convert("RGBA")

    # Glass bevel ring & bright highlight rim
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse((cx - r_liq - 12, cy - r_liq - 12, cx + r_liq + 12, cy + r_liq + 12), fill=(242, 238, 235, 195))
    rd.ellipse((cx - r_liq - 5, cy - r_liq - 5, cx + r_liq + 5, cy + r_liq + 5), fill=(115, 18, 28, 235))
    canvas = Image.alpha_composite(canvas, ring)

    liq_mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(liq_mask).ellipse((cx - r_liq, cy - r_liq, cx + r_liq, cy + r_liq), fill=255)
    liq_mask = liq_mask.filter(ImageFilter.GaussianBlur(1.2))
    liq_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    liq_layer.paste(liq, (cx - r_liq, cy - r_liq))
    canvas = Image.composite(liq_layer, canvas, liq_mask)

    # Subtle specular curved glass arc highlight upper-left
    gl = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    gd.arc((cx - r_liq + 8, cy - r_liq + 8, cx + r_liq - 8, cy + r_liq - 8), start=198, end=272, fill=(255, 255, 255, 155), width=5)
    gd.arc((cx - r_liq - 10, cy - r_liq - 10, cx + r_liq + 10, cy + r_liq + 10), start=195, end=285, fill=(255, 255, 255, 210), width=4)
    gl = gl.filter(ImageFilter.GaussianBlur(1.2))
    canvas = Image.alpha_composite(canvas, gl)

    out_path = os.path.join(OUT_DIR, "sobolo.webp")
    canvas.save(out_path, "WEBP", quality=86, method=6)
    print(f"SAVED sobolo.webp ({os.path.getsize(out_path)//1024} KB)")


def build_our_story_spread():
    """Create a warm sunlit 4:3 editorial tabletop flat-lay from our bespoke studio Ghanaian dishes."""
    w, h = 960, 720
    bg = Image.new("RGBA", (w, h), (233, 226, 216, 255))

    # Subtle warm sunlit directional gradient (upper-left sun glow -> soft warm corner)
    grad = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for r in range(600, 0, -12):
        alpha = int(28 * (1 - r / 600))
        gd.ellipse((140 - r, 80 - r, 140 + r, 80 + r), fill=(255, 244, 226, alpha))
    bg = Image.alpha_composite(bg, grad)

    def place_dish(fname, cx, cy, target_size, angle=0):
        im = Image.open(os.path.join(OUT_DIR, fname)).convert("RGBA")
        im = im.resize((target_size, target_size), Image.Resampling.LANCZOS)
        if angle != 0:
            im = im.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        # Soft drop shadow
        alpha = im.split()[-1]
        sh = Image.new("RGBA", im.size, (46, 28, 16, 95))
        sh.putalpha(alpha.point(lambda a: int(a * 0.34)))
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        bg.paste(sh, (cx - im.width // 2 + 12, cy - im.height // 2 + 22), sh)
        bg.paste(im, (cx - im.width // 2, cy - im.height // 2), im)

    place_dish("jollof-chicken.webp", 275, 250, 480, angle=-8)
    place_dish("banku-tilapia.webp", 755, 220, 420, angle=14)
    place_dish("fufu-light-soup.webp", 720, 560, 355, angle=-4)
    place_dish("kelewele.webp", 260, 620, 300, angle=18)

    out_path = os.path.join(OUT_DIR, "our-story.webp")
    bg.convert("RGB").save(out_path, "WEBP", quality=85, method=6)
    print(f"SAVED our-story.webp ({os.path.getsize(out_path)//1024} KB)")


def build_gallery_preview():
    items = [
        "jollof-chicken.webp",
        "waakye.webp",
        "banku-tilapia.webp",
        "suya-beef.webp",
        "fufu-light-soup.webp",
        "red-red.webp",
        "kelewele.webp",
        "sobolo.webp",
    ]
    cols, rows = 4, 2
    cell = 260
    sheet = Image.new("RGB", (cols * cell, rows * cell), (243, 240, 236))
    for i, fn in enumerate(items):
        im = Image.open(os.path.join(OUT_DIR, fn)).convert("RGBA")
        im.thumbnail((cell - 22, cell - 22), Image.Resampling.LANCZOS)
        x = (i % cols) * cell + (cell - im.width) // 2
        y = (i // cols) * cell + (cell - im.height) // 2
        sheet.paste(im, (x, y), im)
    sheet.save(os.path.join(SCRATCH, "all_dishes_preview.png"))
    print("GALLERY PREVIEW SAVED")


if __name__ == "__main__":
    build_kelewele_bowl()
    build_sobolo_cutout()
    build_our_story_spread()
    build_gallery_preview()
