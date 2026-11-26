import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ImageUploader from '../components/ImageUploader';
import DetectionResult from '../components/DetectionResult';
import { createReport, analyzeImage } from '../services/api';

export default function ReportDamage() {
  const [step, setStep] = useState(1);
  const [image, setImage] = useState(null);
  const [loc, setLoc] = useState({ lat: '', lng: '', address: '' });
  const [desc, setDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const nav = useNavigate();

  const locate = () => {
    setError('');
    if (!navigator.geolocation) return setError('Geolocation is not supported. Enter coordinates manually.');
    navigator.geolocation.getCurrentPosition(
      p => setLoc({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6), address: 'Current browser location' }),
      () => setError('Location permission was unavailable. Enter coordinates manually.')
    );
  };

  const analyze = async () => {
    if (!image?.file) return setError('Please upload an image first.');
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', image.file);
      const { data } = await analyzeImage(fd);
      setResult({
        ...data,
        confidence: Math.round(Number(data.confidence || 0) * 100),
      });
      setStep(5);
    } catch (e) {
      setError(e?.response?.data?.detail || 'Python AI service is not available. Start FastAPI on http://localhost:8000 and try again.');
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = result?.mode === 'yolo' && result?.road_valid && result?.model_ready && result?.detections?.length > 0;

  const submit = async () => {
    if (!canSubmit) {
      setError('This report cannot be submitted because a valid YOLO road-damage detection was not produced.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', image.file);
      fd.append('latitude', Number(loc.lat) || 0);
      fd.append('longitude', Number(loc.lng) || 0);
      fd.append('address', loc.address || 'Coordinates supplied');
      fd.append('description', desc || 'No description');
      const { data } = await createReport(fd);
      setSubmitted(data.id);
    } catch (e) {
      setError(e?.response?.data?.detail || 'The Python API rejected the report.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) return <div className="form-page"><div className="success-card"><div className="success-icon"><i className="bi bi-check-lg" /></div><div className="eyebrow">REPORT SUBMITTED</div><h1>Your report is on its way.</h1><p>The report was created using the Python road-damage detection service.</p><div className="report-id">{submitted}</div><div className="d-flex justify-content-center gap-2 mt-4"><button className="btn btn-primary" onClick={() => nav(`/reports/${submitted}`)}>View Report</button><button className="btn btn-outline-secondary" onClick={() => nav('/dashboard')}>Dashboard</button></div></div></div>;

  return <div className="form-page"><div className="page-header"><div><div className="eyebrow">REPORT DAMAGE</div><h1>Create a road issue report</h1><p>Validate the image first, then run real Python road-damage detection.</p></div></div><div className="stepper">{['Image','Location','Description','AI Analysis','Submit'].map((x,i)=><div className={step>i+1?'done':step===i+1?'active':''} key={x}><span>{i+1}</span><small>{x}</small></div>)}</div>{error&&<div className="alert alert-danger">{error}</div>}<div className="panel form-panel">
    {step===1&&<><div className="panel-head"><div><h5>Upload road image</h5><p>Upload a real road/street photograph. Screenshots and unrelated images will be rejected.</p></div></div><ImageUploader value={image} onChange={setImage}/><div className="text-end mt-4"><button className="btn btn-primary" disabled={!image} onClick={()=>setStep(2)}>Continue <i className="bi bi-arrow-right ms-2" /></button></div></>}
    {step===2&&<><div className="panel-head"><div><h5>Where is the damage?</h5><p>Use browser location or enter coordinates manually.</p></div><button className="btn btn-outline-primary" onClick={locate}><i className="bi bi-crosshair me-2" />Detect My Location</button></div><div className="row g-3"><div className="col-md-6"><label>Latitude</label><input className="form-control" value={loc.lat} onChange={e=>setLoc({...loc,lat:e.target.value})}/></div><div className="col-md-6"><label>Longitude</label><input className="form-control" value={loc.lng} onChange={e=>setLoc({...loc,lng:e.target.value})}/></div><div className="col-12"><label>Address / landmark</label><input className="form-control" value={loc.address} onChange={e=>setLoc({...loc,address:e.target.value})} placeholder="e.g. Main Road, Ahmedabad"/></div></div><div className="form-actions"><button className="btn btn-outline-secondary" onClick={()=>setStep(1)}>Back</button><button className="btn btn-primary" onClick={()=>setStep(3)}>Continue</button></div></>}
    {step===3&&<><div className="panel-head"><div><h5>Describe the damage</h5><p>Add anything useful about the location or road condition.</p></div></div><textarea className="form-control description" rows="7" maxLength="500" value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Describe the road damage..."/><div className="text-muted small mt-2">{desc.length}/500</div><div className="form-actions"><button className="btn btn-outline-secondary" onClick={()=>setStep(2)}>Back</button><button className="btn btn-primary" onClick={()=>setStep(4)}>Continue</button></div></>}
    {step===4&&<><div className="panel-head"><div><h5>Real Python AI analysis</h5><p>First validates whether the upload is a road image, then runs the configured road-damage YOLO model.</p></div><span className="badge bg-dark">FASTAPI · YOLO</span></div>{loading?<div className="analysis-loading"><div className="spinner-border"/><h5>Validating and analyzing image...</h5><p>Road-image validation → YOLO detection → severity estimate</p></div>:<div className="analysis-start"><i className="bi bi-cpu"/><h4>Ready to analyze</h4><p>No random fallback is used. An unrelated image will be rejected.</p><button className="btn btn-primary" onClick={analyze}>Analyze Road Image</button></div>}<div className="form-actions"><button className="btn btn-outline-secondary" onClick={()=>setStep(3)}>Back</button></div></>}
    {step===5&&result&&<><div className="panel-head"><div><h5>Review analysis</h5><p>Only a genuine YOLO damage detection can be submitted as a report.</p></div></div><DetectionResult result={result} image={image.url}/><div className="review-grid mt-4"><img src={image.url} alt="Uploaded"/><div><div className="review-row"><span>Damage</span><b>{result.damage}</b></div><div className="review-row"><span>Severity</span><b>{result.severity}</b></div><div className="review-row"><span>Confidence</span><b>{result.confidence}%</b></div><div className="review-row"><span>Road validation</span><b>{result.road_valid ? `${Math.round((result.road_confidence||0)*100)}%` : 'Rejected'}</b></div><div className="review-row"><span>Location</span><b>{loc.address||'Coordinates supplied'}</b></div></div></div><div className="form-actions"><button className="btn btn-outline-secondary" onClick={()=>setStep(4)}>Analyze Again</button><button className="btn btn-primary" disabled={loading||!canSubmit} onClick={submit}>{loading?'Submitting...':<><i className="bi bi-send me-2"/>Submit Verified Damage</>}</button></div></>}
  </div></div>;
}
