import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Login.css';

const zones = {
  admin: {
    title: 'Admin Login',
    sub: 'Sign in to access the Admin Control Panel',
    icon: 'bi-person-gear',
    email: 'Enter your email',
    btn: 'Sign In as Admin',
    dest: '/admin'
  },
  doctor: {
    title: 'Doctor Login',
    sub: 'Access your appointments and patient records',
    icon: 'bi-heart-pulse-fill',
    email: 'Enter your email',
    btn: 'Sign In as Doctor',
    dest: '/doctor'
  },
  patient: {
    title: 'Patient Login',
    sub: 'View your appointments, prescriptions & records',
    icon: 'bi-person-heart',
    email: 'Enter your email',
    btn: 'Sign In as Patient',
    dest: '/patient'
  }
};

const Login = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role');
  const validRole = zones[initialRole] ? initialRole : 'admin';

  const [curZone, setCurZone] = useState(validRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(''); 
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, user } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') navigate('/admin');
      if (user.role === 'doctor') navigate('/doctor');
      if (user.role === 'patient') navigate('/patient');
    }
  }, [user, navigate]);

  const handleZoneChange = (zone) => {
    setCurZone(zone);
    setEmail('');
    setPassword('');
    setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await login(email, password, curZone);
    if (res.success) {
      navigate(zones[curZone].dest);
    } else {
      setError(res.message);
      setLoading(false);
    }
  };

  const cfg = zones[curZone];

  return (
    <div className="login-container">
      {/* LEFT */}
      <div className="login-left">
        <div className="geo geo1"></div>
        <div className="geo geo2"></div>
        <div className="geo geo3"></div>
        <div className="hospital-icon"><i className="bi bi-hospital-fill"></i></div>
        <h1>Smart Hospital<br/><span>Operations &</span><br/>Patient Engagement</h1>
        <p>A unified digital platform connecting administrators, doctors and patients for seamless healthcare delivery.</p>
        <ul className="feature-list">
          <li><div className="fi"><i className="bi bi-calendar-check-fill"></i></div> Online appointment booking & scheduling</li>
          <li><div className="fi"><i className="bi bi-file-medical-fill"></i></div> Digital prescriptions & consultation records</li>
          <li><div className="fi"><i className="bi bi-chat-dots-fill"></i></div> Real-time doctor–patient messaging</li>
          <li><div className="fi"><i className="bi bi-bar-chart-fill"></i></div> Reports, analytics & billing management</li>
          <li><div className="fi"><i className="bi bi-shield-lock-fill"></i></div> Secure role-based access control</li>
        </ul>
        <div className="badges">
          <div className="zone-badge"><i className="bi bi-person-gear"></i> Admin Zone</div>
          <div className="zone-badge"><i className="bi bi-heart-pulse-fill"></i> Doctor Zone</div>
          <div className="zone-badge"><i className="bi bi-person-heart"></i> Patient Zone</div>
        </div>
      </div>

      {/* RIGHT */}
      <div className="login-right">
        <div className="login-right-inner">
          {/* Professional Role Selector */}
          <div className="zone-tabs-container">
            <div className="zone-tabs">
              {Object.keys(zones).map(z => (
                <button 
                  key={z}
                  type="button"
                  className={`zone-tab ${curZone === z ? 'active' : ''}`} 
                  onClick={() => handleZoneChange(z)}
                >
                  <i className={`bi ${zones[z].icon}`}></i>
                  <span>{z.charAt(0).toUpperCase() + z.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="login-header-section">
            <div className="role-icon-new">
              <div className="ri-inner"><i className={`bi ${cfg.icon}`}></i></div>
            </div>
            <h2 className="login-title-new">{cfg.title}</h2>
            <p className="login-sub-new">{cfg.sub}</p>
          </div>

          {error && (
            <div className="alert-new fade-in">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <span>{error}</span>
            </div>
          )}

        <form onSubmit={handleLogin} autoComplete="off">
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-icon">
              <i className="bi bi-envelope-fill icon"></i>
              <input 
                type="email" 
                className="form-control" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={cfg.email}
                autoComplete="off"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-icon">
              <i className="bi bi-lock-fill icon"></i>
              <input 
                type={showPw ? 'text' : 'password'} 
                className="form-control" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="new-password"
                required
              />
              <button type="button" className="toggle-pw" onClick={() => setShowPw(!showPw)}>
                <i className={`bi ${showPw ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`}></i>
              </button>
            </div>
            <a href="#" className="forgot-link">Forgot Password?</a>
          </div>
          <div style={{clear:'both'}}></div>

          <button type="submit" className="btn-login" disabled={loading}>
            {loading ? (
              <><span className="spinner-border spinner-border-sm me-2"></span> Authenticating…</>
            ) : (
              <><i className="bi bi-box-arrow-in-right"></i> {cfg.btn}</>
            )}
          </button>
        </form>

        <div className="divider">or continue with</div>

        <div className="social-auth">
          <button type="button" className="btn-social">
            <i className="bi bi-google"></i> Google
          </button>
          <button type="button" className="btn-social">
            <i className="bi bi-apple"></i> Apple
          </button>
        </div>

        <div className="register-row">
          {curZone === 'patient' ? (
            <>New patient? <a href="/register">Create an account</a></>
          ) : (
            <span className="text-muted" style={{fontSize:'.75rem'}}>
              Contact hospital administration for staff access
            </span>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
