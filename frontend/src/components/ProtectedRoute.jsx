import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getDefaultRouteForRole, useAuth } from '../context/AuthContext.jsx';

function ProtectedRoute({ allowedRoles, children }) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token) {
    const redirectState = location.pathname && location.pathname !== '/'
      ? { from: { pathname: location.pathname, search: location.search } }
      : undefined;
    return <Navigate to="/" replace state={redirectState} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRouteForRole(role)} replace />;
  }

  return children ?? <Outlet />;
}

export default ProtectedRoute;
