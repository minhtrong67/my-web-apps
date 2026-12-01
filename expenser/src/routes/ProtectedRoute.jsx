import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import SplashScreen from '../components/ui/SplashScreen';

/** Gate for the signed-in app: signed-out visitors are sent to the login screen. */
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <SplashScreen />; // same splash as index.html, so there is no blank gap while auth restores
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}
