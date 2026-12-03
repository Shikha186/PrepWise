import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

// Wraps every private page. No user -> redirect to login.
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Loading your account" />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <main className="page">
      <Outlet />
    </main>
  );
}
