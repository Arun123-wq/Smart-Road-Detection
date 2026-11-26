"""Download a pretrained road-damage YOLO checkpoint to models/best.pt.

Usage:  python download_model.py
Never crashes the setup: on failure it prints manual instructions and exits 1.
Override the source with env vars HF_REPO / HF_FILENAME.
"""
import os
import shutil
import sys
from pathlib import Path

REPO = os.getenv("HF_REPO", "SreekarAditya/yolo-rdd2022-benchmark")
FILENAME = os.getenv("HF_FILENAME", "yolo-rdd2022-benchmark/yolov8s_seed0_best.pt")
TARGET = Path(__file__).resolve().parent / "models" / "best.pt"


def main() -> int:
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    if TARGET.exists():
        print(f"Model already exists: {TARGET}")
        return 0
    try:
        from huggingface_hub import hf_hub_download
        path = hf_hub_download(repo_id=REPO, filename=FILENAME)
        shutil.copy2(path, TARGET)
        print(f"Saved model to: {TARGET}")
        return 0
    except Exception as exc:
        print(f"\n[download_model] Could not download the model: {exc.__class__.__name__}: {exc}\n")
        print("The API still starts without it (it reports DAMAGE_MODEL_MISSING instead of crashing).")
        print(f"To enable detection, manually place a YOLO road-damage checkpoint at:\n  {TARGET}")
        print("Or set HF_REPO / HF_FILENAME to a different Hugging Face model and re-run.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
