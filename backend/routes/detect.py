from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from services.segmentation import detect_particles
from fastapi.concurrency import run_in_threadpool
from core.storage import get_file_bytes

router = APIRouter()

# ── existing OpenCV endpoint ──────────────────────────────────────────────────
class DetectRequest(BaseModel):
    file_id:      str
    threshold:    int   = 127
    min_area:     float = 100
    max_area:     float = 30000
    scale_factor: Optional[float] = None

@router.post("/detect")
async def run_detection(params: DetectRequest):
    try:
        img_bytes = get_file_bytes(params.file_id)
    except FileNotFoundError:
        return JSONResponse(status_code=404, content={"error": "File not found. Please upload again."})

    result = await run_in_threadpool(
        detect_particles,
        img_bytes,
        params.threshold,
        params.min_area,
        params.max_area,
        params.scale_factor
    )
    
    if result is None:
        return JSONResponse(status_code=500, content={"error": "Detection failed."})
    return result

# ── NEW ML endpoint ───────────────────────────────────────────────────────────
class MLDetectRequest(BaseModel):
    file_id:      str
    confidence:   float          = 0.35
    scale_factor: Optional[float] = None

@router.post("/detect/ml")
async def run_ml_detection(params: MLDetectRequest):
    try:
        img_bytes = get_file_bytes(params.file_id)
    except FileNotFoundError:
        return JSONResponse(status_code=404, content={"error": "File not found. Please upload again."})
        
    try:
        from ml.predictor import predict
        result = await run_in_threadpool(
            predict,
            img_bytes,
            params.confidence,
            params.scale_factor
        )
        if result is None:
            return JSONResponse(status_code=500, content={"error": "ML detection failed."})
        return result
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"ML error: {str(e)}"})