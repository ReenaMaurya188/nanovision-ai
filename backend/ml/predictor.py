from ultralytics import YOLO
import numpy as np
import cv2
import base64
from services.measurement import calculate_measurements
from pathlib import Path

# ── Model paths in priority order ────────────────────────────────────────────
MODEL_PATHS = [
    r"D:\Projects\nanovision-ai\backend\ml\runs\sem_full_gpu\weights\best.pt",
    r"D:\Projects\nanovision-ai\backend\ml\runs\sem_medium\weights\best.pt",
    r"D:\Projects\nanovision-ai\backend\ml\runs\sem_debug\weights\best.pt",
    "yolov8n-seg.pt",  # pretrained fallback
]

def load_model():
    for path in MODEL_PATHS:
        if Path(path).exists():
            print(f"Loading model: {path}")
            return YOLO(path), str(path)
    raise FileNotFoundError("No model found.")

model, model_path = load_model()

def _encode(img):
    _, buf = cv2.imencode(".png", img)
    return base64.b64encode(buf).decode("utf-8")

def predict(img_bytes, confidence=0.35, scale_factor=None):
    np_arr = np.frombuffer(img_bytes, np.uint8)
    img    = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if img is None:
        return None

    h, w = img.shape[:2]

    results = model(img, conf=confidence, verbose=False)[0]

    particles  = []
    result_img = img.copy()

    if results.masks is None or len(results.masks) == 0:
        # Fallback — return image with no detections
        return {
            "particle_count":         0,
            "particles":              [],
            "image_width":            w,
            "image_height":           h,
            "processed_image_base64": _encode(result_img),
            "model":                  Path(model_path).stem,
            "confidence_threshold":   confidence,
        }

    masks  = results.masks.data.cpu().numpy()
    scores = results.boxes.conf.cpu().numpy()
    boxes  = results.boxes.xyxy.cpu().numpy()

    # Helper function for hybrid watershed
    def split_mask_watershed(mask_res, image):
        mask_255 = mask_res * 255
        dist = cv2.distanceTransform(mask_255, cv2.DIST_L2, 5)
        if dist.max() == 0:
            return [mask_res]
        cv2.normalize(dist, dist, 0, 1.0, cv2.NORM_MINMAX)
        _, sure_fg = cv2.threshold(dist, 0.5 * dist.max(), 255, 0)
        sure_fg = np.uint8(sure_fg)
        
        _, markers = cv2.connectedComponents(sure_fg)
        if np.max(markers) <= 1:
            return [mask_res]
            
        sure_bg = cv2.dilate(mask_255, np.ones((3,3), np.uint8), iterations=2)
        unknown = cv2.subtract(sure_bg, sure_fg)
        markers = markers + 1
        markers[unknown == 255] = 0
        
        cv2.watershed(image, markers)
        split_masks = []
        for label in range(2, np.max(markers) + 1):
            m = np.zeros_like(mask_res)
            m[markers == label] = 1
            split_masks.append(m)
        return split_masks

    final_masks = []
    final_scores = []
    for mask, score in zip(masks, scores):
        mask_resized = cv2.resize(mask.astype(np.uint8), (w, h), interpolation=cv2.INTER_NEAREST)
        # Apply hybrid watershed to split touching instances
        splits = split_mask_watershed(mask_resized, img)
        for sm in splits:
            final_masks.append(sm)
            final_scores.append(score)

    # Unique color per particle
    np.random.seed(42)
    colors = [tuple(int(c) for c in np.random.randint(80, 255, 3))
              for _ in range(len(final_masks))]

    for i, (mask_resized, score) in enumerate(zip(final_masks, final_scores)):
        # Get contour from mask
        contours, _ = cv2.findContours(
            mask_resized, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        if not contours:
            continue

        contour = max(contours, key=cv2.contourArea)
        if cv2.contourArea(contour) < 30:
            continue

        pid          = i + 1
        color        = colors[i % len(colors)]
        measurements = calculate_measurements(contour, scale_factor)
        pts          = contour.reshape(-1, 2).tolist()

        particles.append({
            "id":             pid,
            "contour_points": pts,
            "confidence":     round(float(score), 3),
            **measurements
        })

        # Draw colored mask overlay
        overlay        = np.zeros_like(img)
        overlay[mask_resized == 1] = color
        result_img     = cv2.addWeighted(result_img, 1.0, overlay, 0.35, 0)

        # Draw contour
        cv2.drawContours(result_img, [contour], -1, color, 2)

        # Draw ID + confidence
        cx, cy = measurements["centroid"]
        cv2.putText(
            result_img, f"{pid}",
            (cx - 8, cy + 5),
            cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1
        )

    return {
        "particle_count":         len(particles),
        "image_width":            w,
        "image_height":           h,
        "particles":              particles,
        "processed_image_base64": _encode(result_img),
        "model":                  Path(model_path).stem,
        "confidence_threshold":   confidence,
    }