import json
import os
from pathlib import Path

def convert(coco_json_path, output_dir, split="train"):
    with open(coco_json_path) as f:
        coco = json.load(f)

    Path(f"{output_dir}/labels/{split}").mkdir(parents=True, exist_ok=True)

    # Build image id → filename map
    img_map = {img["id"]: img for img in coco["images"]}

    # Group annotations by image
    ann_by_img = {}
    for ann in coco["annotations"]:
        iid = ann["image_id"]
        ann_by_img.setdefault(iid, []).append(ann)

    for img_id, anns in ann_by_img.items():
        img = img_map[img_id]
        W, H = img["width"], img["height"]
        fname = Path(img["file_name"]).stem
        label_path = f"{output_dir}/labels/{split}/{fname}.txt"

        with open(label_path, "w") as f:
            for ann in anns:
                # COCO segmentation = list of [x,y,x,y...]
                seg = ann["segmentation"]
                if not seg:
                    continue
                poly = seg[0]

                # Normalize to 0-1
                norm = []
                for j in range(0, len(poly), 2):
                    norm.append(round(poly[j]   / W, 6))
                    norm.append(round(poly[j+1] / H, 6))

                # YOLO seg format: class_id x1 y1 x2 y2 ...
                f.write("0 " + " ".join(map(str, norm)) + "\n")

    print(f"Converted {len(ann_by_img)} images for split: {split}")

# Run it
convert("dataset/annotations/train.json", "dataset", split="train")
convert("dataset/annotations/val.json",   "dataset", split="val")