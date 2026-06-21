from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from services.segmentation import run_watershed
from fastapi.concurrency import run_in_threadpool
from core.storage import get_file_bytes

router = APIRouter()

class WatershedRequest(BaseModel):
    file_id: str
    scale_factor: Optional[float] = None

@router.post("/watershed")
async def watershed_segmentation(params: WatershedRequest):
    try:
        img_bytes = get_file_bytes(params.file_id)
    except FileNotFoundError:
        return JSONResponse(status_code=404, content={"error": "File not found. Please upload again."})

    result = await run_in_threadpool(
        run_watershed,
        img_bytes,
        params.scale_factor
    )
    if result is None:
        return JSONResponse(status_code=500, content={"error": "Watershed failed."})
    return result