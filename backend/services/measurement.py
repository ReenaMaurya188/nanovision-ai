import cv2
import numpy as np
import math

def calculate_measurements(contour, scale_factor=None):
    area_px      = cv2.contourArea(contour)
    perimeter_px = cv2.arcLength(contour, True)

    eq_diameter_px = 2 * math.sqrt(area_px / math.pi) if area_px > 0 else 0
    circularity    = (4 * math.pi * area_px) / (perimeter_px ** 2) if perimeter_px > 0 else 0
    radius_px      = math.sqrt(area_px / math.pi) if area_px > 0 else 0

    x, y, bw, bh = cv2.boundingRect(contour)

    M = cv2.moments(contour)
    if M["m00"] != 0:
        cx = int(M["m10"] / M["m00"])
        cy = int(M["m01"] / M["m00"])
    else:
        cx, cy = x + bw // 2, y + bh // 2

    result = {
        # Full names
        "area_px":         round(area_px, 2),
        "perimeter_px":    round(perimeter_px, 2),
        "eq_diameter_px":  round(eq_diameter_px, 2),
        "radius_px":       round(radius_px, 2),

        # Aliases — frontend reads these
        "area":            round(area_px, 2),
        "perimeter":       round(perimeter_px, 2),
        "eq_diameter":     round(eq_diameter_px, 2),
        "radius":          round(radius_px, 2),

        "circularity":     round(min(circularity, 1.0), 4),
        "centroid":        [cx, cy],
        "bounding_box":    [x, y, bw, bh],
    }

    if scale_factor and scale_factor > 0:
        result["area_nm2"]       = round(area_px * (scale_factor ** 2), 4)
        result["perimeter_nm"]   = round(perimeter_px * scale_factor, 4)
        result["eq_diameter_nm"] = round(eq_diameter_px * scale_factor, 4)
        result["radius_nm"]      = round(radius_px * scale_factor, 4)
    else:
        result["area_nm2"]       = None
        result["perimeter_nm"]   = None
        result["eq_diameter_nm"] = None
        result["radius_nm"]      = None

    return result