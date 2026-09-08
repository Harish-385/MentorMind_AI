import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, Eye, EyeOff } from 'lucide-react';
import loginCardImg from '../../assets/login_card_img.png';

const API_BASE = (import.meta.env && import.meta.env.VITE_API_BASE)
  ? import.meta.env.VITE_API_BASE
  : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? '' : 'http://localhost:8000');

export default function PremiumSignUp({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [loginRole, setLoginRole] = useState('student'); // 'student' or 'staff'
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetMethod, setResetMethod] = useState('recovery_code'); // 'recovery_code' or 'email'
  const [emailOtpStep, setEmailOtpStep] = useState(1); // 1: email, 2: otp, 3: password
  const [resetToken, setResetToken] = useState('');
  // Form states
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    registerNumber: '',
    password: '',
    confirmPassword: '',
  });

  // Forgot password form states
  const [forgotFormData, setForgotFormData] = useState({
    registerNumber: '',
    recoveryCode: '',
    newPassword: '',
    confirmPassword: '',
    email: '',
    otp: '',
  });

  const [errors, setErrors] = useState({});
  const [forgotErrors, setForgotErrors] = useState({});
  const [nonFieldErrors, setNonFieldErrors] = useState('');
  const [forgotNonFieldErrors, setForgotNonFieldErrors] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    setNonFieldErrors('');
  };

  const handleForgotInputChange = (e) => {
    const { name, value } = e.target;
    setForgotFormData(prev => ({ ...prev, [name]: value }));
    if (forgotErrors[name]) {
      setForgotErrors(prev => ({ ...prev, [name]: '' }));
    }
    setForgotNonFieldErrors('');
    setForgotSuccess('');
  };

  const validateForm = () => {
    const newErrors = {};
    if (isLogin) {
      if (!formData.registerNumber.trim()) {
        newErrors.registerNumber = loginRole === 'student' ? 'Register number is required' : 'Employee ID is required';
      }
      if (!formData.password) newErrors.password = 'Password is required';
    } else {
      if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
      if (!formData.email.trim()) {
        newErrors.email = 'Email is required';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = 'Please enter a valid email';
      }
      if (!formData.registerNumber.trim()) newErrors.registerNumber = 'Register number is required';
      if (!formData.password) newErrors.password = 'Password is required';
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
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
    
    // Auto-generate username from first/last name for backend compatibility
    const usernamePayload = (formData.firstName + (formData.lastName ? formData.lastName : '')).toLowerCase().replace(/\s+/g, '');

    const payload = isLogin
      ? { register_number: formData.registerNumber, password: formData.password }
      : {
          username: usernamePayload,
          email: formData.email,
          first_name: formData.firstName,
          last_name: formData.lastName,
          register_number: formData.registerNumber,
          password: formData.password,
          confirm_password: formData.confirmPassword,
        };

    try {
      let response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (networkErr) {
        // Fallback to relative URL if explicit API_BASE host is unreachable
        const relativeEndpoint = isLogin ? '/api/auth/login/' : '/api/auth/register/';
        response = await fetch(relativeEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      let data = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        if (response.status === 502) {
          setNonFieldErrors('Server Unavailable (502 Bad Gateway). Please check if backend service is running.');
          setIsLoading(false);
          return;
        }
      }

      if (response.ok) {
        if (!isLogin && data.recovery_code) {
          alert(`IMPORTANT:\nPlease save your Recovery Code: ${data.recovery_code}\n\nYou will need this code to reset your password if you ever forget it. Do not share this code with anyone.`);
        }
        if (onAuthSuccess) onAuthSuccess(data);
      } else {
        if (response.status === 401 || response.status === 400) {
          if (data.detail) {
            setNonFieldErrors(data.detail);
          } else {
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
            if (apiErrors.register_number) {
                apiErrors.registerNumber = apiErrors.register_number;
                delete apiErrors.register_number;
            }
            if (apiErrors.confirm_password) {
                apiErrors.confirmPassword = apiErrors.confirm_password;
                delete apiErrors.confirm_password;
            }
            if (apiErrors.username) {
                setNonFieldErrors(`Username error: ${apiErrors.username} Try using a more unique First/Last name.`);
                delete apiErrors.username;
            }
            setErrors(apiErrors);
          }
        } else {
          setNonFieldErrors(data.detail || 'An unexpected error occurred. Please try again.');
        }
      }
    } catch (err) {
      setNonFieldErrors('Failed to connect to server. Please ensure backend server is running.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setNonFieldErrors('');
    try {
      const response = await fetch(`${API_BASE}/api/auth/google-login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();
      if (response.ok) {
        if (onAuthSuccess) onAuthSuccess(data);
      } else {
        setNonFieldErrors(data.detail || 'Google Login failed.');
      }
    } catch (err) {
      setNonFieldErrors('Failed to connect to server. Please check your connection.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (resetMethod === 'recovery_code') {
      const newErrors = {};
      if (!forgotFormData.registerNumber.trim()) newErrors.registerNumber = 'Register number is required';
      if (!forgotFormData.recoveryCode.trim()) newErrors.recoveryCode = 'Recovery code is required';
      if (!forgotFormData.newPassword) newErrors.newPassword = 'New password is required';
      if (forgotFormData.newPassword !== forgotFormData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }

      if (Object.keys(newErrors).length > 0) {
        setForgotErrors(newErrors);
        return;
      }

      setForgotLoading(true);
      setForgotNonFieldErrors('');
      setForgotSuccess('');

      try {
        const response = await fetch(`${API_BASE}/api/auth/reset-password-recovery/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            register_number: forgotFormData.registerNumber,
            recovery_code: forgotFormData.recoveryCode,
            new_password: forgotFormData.newPassword,
            confirm_password: forgotFormData.confirmPassword,
          })
        });
        const data = await response.json();
        if (response.ok) {
          setForgotSuccess('Password successfully reset! You can now log in.');
          setForgotFormData({ registerNumber: '', recoveryCode: '', newPassword: '', confirmPassword: '', email: '', otp: '' });
          setTimeout(() => {
            setIsForgotPassword(false);
            setForgotSuccess('');
          }, 3000);
        } else {
          setForgotNonFieldErrors(data.detail || 'Reset failed.');
        }
      } catch (err) {
        setForgotNonFieldErrors('Failed to connect to server.');
      } finally {
        setForgotLoading(false);
      }
    } else if (resetMethod === 'email') {
      if (emailOtpStep === 1) {
        if (!forgotFormData.email.trim()) {
          setForgotErrors({ email: 'Email is required' });
          return;
        }
        setForgotLoading(true);
        setForgotNonFieldErrors('');
        try {
          const res = await fetch(`${API_BASE}/api/auth/send-otp/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: forgotFormData.email })
          });
          const data = await res.json();
          if (res.ok) {
            setEmailOtpStep(2);
            setForgotSuccess('OTP sent to your email.');
          } else {
            setForgotNonFieldErrors(data.detail || 'Failed to send OTP.');
          }
        } catch (e) {
          setForgotNonFieldErrors('Failed to connect to server.');
        } finally {
          setForgotLoading(false);
        }
      } else if (emailOtpStep === 2) {
        if (!forgotFormData.otp.trim()) {
          setForgotErrors({ otp: 'OTP is required' });
          return;
        }
        setForgotLoading(true);
        setForgotNonFieldErrors('');
        setForgotSuccess('');
        try {
          const res = await fetch(`${API_BASE}/api/auth/verify-otp/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: forgotFormData.email, otp: forgotFormData.otp })
          });
          const data = await res.json();
          if (res.ok) {
            setResetToken(data.reset_token);
            setEmailOtpStep(3);
            setForgotSuccess('OTP verified. Set your new password.');
          } else {
            setForgotNonFieldErrors(data.detail || 'Invalid OTP.');
          }
        } catch (e) {
          setForgotNonFieldErrors('Failed to connect to server.');
        } finally {
          setForgotLoading(false);
        }
      } else if (emailOtpStep === 3) {
        if (!forgotFormData.newPassword) {
          setForgotErrors({ newPassword: 'New password is required' });
          return;
        }
        if (forgotFormData.newPassword !== forgotFormData.confirmPassword) {
          setForgotErrors({ confirmPassword: 'Passwords do not match' });
          return;
        }
        setForgotLoading(true);
        setForgotNonFieldErrors('');
        setForgotSuccess('');
        try {
          const res = await fetch(`${API_BASE}/api/auth/reset-password-otp/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reset_token: resetToken, new_password: forgotFormData.newPassword })
          });
          const data = await res.json();
          if (res.ok) {
            setForgotSuccess('Password successfully reset! You can now log in.');
            setForgotFormData({ registerNumber: '', recoveryCode: '', newPassword: '', confirmPassword: '', email: '', otp: '' });
            setEmailOtpStep(1);
            setTimeout(() => {
              setIsForgotPassword(false);
              setForgotSuccess('');
            }, 3000);
          } else {
            setForgotNonFieldErrors(data.detail || 'Reset failed.');
          }
        } catch (e) {
          setForgotNonFieldErrors('Failed to connect to server.');
        } finally {
          setForgotLoading(false);
        }
      }
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      registerNumber: '',
      password: '',
      confirmPassword: '',
    });
    setErrors({});
    setNonFieldErrors('');
  };

  return (
    <div className="min-h-screen bg-[#F7F3ED] flex items-center justify-center p-8 font-[system-ui,-apple-system,BlinkMacSystemFont,'SF_Pro_Display','Inter',sans-serif]">
      {/* Container - Reduced Size */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-[1100px] min-h-[680px] bg-white rounded-[32px] overflow-hidden flex relative"
        style={{
          boxShadow: '0 25px 60px rgba(0,0,0,.08)'
        }}
      >

        {/* LEFT PANEL */}
        <div className="w-[45%] relative overflow-hidden flex flex-col justify-between p-12">
          {/* Background Effects */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#EFE3D2]/40 to-[#F7F3ED]/80 z-0"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#EFE3D2]/30 rounded-full blur-[80px] z-0"></div>

          {/* Concentric Waves */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] border border-[#C89A63]/10 rounded-full z-0"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-[#C89A63]/10 rounded-full z-0"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-[#C89A63]/10 rounded-full z-0"></div>

          {/* Tiny Sparkles */}
          <Sparkles className="absolute top-24 right-24 text-[#C89A63]/40 w-5 h-5 z-0" />
          <Sparkles className="absolute bottom-32 left-16 text-[#C89A63]/30 w-4 h-4 z-0" />
          <Sparkles className="absolute top-1/3 right-12 text-[#C89A63]/20 w-6 h-6 z-0" />

          {/* Content Wrapper (z-index above background) */}
          <div className="relative z-10 flex flex-col h-full">

            {/* Top Section */}
            <div>
              {/* Logo */}
              <div className="flex items-center gap-3 mb-12">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C89A63] to-[#26282C] flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm"></div>
                </div>
                <span className="text-xl font-bold text-[#26282C]">Learn2Lead AI</span>
              </div>

              {/* Headline */}
              <h1 className="text-[46px] leading-[1.1] font-bold text-[#1F2022] tracking-tight mb-4">
                Learn Better.<br />
                Lead Better.<br />
                <span className="text-[#C89A63]">Achieve More.</span>
              </h1>

              {/* Subtitle */}
              <p className="text-[16px] leading-relaxed text-[#6E6E6E] max-w-sm font-medium">
                AI-powered career readiness platform with personalized AI coaching.
              </p>
            </div>

            {/* Illustration Area */}
            <div className="absolute -bottom-10 right-[-20px] w-[450px] h-[400px]">
              <motion.img
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                src={loginCardImg}
                alt="Premium 3D Career Readiness Illustration"
                className="w-full h-full object-contain"
                style={{
                  filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.1))'
                }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="w-[55%] bg-white flex items-center justify-center relative py-12 overflow-y-auto">

          {/* subtle separating border */}
          <div className="absolute left-0 top-[10%] bottom-[10%] w-[1px] bg-gradient-to-b from-transparent via-[#ECE5DD] to-transparent"></div>

          <div className="w-full max-w-[420px] px-6">

            {isForgotPassword ? (
              <>
                {/* Header */}
                <div className="mb-8 text-center">
                  <h2 className="text-[36px] font-bold text-[#1F2022] mb-2 tracking-tight">
                    Reset Password
                  </h2>
                  <p className="text-[#6E6E6E] text-[15px]">
                    Verify credentials to reset your account password.
                  </p>
                </div>

                {forgotNonFieldErrors && (
                  <div className="mb-6 p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-600 text-[14px] flex items-start gap-3">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{forgotNonFieldErrors}</span>
                  </div>
                )}

                {forgotSuccess && (
                  <div className="mb-6 p-4 rounded-[12px] bg-green-50 border border-green-200 text-green-700 text-[14px] flex items-start gap-3">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>{forgotSuccess}</span>
                  </div>
                )}

                <div className="flex gap-4 mb-6 border-b border-[#ECE5DD] pb-2">
                  <button
                    type="button"
                    onClick={() => { setResetMethod('recovery_code'); setForgotErrors({}); setForgotNonFieldErrors(''); setForgotSuccess(''); }}
                    className={`pb-2 text-[14px] font-semibold transition-colors ${resetMethod === 'recovery_code' ? 'text-[#C89A63] border-b-2 border-[#C89A63]' : 'text-[#6E6E6E] hover:text-[#1F2022]'}`}
                  >
                    Use Recovery Code
                  </button>
                  <button
                    type="button"
                    onClick={() => { setResetMethod('email'); setForgotErrors({}); setForgotNonFieldErrors(''); setForgotSuccess(''); setEmailOtpStep(1); }}
                    className={`pb-2 text-[14px] font-semibold transition-colors ${resetMethod === 'email' ? 'text-[#C89A63] border-b-2 border-[#C89A63]' : 'text-[#6E6E6E] hover:text-[#1F2022]'}`}
                  >
                    Reset via Email OTP
                  </button>
                </div>

                <form className="space-y-4" onSubmit={handleForgotSubmit}>
                  {resetMethod === 'recovery_code' ? (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold text-[#1F2022]">Register Number</label>
                    <input
                      type="text"
                      name="registerNumber"
                      value={forgotFormData.registerNumber}
                      onChange={handleForgotInputChange}
                      disabled={forgotLoading}
                      className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                      placeholder="e.g. 953623243090"
                    />
                    {forgotErrors.registerNumber && <span className="text-red-500 text-xs block mt-1">{forgotErrors.registerNumber}</span>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#1F2022]">Recovery Code</label>
                    <input
                      type="text"
                      name="recoveryCode"
                      value={forgotFormData.recoveryCode}
                      onChange={handleForgotInputChange}
                      disabled={forgotLoading}
                      className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                      placeholder="e.g. 8K7P-X2MQ-91RT"
                    />
                    {forgotErrors.recoveryCode && <span className="text-red-500 text-xs block mt-1">{forgotErrors.recoveryCode}</span>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#1F2022]">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        name="newPassword"
                        value={forgotFormData.newPassword}
                        onChange={handleForgotInputChange}
                        disabled={forgotLoading}
                        className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                      >
                        {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {forgotErrors.newPassword && <span className="text-red-500 text-xs block mt-1">{forgotErrors.newPassword}</span>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#1F2022]">Confirm New Password</label>
                    <div className="relative">
                      <input
                        type={showForgotConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={forgotFormData.confirmPassword}
                        onChange={handleForgotInputChange}
                        disabled={forgotLoading}
                        className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                      >
                        {showForgotConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {forgotErrors.confirmPassword && <span className="text-red-500 text-xs block mt-1">{forgotErrors.confirmPassword}</span>}
                  </div>
                    </>
                  ) : (
                    <>
                      {emailOtpStep === 1 && (
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold text-[#1F2022]">Email Address</label>
                          <input
                            type="email"
                            name="email"
                            value={forgotFormData.email}
                            onChange={handleForgotInputChange}
                            disabled={forgotLoading}
                            className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                            placeholder="Registered email address"
                          />
                          {forgotErrors.email && <span className="text-red-500 text-xs block mt-1">{forgotErrors.email}</span>}
                        </div>
                      )}
                      {emailOtpStep === 2 && (
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold text-[#1F2022]">6-Digit OTP</label>
                          <input
                            type="text"
                            name="otp"
                            value={forgotFormData.otp}
                            onChange={handleForgotInputChange}
                            disabled={forgotLoading}
                            className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50 tracking-widest text-center"
                            placeholder="000000"
                            maxLength={6}
                          />
                          {forgotErrors.otp && <span className="text-red-500 text-xs block mt-1">{forgotErrors.otp}</span>}
                        </div>
                      )}
                      {emailOtpStep === 3 && (
                        <>
                          <div className="space-y-1.5">
                            <label className="text-[13px] font-semibold text-[#1F2022]">New Password</label>
                            <div className="relative">
                              <input
                                type={showNewPassword ? "text" : "password"}
                                name="newPassword"
                                value={forgotFormData.newPassword}
                                onChange={handleForgotInputChange}
                                disabled={forgotLoading}
                                className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                                placeholder="••••••••"
                              />
                              <button
                                type="button"
                                onClick={() => setShowNewPassword(!showNewPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                              >
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                            {forgotErrors.newPassword && <span className="text-red-500 text-xs block mt-1">{forgotErrors.newPassword}</span>}
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[13px] font-semibold text-[#1F2022]">Confirm New Password</label>
                            <div className="relative">
                              <input
                                type={showForgotConfirmPassword ? "text" : "password"}
                                name="confirmPassword"
                                value={forgotFormData.confirmPassword}
                                onChange={handleForgotInputChange}
                                disabled={forgotLoading}
                                className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                                placeholder="••••••••"
                              />
                              <button
                                type="button"
                                onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                              >
                                {showForgotConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                            {forgotErrors.confirmPassword && <span className="text-red-500 text-xs block mt-1">{forgotErrors.confirmPassword}</span>}
                          </div>
                        </>
                      )}
                    </>
                  )}

                  <div className="pt-2">
                    <motion.button
                      type="submit"
                      disabled={forgotLoading}
                      whileHover={!forgotLoading ? { y: -2, boxShadow: '0 8px 16px rgba(38, 40, 44, 0.2)' } : {}}
                      whileTap={!forgotLoading ? { y: 0 } : {}}
                      className={`w-full h-[54px] bg-[#26282C] text-white rounded-[14px] text-[15px] font-bold transition-all shadow-[0_4px_12px_rgba(0,0,0,0.1)] flex items-center justify-center gap-2 ${forgotLoading ? 'opacity-80 cursor-not-allowed' : ''}`}
                    >
                      {forgotLoading ? 'Please wait...' : (resetMethod === 'recovery_code' || emailOtpStep === 3) ? 'Reset Password →' : emailOtpStep === 1 ? 'Send OTP →' : 'Verify OTP →'}
                    </motion.button>
                  </div>
                </form>

                <div className="text-center mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(false);
                      setErrors({});
                      setNonFieldErrors('');
                    }}
                    className="text-[#C89A63] font-bold hover:underline"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Role Toggle Switcher */}
                <div className="flex bg-[#FAFAFA] p-1 rounded-full mb-8 relative border border-[#ECE5DD]">
                  <motion.div
                    className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[#26282C] rounded-full shadow-sm"
                    animate={{ left: loginRole === 'student' ? "4px" : "calc(50% + 0px)" }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  />
                  <button
                    type="button"
                    className={`flex-1 py-2.5 text-sm font-semibold z-10 transition-colors ${loginRole === 'student' ? 'text-white font-bold' : 'text-[#6E6E6E]'}`}
                    onClick={() => {
                      setLoginRole('student');
                      setFormData(prev => ({ ...prev, registerNumber: '', password: '' }));
                      setErrors({});
                      setNonFieldErrors('');
                    }}
                  >
                    Student Login
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-2.5 text-sm font-semibold z-10 transition-colors ${loginRole === 'staff' ? 'text-white font-bold' : 'text-[#6E6E6E]'}`}
                    onClick={() => {
                      setLoginRole('staff');
                      setFormData(prev => ({ ...prev, registerNumber: '', password: '' }));
                      setErrors({});
                      setNonFieldErrors('');
                    }}
                  >
                    Staff Login
                  </button>
                </div>

                {/* Header */}
                <div className="mb-8 text-center">
                  <h2 className="text-[36px] font-bold text-[#1F2022] mb-2 tracking-tight">
                    Welcome Back
                  </h2>
                  <p className="text-[#6E6E6E] text-[16px]">
                    Sign in to continue to the {loginRole === 'student' ? 'Student' : 'Staff'} Portal.
                  </p>
                </div>

                {nonFieldErrors && (
                  <div className="mb-6 p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-600 text-[14px] flex items-start gap-3">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{nonFieldErrors}</span>
                  </div>
                )}

                {/* Form */}
                <form className="space-y-4" onSubmit={handleSubmit}>
                  <AnimatePresence mode="wait">
                    {!isLogin && (
                      <motion.div
                        key="register-fields"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4 overflow-hidden"
                      >
                        <div className="flex gap-3">
                          <div className="flex-1 space-y-1.5">
                            <label className="text-[13px] font-semibold text-[#1F2022]">First Name</label>
                            <input
                              type="text"
                              name="firstName"
                              value={formData.firstName}
                              onChange={handleInputChange}
                              disabled={isLoading}
                              className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                              placeholder="John"
                            />
                            {errors.firstName && <span className="text-red-500 text-xs block mt-1">{errors.firstName}</span>}
                          </div>
                          <div className="flex-1 space-y-1.5">
                            <label className="text-[13px] font-semibold text-[#1F2022]">Last Name</label>
                            <input
                              type="text"
                              name="lastName"
                              value={formData.lastName}
                              onChange={handleInputChange}
                              disabled={isLoading}
                              className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                              placeholder="Doe"
                            />
                            {errors.lastName && <span className="text-red-500 text-xs block mt-1">{errors.lastName}</span>}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold text-[#1F2022]">Email Address</label>
                          <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            disabled={isLoading}
                            className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                            placeholder="john@example.com"
                          />
                          {errors.email && <span className="text-red-500 text-xs block mt-1">{errors.email}</span>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>


                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold text-[#1F2022]">
                      {loginRole === 'student' ? 'Register Number' : 'Employee ID'}
                    </label>
                    <input
                      type="text"
                      name="registerNumber"
                      value={formData.registerNumber}
                      onChange={handleInputChange}
                      disabled={isLoading}
                      className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] px-4 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                      placeholder={loginRole === 'student' ? "e.g. 953623243090" : "Enter your Employee ID"}
                    />
                    {errors.registerNumber && <span className="text-red-500 text-xs block mt-1">{errors.registerNumber}</span>}
                  </div>

                  <AnimatePresence mode="wait">
                    {!isLogin ? (
                      <motion.div
                        key="register-pass"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex gap-3 overflow-hidden"
                      >
                        <div className="flex-1 space-y-1.5">
                          <label className="text-[13px] font-semibold text-[#1F2022]">Password</label>
                          <div className="relative">
                            <input
                              type={showPassword ? "text" : "password"}
                              name="password"
                              value={formData.password}
                              onChange={handleInputChange}
                              disabled={isLoading}
                              className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                            >
                              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                          {errors.password && <span className="text-red-500 text-xs block mt-1">{errors.password}</span>}
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <label className="text-[13px] font-semibold text-[#1F2022]">Confirm</label>
                          <div className="relative">
                            <input
                              type={showConfirmPassword ? "text" : "password"}
                              name="confirmPassword"
                              value={formData.confirmPassword}
                              onChange={handleInputChange}
                              disabled={isLoading}
                              className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                              placeholder="••••••••"
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                            >
                              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                          {errors.confirmPassword && <span className="text-red-500 text-xs block mt-1">{errors.confirmPassword}</span>}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="login-pass"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-1.5 overflow-hidden"
                      >
                        <div className="flex justify-between items-center">
                          <label className="text-[13px] font-semibold text-[#1F2022]">Password</label>
                          <button
                            type="button"
                            onClick={() => {
                              setIsForgotPassword(true);
                              setForgotFormData({
                                registerNumber: '',
                                email: '',
                                mobileNumber: '',
                                newPassword: '',
                                confirmPassword: '',
                              });
                              setForgotErrors({});
                              setForgotNonFieldErrors('');
                              setForgotSuccess('');
                            }}
                            className="text-[#C89A63] hover:underline bg-none border-none cursor-pointer text-[13px] font-medium"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            disabled={isLoading}
                            className="w-full h-[50px] rounded-[14px] border border-[#ECE5DD] pl-4 pr-12 text-[14px] text-[#1F2022] outline-none transition-all focus:border-[#C89A63] focus:ring-4 focus:ring-[#C89A63]/10 bg-[#FAFAFA] hover:bg-white disabled:opacity-50"
                            placeholder="••••••••"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8BA1A0] hover:text-[#C89A63] transition-colors"
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {errors.password && <span className="text-red-500 text-xs block mt-1">{errors.password}</span>}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Checkbox (Only for Sign Up) */}
                  <AnimatePresence>
                    {!isLogin && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 pt-2 pb-2 overflow-hidden"
                      >
                        <div className="relative flex items-center justify-center">
                          <input
                            type="checkbox"
                            id="terms"
                            disabled={isLoading}
                            className="peer appearance-none w-4 h-4 border-2 border-[#ECE5DD] rounded-[4px] checked:bg-[#C89A63] checked:border-[#C89A63] transition-colors cursor-pointer disabled:opacity-50"
                          />
                          <Check className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" strokeWidth={3} />
                        </div>
                        <label htmlFor="terms" className="text-[#6E6E6E] text-[13px] cursor-pointer">
                          I agree to the <span className="text-[#1F2022] font-medium hover:text-[#C89A63] transition-colors">Terms</span> and <span className="text-[#1F2022] font-medium hover:text-[#C89A63] transition-colors">Privacy Policy</span>.
                        </label>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Primary Button */}
                  <div className="pt-2">
                    <motion.button
                      type="submit"
                      disabled={isLoading}
                      whileHover={!isLoading ? { y: -2, boxShadow: '0 8px 16px rgba(38, 40, 44, 0.2)' } : {}}
                      whileTap={!isLoading ? { y: 0 } : {}}
                      className={`w-full h-[54px] bg-[#26282C] text-white rounded-[14px] text-[15px] font-bold transition-all shadow-[0_4px_12px_rgba(0,0,0,0.1)] flex items-center justify-center gap-2 ${isLoading ? 'opacity-80 cursor-not-allowed' : ''}`}
                    >
                      {isLoading ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Please wait...
                        </>
                      ) : (
                        isLogin ? 'Sign In →' : 'Create Account →'
                      )}
                    </motion.button>
                  </div>
                </form>

              </>
            )}

          </div>
        </div>
      </motion.div>
    </div>
  );
}

