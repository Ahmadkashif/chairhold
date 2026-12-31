"""Draws made-up maker's labels, clean and hard to read, with the right answers beside them.
Run: python3 measure/labels.py <folder>   Needs Pillow and any DejaVu or Liberation fonts."""
import glob, json, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

out = sys.argv[1]
fonts = glob.glob("/usr/share/fonts/**/*.ttf", recursive=True)
pick = lambda *names: next(f for n in names for f in fonts if f.endswith(n))
plain, bold, narrow = pick("LiberationSans-Regular.ttf", "DejaVuSans.ttf"), pick("LiberationSans-Bold.ttf", "DejaVuSans-Bold.ttf"), pick("LiberationSansNarrow-Regular.ttf", "DejaVuSansCondensed.ttf", "DejaVuSans.ttf")
gtin = lambda d: d + str((10 - sum(int(c) * (1 if i % 2 else 3) for i, c in enumerate(d)) % 10) % 10)

def label(path, name, kg, volts, ah, sealed, seed, turn=0.0, blur=0.0, noise=0, dark=1.0, face=plain):
    r = random.Random(seed); im = Image.new("RGB", (1100, 640), "#8f979b"); d = ImageDraw.Draw(im)
    d.rounded_rectangle((60, 50, 1040, 590), 18, fill="#f4f5f2", outline="#333", width=3)
    code = gtin("00614141" + "%05d" % r.randrange(100000)); y = 80
    power = f"Sealed lead acid {volts} V {ah} Ah non-spillable" if sealed else f"Battery Li-ion {volts} V {ah} Ah {volts * ah} Wh"
    for t, s, f in [("SAMPLE MOBILITY", 46, bold), (f"Model: {name}", 38, face), (f"Weight {kg} kg with battery", 34, face), ("Max user weight 120 kg", 30, face), (power, 34, face), (f"(01){code}", 36, face), (f"(21)SAMPLE{seed:04d}", 32, face)]:
        d.text((95, y), t, fill="#16181a", font=ImageFont.truetype(f, s)); y += int(s * 1.75)
    x = 700
    while x < 1000: w = r.choice([3, 4, 6, 9]); d.rectangle((x, 430, x + w, 545), fill="#111"); x += w + r.choice([4, 5, 8])
    im = im.rotate(turn, fillcolor="#8f979b", resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    if noise: im = Image.blend(im, Image.effect_noise(im.size, 90).convert("RGB"), noise / 100)
    im.point(lambda v: int(v * dark)).save(path, quality=82)
    return {"code": code, "kg": kg, "wh": None if sealed else volts * ah, "battery": "sealed" if sealed else "ask", "model": name}

if out == "sample": label("public/sample-label.jpg", "Sample Glide 3", 31.5, 24, 10, False, 7, 1.2, 0.6); sys.exit()
truth, r = {}, random.Random(11)
for i in range(40):
    hard = i >= 20
    truth[f"{i:02d}.jpg"] = {"hard": hard, **label(f"{out}/{i:02d}.jpg", f"Sample Glide {i + 10}", r.randrange(180, 1800) / 10, r.choice([12, 24]), r.choice([5, 6, 10, 12, 20, 35]), i % 3 == 0, i + 1, r.uniform(-6, 6) if hard else r.uniform(-1.5, 1.5), r.uniform(1.4, 2.6) if hard else r.uniform(0, 0.9), r.randrange(12, 26) if hard else 0, r.uniform(0.45, 0.8) if hard else 1, r.choice([plain, narrow]))}
json.dump(truth, open(f"{out}/truth.json", "w"), indent=1)
