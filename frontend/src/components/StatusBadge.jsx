export default function StatusBadge({status}){return <span className={`badge-soft status-${status.toLowerCase().replaceAll(' ','-')}`}>{status}</span>}
