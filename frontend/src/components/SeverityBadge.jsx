export default function SeverityBadge({severity}){return <span className={`badge-soft sev-${severity.toLowerCase()}`}><span className="dot"/>{severity}</span>}
