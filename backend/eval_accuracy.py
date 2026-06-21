import os
import cv2
import numpy as np
from pathlib import Path

# Mock encode/decode image so we can just pass paths
from services.segmentation import run_watershed, decode_image, encode_image
import services.segmentation as seg_module

# Override decode_image temporarily to handle direct paths for testing
def mock_decode_image(img_bytes):
    if isinstance(img_bytes, str) and os.path.exists(img_bytes):
        return cv2.imread(img_bytes)
    return seg_module.original_decode_image(img_bytes)

def mock_encode_image(img):
    return ""

seg_module.original_decode_image = seg_module.decode_image
seg_module.decode_image = mock_decode_image
seg_module.encode_image = mock_encode_image

VAL_IMG_DIR = "dataset/images/val"
VAL_LBL_DIR = "dataset/labels/val"

def evaluate():
    images = list(Path(VAL_IMG_DIR).glob("*.png")) + list(Path(VAL_IMG_DIR).glob("*.jpg"))
    
    if not images:
        print("No images found in validation set.")
        return
        
    print(f"Found {len(images)} validation images. Running evaluation...")
    
    total_images = 0
    total_true_particles = 0
    total_pred_particles = 0
    errors = []
    
    # Evaluate a subset to be quick
    subset = images[:10]
    
    for i, img_path in enumerate(subset):
        print(f"Evaluating {i+1}/10...")
        lbl_path = Path(VAL_LBL_DIR) / (img_path.stem + ".txt")
        if not lbl_path.exists():
            continue
            
        with open(lbl_path, "r") as f:
            true_count = sum(1 for line in f if line.strip())
            
        try:
            res = seg_module.detect_particles(str(img_path))
            if res:
                pred_count = res["particle_count"]
            else:
                pred_count = 0
        except Exception as e:
            print(f"Error on {img_path}: {e}")
            pred_count = 0
            
        error = abs(true_count - pred_count)
        if true_count > 0:
            errors.append(error / true_count)
        
        total_true_particles += true_count
        total_pred_particles += pred_count
        total_images += 1
        
    if total_images == 0:
        print("No matching labels found.")
        return
        
    mape = np.mean(errors) * 100 if errors else 0
    overall_accuracy = 100 - mape
    
    print("-" * 40)
    print("EVALUATION RESULTS (Watershed Counting)")
    print("-" * 40)
    print(f"Images Evaluated : {total_images}")
    print(f"Total True Count : {total_true_particles}")
    print(f"Total Pred Count : {total_pred_particles}")
    print(f"Mean Abs Error % : {mape:.2f}%")
    print(f"Overall Accuracy : {overall_accuracy:.2f}%")
    print("-" * 40)

if __name__ == "__main__":
    evaluate()
