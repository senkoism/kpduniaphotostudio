import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { AuthProvider, useAuth } from './data/auth';
import { DASHBOARD_ENTITY_KEYS, ENTITIES, type EntityKey } from './data/entities';
import { DBProvider } from './data/store';
import { Dashboard } from './pages/Dashboard';
import { EntityRoute } from './pages/EntityRoute';
import { Login } from './pages/Login';

function AppShell() {
  const { user } = useAuth();
  const location = useLocation();

  if (location.pathname === '/login') {
    return user ? <Navigate to="/dashboard" replace /> : <Login />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const segment = location.pathname.replace(/^\//, '');
  const matchedKey = DASHBOARD_ENTITY_KEYS.find((k) => k === segment) as EntityKey | undefined;
  const pageTitle = matchedKey ? ENTITIES[matchedKey].title : 'Dashboard';

  return (
    <Layout title={pageTitle}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        {DASHBOARD_ENTITY_KEYS.map((key) => (
          <Route key={key} path={`/${key}`} element={<EntityRoute entityKey={key} />} />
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
