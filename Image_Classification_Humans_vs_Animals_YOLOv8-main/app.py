from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from ultralytics import YOLO
from contextlib import asynccontextmanager
import numpy as np
import cv2
import base64
import random

# --------------- Globals --------------- #
model = None  # will be loaded in lifespan

ANIMAL_CLASSES = {
    "bird", "cat", "dog", "horse", "sheep", "cow",
    "elephant", "bear", "zebra", "giraffe"
}

# --------------- Lifespan (startup/shutdown) --------------- #
@asynccontextmanager
async def lifespan(app: FastAPI):
    global model
    print("📦 Loading model ...")
    model = YOLO("yolov8n.pt")
    print("✅ Model loaded!")

    yield  # <-- app runs here

    # (Optional) cleanup code here
    # e.g. model = None, close DB, etc.
    print("🛑 Shutting down app...")


# --------------- Setup FastAPI --------------- #
app = FastAPI(
    title="SPIDAS YOLOv8 API",
    version="1.0",
    lifespan=lifespan
)

# Allow CORS for localhost (React)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://127.0.0.1:8080"],  # Better: ["http://localhost:8080"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def map_to_three_classes(cls: str):
    if cls == "person":
        return "Human"
    elif cls in ANIMAL_CLASSES:
        return "Animal"
    else:
        return "Object"


# --------------- Routes --------------- #
@app.get("/")
def root():
    return {"message": "SPIDAS YOLOv8 model running!"}


@app.post("/classify")
async def classify_image(file: UploadFile = File(...)):
    """Accept an image, run YOLOv8, return detections and annotated image"""
    contents = await file.read()
    img_np = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(img_np, cv2.IMREAD_COLOR)

    results = model(img)[0]
    detections = []
    for box in results.boxes:
        conf = float(box.conf[0])
        if conf < 0.3:
            continue
        x1, y1, x2, y2 = map(int, box.xyxy[0])
        cls_id = int(box.cls[0])
        cls_name = map_to_three_classes(model.names[cls_id])
        detections.append({
            "label": cls_name,
            "confidence": round(conf * 100, 2)
        })

        # draw box
        color = (0, 255, 0) if cls_name == "Human" else (255, 0, 0)
        cv2.rectangle(img, (x1, y1), (x2, y2), color, 2)
        cv2.putText(
            img,
            f"{cls_name} {round(conf * 100)}%",
            (x1, y1 - 5),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            color,
            2
        )

    # return base64 image
    _, buffer = cv2.imencode(".jpg", img)
    b64 = base64.b64encode(buffer).decode("utf-8")

    return JSONResponse({
        "detections": detections,
        "annotated_image": f"data:image/jpeg;base64,{b64}"
    })


@app.post("/test-detection")
async def test_detection(type: str = Form(...)):
    """Simulate detection results when buttons clicked"""
    conf = random.randint(85, 99)
    return JSONResponse({
        "type": type,
        "confidence": conf,
        "message": f"Simulated {type} detection ({conf}%)"
    })
