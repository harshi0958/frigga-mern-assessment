import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/AuthContext.jsx";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/dashboard">
          <span className="brand-mark">F</span>
          <span>Frigga Cloud</span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/resources">Resources</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
        </nav>
        <div className="account-menu">
          <span className="account-name">{user?.name}</span>
          <button className="button button-quiet" onClick={handleLogout} type="button">
            Log out
          </button>
        </div>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
