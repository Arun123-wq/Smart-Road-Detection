from __future__ import annotations
from functools import lru_cache
from pathlib import Path
from PIL import Image

MODEL_NAME = "openai/clip-vit-base-patch32"

ROAD_PROMPTS = [
    "a real photograph of a road or street",
    "a real photograph showing asphalt pavement and a roadway",
    "a real outdoor road scene",
]
NON_ROAD_PROMPTS = [
    "a computer screenshot or software dashboard",
    "a document or webpage screenshot",
    "an indoor scene",
    "a portrait of a person",
    "a close-up object that is not a road",
    "a building interior",
]

@lru_cache(maxsize=1)
def _load_clip():
    from transformers import CLIPModel, CLIPProcessor
    processor = CLIPProcessor.from_pretrained(MODEL_NAME)
    model = CLIPModel.from_pretrained(MODEL_NAME)
    model.eval()
    return processor, model


def validate_road_image(image_path: str | Path):
    """Semantic gate that rejects screenshots/non-road images before YOLO damage detection.

    This intentionally fails closed: if the validator cannot run, the API does not invent a
    road classification or damage result.
    """
    try:
        processor, model = _load_clip()
        image = Image.open(image_path).convert("RGB")
        labels = ROAD_PROMPTS + NON_ROAD_PROMPTS
        inputs = processor(text=labels, images=image, return_tensors="pt", padding=True)
        outputs = model(**inputs)
        probs = outputs.logits_per_image.softmax(dim=1)[0]
        road_score = float(probs[:len(ROAD_PROMPTS)].mean())
        non_road_score = float(probs[len(ROAD_PROMPTS):].mean())
        is_road = road_score >= 0.50 and road_score > non_road_score
        return {
            "available": True,
            "is_road": is_road,
            "road_confidence": round(road_score, 4),
            "non_road_confidence": round(non_road_score, 4),
            "label": "Road image" if is_road else "Not a road image",
            "note": "CLIP semantic image validation completed before damage detection.",
        }
    except Exception as exc:
        return {
            "available": False,
            "is_road": False,
            "road_confidence": 0,
            "non_road_confidence": 0,
            "label": "Road validation unavailable",
            "note": f"Road-image validation could not run: {exc}",
        }
