import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import GuidePage from './pages/GuidePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import HivesListPage from './pages/hives/HivesListPage';
import HiveFormPage from './pages/hives/HiveFormPage';
import HiveDetailPage from './pages/hives/HiveDetailPage';
import QueensListPage from './pages/queens/QueensListPage';
import QueenFormPage from './pages/queens/QueenFormPage';
import QueenDetailPage from './pages/queens/QueenDetailPage';
import AssignmentsPage from './pages/AssignmentsPage';
import ChecksListPage from './pages/ChecksListPage';
import CheckFormPage from './pages/CheckFormPage';
import RankingPage from './pages/RankingPage';
import ProfilePage from './pages/ProfilePage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCatalogsPage from './pages/admin/AdminCatalogsPage';
import AdminAuditPage from './pages/admin/AdminAuditPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Javno dostupno */}
        <Route path="/" element={<HomePage />} />
        <Route path="/vodic" element={<GuidePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Zaštićeno (prijavljeni pčelar) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/kosnice" element={<HivesListPage />} />
          <Route path="/kosnice/nova" element={<HiveFormPage />} />
          <Route path="/kosnice/:id" element={<HiveDetailPage />} />
          <Route path="/kosnice/:id/izmena" element={<HiveFormPage />} />
          <Route path="/matice" element={<QueensListPage />} />
          <Route path="/matice/nova" element={<QueenFormPage />} />
          <Route path="/matice/:id" element={<QueenDetailPage />} />
          <Route path="/matice/:id/izmena" element={<QueenFormPage />} />
          <Route path="/dodele" element={<AssignmentsPage />} />
          <Route path="/kontrole" element={<ChecksListPage />} />
          <Route path="/kontrole/nova" element={<CheckFormPage />} />
          <Route path="/rang-lista" element={<RankingPage />} />
          <Route path="/profil" element={<ProfilePage />} />
        </Route>

        {/* Admin — zaštićeno i ulogom (requireAdmin) */}
        <Route element={<ProtectedRoute requireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/korisnici" element={<AdminUsersPage />} />
            <Route path="/admin/katalozi" element={<AdminCatalogsPage />} />
            <Route path="/admin/audit" element={<AdminAuditPage />} />
          </Route>
        </Route>

        {/* Nepoznata ruta -> početna */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
