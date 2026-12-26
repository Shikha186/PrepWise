import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <div className="nav-inner">
        <NavLink to="/" className="brand">PrepWise</NavLink>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/dashboard" end>Dashboard</NavLink>
          <NavLink to="/resume">Resume</NavLink>
          <NavLink to="/interviews" end>History</NavLink>
        </nav>
        <div className="nav-right">
          <NavLink to="/pricing" className="credit-pill" title="Buy more credits">
            <strong>{user.credits}</strong> {user.credits === 1 ? 'credit' : 'credits'}
          </NavLink>
          <button
            className="btn-link"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
