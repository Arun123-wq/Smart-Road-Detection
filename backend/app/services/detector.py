from pathlib import Path
from PIL import Image
from ..config import MODEL_PATH
from .road_validator import validate_road_image

MODEL = None
MODEL_ERROR = None
_model_loaded = False


def get_model():
    """Load the YOLO model lazily. Returns None (never raises) if it is missing or fails to load."""
    global MODEL, MODEL_ERROR, _model_loaded
    if MODEL is not None:
        return MODEL
    path = Path(MODEL_PATH)
    if not path.exists():
        MODEL_ERROR = f"Model file not found: {path}. Run: python download_model.py"
        return None
    if _model_loaded:  # already tried and failed
        return None
    _model_loaded = True
    try:
        from ultralytics import YOLO
        MODEL = YOLO(str(path))
        MODEL_ERROR = None
    except Exception as exc:
        MODEL_ERROR = f"Could not load YOLO model: {exc}"
        print(f"[detector] {MODEL_ERROR}")
    return MODEL


# Supports both human-readable model labels and RDD-style labels.
DAMAGE_NAMES = {
    0: "Pothole",
    1: "Longitudinal Crack",
    2: "Transverse Crack",
    3: "Alligator Crack",
    "D00": "Longitudinal Crack",
    "D01": "Longitudinal Crack",
    "D10": "Transverse Crack",
    "D11": "Transverse Crack",
    "D20": "Alligator Crack",
    "D40": "Pothole",
    "pothole": "Pothole",
    "longitudinal crack": "Longitudinal Crack",
    "transverse crack": "Transverse Crack",
    "alligator crack": "Alligator Crack",
}


def normalize_damage_name(raw_name, class_id=None):
    key = str(raw_name).strip().lower()
    if key in DAMAGE_NAMES:
        return DAMAGE_NAMES[key]
    if class_id in DAMAGE_NAMES:
        return DAMAGE_NAMES[class_id]
    upper = str(raw_name).strip().upper()
    return DAMAGE_NAMES.get(upper, str(raw_name).strip())


def severity_from_area(area_ratio, confidence):
    score = area_ratio * 100 + confidence * 20
    if score >= 28:
        return "Critical"
    if score >= 16:
        return "High"
    if score >= 8:
        return "Medium"
    return "Low"


def analyze(image_path):
    image = Image.open(image_path).convert("RGB")
    width, height = image.size

    # Step 1: semantic road-image validation. Never guess if this cannot run.
    road = validate_road_image(image_path)
    if not road["available"]:
        return {
            "mode": "blocked",
            "road_valid": False,
            "road_confidence": 0,
            "damage": "Analysis unavailable",
            "confidence": 0,
            "severity": "Unassigned",
            "detections": [],
            "image_width": width,
            "image_height": height,
            "model_ready": get_model() is not None,
            "error_code": "ROAD_VALIDATOR_UNAVAILABLE",
            "note": road["note"],
        }

    if not road["is_road"]:
        return {
            "mode": "rejected",
            "road_valid": False,
            "road_confidence": road["road_confidence"],
            "damage": "Not a road image",
            "confidence": 0,
            "severity": "Unassigned",
            "detections": [],
            "image_width": width,
            "image_height": height,
            "model_ready": get_model() is not None,
            "error_code": "NOT_ROAD_IMAGE",
            "note": "This image does not appear to be a road photograph. Upload a clear road/street image.",
        }

    # Step 2: require a real road-damage model. Never use contour/random fallback.
    model = get_model()
    if model is None:
        return {
            "mode": "road_verified_model_missing",
            "road_valid": True,
            "road_confidence": road["road_confidence"],
            "damage": "Road image verified",
            "confidence": 0,
            "severity": "Unassigned",
            "detections": [],
            "image_width": width,
            "image_height": height,
            "model_ready": False,
            "error_code": "DAMAGE_MODEL_MISSING",
            "note": "Road image verified, but no trained road-damage YOLO model is available. Run `python download_model.py` or place a model at backend/models/best.pt.",
        }

    # Step 3: real YOLO inference.
    results = model.predict(source=str(image_path), conf=0.25, verbose=False)
    result = results[0]
    detections = []
    best = None
    names = result.names or getattr(model, "names", {})

    if result.boxes is not None:
        for box, conf, cls in zip(
            result.boxes.xyxy.cpu().tolist(),
            result.boxes.conf.cpu().tolist(),
            result.boxes.cls.cpu().tolist(),
        ):
            class_id = int(cls)
            raw_name = names.get(class_id, f"Class {class_id}") if isinstance(names, dict) else str(class_id)
            label = normalize_damage_name(raw_name, class_id)
            x1, y1, x2, y2 = map(int, box)
            confidence = float(conf)
            detection = {
                "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                "label": label, "confidence": round(confidence, 3),
            }
            detections.append(detection)
            candidate = (confidence, label, x1, y1, x2, y2)
            if best is None or candidate[0] > best[0]:
                best = candidate

    if not best:
        return {
            "mode": "yolo",
            "road_valid": True,
            "road_confidence": road["road_confidence"],
            "damage": "No supported damage detected",
            "confidence": 0,
            "severity": "Low",
            "detections": [],
            "image_width": width,
            "image_height": height,
            "model_ready": True,
            "error_code": None,
            "note": "The configured road-damage YOLO model found no supported damage above the confidence threshold.",
        }

    conf, label, x1, y1, x2, y2 = best
    area_ratio = ((x2 - x1) * (y2 - y1)) / max(1, width * height)
    return {
        "mode": "yolo",
        "road_valid": True,
        "road_confidence": road["road_confidence"],
        "damage": label,
        "confidence": round(conf, 3),
        "severity": severity_from_area(area_ratio, conf),
        "detections": detections,
        "image_width": width,
        "image_height": height,
        "model_ready": True,
        "error_code": None,
        "note": "Prediction generated by the configured road-damage YOLO model.",
    }
