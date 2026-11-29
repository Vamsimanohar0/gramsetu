import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Landmark,
  Loader2,
  Lock,
  LogIn,
  User,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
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

      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="login-emblem" aria-hidden="true">
              <Landmark size={26} />
            </div>
            <div className="login-logo">
              <h1>
                Gram<span>Setu</span>
              </h1>
            </div>
            <p className="login-subtitle">Panchayath Official Portal Login</p>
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
        </div>
      </div>
    </div>
  );
}
