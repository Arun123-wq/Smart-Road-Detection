export default function DetectionResult({ result, image }) {
  if (!result) return null;
  const detection = result.detections?.[0];
  const width = Number(result.image_width || 1);
  const height = Number(result.image_height || 1);
  const box = detection ? {
    left: `${(detection.x1 / width) * 100}%`,
    top: `${(detection.y1 / height) * 100}%`,
    width: `${((detection.x2 - detection.x1) / width) * 100}%`,
    height: `${((detection.y2 - detection.y1) / height) * 100}%`,
  } : null;

  const rejected = !result.road_valid;
  const modelMissing = result.road_valid && !result.model_ready;
  const noDamage = result.road_valid && result.model_ready && !detection;

  return <div className={`detection-result ${rejected ? 'result-rejected' : ''}`}>
    <div className={`demo-ribbon ${rejected ? 'bg-danger text-white' : modelMissing ? 'bg-warning text-dark' : 'bg-success text-white'}`}>
      <i className={`bi ${rejected ? 'bi-x-circle' : modelMissing ? 'bi-exclamation-triangle' : 'bi-shield-check'} me-1`} />
      {rejected ? 'IMAGE REJECTED' : modelMissing ? 'ROAD VERIFIED · MODEL REQUIRED' : result.mode === 'yolo' ? 'REAL YOLO RESULT' : 'AI RESULT'}
    </div>

    <div className="row g-4 align-items-center">
      <div className="col-lg-6">
        <div className="annotated">
          <img src={image} alt="Uploaded image for AI analysis" />
          {box && <div className="bbox" style={box}><span>{detection.label} · {Math.round(detection.confidence * 100)}%</span></div>}
        </div>
      </div>
      <div className="col-lg-6">
        {rejected ? <>
          <div className="result-title text-danger">Invalid image</div>
          <h3>Not a road image</h3>
          <p className="text-muted">The image did not pass the road-image validation step, so no road-damage classification was performed.</p>
          <div className="result-grid"><div><small>Road confidence</small><strong>{Math.round((result.road_confidence || 0) * 100)}%</strong></div><div><small>Damage</small><strong>Not analyzed</strong></div></div>
        </> : modelMissing ? <>
          <div className="result-title text-success">Road image verified</div>
          <h3>Damage model not configured</h3>
          <p className="text-muted">The image is road-related, but a trained road-damage YOLO model is required before a damage result can be produced.</p>
          <div className="result-grid"><div><small>Road confidence</small><strong>{Math.round((result.road_confidence || 0) * 100)}%</strong></div><div><small>YOLO model</small><strong>Missing</strong></div></div>
        </> : noDamage ? <>
          <div className="result-title text-success">Road image verified</div>
          <h3>No supported damage detected</h3>
          <p className="text-muted">The configured YOLO model did not find supported road damage above the detection threshold.</p>
          <div className="result-grid"><div><small>Road confidence</small><strong>{Math.round((result.road_confidence || 0) * 100)}%</strong></div><div><small>Damage</small><strong>None</strong></div></div>
        </> : <>
          <div className="result-title">Damage detected</div>
          <h3>{result.damage}</h3>
          <div className="result-grid"><div><small>Confidence</small><strong>{result.confidence}%</strong></div><div><small>Severity</small><strong>{result.severity}</strong></div></div>
          <div className="alert alert-success mt-3 mb-0 small">Real YOLO inference result. Bounding boxes come from the configured road-damage model.</div>
        </>}
      </div>
    </div>
    <div className="alert alert-light border mt-4 mb-0 small">{result.note}</div>
  </div>;
}
