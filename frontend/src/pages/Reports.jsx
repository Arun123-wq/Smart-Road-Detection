import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { reports as demoReports } from '../data/mockData';
import { getReports } from '../services/api';
import { getAllDemoReports } from '../services/demo';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

export default function Reports() {
  const [q,setQ]=useState(''); const [filter,setFilter]=useState('All'); const [all,setAll]=useState(getAllDemoReports());
  const refresh = async () => { try { const r=await getReports(); setAll([...(r.data.reports||[]), ...getAllDemoReports()]); } catch { setAll(getAllDemoReports()); } };
  const source=all.length?all:demoReports;
  const list=useMemo(()=>source.filter(r=>(filter==='All'||r.status===filter)&&`${r.id} ${r.damage} ${r.location}`.toLowerCase().includes(q.toLowerCase())),[source,filter,q]);
  return <div className="dashboard-page"><div className="page-header"><div><div className="eyebrow">MY REPORTS</div><h1>Road issue history</h1><p>Search, filter and open your submitted reports.</p></div><div className="d-flex gap-2"><button className="btn btn-outline-secondary" onClick={refresh}><i className="bi bi-arrow-clockwise me-2"/>Refresh</button><Link className="btn btn-primary" to="/report"><i className="bi bi-plus-lg me-2"/>New Report</Link></div></div><div className="panel"><div className="filters"><div className="search-box"><i className="bi bi-search"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search reports..."/></div><select className="form-select" value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{['Pending','AI Verified','Assigned','In Progress','Resolved','Rejected'].map(x=><option key={x}>{x}</option>)}</select></div>{list.length?<div className="table-responsive"><table className="table align-middle reports-table"><thead><tr><th>Report</th><th>Damage</th><th>Severity</th><th>Location</th><th>Date</th><th>Status</th><th/></tr></thead><tbody>{list.map(r=><tr key={r.id}><td><b>{r.id}</b><small>{r.confidence}% confidence</small></td><td>{r.damage}</td><td><SeverityBadge severity={r.severity}/></td><td>{r.location}</td><td>{r.date}</td><td><StatusBadge status={r.status}/></td><td><Link className="btn btn-sm btn-light" to={`/reports/${r.id}`}>View</Link></td></tr>)}</tbody></table></div>:<EmptyState/>}</div></div>;
}
