# Road-damage YOLO model

Place your trained road-damage detection checkpoint here:

```text
backend/models/best.pt
```

The detector supports these common RDD-style class names/IDs:

- `D00` → Longitudinal Crack
- `D10` → Transverse Crack
- `D20` → Alligator Crack
- `D40` → Pothole

The code also tolerates the alternative D00/D01/D10/D11 coding used by some RDD-derived datasets.

Human-readable class names are also supported.

## Important

The application deliberately does **not** generate a fake pothole/crack result when `best.pt` is missing. It will first validate whether the upload is a road image. If it is a road image but the damage model is missing, the API reports `DAMAGE_MODEL_MISSING` and the frontend disables report submission.

Ultralytics YOLO supports loading a custom `.pt` checkpoint and running prediction from Python. See the official documentation: https://docs.ultralytics.com/usage/python
