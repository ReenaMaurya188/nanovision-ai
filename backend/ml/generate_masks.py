import json
import numpy as np
import cv2
from pathlib import Path
import os

# ── CONFIG ── adjust these paths to match your folder
JSON_DIR  = "D:/Projects/nanovision-ai/DeCost-Holm_Data-in-Brief/json"
IMAGE_DIR = "D:/Projects/nanovision-ai/DeCost-Holm_Data-in-Brief/images"
OUT_DIR   = "D:/Projects/nanovision-ai/backend/dataset"

IMG_SIZE  = 512   # DeCost-Holm images are 512x512

def json_to_mask_and_yolo(json_path, image_dir, out_dir):
    with open(json_path) as f:
        data = json.load(f)

    stem = Path(json_path).stem  # e.g. "particles6"

    # ── Find matching image ──
    img_path = None
    for ext in [".png", ".jpg", ".tif", ".bmp"]:
        candidate = Path(image_dir) / (stem + ext)
        if candidate.exists():
            img_path = candidate
            break

    if img_path is None:
        print(f"  No image found for {stem}, skipping")
        return

    img = cv2.imread(str(img_path))
    H, W = img.shape[:2]

    # ── Get particles list ──
    # Handle both formats: {"particles": [...]} or just [...]
    particles = data.get("particles", data) if isinstance(data, dict) else data

    # ── Build YOLO segmentation label ──
    yolo_lines = []
    mask_viz   = np.zeros((H, W), dtype=np.uint8)

    for p in particles:
        # Read coordinates — handle different possible field names
        x    = p.get("x", p.get("cx", p.get("center_x", 0)))
        y    = p.get("y", p.get("cy", p.get("center_y", 0)))
        size = p.get("size", p.get("radius", p.get("r", 10)))

        # size might be diameter — check if particles look too big
        radius = size / 2 if size > 30 else size

        # Skip particles outside image bounds
        if x < 0 or x > W or y < 0 or y > H:
            continue

        # Generate circular polygon (32 points around circumference)
        angles  = np.linspace(0, 2 * np.pi, 32, endpoint=False)
        pts_x   = np.clip(x + radius * np.cos(angles), 0, W - 1)
        pts_y   = np.clip(y + radius * np.sin(angles), 0, H - 1)

        # Draw on visualization mask
        cv2.circle(mask_viz, (int(x), int(y)), int(radius), 255, -1)

        # YOLO format: normalize all polygon points to 0-1
        norm_pts = []
        for px, py in zip(pts_x, pts_y):
            norm_pts.append(round(px / W, 6))
            norm_pts.append(round(py / H, 6))

        yolo_lines.append("0 " + " ".join(map(str, norm_pts)))

    if not yolo_lines:
        print(f"  No valid particles in {stem}, skipping")
        return

    # ── Save outputs ──
    # Decide train/val split (80/20)
    num = int("".join(filter(str.isdigit, stem)))
    split = "val" if num % 5 == 0 else "train"

    # Save image
    img_out = Path(out_dir) / "images" / split / (stem + ".png")
    img_out.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(img_out), img)

    # Save YOLO label
    lbl_out = Path(out_dir) / "labels" / split / (stem + ".txt")
    lbl_out.parent.mkdir(parents=True, exist_ok=True)
    with open(lbl_out, "w") as f:
        f.write("\n".join(yolo_lines))

    # Save mask visualization (for your reference)
    msk_out = Path(out_dir) / "masks_viz" / (stem + "_mask.png")
    msk_out.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(msk_out), mask_viz)

    print(f"  ✓ {stem} [{split}] — {len(yolo_lines)} particles")

def run():
    json_files = sorted(Path(JSON_DIR).glob("particles*.json"))
    print(f"Found {len(json_files)} JSON files\n")

    for jf in json_files:
        json_to_mask_and_yolo(jf, IMAGE_DIR, OUT_DIR)

    # ── Write data.yaml ──
    yaml_content = f"""path: {OUT_DIR}
train: images/train
val:   images/val

nc: 1
names: ['particle']
"""
    with open(Path(OUT_DIR) / "data.yaml", "w") as f:
        f.write(yaml_content)

    print("\n✅ Done! data.yaml written.")
    print(f"   Dataset ready at: {OUT_DIR}")

if __name__ == "__main__":
    run()