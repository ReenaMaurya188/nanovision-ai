from ultralytics import YOLO
from pathlib import Path
import shutil

# ── CONFIG ───────────────────────────────────────────────────────────────────
DATASET_YAML = r"D:\Projects\nanovision-ai\backend\dataset\data.yaml"
OUT_DIR      = r"D:\Projects\nanovision-ai\backend\ml\runs"

# ── TRAINING MODE ─────────────────────────────────────────────────────────────
# Change MODE to switch between quick test and full training
# "debug"  → 10 epochs, 256px, 200 images  (~15–20 min on CPU)
# "medium" → 30 epochs, 320px, full data   (~3–4 hrs on CPU)
# "full"   → 100 epochs, 512px, full data  (use GPU only)

MODE = "debug"

CONFIGS = {
    "debug": {
        "epochs":   10,
        "imgsz":    256,
        "batch":    4,
        "fraction": 0.15,    # use only 15% of dataset (~200 images)
        "name":     "sem_debug",
    },
    "medium": {
        "epochs":   30,
        "imgsz":    320,
        "batch":    4,
        "fraction": 1.0,
        "name":     "sem_medium",
    },
    "full": {
        "epochs":   100,
        "imgsz":    512,
        "batch":    8,
        "fraction": 1.0,
        "name":     "sem_full",
    },
}

cfg = CONFIGS[MODE]
print(f"""
╔══════════════════════════════════════════╗
║         NanoVision AI — Training         ║
╠══════════════════════════════════════════╣
║  Mode     : {MODE:<29}║
║  Epochs   : {cfg['epochs']:<29}║
║  Img size : {cfg['imgsz']:<29}║
║  Fraction : {cfg['fraction']:<29}║
╚══════════════════════════════════════════╝
""")

# ── TRAIN ─────────────────────────────────────────────────────────────────────
model = YOLO("yolov8n-seg.pt")

results = model.train(
    data     = DATASET_YAML,
    epochs   = cfg["epochs"],
    imgsz    = cfg["imgsz"],
    batch    = cfg["batch"],
    fraction = cfg["fraction"],
    name     = cfg["name"],
    project  = OUT_DIR,

    # Grayscale SEM augmentation
    degrees  = 360,
    flipud   = 0.5,
    fliplr   = 0.5,
    scale    = 0.3,
    mosaic   = 0.3,
    hsv_s    = 0.0,
    hsv_h    = 0.0,
    hsv_v    = 0.4,

    patience = 10,
    save     = True,
    device   = "cpu",
    workers  = 2,

    # Stop wasting time if not improving
    exist_ok = True,
)

best = Path(OUT_DIR) / cfg["name"] / "weights" / "best.pt"
print(f"""
✅ Training complete!
   Mode  : {MODE}
   Model : {best}

Next steps:
  1. Test model  → python ml/predict.py
  2. For full training → use Google Colab (free GPU)
""")