import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, CursorDot, PageTransition, RoleBadge, useToast } from '../design';
import { useAuth } from '../context/AuthContext';

const navClass = ({ isActive }) => (isActive ? 'active' : undefined);

export default function Layout() {
  const { user, isRole, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <>
      <a href="#main" className="visually-hidden-focusable">
        Skip to content
      </a>
      <CursorDot />
      <header className="site-header">
        <div className="container row">
          <Link to="/" className="site-header__brand" aria-label="Shyn, home">
            <span className="display">SHYN</span>{' '}
            <span className="mono caption">шың — peak</span>
          </Link>
          <button
            type="button"
            className="menu-toggle mono"
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
          <nav id="site-nav" className="site-nav" data-open={open ? 'true' : 'false'} aria-label="Main">
            <NavLink to="/trips" className={navClass}>
              Trips
            </NavLink>
            {user && (
              <NavLink to="/me" className={navClass}>
                My Expeditions
              </NavLink>
            )}
            {isRole('GUIDE', 'ADMIN') && (
              <NavLink to="/studio" className={navClass}>
                Guide Studio
              </NavLink>
            )}
            {isRole('ADMIN') && (
              <NavLink to="/admin" className={navClass}>
                Admin
              </NavLink>
            )}
            {user ? (
              <span className="row">
                <span className="mono">{user.displayName}</span>
                <RoleBadge role={user.role} />
                <Button variant="ghost" onClick={handleLogout}>
                  Logout
                </Button>
              </span>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>
                  Login
                </NavLink>
                <NavLink to="/register" className={navClass}>
                  Register
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="page">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>
      <footer className="site-footer">
        <div className="container row">
          <span className="mono caption">43.0567 N / 76.9876 E</span>
          <span className="mono caption">SHYN — Almaty mountain expeditions — Lia Xe, 2026</span>
        </div>
      </footer>
    </>
  );
}
