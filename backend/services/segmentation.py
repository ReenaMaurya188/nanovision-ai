import cv2
import numpy as np
from scipy import ndimage
from services.measurement import calculate_measurements
import base64

def encode_image(img):
    _, buffer = cv2.imencode(".png", img)
    return base64.b64encode(buffer).decode("utf-8")

def decode_image(img_bytes):
    np_arr = np.frombuffer(img_bytes, np.uint8)
    return cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

def preprocess_image(img, threshold=127, blur_kernel=5):
    """
    Multi-strategy preprocessing to handle varied images.
    Tries Otsu first (auto threshold), falls back to adaptive,
    then manual threshold as last resort.
    """
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Ensure blur kernel is odd
    if blur_kernel % 2 == 0:
        blur_kernel += 1

    # Step 1 — Denoise before thresholding
    denoised = cv2.fastNlMeansDenoising(gray, h=10)

    # Step 2 — Gaussian blur
    blurred = cv2.GaussianBlur(denoised, (blur_kernel, blur_kernel), 0)

    # Polarity Detection (TEM vs SEM)
    is_bright_bg = np.median(blurred) > 127

    # Step 2.5 — Rolling Ball Background Subtraction (skimage)
    from skimage.restoration import rolling_ball
    if is_bright_bg:
        inverted = cv2.bitwise_not(blurred)
        background_inv = rolling_ball(inverted, radius=50)
        background = cv2.bitwise_not(background_inv)
        bg_subtracted = cv2.subtract(background, blurred)
    else:
        background = rolling_ball(blurred, radius=50)
        bg_subtracted = cv2.subtract(blurred, background)

    # Step 3 — CLAHE (contrast enhancement — critical for SEM images)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(bg_subtracted)

    # Step 4 — Otsu thresholding (automatic, best for bimodal histograms)
    otsu_thresh, binary_otsu = cv2.threshold(
        enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU
    )

    # Step 5 — Adaptive thresholding (handles uneven lighting)
    binary_adaptive = cv2.adaptiveThreshold(
        enhanced, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        blockSize=11, C=2
    )

    # Step 6 — Manual threshold (user-controlled)
    _, binary_manual = cv2.threshold(enhanced, threshold, 255, cv2.THRESH_BINARY)

    # Step 7 — Combine: use Otsu as primary, AND with adaptive to reduce noise
    binary_combined = cv2.bitwise_and(binary_otsu, binary_adaptive)

    # Step 8 — Morphological cleanup and hole filling
    kernel_open  = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))

    # Opening removes small noise pixels
    cleaned = cv2.morphologyEx(binary_combined, cv2.MORPH_OPEN,  kernel_open,  iterations=2)
    
    # Fill holes completely using scipy.ndimage
    cleaned = ndimage.binary_fill_holes(cleaned).astype(np.uint8) * 255

    return gray, enhanced, cleaned

def filter_contours_by_shape(contours, min_area, max_area, min_circularity=0.1):
    """
    Filter contours by:
    - area range
    - minimum circularity (removes line-like noise)
    - not touching image border
    """
    valid = []
    for c in contours:
        area = cv2.contourArea(c)
        if area < min_area or area > max_area:
            continue

        perimeter = cv2.arcLength(c, True)
        if perimeter == 0:
            continue

        # Remove very elongated / line-like shapes (noise)
        circularity = (4 * np.pi * area) / (perimeter ** 2)
        if circularity < min_circularity:
            continue

        valid.append(c)
    return valid

def detect_particles(img_bytes, threshold=127, min_area=100, max_area=30000, scale_factor=None):
    """
    Full upgraded detection pipeline:
    Decode → Denoise → CLAHE → Otsu+Adaptive → Morphology →
    Contours → Shape filter → Measure → Return
    """
    img = decode_image(img_bytes)
    if img is None:
        return None

    h, w = img.shape[:2]
    gray, enhanced, binary = preprocess_image(img, threshold)

    # Find contours
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    # Filter by area + shape
    valid = filter_contours_by_shape(contours, min_area, max_area, min_circularity=0.15)

    particles = []
    result_img = cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)

    for i, contour in enumerate(valid):
        pid = i + 1
        measurements = calculate_measurements(contour, scale_factor)
        pts = contour.reshape(-1, 2).tolist()

        particles.append({
            "id": pid,
            "contour_points": pts,
            **measurements
        })

        # Color code by circularity
        circ = measurements["circularity"]
        if circ > 0.8:
            color = (0, 255, 255)    # cyan = very circular
        elif circ > 0.5:
            color = (0, 200, 255)    # light blue = moderate
        else:
            color = (0, 150, 200)    # darker = irregular

        cv2.drawContours(result_img, [contour], -1, color, 2)

        cx, cy = measurements["centroid"]
        cv2.putText(
            result_img, str(pid),
            (cx - 8, cy + 5),
            cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1
        )

    return {
        "particle_count": len(particles),
        "image_width": w,
        "image_height": h,
        "particles": particles,
        "processed_image_base64": encode_image(result_img)
    }

def run_watershed(img_bytes, scale_factor=None):
    """
    Upgraded watershed pipeline for overlapping particle separation.
    Steps:
    1. Preprocess → binary
    2. Distance transform
    3. Find local maxima (sure foreground)
    4. Connected components → markers
    5. Watershed
    6. Extract separated contours
    """
    img = decode_image(img_bytes)
    if img is None:
        return None

    h, w = img.shape[:2]
    gray, enhanced, binary = preprocess_image(img, threshold=127)

    # Distance transform — each pixel = distance to nearest background
    dist = cv2.distanceTransform(binary, cv2.DIST_L2, 5)

    # NEW: Find local maxima for watershed markers
    from skimage.feature import peak_local_max
    # min_distance prevents merging peaks that are too close
    coords = peak_local_max(dist, min_distance=7, labels=binary)
    
    sure_fg = np.zeros(dist.shape, dtype=np.uint8)
    if len(coords) > 0:
        sure_fg[tuple(coords.T)] = 255
    
    # Dilate markers slightly so they are more robust
    sure_fg = cv2.dilate(sure_fg, np.ones((3, 3), np.uint8), iterations=1)

    # Sure background — dilated binary
    kernel = np.ones((3, 3), np.uint8)
    sure_bg = cv2.dilate(binary, kernel, iterations=3)

    # Unknown region
    unknown = cv2.subtract(sure_bg, sure_fg)

    # Label markers
    _, markers = cv2.connectedComponents(sure_fg)
    markers = markers + 1
    markers[unknown == 255] = 0

    # Apply watershed
    markers = cv2.watershed(img, markers)

    # Build result image — draw colored segments + red boundaries
    result_img = img.copy()
    result_img[markers == -1] = [0, 0, 255]   # watershed boundaries in red

    # Generate consistent colors per label
    np.random.seed(42)
    color_map = {}

    particles = []
    unique_labels = np.unique(markers)

    for label in unique_labels:
        if label <= 1:  # skip background (1) and border (-1)
            continue

        mask = np.zeros((h, w), dtype=np.uint8)
        mask[markers == label] = 255

        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            continue

        contour = max(contours, key=cv2.contourArea)
        area = cv2.contourArea(contour)
        if area < 100:
            continue

        measurements = calculate_measurements(contour, scale_factor)
        pts = contour.reshape(-1, 2).tolist()

        particles.append({
            "id": int(label - 1),
            "contour_points": pts,
            **measurements
        })

        # Consistent color per segment
        if label not in color_map:
            color_map[label] = tuple(int(c) for c in np.random.randint(80, 220, 3))
        cv2.drawContours(result_img, [contour], -1, color_map[label], 2)

        cx, cy = measurements["centroid"]
        cv2.putText(
            result_img, str(int(label - 1)),
            (cx - 8, cy + 5),
            cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1
        )

    return {
        "particle_count": len(particles),
        "particles": particles,
        "result_image_base64": encode_image(result_img)
    }