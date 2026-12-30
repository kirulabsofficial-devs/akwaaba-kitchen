import os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

SRC_DIR = r"C:\Users\Administrator\.gemini\antigravity\brain\90a3a8f1-704d-4dee-8ac2-06c4fe18c28f"
SCRATCH = os.path.join(SRC_DIR, "scratch")
OUT_DIR = r"f:\DEVS\kirulabs\Restaurant\public\images"


def build_sobolo_cutout():
    """Pure dark walnut wood coaster + crisp ruby iced hibiscus glass, 100% alpha transparent outside."""
    size = 760
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    cx, cy = size // 2, size // 2

    # Sample PURE dark walnut wood interior (zero white border!) from suya_beef_v2 board left rim
    walnut_src = Image.open(os.path.join(SRC_DIR, "suya_beef_v2_1798664522492.jpg")).convert("RGB")
    # Crop pure wood rectangle strictly inside the bottom-left/top of the board (y: 230..310, x: 430..610)
    wood_patch = walnut_src.crop((410, 210, 610, 300)).resize((560, 560), Image.Resampling.LANCZOS)
    wood_patch = ImageEnhance.Brightness(wood_patch).enhance(0.92).convert("RGBA")

    # Add a tiny rounded coaster handle at 7 o'clock to echo the serving boards subtly!
    coaster_mask = Image.new("L", (size, size), 0)
    cd = ImageDraw.Draw(coaster_mask)
    r_coaster = 242
    cd.ellipse((cx - r_coaster, cy - r_coaster, cx + r_coaster, cy + r_coaster), fill=255)
    coaster_mask = coaster_mask.filter(ImageFilter.GaussianBlur(1.2))

    # Subtle inner walnut rim shading for 3D wood thickness
    wood_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    wood_layer.paste(wood_patch, (cx - 280, cy - 280))
    bevel = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bevel)
    bd.ellipse((cx - r_coaster, cy - r_coaster, cx + r_coaster, cy + r_coaster), outline=(36, 20, 12, 160), width=10)
    wood_layer = Image.alpha_composite(wood_layer, bevel)
    canvas = Image.composite(wood_layer, canvas, coaster_mask)

    # Natural glass shadow resting on the dark walnut coaster
    sh = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((cx - 196, cy - 188, cx + 214, cy + 218), fill=(18, 8, 4, 155))
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    # Clip shadow strictly inside coaster
    canvas = Image.alpha_composite(canvas, Image.composite(sh, Image.new("RGBA", (size, size), (0, 0, 0, 0)), coaster_mask))

    # Real ruby hibiscus iced drink surface cropped cleanly from wm_hibiscus_1.jpg
    hib = Image.open(os.path.join(SCRATCH, "wm_hibiscus_1.jpg")).convert("RGB")
    hw, hh = hib.size
    liq = hib.crop((int(hw * 0.34), int(hh * 0.45), int(hw * 0.72), int(hh * 0.74)))
    liq = ImageEnhance.Color(liq).enhance(1.18)
    liq = ImageEnhance.Contrast(liq).enhance(1.08)
    r_liq = 186
    liq = liq.resize((r_liq * 2, r_liq * 2), Image.Resampling.LANCZOS).convert("RGBA")

    # Crisp glass rim ring
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    rd.ellipse((cx - r_liq - 11, cy - r_liq - 11, cx + r_liq + 11, cy + r_liq + 11), fill=(238, 232, 226, 200))
    rd.ellipse((cx - r_liq - 4, cy - r_liq - 4, cx + r_liq + 4, cy + r_liq + 4), fill=(95, 14, 24, 240))
    canvas = Image.alpha_composite(canvas, ring)

    liq_mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(liq_mask).ellipse((cx - r_liq, cy - r_liq, cx + r_liq, cy + r_liq), fill=255)
    liq_mask = liq_mask.filter(ImageFilter.GaussianBlur(1.2))
    liq_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    liq_layer.paste(liq, (cx - r_liq, cy - r_liq))
    canvas = Image.composite(liq_layer, canvas, liq_mask)

    # Specular glass arc highlights (upper-left daylight matching other dishes)
    gl = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    gd.arc((cx - r_liq + 8, cy - r_liq + 8, cx + r_liq - 8, cy + r_liq - 8), start=198, end=272, fill=(255, 255, 255, 145), width=4)
    gd.arc((cx - r_liq - 9, cy - r_liq - 9, cx + r_liq + 9, cy + r_liq + 9), start=195, end=288, fill=(255, 255, 255, 215), width=4)
    gl = gl.filter(ImageFilter.GaussianBlur(1.0))
    canvas = Image.alpha_composite(canvas, gl)

    out_path = os.path.join(OUT_DIR, "sobolo.webp")
    canvas.save(out_path, "WEBP", quality=88, method=6)
    print(f"REBUILT sobolo.webp ({os.path.getsize(out_path)//1024} KB)")


def build_our_story_spread():
    """Clean sunlit 4:3 editorial spread with real soft dark-brown drop shadows (zero white halos)."""
    w, h = 960, 720
    # Warm sunlit sand-linen surface
    bg = Image.new("RGBA", (w, h), (235, 228, 218, 255))

    # Very soft directional window light upper-left
    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    for r in range(620, 0, -14):
        a = int(32 * (1 - r / 620))
        ld.ellipse((120 - r, 40 - r, 120 + r, 40 + r), fill=(255, 248, 236, a))
    bg = Image.alpha_composite(bg, light)

    def place_dish(fname, cx, cy, target_size, angle=0):
        im = Image.open(os.path.join(OUT_DIR, fname)).convert("RGBA")
        im = im.resize((target_size, target_size), Image.Resampling.LANCZOS)
        if angle != 0:
            im = im.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)

        # Build proper RGBA shadow layer (always opaque RGB=dark warm brown, alpha from blurred silhouette)
        pad = 36
        sw, sh = im.width + pad * 2, im.height + pad * 2
        sil = Image.new("L", (sw, sh), 0)
        sil.paste(im.split()[-1], (pad, pad))
        sil_blur = sil.filter(ImageFilter.GaussianBlur(16)).point(lambda a: int(a * 0.28))

        shadow_layer = Image.new("RGBA", (sw, sh), (44, 26, 14, 255))
        shadow_layer.putalpha(sil_blur)

        full_sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        full_sh.alpha_composite(shadow_layer, (cx - sw // 2 + 12, cy - sh // 2 + 20))
        bg_local = Image.alpha_composite(bg, full_sh)

        full_im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        full_im.alpha_composite(im, (cx - im.width // 2, cy - im.height // 2))
        return Image.alpha_composite(bg_local, full_im)

    bg = place_dish("jollof-chicken.webp", 268, 242, 470, angle=-8)
    bg = place_dish("banku-tilapia.webp", 756, 224, 415, angle=13)
    bg = place_dish("fufu-light-soup.webp", 726, 560, 352, angle=-4)
    bg = place_dish("kelewele.webp", 272, 608, 295, angle=16)

    out_path = os.path.join(OUT_DIR, "our-story.webp")
    bg.convert("RGB").save(out_path, "WEBP", quality=86, method=6)
    print(f"REBUILT our-story.webp ({os.path.getsize(out_path)//1024} KB)")


def verify_sobolo_preview():
    canvas = Image.new("RGB", (340, 340), (243, 240, 236))
    im = Image.open(os.path.join(OUT_DIR, "sobolo.webp")).convert("RGBA")
    im.thumbnail((290, 290), Image.Resampling.LANCZOS)
    canvas.paste(im, ((340 - im.width) // 2, (340 - im.height) // 2), im)
    canvas.save(os.path.join(SCRATCH, "sobolo_fixed_preview.png"))


if __name__ == "__main__":
    build_sobolo_cutout()
    build_our_story_spread()
    verify_sobolo_preview()
