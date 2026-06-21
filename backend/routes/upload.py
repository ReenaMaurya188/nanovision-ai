from fastapi import APIRouter, File, UploadFile
from fastapi.responses import JSONResponse
from services.segmentation import decode_image, encode_image
from core.storage import save_upload_file
import cv2

router = APIRouter()

@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    contents = await file.read()

    img = decode_image(contents)
    if img is None:
        return JSONResponse(status_code=400, content={"error": "Invalid image. Please upload PNG or JPG."})

    h, w = img.shape[:2]

    # Save to disk instead of memory
    file_id = save_upload_file(contents, file.filename)

    return {
        "message": "Image uploaded successfully",
        "filename": file.filename,
        "file_id": file_id,
        "width": w,
        "height": h,
        "image_base64": encode_image(img)
    }