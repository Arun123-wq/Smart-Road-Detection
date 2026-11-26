import { reports as demoReports } from '../data/mockData';

export const getStoredReports = () => {
  try { return JSON.parse(localStorage.getItem('smartroad_reports') || '[]'); }
  catch { return []; }
};

export const getAllDemoReports = () => [...getStoredReports(), ...demoReports];

export const saveReportLocal = (report) => {
  const current = getStoredReports();
  localStorage.setItem('smartroad_reports', JSON.stringify([report, ...current]));
  return report;
};

export const makeDemoAnalysis = () => {
  const results = [
    { damage: 'Pothole', severity: 'High', confidence: 94 },
    { damage: 'Longitudinal Crack', severity: 'Medium', confidence: 91 },
    { damage: 'Transverse Crack', severity: 'Low', confidence: 88 },
    { damage: 'Alligator Crack', severity: 'Critical', confidence: 96 },
  ];
  const r = results[Math.floor(Math.random() * results.length)];
  return {
    ...r,
    confidence: r.confidence,
    mode: 'demo',
    detections: [{ label: r.damage, confidence: r.confidence / 100, bbox: [0.24, 0.30, 0.62, 0.57] }],
    note: 'Demo fallback result. Connect the Python FastAPI service and a trained best.pt model for real YOLO inference.'
  };
};
