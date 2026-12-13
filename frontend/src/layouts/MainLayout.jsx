import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShieldCheck, Ticket, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { SparkLogo } from '../components/common/SparkLogo';
import { Button } from '../components/common/Button';

export function MainLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminDashboard = location.pathname.startsWith('/admin');

  const handleSectionNav = (sectionId) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-spark-lime' : 'text-spark-muted hover:text-spark-text'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-spark-bg text-spark-text">
      <header className="sticky top-0 z-40 border-b border-spark-border/70 bg-spark-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <SparkLogo />

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            <button
              type="button"
              onClick={() => handleSectionNav('discover')}
              className="text-sm font-medium text-spark-muted hover:text-spark-text transition-colors"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => handleSectionNav('how-it-works')}
              className="text-sm font-medium text-spark-muted hover:text-spark-text transition-colors"
            >
              How it works
            </button>
            {isAdmin && (
              <NavLink to="/admin/events" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-spark-lime" />
                  Admin Dashboard
                </span>
              </NavLink>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {!isAdminDashboard && (
              <Link
                to="/bookings"
                className="inline-flex items-center gap-2 rounded-full border border-spark-border bg-spark-card/60 px-4 py-1.5 text-sm font-medium text-spark-text hover:border-spark-lime/70 hover:text-spark-lime transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime"
              >
                <Ticket className="h-4 w-4" />
                My tickets
              </Link>
            )}

            {isAuthenticated ? (
              <div className="flex items-center gap-2.5 pl-2 border-l border-spark-border">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-spark-muted">
                  <User className="h-3.5 w-3.5 text-spark-lime" />
                  {user?.name}
                </span>
                <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Log out">
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden rounded-lg p-2 text-spark-muted hover:bg-spark-card hover:text-spark-text focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-spark-border bg-spark-card px-4 py-4 space-y-3">
            <button
              type="button"
              onClick={() => handleSectionNav('discover')}
              className="block w-full text-left py-2 text-sm font-medium text-spark-text"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => handleSectionNav('how-it-works')}
              className="block w-full text-left py-2 text-sm font-medium text-spark-text"
            >
              How it works
            </button>
            {!isAdminDashboard && (
              <Link
                to="/bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 py-2 text-sm font-medium text-spark-text"
              >
                <Ticket className="h-4 w-4 text-spark-lime" />
                My tickets
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin/events"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 py-2 text-sm font-medium text-spark-lime"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
            <div className="pt-3 border-t border-spark-border flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <p className="text-xs text-spark-muted">Signed in as {user?.name}</p>
                  <Button variant="outline" size="sm" onClick={handleLogout}>
                    Logout
                  </Button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-spark-border/60 bg-spark-bg py-8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-spark-muted">
          <SparkLogo />
          <p>Good plans start here.</p>
          <p>© 2025 Spark Campus Events</p>
        </div>
      </footer>
    </div>
  );
}
