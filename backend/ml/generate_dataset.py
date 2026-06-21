import json
import numpy as np
import cv2
from pathlib import Path
import random
import shutil

# ── CONFIG ───────────────────────────────────────────────────────────────────
BASE_DIR  = r"D:\Projects\nanovision-ai\data\DeCost-Holm_Data-in-Brief\DeCost-Holm_Data-in-Brief"
OUT_DIR   = r"D:\Projects\nanovision-ai\backend\dataset"
VAL_SPLIT = 0.2
SEED      = 42

DISTRIBUTIONS = [
    "a-lognormal-loc0.1-shape0.5",
    "b-lognormal-loc0.1-shape0.6",
    "c-normal-loc0.1-shape0.025",
    "d-lognormal-loc0.1-shape0.25",
    "e-lognormal-loc0.12-shape0.5",
    "f-lognormal-loc0.12-shape0.6",
    "g-weibull_fit-loc0.12-shape0.5",
    "h-weibull_fit-loc0.12-shape0.6",
]
# ─────────────────────────────────────────────────────────────────────────────

random.seed(SEED)


def json_to_yolo(json_path, img_w, img_h):
    try:
        with open(json_path, encoding="utf-8") as f:
            raw = f.read().strip()
        
        # Try normal format first: {"particles": [...], ...}
        try:
            data = json.loads(raw)
            if isinstance(data, dict):
                particles = data.get("particles", [])
            elif isinstance(data, list):
                particles = data
            else:
                particles = []
        except json.JSONDecodeError:
            # Fallback: file might be NDJSON or multiple objects
            # Try wrapping as array
            try:
                fixed = "[" + raw + "]"
                particles = json.loads(fixed)
            except json.JSONDecodeError as e:
                print(f"  ✗ BROKEN JSON: {json_path.name} — {e}")
                return []

    except Exception as e:
        print(f"  ✗ ERROR reading: {json_path.name} — {e}")
        return []

    yolo_lines = []
    for p in particles:
        try:
            x_norm    = p["x"]
            y_norm    = p["y"]
            size_norm = p["size"]

            if size_norm > 0.8 or size_norm < 0.005:
                continue
            if not (0 <= x_norm <= 1 and 0 <= y_norm <= 1):
                continue

            cx = x_norm * img_w
            cy = y_norm * img_h
            r  = size_norm * min(img_w, img_h)

            angles   = np.linspace(0, 2 * np.pi, 24, endpoint=False)
            norm_pts = []
            for angle in angles:
                px = np.clip(cx + r * np.cos(angle), 0, img_w - 1) / img_w
                py = np.clip(cy + r * np.sin(angle), 0, img_h - 1) / img_h
                norm_pts.extend([f"{px:.6f}", f"{py:.6f}"])

            yolo_lines.append("0 " + " ".join(norm_pts))

        except (KeyError, TypeError):
            continue

    return yolo_lines


def run():
    base     = Path(BASE_DIR)
    out_path = Path(OUT_DIR)

    # ── Clean and recreate output folders ────────────────────────────────────
    if out_path.exists():
        print(f"Cleaning old dataset at {out_path}...")
        shutil.rmtree(out_path)

    for split in ["train", "val"]:
        (out_path / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_path / "labels" / split).mkdir(parents=True, exist_ok=True)
    (out_path / "verify").mkdir(parents=True, exist_ok=True)
    print("Output folders created.\n")

    # ── Collect all valid (json, image) pairs ─────────────────────────────────
    all_pairs = []

    for dist in DISTRIBUTIONS:
        dist_path = base / dist
        json_dir  = dist_path / "particles"
        img_dir   = dist_path / "renders"

        if not json_dir.exists():
            print(f"  ⚠ Missing particles/ folder in: {dist}")
            continue
        if not img_dir.exists():
            print(f"  ⚠ Missing renders/ folder in: {dist}")
            continue

        # Filter out Mac metadata files (._filename)
        json_files = [
            f for f in sorted(json_dir.glob("*.json"))
            if not f.name.startswith("._")
        ]

        matched = 0
        for jf in json_files:
            img_path = img_dir / (jf.stem + ".png")
            if img_path.exists():
                all_pairs.append((jf, img_path, dist[0]))
                matched += 1
            else:
                print(f"    ⚠ No render for {jf.stem} in {dist}")

        print(f"  ✓ {dist}: {matched} pairs found")

    print(f"\nTotal valid pairs: {len(all_pairs)}")

    if not all_pairs:
        print("\nERROR: No pairs found. Check BASE_DIR path and folder names.")
        print("Folders found in BASE_DIR:")
        for f in base.iterdir():
            if f.is_dir():
                print(f"  {f.name}")
        return

    # Shuffle and split train/val
    random.shuffle(all_pairs)
    n_val   = max(1, int(len(all_pairs) * VAL_SPLIT))
    # Use modulo instead of index set — guarantees even distribution
    val_indices = set(range(0, len(all_pairs), max(1, len(all_pairs) // n_val)))

    stats = {
        "train":     0,
        "val":       0,
        "skipped":   0,
        "particles": 0,
        "broken_json": 0,
    }
    verify_count = 0

    print(f"\nProcessing {len(all_pairs)} pairs...\n")

    # ── Main processing loop ──────────────────────────────────────────────────
    for i, (jf, img_path, prefix) in enumerate(all_pairs):
        try:
            # Read image
            img = cv2.imread(str(img_path))
            if img is None:
                print(f"  ✗ Cannot read image: {img_path.name}")
                stats["skipped"] += 1
                continue

            h, w = img.shape[:2]

            # Convert JSON → YOLO labels
            labels = json_to_yolo(jf, w, h)

            if not labels:
                # json_to_yolo already printed the reason
                stats["broken_json"] += 1
                stats["skipped"]     += 1
                continue

            # Decide split
            split    = "val" if i in val_indices else "train"
            out_stem = f"{prefix}_{jf.stem}"   # e.g. "a_particles6"

            # Copy image using shutil (reliable on Windows)
            img_out = out_path / "images" / split / (out_stem + ".png")
            shutil.copy2(str(img_path), str(img_out))

            # Verify copy succeeded
            if not img_out.exists():
                print(f"  ✗ Image copy failed: {out_stem}")
                stats["skipped"] += 1
                continue

            # Write YOLO label file
            lbl_out = out_path / "labels" / split / (out_stem + ".txt")
            lbl_out.write_text("\n".join(labels), encoding="utf-8")

            # Save verification overlay (first 20 only)
            if verify_count < 20:
                try:
                    overlay = img.copy()
                    with open(jf, encoding="utf-8") as f:
                        viz_data = json.load(f)
                    for p in viz_data.get("particles", []):
                        cx = int(p["x"] * w)
                        cy = int(p["y"] * h)
                        r  = int(p["size"] * min(w, h))
                        if 1 <= r < 300:
                            cv2.circle(overlay, (cx, cy), r, (0, 255, 255), 1)
                            cv2.circle(overlay, (cx, cy), 2, (0, 0, 255),  -1)
                    cv2.imwrite(
                        str(out_path / "verify" / (out_stem + "_check.png")),
                        overlay
                    )
                    verify_count += 1
                except Exception:
                    pass  # verification is optional, never crash here

            stats[split]       += 1
            stats["particles"] += len(labels)

            # Progress every 100 files
            if (i + 1) % 100 == 0:
                print(
                    f"  [{i+1:>4}/{len(all_pairs)}] "
                    f"train={stats['train']}  "
                    f"val={stats['val']}  "
                    f"skipped={stats['skipped']}"
                )

        except Exception as e:
            print(f"  ✗ Unexpected error on {jf.name}: {e}")
            stats["skipped"] += 1
            continue

    # ── Write data.yaml ───────────────────────────────────────────────────────
    yaml_path = out_path / "data.yaml"
    yaml_path.write_text(
        f"path: {str(out_path).replace(chr(92), '/')}\n"
        f"train: images/train\n"
        f"val: images/val\n"
        f"nc: 1\n"
        f"names: ['particle']\n",
        encoding="utf-8"
    )

    # ── Final verification count ──────────────────────────────────────────────
    actual_train = len(list((out_path / "images/train").glob("*.png")))
    actual_val   = len(list((out_path / "images/val").glob("*.png")))
    actual_lbls  = len(list((out_path / "labels/train").glob("*.txt")))

    print(f"""
╔══════════════════════════════════════════╗
║       Dataset Generation Done ✅         ║
╠══════════════════════════════════════════╣
║  Train images    : {actual_train:<22}║
║  Val images      : {actual_val:<22}║
║  Train labels    : {actual_lbls:<22}║
║  Broken JSONs    : {stats['broken_json']:<22}║
║  Skipped total   : {stats['skipped']:<22}║
║  Total particles : {stats['particles']:<22}║
╚══════════════════════════════════════════╝

Verify masks here (open in File Explorer):
  {out_path / 'verify'}

data.yaml written at:
  {yaml_path}

Next step — run training:
  python ml/train.py
""")


if __name__ == "__main__":
    run()