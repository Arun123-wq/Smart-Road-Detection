# SmartRoad AI — real road validation + YOLO detection

This version intentionally removes the random/demo damage fallback from the reporting workflow.

## What happens when a user uploads an image

1. Python receives the image.
2. A CLIP semantic gate checks whether the image looks like a road/street photograph.
3. Non-road images such as screenshots are rejected.
4. If the image is a road image, the API checks for `backend/models/best.pt`.
5. The YOLO model detects supported road damage and returns real bounding boxes/confidence.
6. A report can only be submitted when at least one YOLO detection exists.
7. Admin map markers use the stored confidence/severity:
   - red: confidence >= 90% OR Critical
   - orange: confidence >= 75% OR High
   - yellow: confidence >= 50% OR Medium
   - green: lower confidence / Low

## Install backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

The first road-image validation may download the CLIP model `openai/clip-vit-base-patch32` from Hugging Face and cache it locally.

## Configure the road-damage model

Place a trained YOLO road-damage checkpoint at:

```text
backend/models/best.pt
```

For a ready-to-use RDD2022-trained YOLOv8s checkpoint, this project includes `backend/download_model.py`. Run it after installing requirements:

```powershell
cd backend
python download_model.py
```

The script downloads `SreekarAditya/yolo-rdd2022-benchmark`'s YOLOv8s RDD2022 checkpoint into `backend/models/best.pt`. The model card identifies it as a YOLOv8s detector fine-tuned on RDD2022 and lists the four road-damage classes.

The code recognizes the common RDD-style labels D00, D01, D10 and D11 as well as human-readable labels.

Do not use a generic COCO YOLO model and expect it to detect potholes; a road-damage-trained model is required.

## Run

Terminal 1:

```powershell
npm run dev
```

Terminal 2:

```powershell
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

## API

```text
http://localhost:8000/docs
```

## Test behavior

### AWS/desktop screenshot

Expected:

```text
IMAGE REJECTED
Not a road image
No damage analysis performed
```

### Real road image + no best.pt

Expected:

```text
ROAD VERIFIED · MODEL REQUIRED
Damage model not configured
Submit disabled
```

### Real road image + trained best.pt

Expected:

```text
REAL YOLO RESULT
Pothole / crack class
Confidence
Bounding box
Severity estimate
```
