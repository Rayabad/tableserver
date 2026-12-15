#!/usr/bin/env python3
"""Check a character pack folder against docs/CHARACTER_SPEC.md.  Usage: python3 scripts/check-character.py public/characters/<name> [...]"""
import json, os, sys
from PIL import Image

W, H = 832, 792
REQUIRED_PATCHES = ["closed", "wink", "ah", "oh", "ee", "laugh", "sad"]
REQUIRED_POSES = ["left", "right", "down", "win"]
REQUIRED_GESTURES = ["speak", "point", "cheer", "reach", "push", "tap"]

def check(folder):
    errs, warns = [], []
    try:
        pack = json.load(open(os.path.join(folder, "pack.json")))
    except Exception as e:
        return [f"pack.json missing or invalid: {e}"], []
    ext = pack.get("ext", "png")
    if (pack.get("image_w"), pack.get("image_h")) != (W, H):
        errs.append(f"pack.json image_w/image_h must be {W}x{H}")
    for key, req in (("patches", REQUIRED_PATCHES), ("poses", REQUIRED_POSES), ("gestures", REQUIRED_GESTURES)):
        missing = [n for n in req if n not in pack.get(key, [])]
        if missing: errs.append(f"pack.json {key} is missing: {', '.join(missing)}")
    px, py = pack.get("pivot", [0, 0])
    if not (0 < px < W and 0 < py < H): errs.append("pivot is outside the picture")
    hf, hz = pack.get("head_full_y", 0), pack.get("head_zero_y", 0)
    if not (0 < hf < hz < H): errs.append("head_full_y must be above (smaller than) head_zero_y, both inside the picture")
    if hf and hz and not (hf <= py <= hz + 1): warns.append("pivot y is normally between head_full_y and head_zero_y")
    names = ["base"] + [f"patch_{n}" for n in pack.get("patches", [])] + [f"pose_{n}" for n in pack.get("poses", [])] + [f"gesture_{n}" for n in pack.get("gestures", [])]
    total = 0
    for n in names:
        p = os.path.join(folder, f"{n}.{ext}")
        if not os.path.exists(p): errs.append(f"missing file {n}.{ext}"); continue
        total += os.path.getsize(p)
        im = Image.open(p)
        if im.size != (W, H): errs.append(f"{n}.{ext} is {im.size[0]}x{im.size[1]}, must be {W}x{H}")
        if im.mode != "RGBA": errs.append(f"{n}.{ext} must have a transparent background (RGBA), found {im.mode}")
        elif n.startswith("patch_"):
            a = im.getchannel("A"); opaque = sum(1 for v in a.tobytes() if v > 8) / (W * H)
            if opaque > 0.15: warns.append(f"{n}.{ext}: {opaque:.0%} of the picture is opaque; a patch should only cover the changed face area")
        elif n == "base":
            bb = im.getchannel("A").getbbox()
            if bb and (bb[0] <= 0 or bb[2] >= W or bb[3] >= H): warns.append("base touches the left, right or bottom edge; leave a margin so the head can turn")
    if total > 1_500_000: warns.append(f"pack is {total/1e6:.1f} MB; aim for under 1.5 MB (webp quality ~85)")
    return errs, warns

bad = False
for f in sys.argv[1:]:
    errs, warns = check(f)
    print(f"== {f}: {'OK' if not errs else 'PROBLEMS'}")
    for e in errs: print("  ERROR:", e)
    for w in warns: print("  note: ", w)
    bad |= bool(errs)
sys.exit(1 if bad else 0)
