from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from routes.upload import router as upload_router
from routes.detect import router as detect_router
from routes.watershed import router as watershed_router

app = FastAPI(
    title="NanoVision AI",
    description="AI-Powered Microscopic Particle Detection and Measurement System",
    version="1.0.0"
)

# Allow React frontend (Vite runs on 5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all route modules
app.include_router(upload_router)
app.include_router(detect_router)
app.include_router(watershed_router)

@app.get("/")
def health_check():
    return {
        "status": "running",
        "app": "NanoVision AI",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)