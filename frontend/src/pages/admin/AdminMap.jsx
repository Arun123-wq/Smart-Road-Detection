import { useEffect, useMemo, useState } from 'react';
import MapView from '../../components/MapView';
import { reports, severities } from '../../data/mockData';
import { getReports } from '../../services/api';
import { getAllDemoReports } from '../../services/demo';

export default function AdminMap() {
  const [filter, setFilter] = useState('All');
  const [items, setItems] = useState(getAllDemoReports());

  useEffect(() => {
    getReports().then(({ data }) => setItems(data.reports || [])).catch(() => setItems(getAllDemoReports()));
  }, []);

  const list = useMemo(() => {
    if (filter === 'All') return items;
    if (filter === 'High confidence') return items.filter(r => Number(r.confidence || 0) >= 90);
    return items.filter(r => r.severity === filter);
  }, [items, filter]);

  const red = items.filter(r => Number(r.confidence || 0) >= 90 || r.severity === 'Critical').length;
  const orange = items.filter(r => Number(r.confidence || 0) >= 75 && Number(r.confidence || 0) < 90 || r.severity === 'High').length;
  const yellow = items.filter(r => Number(r.confidence || 0) >= 50 && Number(r.confidence || 0) < 75 || r.severity === 'Medium').length;
  const green = Math.max(0, items.length - red - orange - yellow);

  return <div className="dashboard-page"><div className="page-header"><div><div className="eyebrow">AUTHORITY MAP</div><h1>Road damage command map</h1><p>Marker color is driven by AI confidence/severity. ≥90% confidence or Critical severity is red.</p></div><select className="form-select compact-select" value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{severities.map(x=><option key={x}>{x}</option>)}<option>High confidence</option></select></div><div className="row g-3 mb-3"><div className="col-6 col-lg-3"><div className="priority red"><span>🔴 High risk / ≥90%</span><b>{red}</b></div></div><div className="col-6 col-lg-3"><div className="priority orange"><span>🟠 High / ≥75%</span><b>{orange}</b></div></div><div className="col-6 col-lg-3"><div className="priority yellow"><span>🟡 Medium / ≥50%</span><b>{yellow}</b></div></div><div className="col-6 col-lg-3"><div className="priority green"><span>🟢 Low</span><b>{green}</b></div></div></div><div className="admin-map-layout"><div className="panel map-panel"><MapView reports={list} height="650px" admin/></div><div className="priority-panel"><h5>Map legend</h5><div className="legend-row"><span className="legend-dot red-dot"/>Red — confidence ≥90% or Critical</div><div className="legend-row"><span className="legend-dot orange-dot"/>Orange — confidence ≥75% or High</div><div className="legend-row"><span className="legend-dot yellow-dot"/>Yellow — confidence ≥50% or Medium</div><div className="legend-row"><span className="legend-dot green-dot"/>Green — lower confidence / Low</div><hr/><small className="text-muted">Showing {list.length} mapped reports. Real reports come from FastAPI when available; demo reports are used only when the API is unavailable.</small></div></div></div>;
}
