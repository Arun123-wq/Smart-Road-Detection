import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import SeverityBadge from './SeverityBadge';
import 'leaflet/dist/leaflet.css';

const markerStyle = (report) => {
  const confidence = Number(report.confidence || 0);
  const severity = String(report.severity || '').toLowerCase();
  if (confidence >= 90 || severity === 'critical') return { bg: '#dc2626', ring: '#991b1b' };
  if (confidence >= 75 || severity === 'high') return { bg: '#f97316', ring: '#c2410c' };
  if (confidence >= 50 || severity === 'medium') return { bg: '#eab308', ring: '#a16207' };
  return { bg: '#16a34a', ring: '#166534' };
};

const iconFor = (report) => {
  const { bg, ring } = markerStyle(report);
  return L.divIcon({
    className: 'smartroad-map-marker',
    html: `<span style="background:${bg};border-color:${ring};box-shadow:0 0 0 5px ${bg}33,0 4px 10px rgba(0,0,0,.25)"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -12],
  });
};

export default function MapView({ reports = [], height = '520px', admin = false }) {
  const validReports = reports.filter(r => Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lng)));
  const center = validReports.length ? [Number(validReports[0].lat), Number(validReports[0].lng)] : [22.9734, 78.6569];

  return <MapContainer center={center} zoom={validReports.length === 1 ? 13 : 5} style={{ height, width: '100%' }} scrollWheelZoom>
    <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    {validReports.map(r => <Marker key={r.id} position={[Number(r.lat), Number(r.lng)]} icon={iconFor(r)}>
      <Popup>
        <div className="map-popup">
          <b>{r.id}</b>
          <h6>{r.damage}</h6>
          <SeverityBadge severity={r.severity || 'Low'} />
          <p className="small mb-2 mt-2">
            Confidence: <b>{Number(r.confidence || 0)}%</b><br />
            {r.location || r.address}<br />
            Status: {r.status}
          </p>
          <Link to={`${admin ? '/admin/reports' : '/reports'}/${r.id}`} className="btn btn-sm btn-dark">View Details</Link>
        </div>
      </Popup>
    </Marker>)}
  </MapContainer>;
}
