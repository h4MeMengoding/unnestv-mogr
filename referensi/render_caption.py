"""Render overlay caption transparan (desain C) ke ProRes 4444.
Jalankan: uv run --with pillow python render_caption.py
"""
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, DUR = 1920, 1080, 50, 157.42
OUT = Path(__file__).with_name("CAPTION SEMINAR FIPP.mov")
FONT = str(Path.home() / "Library/Fonts/Montserrat-%s.ttf")
YEL, WHITE = (250, 180, 0, 255), (255, 255, 255, 255)
X_BAR, X_TEXT, BOTTOM = 110, 145, 998
IN, OUT_T = 0.7, 0.5  # durasi animasi masuk dan keluar (detik)

# (mulai, selesai, label, baris teks). Caption yang menempel berbagi latar dan garis.
CAPS = [
    (17.4, 27.9, "UNNES UPDATE", ["UNNES Perkuat Peran Pendidikan", "di Era Teknologi"]),
    (31.0, 36.8, "SEMINAR HARI GURU", ["Seminar Hari Guru: Mengasah Kecerdasan", "dan Mengukuhkan Kemuliaan Guru"]),
    (36.8, 45.7, "WAKTU & TEMPAT", ["Digelar FIPP UNNES, 24 November 2026,", "di Auditorium Prof. Wuryanto"]),
    (48.7, 55.8, "NARASUMBER", ["Hadirkan Rektor UNNES, Dekan FIPP,", "Ketum LAMDIK, dan Kreator Edukasi"]),
    (55.8, 61.3, "TOPIK BAHASAN", ["Bahas Tantangan Guru di Era Teknologi", "dan Media Sosial"]),
    (99.1, 109.1, "GURU & TEKNOLOGI", ["Guru Diajak Rangkul Teknologi untuk", "Sisipkan Materi dan Nilai Kebaikan"]),
    (138.9, 147.9, "HARAPAN", ["Wujudkan Guru Cerdas, Berbudi Pekerti,", "dan Teladan bagi Generasi Bangsa"]),
]


def clamp(v):
    return 0.0 if v < 0 else 1.0 if v > 1 else v


def ease_out(p):
    return 1 - (1 - p) ** 4


def ease_io(p):
    return 4 * p ** 3 if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2


def text_layer(text, weight, size, y, color):
    """Satu baris teks pada layer sempit selebar frame; kembalikan (layer, y)."""
    font = ImageFont.truetype(FONT % weight, size)
    assert X_TEXT + font.getlength(text) < W - X_BAR, f"teks kepanjangan: {text}"
    layer = Image.new("RGBA", (W, int(size * 1.5)), color[:3] + (0,))
    ImageDraw.Draw(layer).text((X_TEXT, 0), text, font=font, fill=color)
    return layer, y


def fade(img, a):
    if a >= 1:
        return img.copy()  # hasilnya digambari lagi, jangan kembalikan aslinya
    out = img.copy()
    out.putalpha(img.getchannel("A").point(lambda v: round(v * a)))
    return out


def gradient():
    g = Image.new("RGBA", (1, H), (0, 10, 30, 0))
    for y in range(700, H):
        g.putpixel((0, y), (0, 10, 30, int(220 * (y - 700) / (H - 1 - 700))))
    return g.resize((W, H))


GRAD = gradient()
LAYERS = []
for _, _, label, lines in CAPS:
    parts = [text_layer(label, "Bold", 26, 857, YEL)]
    parts += [text_layer(t, "SemiBold", 44, 894 + 55 * i, WHITE) for i, t in enumerate(lines)]
    LAYERS.append(parts)

# Grup = rangkaian caption tanpa jeda
GROUPS = []
for s, e, *_ in CAPS:
    assert s < e and (not GROUPS or s >= GROUPS[-1][1]), "waktu caption bertumpuk"
    if GROUPS and s == GROUPS[-1][1]:
        GROUPS[-1][1] = e
    else:
        GROUPS.append([s, e])


def frame(t):
    """Gambar satu frame; None kalau kosong."""
    group = next((g for g in GROUPS if g[0] <= t < g[1]), None)
    if not group:
        return None
    gs, ge = group
    leave = clamp((ge - t) / OUT_T)  # 1 -> 0 saat grup keluar
    img = fade(GRAD, ease_io(clamp((t - gs) / IN)) * ease_io(leave))

    # garis kuning tumbuh dari bawah, menyusut ke bawah saat keluar
    h = 141 * ease_out(clamp((t - gs) / 0.55)) * ease_io(leave)
    if h > 0.05:
        top = BOTTOM - h
        bar = Image.new("RGBA", (10, BOTTOM - int(top)), YEL)
        bar.paste(YEL[:3] + (round(255 * (1 - (top - int(top)))),), (0, 0, 10, 1))
        img.alpha_composite(bar, (X_BAR, int(top)))

    for (s, e, *_), parts in zip(CAPS, LAYERS):
        if not s <= t < e:
            continue
        for i, (layer, y) in enumerate(parts):
            p_in = ease_out(clamp((t - s - 0.12 - 0.09 * i) / 0.6))
            p_out = ease_io(clamp((e - t - 0.03 * (len(parts) - 1 - i)) / 0.4))
            a = p_in * p_out
            if a <= 0:
                continue
            dx = -60 * (1 - p_in) - 30 * (1 - p_out)
            # geser sub-pixel supaya tidak patah-patah di ujung easing
            moved = layer.transform(layer.size, Image.AFFINE, (1, 0, -dx, 0, 1, 0), Image.BICUBIC)
            # teks muncul dari balik garis kuning
            moved.paste((0, 0, 0, 0), (0, 0, X_BAR + 10, moved.height))
            img.alpha_composite(fade(moved, a), (0, y))
    return img


def main():
    first = frame(20).tobytes()
    frame(40)
    assert frame(20).tobytes() == first, "frame saling mengotori"
    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuva444p10le",
        "-c:v", "prores_ks", "-profile:v", "4444", "-alpha_bits", "16", "-vendor", "apl0",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        str(OUT),
    ]
    blank = bytes(W * H * 4)
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for n in range(round(DUR * FPS)):
        img = frame(n / FPS)
        ff.stdin.write(img.tobytes() if img else blank)
    ff.stdin.close()
    assert ff.wait() == 0, "ffmpeg gagal"
    print("selesai:", OUT)


if __name__ == "__main__":
    main()
