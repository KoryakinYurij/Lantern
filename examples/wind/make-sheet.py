"""Build the compact three-film evidence sheet from verify.cjs PNGs."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

gallery, output = map(Path, sys.argv[1:3])
shots = [("opening", "0.00  Rest"), ("wind", "2.85  Wind"), ("before-off", "5.32  Before"),
         ("after-off", "5.60  After"), ("edge-contact", "6.65  Rim"), ("final", "7.90  Final")]
films = [("original", "Frozen C"), ("base", "0.2 / 100%"), ("edit", "0.2 / 125%")]

canvas = Image.new("RGB", (1000, 1294), "#101618")
draw = ImageDraw.Draw(canvas)

def font(size):
    try:
        return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)

def label(point, s, size=14, color="#e5d8ba"):
    draw.text(point, s, font=font(size), fill=color)

def pic(id, shot, at, size, crop=None):
    image = Image.open(gallery / f"{id}-{shot}.png").convert("RGB")
    if crop:
        image = image.crop(crop)
    canvas.paste(image.resize(size, Image.Resampling.LANCZOS), at)

label((22, 16), "Wind on the table  /  Lantern 0.2", 28)
label((22, 54), "Same shot, viewport and time. Pale hull and brass switch carry the change.", 15)
for col, (_, name) in enumerate(shots):
    label((111+145*col, 82), name, 13)
for row, (id, name) in enumerate(films):
    y = 110+244*row
    label((22, y+1), name, 14)
    for col, (shot, _) in enumerate(shots):
        pic(id, shot, (111+145*col,y), (132,234))
label((22, 852), "Matched terminal crops  /  7.90 s", 18)
for col, (id, name) in enumerate(films):
    x=22+319*col
    pic(id, "final", (x, 887), (304,202), (218,631,624,901))
    label((x,1099), name, 13)
label((22, 1135), "Power off at 5.38 s  /  dial and blade coast now agree", 18)
for i,(id,name) in enumerate(films[:2]):
    x = 22 + 454*i
    label((x,1178), name, 13)
    for j,(shot,t) in enumerate([("before-off", "5.32 s"), ("after-off", "5.60 s")]):
        x2=x+109+108*j
        pic(id, shot, (x2,1167), (84,84), (230,967,290,1027))
        label((x2,1259), t, 12)
canvas.save(output, quality=87, optimize=True, progressive=True)
