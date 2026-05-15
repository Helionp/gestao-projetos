import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth.store';
import AppLayout from './components/Layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Connections from './pages/admin/Connections';
import Panels from './pages/admin/Panels';
import Profiles from './pages/admin/Profiles';
import Users from './pages/admin/Users';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { isAuthenticated, isAdmin } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="admin/connections" element={<ProtectedRoute adminOnly><Connections /></ProtectedRoute>} />
          <Route path="admin/panels" element={<ProtectedRoute adminOnly><Panels /></ProtectedRoute>} />
          <Route path="admin/profiles" element={<ProtectedRoute adminOnly><Profiles /></ProtectedRoute>} />
          <Route path="admin/users" element={<ProtectedRoute adminOnly><Users /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
