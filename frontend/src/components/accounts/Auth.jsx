import React, { useState, useEffect } from 'react';
import './Auth.css';
import clgLogo from '../../assets/clg_logo_rembg.png';

const API_BASE = (import.meta.env && import.meta.env.VITE_API_BASE)
  ? import.meta.env.VITE_API_BASE
  : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? '' : 'http://localhost:8000');

export default function Auth({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    register_number: '',
    password: '',
    confirm_password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [nonFieldErrors, setNonFieldErrors] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);

  // Features carousel data for left brand panel
  const features = [
    {
      title: "Resume Intelligence",
      description: "Extract hidden insights, analyze keywords, and instantly score your resume against dream roles.",
      icon: (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      )
    },
    {
      title: "Communication Coaching",
      description: "Analyze your speaking pace, confidence markers, and vocabulary using interactive voice models.",
      icon: (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="23" />
          <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
      )
    },
    {
      title: "Interview Preparation",
      description: "Engage in lifelike mock technical and behavioral interviews with responsive, context-aware AI interviewers.",
      icon: (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      )
    },
    {
      title: "Skill-Gap Analysis",
      description: "Receive personalized, step-by-step learning roadmaps tailored specifically to bridge gaps to your target job profiles.",
      icon: (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      )
    }
  ];

  // Rotate carousel features
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field-specific error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setNonFieldErrors('');
  };

  const validateForm = () => {
    const newErrors = {};
    if (isLogin) {
      if (!formData.register_number.trim()) {
        newErrors.register_number = 'Register number is required';
      }
      if (!formData.password) {
        newErrors.password = 'Password is required';
      }
    } else {
      if (!formData.username.trim()) {
        newErrors.username = 'Username is required';
      }
      if (!formData.email.trim()) {
        newErrors.email = 'Email address is required';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
      if (!formData.register_number.trim()) {
        newErrors.register_number = 'Register number is required';
      }
      if (!formData.password) {
        newErrors.password = 'Password is required';
      }
      if (formData.password !== formData.confirm_password) {
        newErrors.confirm_password = 'Passwords do not match';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;



    setIsLoading(true);
    setNonFieldErrors('');

    const endpoint = isLogin ? `${API_BASE}/api/auth/login/` : `${API_BASE}/api/auth/register/`;
    const payload = isLogin
      ? { register_number: formData.register_number, password: formData.password }
      : {
        username: formData.username,
        email: formData.email,
        register_number: formData.register_number,
        password: formData.password,
        confirm_password: formData.confirm_password,
      };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        // Success
        onAuthSuccess(data);
      } else {
        // Validation/auth errors
        if (response.status === 401 || response.status === 400) {
          if (data.detail) {
            setNonFieldErrors(data.detail);
          } else {
            // Map keys of backend errors
            const apiErrors = {};
            Object.keys(data).forEach((key) => {
              if (Array.isArray(data[key])) {
                apiErrors[key] = data[key][0];
              } else if (typeof data[key] === 'string') {
                apiErrors[key] = data[key];
              } else {
                apiErrors[key] = JSON.stringify(data[key]);
              }
            });
            setErrors(apiErrors);
          }
        } else {
          setNonFieldErrors('An unexpected error occurred. Please try again.');
        }
      }
    } catch (err) {
      setNonFieldErrors('Failed to connect to server. Please check your connection.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = (loginMode) => {
    if (loginMode === isLogin) return;
    setIsLogin(loginMode);
    setFormData({
      username: '',
      email: '',
      register_number: '',
      password: '',
      confirm_password: '',
    });
    setErrors({});
    setNonFieldErrors('');
  };

  return (
    <div className="auth-container">
      <div className="institution-banner">
        <div className="institution-banner-crest">
          <img src={clgLogo} alt="College Logo" style={{ width: '48px', height: 'auto', objectFit: 'contain' }} />
        </div>
        <div className="institution-banner-text">
          <h2>Ramco Institute of Technology</h2>
          <p className="institution-banner-sub">(An Autonomous Institution)</p>
          <p className="institution-banner-detail">Approved By AICTE, New Delhi &amp; Affiliated to Anna University</p>
          <p className="institution-banner-detail">NAAC Accredited with 'A+' Grade &amp; An ISO 9001:2015 Certified Institution</p>
          <p className="institution-banner-detail">Rajapalayam, Tamil Nadu, India - 626 117.</p>
        </div>
      </div>
      <div className="auth-card">
        {/* Left Branded Panel */}
        <div className="auth-brand-panel">
          <div className="brand-header">
            <div className="brand-logo-container">
              <svg className="brand-logo-svg" viewBox="0 0 64 64" fill="none">
                <circle cx="32" cy="32" r="30" fill="url(#brandGradient)" opacity="0.15" />
                <circle cx="32" cy="32" r="24" stroke="url(#brandGradient)" strokeWidth="2" />
                <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="url(#brandGradient)" strokeWidth="3" strokeLinecap="round" />
                <circle cx="32" cy="36" r="3" fill="#E6DED8" />
                <path d="M26 44H38" stroke="url(#brandGradient)" strokeWidth="3" strokeLinecap="round" />
                <path d="M29 20L32 16L35 20" stroke="url(#brandGradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <defs>
                  <linearGradient id="brandGradient" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E6DED8" />
                    <stop offset="100%" stopColor="#C4B7AC" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <span className="brand-name">Learn2Lead AI</span>
          </div>

          <div className="brand-body">
            <h1 className="brand-preposition">
              Agentic Career Development
            </h1>
            <p className="brand-description">
              Learn2Lead AI is an Agentic AI-powered Career Development Platform that combines resume intelligence,
              communication coaching, interview preparation, skill-gap analysis, and personalized learning roadmaps
              to improve students' placement readiness.
            </p>
          </div>

          {/* Feature Showcase Carousel */}
          <div className="brand-carousel">
            <div className="carousel-track">
              {features.map((feature, idx) => (
                <div
                  key={idx}
                  className={`carousel-slide ${idx === activeFeature ? 'active' : ''}`}
                >
                  <div className="feature-icon">{feature.icon}</div>
                  <div className="feature-text">
                    <h3 className="feature-title">{feature.title}</h3>
                    <p className="feature-desc">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="carousel-dots">
              {features.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveFeature(idx)}
                  className={`carousel-dot ${idx === activeFeature ? 'active' : ''}`}
                  aria-label={`Show feature ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="auth-form-panel">
          <div className="auth-form-header">
            <div className="switcher-tabs">
              <button
                type="button"
                className={`switcher-tab ${isLogin ? 'active' : ''}`}
                onClick={() => toggleMode(true)}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`switcher-tab ${!isLogin ? 'active' : ''}`}
                onClick={() => toggleMode(false)}
              >
                Register
              </button>
              <div className={`switcher-pill ${isLogin ? 'left' : 'right'}`} />
            </div>
            <h2 className="form-title">
              {isLogin ? 'Welcome Back' : 'Create Student Account'}
            </h2>
            <p className="form-subtitle">
              {isLogin
                ? 'Enter your institutional credentials to continue your growth.'
                : 'Fill in the information below to register and unlock your custom dashboard.'}
            </p>
          </div>

          {nonFieldErrors && (
            <div className="error-alert">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{nonFieldErrors}</span>
            </div>
          )}

          <form className="auth-form-body" onSubmit={handleSubmit} noValidate>
            {!isLogin && (
              <>
                <div className="input-group">
                  <label htmlFor="username">Username</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={formData.username}
                      onChange={handleInputChange}
                      placeholder="e.g. john_doe"
                      disabled={isLoading}
                    />
                  </div>
                  {errors.username && <span className="field-error">{errors.username}</span>}
                </div>

                <div className="input-group">
                  <label htmlFor="email">Email Address</label>
                  <div className="input-wrapper">
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="e.g. john@university.edu"
                      disabled={isLoading}
                    />
                  </div>
                  {errors.email && <span className="field-error">{errors.email}</span>}
                </div>
              </>
            )}

            <div className="input-group">
              <label htmlFor="register_number">Register Number</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="register_number"
                  name="register_number"
                  value={formData.register_number}
                  onChange={handleInputChange}
                  placeholder="e.g. 9536-23-243-090"
                  disabled={isLoading}
                />
              </div>
              {errors.register_number && <span className="field-error">{errors.register_number}</span>}
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper" style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="••••••••"
                  disabled={isLoading}
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '16px',
                    color: '#8BA1A0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0
                  }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            {!isLogin && (
              <div className="input-group">
                <label htmlFor="confirm_password">Confirm Password</label>
                <div className="input-wrapper" style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirm_password"
                    name="confirm_password"
                    value={formData.confirm_password}
                    onChange={handleInputChange}
                    placeholder="••••••••"
                    disabled={isLoading}
                    style={{ paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '16px',
                      color: '#8BA1A0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0
                    }}
                    title={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
                {errors.confirm_password && <span className="field-error">{errors.confirm_password}</span>}
              </div>
            )}

            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? (
                <span className="spinner-loader"></span>
              ) : (
                <span>{isLogin ? 'Sign In' : 'Register'}</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
