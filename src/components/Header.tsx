import { Menu, Moon, ShoppingBag, Sun, User, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { isSafeUrl, isValidImageSrc } from '../lib/crypto';
import type { NavMenuItem, RouteName } from '../types/store';

export function Header() {
  const { state, route, navigate, theme, toggleTheme, bagCount, setDrawerOpen, currentUser } =
    useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = state.headerCms.menuItems.filter(
    (item) => item.visible && item.target !== 'admin'
  );

  const handleNavClick = (item: NavMenuItem) => {
    setMobileOpen(false);
    if (item.type === 'external') {
      if (isSafeUrl(item.target)) {
        window.open(item.target, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    if (item.type === 'hash') {
      navigate('home', { hash: item.target });
      return;
    }
    const targetRoute = item.target as RouteName;
    navigate(targetRoute);
  };

  const hasValidLogo =
    Boolean(state.headerCms.logoImage) && isValidImageSrc(state.headerCms.logoImage);

  return (
    <header className="site-header" id="site-header">
      <div className="container header-inner header-3zone">
        <button
          type="button"
          className="brand-lockup brand-btn"
          aria-label={`${state.headerCms.wordmark} Home`}
          onClick={() => {
            setMobileOpen(false);
            navigate('home');
          }}
        >
          {hasValidLogo ? (
            <img
              src={state.headerCms.logoImage}
              alt={state.headerCms.wordmark}
              className="brand-logo-img"
              referrerPolicy="no-referrer"
            />
          ) : (
            <svg
              className="brand-mark"
              width="24"
              height="15"
              viewBox="0 0 28 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 16L10.5 3L16 11.5L19.5 6.5L26 16H2Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          )}
          <span className="brand-wordmark">{state.headerCms.wordmark}</span>
        </button>

        <nav className="header-nav-links" aria-label="Primary">
          {visibleItems.map((item) => {
            const isActive = item.type === 'route' && item.target === route;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link nav-link-btn${isActive ? ' is-active' : ''}`}
                onClick={() => handleNavClick(item)}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle color theme"
            title="Switch light or dark theme"
            onClick={toggleTheme}
          >
            {theme === 'light' ? <Moon size={17} strokeWidth={1.8} /> : <Sun size={17} strokeWidth={1.8} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={currentUser ? 'Open account dashboard' : 'Sign in'}
            title={currentUser ? currentUser.name : 'Sign in'}
            onClick={() => navigate(currentUser ? 'account' : 'auth')}
          >
            <User size={17} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            className="icon-btn bag-trigger"
            id="bag-trigger"
            aria-label="Open order bag"
            onClick={() => setDrawerOpen(true)}
          >
            <ShoppingBag size={17} strokeWidth={1.8} />
            <span className="bag-count" id="bag-count">
              {bagCount}
            </span>
          </button>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={18} strokeWidth={1.8} /> : <Menu size={18} strokeWidth={1.8} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav-panel">
          {visibleItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mobile-nav-link"
              onClick={() => handleNavClick(item)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="mobile-nav-link"
            onClick={() => {
              setMobileOpen(false);
              navigate(currentUser ? 'account' : 'auth');
            }}
          >
            {currentUser ? 'My Account' : 'Sign In / Sign Up'}
          </button>
        </div>
      )}
    </header>
  );
}
