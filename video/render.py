"""Render the silent Scam Shield demo footage for the entrant to narrate.

Inputs: video/frames/* (real screenshots of the live sites, taken in Chrome).
Output: video/build/scam_shield_footage.mp4 (1920x1080, 30 fps, H.264, no audio)
        video/build/cues.txt (scene start times, for recording the voice-over)

Each scene pans or zooms slowly between two crop boxes of one screenshot, with a
short cross-fade between scenes. A small chip in the corner names the step.
    python video/render.py
"""
import os
import subprocess

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FR = os.path.join(HERE, "frames")
B = os.path.join(HERE, "build")
W, H, FPS = 1920, 1080, 30
FADE = 0.5
BAR = 84                     # white header strip that holds the step chip
FD = "C:/Windows/Fonts/"
CHIP_FONT = ImageFont.truetype(FD + "segoeuib.ttf", 30)
BLUE = (29, 78, 216)
GREEN = (15, 118, 110)

# (file, seconds, chip text, chip colour, start crop, end crop). Crops are
# (left, top, right, bottom) in the screenshot's own pixels, kept near 16:9.
SCENES = [
    ("01-home.jpg", 12, "Scam Check", BLUE, (0, 0, 1464, 812), (230, 40, 1230, 600)),
    ("02-report.jpg", 12, "Check a message", BLUE, (230, 40, 1230, 600), (560, 180, 1300, 600)),
    ("03-advice.jpg", 8, "What to do, where to report", BLUE, (560, 40, 1300, 456), (560, 240, 1300, 656)),
    ("04-chat-flags.jpg", 12, "The site's AI agent", BLUE, (300, 40, 1140, 512), (320, 40, 940, 390)),
    ("05-chat-advice.jpg", 11, "Answers from the checker", BLUE, (300, 40, 1140, 512), (320, 140, 940, 490)),
    ("06-consent.jpg", 11, "Consent before contact", BLUE, (300, 40, 1140, 512), (330, 300, 830, 581)),
    ("07-partner-answer.jpg", 14, "Scam Recovery answers", GREEN, (300, 40, 1140, 512), (320, 50, 1130, 506)),
    ("08-recovery-plan.png", 12, "Scam Recovery", GREEN, (0, 0, 2304, 1296), (1150, 60, 2304, 709)),
    ("09-recovery-complaint.png", 10, "Complaint draft", GREEN, (0, 0, 2304, 1296), (1150, 0, 2304, 649)),
    ("10-manifest.jpg", 6, "Open agent network (JSON)", BLUE, (0, 0, 1000, 562), (0, 0, 880, 495)),
    ("11-github.jpg", 7, "Open source", BLUE, (240, 70, 1220, 621), (240, 70, 1220, 621)),
]


def ease(t):
    """Smooth 0..1 easing."""
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def fit_box(box, ratio=W / (H - BAR)):
    """Widen or heighten a crop box around its centre to the video's aspect ratio."""
    l, t, r, b = box
    w, h = r - l, b - t
    cx, cy = (l + r) / 2, (t + b) / 2
    if w / h > ratio:
        h = w / ratio
    else:
        w = h * ratio
    return (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)


def frame_at(img, a, b, t):
    """The scene's frame at progress t: the crop between box a and box b."""
    k = ease(t)
    box = tuple(a[i] + (b[i] - a[i]) * k for i in range(4))
    l, t_, r, bt = fit_box(box)
    # Pad with white where the box leaves the screenshot.
    canvas = Image.new("RGB", (int(r - l), int(bt - t_)), (255, 255, 255))
    src = img.crop((max(0, int(l)), max(0, int(t_)), min(img.width, int(r)), min(img.height, int(bt))))
    canvas.paste(src, (max(0, -int(l)), max(0, -int(t_))))
    frame = Image.new("RGB", (W, H), (255, 255, 255))
    frame.paste(canvas.resize((W, H - BAR), Image.LANCZOS), (0, BAR))
    ImageDraw.Draw(frame).line((0, BAR - 1, W, BAR - 1), fill=(226, 232, 240), width=2)
    return frame


def chip(frame, text, colour):
    """Draw the step label in the top-left corner."""
    d = ImageDraw.Draw(frame)
    pad = 18
    tw = d.textlength(text, font=CHIP_FONT)
    d.rounded_rectangle((32, 14, 32 + tw + 2 * pad, 14 + 54), 27, fill=colour)
    d.text((32 + pad, 14 + 9), text, font=CHIP_FONT, fill=(255, 255, 255))
    d.text((W - 32, 42), "Scam Shield", font=CHIP_FONT, fill=(71, 85, 105), anchor="rm")
    return frame


def main():
    os.makedirs(B, exist_ok=True)
    out = os.path.join(B, "scam_shield_footage.mp4")
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
        stdin=subprocess.PIPE)
    cues, clock = [], 0.0
    prev_last = None
    for name, secs, label, colour, a, b in SCENES:
        img = Image.open(os.path.join(FR, name)).convert("RGB")
        n = int(secs * FPS)
        cues.append((clock, label, name))
        for i in range(n):
            f = chip(frame_at(img, a, b, i / max(1, n - 1)), label, colour)
            if prev_last is not None and i < FADE * FPS:
                f = Image.blend(prev_last, f, i / (FADE * FPS))
            ff.stdin.write(f.tobytes())
            last = f
        prev_last = last
        clock += secs
    ff.stdin.close()
    ff.wait()
    with open(os.path.join(B, "cues.txt"), "w", encoding="utf-8") as fh:
        for start, label, name in cues:
            fh.write(f"{int(start // 60)}:{int(start % 60):02d}  {label}  ({name})\n")
        fh.write(f"{int(clock // 60)}:{int(clock % 60):02d}  end\n")
    print(out, f"{clock:.0f} s")


if __name__ == "__main__":
    main()
