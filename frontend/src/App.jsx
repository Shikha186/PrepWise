import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Auth from './pages/Auth.jsx';
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import History from './pages/History.jsx';
import InterviewRoom from './pages/InterviewRoom.jsx';
import NewInterview from './pages/NewInterview.jsx';
import Pricing from './pages/Pricing.jsx';
import Result from './pages/Result.jsx';
import Resume from './pages/Resume.jsx';

export default function App() {
  const { user } = useAuth();
  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Auth mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <Auth mode="register" />} />
        <Route path="/" element={<Home />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/resume" element={<Resume />} />
          <Route path="/interviews" element={<History />} />
          <Route path="/interviews/new" element={<NewInterview />} />
          <Route path="/interviews/:id" element={<InterviewRoom />} />
          <Route path="/interviews/:id/result" element={<Result />} />
          <Route path="/pricing" element={<Pricing />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
