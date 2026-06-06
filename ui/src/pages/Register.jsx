import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './Login.css'; // Reuse login styles

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    if (e.target.name === 'phone') {
      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
      setFormData({ ...formData, phone: val });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      return setError('Passwords do not match');
    }
    setLoading(true);
    setError('');

    try {
      await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/auth/register', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        role: 'patient' // Forced to patient for public registration
      });
      setSuccess(true);
      setTimeout(() => navigate('/login?role=patient'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="geo geo1"></div>
        <div className="geo geo2"></div>
        <div className="geo geo3"></div>
        <div className="hospital-icon"><i className="bi bi-person-plus-fill"></i></div>
        <h1>Join Our<br/><span>Healthcare</span><br/>Community</h1>
        <p>Register today to book appointments, consult with doctors, and manage your health records in one secure place.</p>
        <ul className="feature-list">
          <li><div className="fi"><i className="bi bi-shield-check"></i></div> Secure & Private medical records</li>
          <li><div className="fi"><i className="bi bi-clock-history"></i></div> 24/7 Access to your health history</li>
          <li><div className="fi"><i className="bi bi-chat-heart"></i></div> Direct communication with specialists</li>
        </ul>
      </div>

      <div className="login-right">
        <div className="login-right-inner">
          <div className="role-icon">
            <div className="ri">
              <i className="bi bi-person-heart"></i>
            </div>
          </div>

          <div className="login-title">Create Account</div>
          <div className="login-sub">Register as a new patient to get started</div>

          {error && <div className="alert alert-danger p-2 text-sm" style={{ borderRadius: 8 }}>{error}</div>}
          {success && <div className="alert alert-success p-2 text-sm" style={{ borderRadius: 8 }}>Registration successful! Redirecting to login...</div>}

          <form onSubmit={handleRegister} autoComplete="off">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className="input-icon">
                <i className="bi bi-person-fill icon"></i>
                <input 
                  type="text" 
                  name="name"
                  className="form-control" 
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-icon">
                <i className="bi bi-envelope-fill icon"></i>
                <input 
                  type="email" 
                  name="email"
                  className="form-control" 
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  autoComplete="off"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className="input-icon">
                <i className="bi bi-telephone-fill icon"></i>
                <input 
                  type="text" 
                  name="phone"
                  className="form-control" 
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter 10-digit number"
                  maxLength="10"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-icon">
                <i className="bi bi-lock-fill icon"></i>
                <input 
                  type="password" 
                  name="password"
                  className="form-control" 
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div className="input-icon">
                <i className="bi bi-shield-lock-fill icon"></i>
                <input 
                  type="password" 
                  name="confirmPassword"
                  className="form-control" 
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={loading || success}>
              {loading ? (
                <><span className="spinner-border spinner-border-sm me-2"></span> Creating Account…</>
              ) : (
                <><i className="bi bi-person-plus-fill"></i> Register Now</>
              )}
            </button>
          </form>

          <div className="divider">or</div>

          <div className="register-row">
            Already have an account? <Link to="/login?role=patient">Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
