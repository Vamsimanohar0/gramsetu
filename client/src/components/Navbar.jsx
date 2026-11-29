import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  FileText,
  Globe,
  House,
  Landmark,
  MapPin,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="gs-navbar-wrapper">
        <nav className="gs-navbar" aria-label="Main navigation">
          <NavLink to="/" className="gs-navbar__logo">
            <img src="/gramsetu-logo.png" alt="GramSetu logo" />
            <div className="gs-navbar__brand">
              <span className="gs-navbar__title">
                Gram<span>Setu</span>
              </span>
              <span className="gs-navbar__sub">Village Grievance Portal</span>
            </div>
          </NavLink>

          <ul className="gs-navbar__links">
            <li>
              <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
                <House size={15} strokeWidth={2} />
                <span>Home</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/complaint" className={({ isActive }) => (isActive ? 'active' : '')}>
                <FileText size={15} strokeWidth={2} />
                <span>Register Complaint</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/track" className={({ isActive }) => (isActive ? 'active' : '')}>
                <Search size={15} strokeWidth={2} />
                <span>Track Complaint</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/map" className={({ isActive }) => (isActive ? 'active' : '')}>
                <MapPin size={15} strokeWidth={2} />
                <span>Complaint Map</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/admin/login" className={({ isActive }) => (isActive ? 'active' : '')}>
                <Landmark size={15} strokeWidth={2} />
                <span>Panchayat Login</span>
              </NavLink>
            </li>
          </ul>

          <div className="gs-navbar__actions">
            <div className="gs-lang-pill">
              <Globe size={15} strokeWidth={2} aria-hidden="true" />
              <select
                id="languageSwitcher"
                aria-label="Select portal language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">EN</option>
                <option value="te">TE - తెలుగు</option>
                <option value="hi">HI - हिन्दी</option>
              </select>
            </div>

            <button
              type="button"
              className="gs-mobile-menu-btn"
              id="mobileMenuBtn"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              aria-label="Toggle Menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </header>

      <div
        className={`gs-mobile-overlay${menuOpen ? ' active' : ''}`}
        id="mobileOverlay"
        onClick={closeMenu}
      />
      <aside className={`gs-mobile-menu${menuOpen ? ' active' : ''}`} id="mobileMenu" aria-label="Mobile navigation">
        <div className="gs-mobile-menu-head">
          <span className="gs-navbar__title">
            Gram<span>Setu</span>
          </span>
          <button
            type="button"
            className="gs-mobile-menu-btn"
            style={{ display: 'inline-flex' }}
            aria-label="Close Menu"
            onClick={closeMenu}
          >
            <X size={18} />
          </button>
        </div>

        <NavLink to="/" end onClick={closeMenu} className={({ isActive }) => (isActive ? 'active' : '')}>
          <House size={18} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/complaint" onClick={closeMenu} className={({ isActive }) => (isActive ? 'active' : '')}>
          <FileText size={18} />
          <span>Register Complaint</span>
        </NavLink>
        <NavLink to="/track" onClick={closeMenu} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Search size={18} />
          <span>Track Complaint</span>
        </NavLink>
        <NavLink to="/map" onClick={closeMenu} className={({ isActive }) => (isActive ? 'active' : '')}>
          <MapPin size={18} />
          <span>Complaint Map</span>
        </NavLink>
        <NavLink to="/admin/login" onClick={closeMenu} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Landmark size={18} />
          <span>Panchayat Login</span>
        </NavLink>
      </aside>
    </>
  );
}
