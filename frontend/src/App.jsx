import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { getDefaultRouteForRole, useAuth } from './context/AuthContext.jsx';
import BookAppointmentPage from './pages/BookAppointmentPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel.jsx'));

const ROLE_ALLOWED_PREFIXES = {
  patient: ['/book', '/my-appointments'],
  doctor: ['/doctor'],
};

export function resolvePostLoginDestination(role, fromPathname) {
  const allowedPrefixes = ROLE_ALLOWED_PREFIXES[role] || [];
  if (typeof fromPathname === 'string' && allowedPrefixes.some((prefix) => fromPathname.startsWith(prefix))) {
    return fromPathname;
  }
  return getDefaultRouteForRole(role);
}

function AppLayout() {
  return (
    <div className="workspace-layout">
      <a className="skip-link visually-hidden" href="#main-content">Skip to main content</a>
      <NavBar />
      <main className="workspace-main" id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}

function LoginRoute() {
  const { token, role } = useAuth();
  const location = useLocation();

  if (token) {
    const destination = resolvePostLoginDestination(role, location.state?.from?.pathname);
    return <Navigate to={destination} replace />;
  }

  return <LoginPage />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginRoute />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
            <Route path="/book" element={<BookAppointmentPage />} />
            <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
            <Route
              path="/doctor"
              element={
                <Suspense fallback={<div className="route-loading" role="status">Loading doctor workspace…</div>}>
                  <DoctorPanel />
                </Suspense>
              }
            />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
