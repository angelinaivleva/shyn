import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, CursorDot, PageTransition, RoleBadge, useToast } from '../design';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, useI18n } from '../i18n';

const navClass = ({ isActive }) => (isActive ? 'active' : undefined);

function LanguageSwitch({ className }) {
  const { t, lang, setLang } = useI18n();
  return (
    <div role="group" aria-label={t('layout.language')} className={`lang-switch mono ${className || ''}`}>
      {LANGUAGES.map(({ code, label, name }) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={name}
          aria-pressed={lang === code}
          className="lang-switch__btn"
          onClick={() => setLang(code)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function Layout() {
  const { t } = useI18n();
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
    toast.success(t('layout.loggedOut'));
    navigate('/');
  };

  return (
    <>
      <a href="#main" className="visually-hidden-focusable">
        {t('layout.skip')}
      </a>
      <CursorDot />
      <header className="site-header">
        <div className="container row">
          <Link to="/" className="site-header__brand" aria-label={t('layout.home')}>
            <span className="display">SHYN</span>{' '}
            <span className="mono caption" lang="kk">{t('layout.tagline')}</span>
          </Link>
          <button
            type="button"
            className="menu-toggle mono"
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? t('layout.close') : t('layout.menu')}
          </button>
          <nav id="site-nav" className="site-nav" data-open={open ? 'true' : 'false'} aria-label={t('layout.mainNav')}>
            <NavLink to="/trips" className={navClass}>
              {t('layout.trips')}
            </NavLink>
            {user && (
              <NavLink to="/me" className={navClass}>
                {t('layout.me')}
              </NavLink>
            )}
            {isRole('GUIDE', 'ADMIN') && (
              <NavLink to="/studio" className={navClass}>
                {t('layout.studio')}
              </NavLink>
            )}
            {isRole('ADMIN') && (
              <NavLink to="/admin" className={navClass}>
                {t('layout.admin')}
              </NavLink>
            )}
            {user ? (
              <span className="row">
                <span className="mono">{user.displayName}</span>
                <RoleBadge role={user.role} />
                <Button variant="ghost" onClick={handleLogout}>
                  {t('layout.logout')}
                </Button>
              </span>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>
                  {t('layout.login')}
                </NavLink>
                <NavLink to="/register" className={navClass}>
                  {t('layout.register')}
                </NavLink>
              </>
            )}
            <LanguageSwitch />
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
          <span className="mono caption">{t('layout.footer')}</span>
        </div>
      </footer>
    </>
  );
}
