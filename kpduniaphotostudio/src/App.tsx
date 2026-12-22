import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { AuthProvider, useAccess, useAuth } from './data/auth';
import { DASHBOARD_ENTITY_KEYS, ENTITIES, type EntityKey } from './data/entities';
import { DBProvider } from './data/store';
import { Dashboard } from './pages/Dashboard';
import { EntityRoute } from './pages/EntityRoute';
import { LayananDetail } from './pages/LayananDetail';
import { Login } from './pages/Login';

function AppShell() {
  const { user } = useAuth();
  const { canView } = useAccess();
  const location = useLocation();

  if (location.pathname === '/login') {
    return user ? <Navigate to="/dashboard" replace /> : <Login />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isLayananDetail = location.pathname.startsWith('/layanan/');
  const segment = location.pathname.replace(/^\//, '');
  const matchedKey = DASHBOARD_ENTITY_KEYS.find((k) => k === segment) as EntityKey | undefined;
  const pageTitle = isLayananDetail
    ? 'Detail Layanan'
    : matchedKey
      ? ENTITIES[matchedKey].title
      : 'Dashboard';

  return (
    <Layout title={pageTitle}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route
          path="/layanan/:id"
          element={
            canView('layanan') ? <LayananDetail /> : <Navigate to="/dashboard" replace />
          }
        />
        <Route path="/detail_layanan_barang" element={<Navigate to="/layanan" replace />} />
        {DASHBOARD_ENTITY_KEYS.map((key) => (
          <Route
            key={key}
            path={`/${key}`}
            element={
              canView(key) ? <EntityRoute entityKey={key} /> : <Navigate to="/dashboard" replace />
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <DBProvider>
        <AuthProvider>
          <HashRouter>
            <AppShell />
          </HashRouter>
        </AuthProvider>
      </DBProvider>
    </ToastProvider>
  );
}
