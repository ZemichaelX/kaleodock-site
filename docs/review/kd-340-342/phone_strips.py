# KD-341: Night's and Chill's phone crops (hero-390, 780 x 2000) cut from the round 23 hero 1920 renders
# beside the sculpture, at full height: the moon and the stone are out of frame, their light stays.
# Run: python3 -I phone_strips.py  (then encode.mjs night-390.png night hero-390 390,780, and the same for chill)
import os
from PIL import Image
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
D = os.path.join(REPO, "design/wallpapers-round-23/hero 1920/")
for name, x0 in [("Night - 01 - Amber crescent", 0.200), ("Chill - 01 - Apricot glass", 0.375)]:
    im = Image.open(D + name + " - hero 1920.jpg").convert("RGB")
    W, H = im.size; w = round(H * 0.39); L = round(x0 * W)
    im.crop((L, 0, L + w, H)).resize((780, 2000), Image.LANCZOS).save(name.split(" ")[0].lower() + "-390.png")
