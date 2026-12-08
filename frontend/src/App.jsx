import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import BookAppointmentPage from './pages/BookAppointmentPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel.jsx'));

function AppLayout() {
  return (
    <div className="workspace-layout">
      <NavBar />
      <main className="workspace-main">
        <Outlet />
      </main>
    </div>
  );
}

function LoginRoute() {
  const { token, role } = useAuth();

  if (token) {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;
  }

  return <LoginPage />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginRoute />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
            <Route
              path="/doctor"
              element={
                <Suspense fallback={<div className="route-loading">Loading doctor tools…</div>}>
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
