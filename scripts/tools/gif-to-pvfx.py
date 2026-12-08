"""
Chuyển các file GIF trong VFX_skills/ thành sprite sheet PNG + atlas cho hệ thống PVFX.

- Tách nền trắng (nếu còn sót) thành trong suốt
- Cắt sát vùng có hình (union bounding box của mọi frame)
- Thu nhỏ frame về tối đa MAX_FRAME_PX (engine tự phóng to 165–305px khi vẽ)
- Ghép thành lưới, xuất VFX_skills/sheets/<ten>.png
- Sinh scripts/linh-thu/custom-pvfx-atlas.js (key: custom/<ten>)

Chạy:  python scripts/tools/gif-to-pvfx.py
Quy ước: hiệu ứng trong GIF phải hướng sang PHẢI (engine tự lật khi phe địch tung chiêu).
"""
import json
import os
from PIL import Image, ImageSequence

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC_DIR = os.path.join(ROOT, "VFX_skills")
OUT_DIR = os.path.join(SRC_DIR, "sheets")
ATLAS_JS = os.path.join(ROOT, "scripts", "linh-thu", "custom-pvfx-atlas.js")
MAX_FRAME_PX = 160
MAX_COLS = 8
WHITE_CUTOFF = 238


def load_frames(path):
    im = Image.open(path)
    frames, durations = [], []
    for f in ImageSequence.Iterator(im):
        rgba = f.convert("RGBA")
        px = rgba.load()
        w, h = rgba.size
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a and r >= WHITE_CUTOFF and g >= WHITE_CUTOFF and b >= WHITE_CUTOFF:
                    px[x, y] = (255, 255, 255, 0)
        frames.append(rgba)
        durations.append(max(30, int(f.info.get("duration", 60) or 60)))
    return frames, durations


def build(name, path):
    frames, durations = load_frames(path)
    boxes = [f.getchannel("A").getbbox() for f in frames]
    boxes = [b for b in boxes if b]
    if not boxes:
        print(f"[bo qua] {name}: khong co pixel nao")
        return None
    left = min(b[0] for b in boxes)
    top = min(b[1] for b in boxes)
    right = max(b[2] for b in boxes)
    bottom = max(b[3] for b in boxes)
    cw, ch = right - left, bottom - top
    scale = min(1.0, MAX_FRAME_PX / max(cw, ch))
    fw, fh = max(1, round(cw * scale)), max(1, round(ch * scale))

    cols = min(MAX_COLS, len(frames))
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * fw, rows * fh), (0, 0, 0, 0))
    atlas_frames = []
    for i, f in enumerate(frames):
        cell = f.crop((left, top, right, bottom)).resize((fw, fh), Image.LANCZOS)
        x, y = (i % cols) * fw, (i // cols) * fh
        sheet.paste(cell, (x, y))
        atlas_frames.append({"x": x, "y": y, "w": fw, "h": fh, "ms": durations[i]})

    # Điểm neo = tâm vụ nổ: frame có nhiều pixel nhất trong 1/3 cuối chiêu.
    # Engine đặt điểm này trùng vị trí mục tiêu -> đạn bay tới và nổ đúng vào đối thủ.
    tail = range(len(frames) * 2 // 3, len(frames))
    def solid_px(i):
        return [(x, y) for (x, y) in ((k % frames[i].width, k // frames[i].width)
                for k, a in enumerate(frames[i].getchannel("A").get_flattened_data()) if a > 170)]
    best = max(tail, key=lambda i: len(solid_px(i)))
    pts = solid_px(best)
    if pts:
        cx_raw = sum(p[0] for p in pts) / len(pts)
        cy_raw = sum(p[1] for p in pts) / len(pts)
    else:
        cx_raw, cy_raw = (left + right) / 2, (top + bottom) / 2
    impact_x = (cx_raw - left) * scale
    impact_y = (cy_raw - top) * scale

    os.makedirs(OUT_DIR, exist_ok=True)
    sheet.save(os.path.join(OUT_DIR, f"{name}.png"), optimize=True)
    print(f"[ok] {name}: {len(frames)} frames, frame {fw}x{fh}, neo ({round(impact_x)},{round(impact_y)})")
    return {
        "src": f"/VFX_skills/sheets/{name}.png",
        "sw": fw, "sh": fh,
        "px": round(impact_x), "py": round(impact_y),
        "frames": atlas_frames,
    }


def main():
    atlas = {}
    for fn in sorted(os.listdir(SRC_DIR)):
        if not fn.lower().endswith(".gif"):
            continue
        name = os.path.splitext(fn)[0].strip().replace(" ", "_")
        entry = build(name, os.path.join(SRC_DIR, fn))
        if entry:
            atlas[f"custom/{name}"] = entry
    with open(ATLAS_JS, "w", encoding="utf-8") as fp:
        fp.write("// TỰ SINH bởi scripts/tools/gif-to-pvfx.py — không sửa tay.\n")
        fp.write("export const CUSTOM_PVFX_ATLAS = ")
        fp.write(json.dumps(atlas, ensure_ascii=False))
        fp.write(";\n")
    print(f"[atlas] {len(atlas)} hieu ung -> {ATLAS_JS}")


if __name__ == "__main__":
    main()
