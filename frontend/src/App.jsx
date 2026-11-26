import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';

import Home from './pages/Home';
import About from './pages/About';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ReportDamage from './pages/ReportDamage';
import Reports from './pages/Reports';
import ReportDetails from './pages/ReportDetails';
import MapPage from './pages/MapPage';
import Profile from './pages/Profile';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminReports from './pages/admin/AdminReports';
import AdminReportDetails from './pages/admin/AdminReportDetails';
import AdminMap from './pages/admin/AdminMap';
import Analytics from './pages/admin/Analytics';

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected user routes */}
      <Route element={<ProtectedRoute role="user" />}>
        <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/report" element={<ReportDamage />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/:id" element={<ReportDetails />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      {/* Protected admin routes */}
      <Route element={<ProtectedRoute role="admin" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/reports/:id" element={<AdminReportDetails />} />
          <Route path="/admin/map" element={<AdminMap />} />
          <Route path="/admin/analytics" element={<Analytics />} />
        </Route>
      </Route>

      {/* 404 */}
      <Route
        path="*"
        element={
          <>
            <Navbar />
            <div className="page-wrap text-center py-5">
              <h1>404</h1>
              <p>Page not found.</p>
            </div>
          </>
        }
      />
    </Routes>
  );
}
