"""Frame strips per card from a recording: a frame every 400 ms over the last SECS seconds.
Usage: python3 strips.py VIDEO_DIR OUT_DIR TAG [SECS] [COLS] [CARDS]"""
import glob, json, os, subprocess, sys
from PIL import Image, ImageDraw

vd, out, tag = sys.argv[1], sys.argv[2], sys.argv[3]
secs = float(sys.argv[4]) if len(sys.argv) > 4 else 16
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 8
only = [int(x) for x in sys.argv[6].split(',')] if len(sys.argv) > 6 else None
meta = json.load(open(os.path.join(vd, 'meta.json')))
video = meta['video']
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).decode().strip() or 0)
if dur <= 0:
    # webm from Playwright may have no duration in the header: count frames instead
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', video]).decode().strip()) / 25
fd = os.path.join(vd, 'frames')
os.makedirs(fd, exist_ok=True)
for f in glob.glob(os.path.join(fd, '*.png')):
    os.remove(f)
start = max(0, dur - secs - 0.3)
subprocess.check_call(['ffmpeg', '-v', 'error', '-ss', f'{start:.2f}', '-i', video, '-t', f'{secs:.2f}', '-vf', 'fps=2.5', os.path.join(fd, 'f-%03d.png')])
frames = sorted(glob.glob(os.path.join(fd, 'f-*.png')))
names = ['scenes', 'island', 'search', 'control', 'tray', 'notifications', 'previews', 'screens']
os.makedirs(out, exist_ok=True)
for k, (x, y, w, h) in enumerate(meta['boxes']):
    if only is not None and k not in only:
        continue
    if k == 7 or y < 0 or y + h > Image.open(frames[0]).size[1] or w == 0:
        continue
    n = len(frames)
    rows = (n + cols - 1) // cols
    pad = 6
    sheet = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + pad + 14) + pad), (240, 238, 233))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(frames):
        im = Image.open(f).crop((x, y, x + w, y + h))
        cx, cy = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + pad + 14)
        sheet.paste(im, (cx, cy + 14))
        d.text((cx, cy), f'{i * 0.4:.1f} s', fill=(40, 44, 50))
    p = os.path.join(out, f'{names[k]}-{tag}.jpg')
    sheet.save(p, quality=84)
    print(p, sheet.size, n, 'frames')
