import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  Landmark,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useAuth } from '../../context/AuthContext';
import '../../styles/admin-login.css';

export default function AdminLoginPage() {
  const { panchayath, loading, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Panchayath Login - GramSetu';
  }, []);

  if (!loading && panchayath) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-admin-login">
      <Navbar />

      <main className="login-shell-wrap">
        <div className="gs-container">
          <div className="login-split-frame">
            {/* LEFT GREEN VISUAL PANEL */}
            <aside className="login-side-panel" aria-label="Panchayat administration overview">
              <div className="login-side-decor" aria-hidden="true" />
              <div className="login-side-inner">
                <div className="login-side-brand">
                  <span className="login-side-mark">
                    <Landmark size={20} />
                  </span>
                  <span>GramSetu Administration</span>
                </div>

                <div className="login-side-pill">
                  <ShieldCheck size={14} />
                  <span>Authorized Panchayat Access</span>
                </div>

                <h1 className="login-side-title">
                  Panchayat Grievance
                  <br />
                  Review Portal
                </h1>
                <p className="login-side-desc">
                  Sign in with your assigned Panchayat credentials to review citizen complaints,
                  update resolution stages, and inspect village map locations.
                </p>

                <div className="login-side-highlights">
                  <div className="login-highlight-card active">
                    <span className="login-highlight-icon">
                      <ClipboardList size={17} />
                    </span>
                    <div>
                      <strong>Scoped Village Queue</strong>
                      <small>Access only complaints within your authorized Panchayat</small>
                    </div>
                  </div>
                  <div className="login-highlight-card">
                    <span className="login-highlight-icon">
                      <CheckCircle2 size={17} />
                    </span>
                    <div>
                      <strong>Transparent Status Updates</strong>
                      <small>Record official action notes visible in citizen tracking</small>
                    </div>
                  </div>
                  <div className="login-highlight-card">
                    <span className="login-highlight-icon">
                      <ShieldCheck size={17} />
                    </span>
                    <div>
                      <strong>Privacy Mode Enforcement</strong>
                      <small>Respects anonymous submissions and consented contact sharing</small>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* RIGHT WHITE LOGIN PANEL */}
            <section className="login-form-panel">
              <div className="login-card">
                <div className="login-header">
                  <span className="login-badge">Official Sign In</span>
                  <h2>Administrator Login</h2>
                  <p className="login-subtitle">
                    Enter your Panchayat username and password to open the dashboard.
                  </p>
                </div>

                {error && (
                  <div className="error-message" role="alert">
                    <AlertCircle size={17} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label htmlFor="username">
                      <User size={15} /> Username
                    </label>
                    <div className="input-group">
                      <span className="input-leading-icon">
                        <User size={16} />
                      </span>
                      <input
                        type="text"
                        id="username"
                        name="username"
                        placeholder="Enter username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="password">
                      <Lock size={15} /> Password
                    </label>
                    <div className="input-group">
                      <span className="input-leading-icon">
                        <Lock size={16} />
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="password"
                        name="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        id="togglePassword"
                        className="toggle-password"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="login-btn" disabled={submitting}>
                    {submitting ? <Loader2 size={17} className="gs-spin" /> : <LogIn size={17} />}
                    <span>{submitting ? 'Logging in...' : 'Login to Dashboard'}</span>
                  </button>
                </form>

                <p className="login-footer-note">
                  Citizens do not require a login account to register or track complaints.
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
