import { Link } from 'react-router-dom';
import { ShieldCheck, Smartphone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="gs-footer">
      <div className="gs-container">
        <div className="gs-footer__grid">
          <div>
            <Link to="/" className="gs-navbar__logo">
              <img src="/gramsetu-logo.png" alt="GramSetu logo" />
              <div className="gs-navbar__brand">
                <span className="gs-navbar__title">
                  Gram<span>Setu</span>
                </span>
                <span className="gs-navbar__sub">Village Grievance Portal</span>
              </div>
            </Link>
            <p className="gs-footer__tagline">
              Connecting citizens to their local Panchayat for transparent grievance reporting and
              real-time status tracking.
            </p>
          </div>

          <div>
            <h4 className="gs-footer__heading">Portal</h4>
            <ul className="gs-footer__list">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/#how-it-works">How It Works</Link>
              </li>
              <li>
                <Link to="/#categories">Complaint Categories</Link>
              </li>
              <li>
                <Link to="/#faq">Help &amp; FAQ</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="gs-footer__heading">Citizen Services</h4>
            <ul className="gs-footer__list">
              <li>
                <Link to="/complaint">Register Complaint</Link>
              </li>
              <li>
                <Link to="/track">Track Complaint</Link>
              </li>
              <li>
                <Link to="/map">Public Complaint Map</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="gs-footer__heading">Administration</h4>
            <ul className="gs-footer__list">
              <li>
                <Link to="/admin/login">Panchayat Login</Link>
              </li>
              <li>
                <Link to="/admin/dashboard">Panchayat Dashboard</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="gs-footer__bottom">
          <p className="gs-footer__copy">
            &copy; {new Date().getFullYear()} GramSetu &middot; Village Grievance Management Portal
          </p>
          <div className="gs-footer__badges">
            <span className="gs-footer__badge">
              <ShieldCheck size={14} /> Privacy Protected
            </span>
            <span className="gs-footer__badge">
              <Smartphone size={14} /> Mobile Ready
            </span>
            <span className="gs-footer__badge">
              <MapPin size={14} /> Geo-Aware Reporting
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
