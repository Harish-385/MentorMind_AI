import React, { useState, useEffect, Suspense, lazy, useRef } from 'react';
import './App.css';
import './premium-theme.css';

const Dashboard = lazy(() => import('./components/dashboard/Dashboard'));
const Resume = lazy(() => import('./components/resume/Resume'));
const ResumeDashboard = lazy(() => import('./components/resume/ResumeDashboard'));
const MockInterviews = lazy(() => import('./components/interview/MockInterviews'));
const CommunicationCoach = lazy(() => import('./components/communication/CommunicationCoach'));
const CommunicationDashboard = lazy(() => import('./components/communication/CommunicationDashboard'));
const DailyChallenge = lazy(() => import('./components/communication/DailyChallenge'));
const ConversationPartner = lazy(() => import('./components/communication/ConversationPartner'));
const CareerCoach = lazy(() => import('./components/learning/CareerCoach'));
const SmartRoadmap = lazy(() => import('./components/learning/SmartRoadmap'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const Auth = lazy(() => import('./components/accounts/Auth'));

const SuspenseFallback = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 200, color: '#d8bb86', fontFamily: 'inherit', fontSize: 14 }}>
    Loading...
  </div>
);

const API_BASE = 'http://localhost:8000';

const getDepartmentFromRegisterNumber = (registerNumber) => {
  if (!registerNumber) return 'General Student';
  
  const cleanReg = registerNumber.trim();
  let deptCode = '';
  
  if (cleanReg.includes('-')) {
    const parts = cleanReg.split('-');
    if (parts.length >= 3) {
      deptCode = parts[2].trim();
    }
  } else if (cleanReg.length === 12 && /^\d+$/.test(cleanReg)) {
    deptCode = cleanReg.substring(6, 9);
  }
  
  const deptMapping = {
    '243': 'AD',
    '105': 'EEE',
    '244': 'CSBS',
    '104': 'CSE',
    '103': 'CIVIL',
    '205': 'IT',
    '106': 'ECE',
    '114': 'MECH',
    '321': 'AI&ML'
  };
  
  return deptMapping[deptCode] || 'General Student';
};

const getGraduationYearFromRegisterNumber = (registerNumber) => {
  if (!registerNumber) return 2027;
  
  const cleanReg = registerNumber.trim();
  let joinYearCode = '';
  
  if (cleanReg.includes('-')) {
    const parts = cleanReg.split('-');
    if (parts.length >= 2) {
      joinYearCode = parts[1].trim();
    }
  } else if (cleanReg.length === 12 && /^\d+$/.test(cleanReg)) {
    joinYearCode = cleanReg.substring(4, 6);
  }
  
  const joinYear = 2000 + parseInt(joinYearCode, 10);
  if (isNaN(joinYear)) return 2027;
  return joinYear + 4;
};

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('access'));
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem('refresh'));
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateSuccessMsg, setUpdateSuccessMsg] = useState('');
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [changePwForm, setChangePwForm] = useState({ new_password: '', confirm_password: '' });
  const [changePwError, setChangePwError] = useState('');
  const [changePwLoading, setChangePwLoading] = useState(false);

  // Profile edit form state (removed college and education_level)
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    cgpa: '',
    career_goal: '',
  });

  // Selected target roles and custom role input text
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [customRoleInput, setCustomRoleInput] = useState('');

  // Active navigation tab ('dashboard', 'resume', 'interviews', 'coaching', 'roadmap')
  const [activeTab, setActiveTab] = useState('dashboard');

  // Active module for student users: null | 'resume' | 'communication'
  const [activeModule, setActiveModule] = useState(null);

  // Resume & Career analysis state
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [commAnalytics, setCommAnalytics] = useState(null);

  // Verify and fetch profile
  useEffect(() => {
    if (token) {
      fetchProfile(token);
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const fetchProfile = async (accessToken) => {
    if (accessToken === 'mock-admin-token') {
      const adminUser = {
        username: '0000',
        email: 'admin@VisionVoice.ai',
        profile: {
          full_name: 'Administrator',
          register_number: '0000',
          department: 'AI&ML',
          cgpa: 10.0,
          graduation_year: 2026,
          career_goal: 'System Admin',
          target_role: 'Administrator',
          current_skills: ['Management', 'Architecture', 'AI'],
          years_of_experience: 5
        }
      };
      setUser(adminUser);
      setActiveTab('overview');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/auth/profile/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setUser(data);
        setProfileForm({
          full_name: data.profile?.full_name || '',
          cgpa: data.profile?.cgpa || '',
          career_goal: data.profile?.career_goal || '',
        });
        
        // Parse target roles from comma-separated string
        const roles = data.profile?.target_role
          ? data.profile.target_role.split(',').map(r => r.trim()).filter(Boolean)
          : [];
        setSelectedRoles(roles);
        fetchLatestAnalysis(accessToken);
        fetchCommAnalytics(accessToken);
        if (data.username !== '0000') {
          setActiveTab('welcome');
        }
        setIsLoading(false);
      } else if (response.status === 401 && refreshToken) {
        const refreshed = await attemptTokenRefresh();
        if (!refreshed) {
          handleLogout();
        }
      } else {
        handleLogout();
      }
    } catch (err) {
      console.error('Fetch profile error:', err);
      setIsLoading(false);
    }
  };

  const attemptTokenRefresh = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      const data = await response.json();

      if (response.ok) {
        setToken(data.access);
        localStorage.setItem('access', data.access);
        if (data.refresh) {
          setRefreshToken(data.refresh);
          localStorage.setItem('refresh', data.refresh);
        }
        return true;
      }
    } catch (err) {
      console.error('Token refresh error:', err);
    }
    return false;
  };

  const fetchLatestAnalysis = async (accessToken) => {
    try {
      const response = await fetch(`${API_BASE}/api/resume/analytics/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        if (data.latest_analysis) setLatestAnalysis(data.latest_analysis);
        if (data.history) setResumeHistory(data.history);
      } else {
        setLatestAnalysis(null);
        setResumeHistory([]);
      }
    } catch (err) {
      console.error('Fetch latest analysis error:', err);
      setLatestAnalysis(null);
      setResumeHistory([]);
    }
  };

  const fetchCommAnalytics = async (accessToken) => {
    try {
      const response = await fetch(`${API_BASE}/api/communication/analytics/`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        setCommAnalytics(data);
      }
    } catch (err) {
      console.error('Fetch communication analytics error:', err);
    }
  };

  const isRefreshingRef = useRef(false);
  const refreshSubscribersRef = useRef([]);

  const addRefreshSubscriber = (cb) => {
    refreshSubscribersRef.current.push(cb);
  };

  const onTokenRefreshed = (newToken) => {
    refreshSubscribersRef.current.forEach((cb) => cb(newToken));
    refreshSubscribersRef.current = [];
  };

  const fetchWithAuth = async (url, options = {}) => {
    let currentToken = token;
    const headers = options.headers || {};
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    }
    headers['Authorization'] = `Bearer ${currentToken}`;
    headers['X-User-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    
    let res = await fetch(url, { ...options, headers });
    
    if (res.status === 401 && refreshToken) {
      if (!isRefreshingRef.current) {
        isRefreshingRef.current = true;
        const refreshed = await attemptTokenRefresh();
        isRefreshingRef.current = false;
        if (refreshed) {
          const newToken = localStorage.getItem('access');
          onTokenRefreshed(newToken);
        } else {
          handleLogout();
          return res;
        }
      }
      
      const retryRequest = new Promise((resolve) => {
        addRefreshSubscriber((newToken) => {
          headers['Authorization'] = `Bearer ${newToken}`;
          resolve(fetch(url, { ...options, headers }));
        });
      });
      return retryRequest;
    }
    return res;
  };

  const handleAuthSuccess = (data) => {
    setUser(data.user);
    setToken(data.access);
    setRefreshToken(data.refresh);
    localStorage.setItem('access', data.access);
    localStorage.setItem('refresh', data.refresh);

    if (data.must_change_password) {
      setMustChangePassword(true);
      return;
    }

    if (data.user.username === '0000') {
      setActiveTab('performers');
      return;
    }

    setProfileForm({
      full_name: data.user.profile?.full_name || '',
      cgpa: data.user.profile?.cgpa || '',
      career_goal: data.user.profile?.career_goal || '',
    });

    const roles = data.user.profile?.target_role
      ? data.user.profile.target_role.split(',').map(r => r.trim()).filter(Boolean)
      : [];
    setSelectedRoles(roles);
    fetchLatestAnalysis(data.access);
    setActiveTab('welcome');
  };

  const handleLogout = async () => {
    try {
      if (token && refreshToken) {
        await fetch(`${API_BASE}/api/auth/logout/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh: refreshToken }),
        });
      }
    } catch (err) {
      console.error('Logout API error:', err);
    } finally {
      setUser(null);
      setToken(null);
      setRefreshToken(null);
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      setIsLoading(false);
      setActiveTab('dashboard');
      setActiveModule(null);
      setLatestAnalysis(null);
      setResumeHistory([]);
      setCommAnalytics(null);
    }
  };

  const handleProfileFormChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    setUpdateSuccessMsg('');

    // Inject automatically calculated values and target roles string
    const payload = {
      full_name: profileForm.full_name,
      cgpa: profileForm.cgpa ? parseFloat(profileForm.cgpa) : null,
      career_goal: profileForm.career_goal,
      target_role: selectedRoles.join(', '),
      graduation_year: getGraduationYearFromRegisterNumber(user.profile?.register_number),
      department: getDepartmentFromRegisterNumber(user.profile?.register_number),
    };

    try {
      const response = await fetch(`${API_BASE}/api/auth/profile/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        setUser(data);
        setUpdateSuccessMsg('Profile updated successfully!');
        setTimeout(() => setUpdateSuccessMsg(''), 4000);
      } else {
        alert('Failed to update profile. Please check validation requirements.');
      }
    } catch (err) {
      console.error('Profile update error:', err);
      alert('Network error. Failed to update profile.');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="app-loader-screen">
        <div className="loader-box">
          <svg className="loader-logo-svg" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="30" stroke="#0E7C7B" strokeWidth="2" strokeDasharray="10 5" className="spin-dash" />
            <circle cx="32" cy="32" r="22" fill="#0E7C7B" opacity="0.1" />
            <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#0E7C7B" strokeWidth="3" />
            <circle cx="32" cy="36" r="3" fill="#0E7C7B" />
          </svg>
          <span className="loader-text">Loading VisionVoice AI...</span>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Split-panel Auth UI
  if (!user) {
    return (
      <Suspense fallback={<SuspenseFallback />}>
        <Auth onAuthSuccess={handleAuthSuccess} />
      </Suspense>
    );
  }

  // First-login: force password change before entering the app
  if (mustChangePassword) {
    const handleChangePw = async (e) => {
      e.preventDefault();
      setChangePwError('');
      if (changePwForm.new_password !== changePwForm.confirm_password) {
        setChangePwError('Passwords do not match.'); return;
      }
      if (changePwForm.new_password.length < 6) {
        setChangePwError('Password must be at least 6 characters.'); return;
      }
      setChangePwLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/auth/change-password/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(changePwForm),
        });
        const data = await res.json();
        if (!res.ok) { setChangePwError(data.detail || 'Failed to change password.'); }
        else {
          setToken(data.access);
          setRefreshToken(data.refresh);
          localStorage.setItem('access', data.access);
          localStorage.setItem('refresh', data.refresh);
          setMustChangePassword(false);
          setChangePwForm({ new_password: '', confirm_password: '' });
          if (user.username === '0000') setActiveTab('performers');
          else setActiveTab('welcome');
        }
      } catch { setChangePwError('Network error. Please try again.'); }
      setChangePwLoading(false);
    };

    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)' }}>
        <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '40px', width: '100%', maxWidth: '420px', backdropFilter: 'blur(20px)' }}>
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <h2 style={{ margin: '0 0 6px', color: '#fff', fontSize: '20px', fontWeight: '700' }}>Set Your Password</h2>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.5)', fontSize: '13px' }}>Welcome! Please set a new password to continue.</p>
          </div>
          <form onSubmit={handleChangePw}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginBottom: '6px' }}>New Password</label>
              <input
                type="password"
                value={changePwForm.new_password}
                onChange={e => setChangePwForm(p => ({ ...p, new_password: e.target.value }))}
                placeholder="Minimum 6 characters"
                required
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginBottom: '6px' }}>Confirm Password</label>
              <input
                type="password"
                value={changePwForm.confirm_password}
                onChange={e => setChangePwForm(p => ({ ...p, confirm_password: e.target.value }))}
                placeholder="Re-enter your password"
                required
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
            {changePwError && (
              <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#FCA5A5', fontSize: '13px' }}>
                {changePwError}
              </div>
            )}
            <button
              type="submit"
              disabled={changePwLoading}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: changePwLoading ? 'not-allowed' : 'pointer', background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', color: '#fff', border: 'none' }}
            >
              {changePwLoading ? 'Saving…' : 'Set Password & Continue'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Admin Workspace
  if (user.username === '0000') {
    return (
      <div className="app-container-layout">
        {/* Left Admin Sidebar */}
        <aside className="sidebar" style={{ maxWidth: '240px', minWidth: '240px' }}>
          <div className="sidebar-brand">
            <svg className="sidebar-logo-svg" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="#14B8A6" strokeWidth="2.5" />
              <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#14B8A6" strokeWidth="3" />
              <circle cx="32" cy="36" r="2" fill="#14B8A6" />
            </svg>
            <span className="sidebar-title">MM Admin</span>
          </div>

          <nav className="sidebar-nav" style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 180px)', padding: '16px' }}>
            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <path d="M7 17l5-5 3 3 5-5"/>
                <path d="M17 7h3v3"/>
              </svg>
              <span>Overview</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'students' ? 'active' : ''}`}
              onClick={() => setActiveTab('students')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              <span>Students</span>
            </button>

            <button
              type="button"
              className={`nav-sub-item-btn ${activeTab === 'bulk_upload' ? 'active' : ''}`}
              onClick={() => setActiveTab('bulk_upload')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <span>Bulk Upload</span>
            </button>

            <button
              type="button"
              className={`nav-sub-item-btn ${activeTab === 'resumes' ? 'active' : ''}`}
              onClick={() => setActiveTab('resumes')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
              <span>Resume Intelligence</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'communication' ? 'active' : ''}`}
              onClick={() => setActiveTab('communication')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span>Communication Coach</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'interviews' ? 'active' : ''}`}
              onClick={() => setActiveTab('interviews')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
                <path d="M19 10v1a7 7 0 0 1-14 0v-1"/>
                <line x1="12" y1="19" x2="12" y2="22"/>
              </svg>
              <span>Mock Interviews</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'roadmaps' ? 'active' : ''}`}
              onClick={() => setActiveTab('roadmaps')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <circle cx="18" cy="18" r="3"/>
                <circle cx="6" cy="6" r="3"/>
                <circle cx="18" cy="6" r="3"/>
                <path d="M18 9V6H9a3 3 0 0 0-3 3v6"/>
                <line x1="6" y1="12" x2="18" y2="12"/>
              </svg>
              <span>Career Roadmaps</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'ai_content' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai_content')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="11" width="18" height="10" rx="2"/>
                <circle cx="12" cy="5" r="2"/>
                <path d="M12 7v4"/>
                <line x1="8" y1="16" x2="8" y2="16"/>
                <line x1="16" y1="16" x2="16" y2="16"/>
              </svg>
              <span>AI Content</span>
            </button>

            <button
              type="button"
              className={`nav-sub-item-btn ${activeTab === 'deletion_requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('deletion_requests')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14H6L5 6"/>
                <path d="M10 11v6"/>
                <path d="M14 11v6"/>
                <path d="M9 6V4h6v2"/>
              </svg>
              <span>Deletion Requests</span>
            </button>

            <button
              type="button"
              className={`nav-sub-item-btn ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              <span>Student Analytics</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'departments' ? 'active' : ''}`}
              onClick={() => setActiveTab('departments')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M3 3v18h18"/>
                <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/>
              </svg>
              <span>Department Analytics</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'performers' ? 'active' : ''}`}
              onClick={() => setActiveTab('performers')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/>
                <path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34"/>
                <path d="M12 2a6 6 0 0 1 6 6v3c0 2.2-1.8 4-4 4h-4a4 4 0 0 1-4-4V8a6 6 0 0 1 6-6z"/>
              </svg>
              <span>Top Performers</span>
            </button>

            <button 
              type="button" 
              className={`nav-sub-item-btn ${activeTab === 'resources' ? 'active' : ''}`}
              onClick={() => setActiveTab('resources')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
              <span>Resources</span>
            </button>
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-user-card">
              <div className="avatar-letter">A</div>
              <div className="user-profile-text">
                <span className="avatar-username" title="System Administrator">Administrator</span>
                <span className="avatar-dept">System Admin</span>
              </div>
            </div>
            <button onClick={handleLogout} className="sidebar-logout-btn" title="Sign Out">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Right Content Workspace */}
        <main className="main-content-workspace">
          <Suspense fallback={<SuspenseFallback />}>
            <AdminDashboard activeSection={activeTab} />
          </Suspense>
        </main>
      </div>
    );
  }

  // Student Workspace (Non-Admin student users)
  if (user && user.username !== '0000') {
    const isHubView = (activeTab === 'welcome' || activeTab === 'dashboard') && !activeModule;

    // Compute SDE overall readiness index using existing dashboard logic
    const resumeScore = latestAnalysis?.ats_score || 85;
    const commScore = commAnalytics?.latest_assessment?.overall_score || 90;
    const interviewScore = 82;
    const overallReadiness = Math.round((resumeScore + commScore + interviewScore + 67) / 4);

    const streak = user.profile?.streak || 0;
    const xp = user.profile?.xp || 0;
    const level = Math.floor(xp / 100) + 1;

    const renderActiveWorkspace = () => {
      switch (activeTab) {
        case 'resume_dashboard':
          return (
            <ResumeDashboard
              setActiveTab={setActiveTab}
              latestAnalysis={latestAnalysis}
              resumeHistory={resumeHistory}
              user={user}
            />
          );
        case 'communication_dashboard':
          return (
            <CommunicationDashboard
              setActiveTab={setActiveTab}
              commAnalytics={commAnalytics}
              user={user}
              token={token}
              API_BASE={API_BASE}
              fetchWithAuth={fetchWithAuth}
            />
          );
        case 'resume_analysis':
        case 'resume_builder':
        case 'resume':
          return (
            <Resume
              token={token}
              API_BASE={API_BASE}
              fetchWithAuth={fetchWithAuth}
              selectedRoles={selectedRoles}
              latestAnalysis={latestAnalysis}
              setLatestAnalysis={setLatestAnalysis}
              resumeHistory={resumeHistory}
              setResumeHistory={setResumeHistory}
              initialSubView={activeTab === 'resume_builder' ? 'builder' : activeTab === 'resume_analysis' ? 'analysis' : 'menu'}
            />
          );
        case 'interviews':
          return (
            <MockInterviews
              token={token}
              API_BASE={API_BASE}
              user={user}
            />
          );
        case 'coaching':
          return (
            <CommunicationCoach
              token={token}
              API_BASE={API_BASE}
              commAnalytics={commAnalytics}
              fetchWithAuth={fetchWithAuth}
            />
          );
        case 'daily_challenge':
          return (
            <DailyChallenge
              token={token}
              API_BASE={API_BASE}
              user={user}
              setUser={setUser}
              fetchWithAuth={fetchWithAuth}
            />
          );
        case 'conversation_partner':
          return (
            <ConversationPartner
              token={token}
              API_BASE={API_BASE}
              user={user}
              setUser={setUser}
              fetchWithAuth={fetchWithAuth}
            />
          );
        case 'roadmap':
          return (
            <SmartRoadmap
              token={token}
              API_BASE={API_BASE}
              user={user}
              setUser={setUser}
              fetchWithAuth={fetchWithAuth}
              setActiveTab={setActiveTab}
            />
          );
        default:
          return null;
      }
    };

    const getWorkspaceTitle = () => {
      switch (activeTab) {
        case 'resume_dashboard': return 'Resume Intelligence Dashboard';
        case 'communication_dashboard': return 'Communication Hub Dashboard';
        case 'resume_analysis': return 'ATS Resume Analysis';
        case 'resume_builder': return 'AI Resume Builder';
        case 'interviews': return 'Technical Mock Interviews';
        case 'coaching': return 'Speech Diagnostic Coach';
        case 'daily_challenge': return 'Daily Viva Challenge';
        case 'conversation_partner': return 'AI Conversation Partner';
        case 'roadmap': return 'Placement Advisor Roadmap';
        default: return '';
      }
    };

    // ── Module-level sidebar+content view ──────────────────────────────────────
    if (activeModule === 'resume' || activeModule === 'communication') {
      const isResume = activeModule === 'resume';
      const moduleTitle = isResume ? '📄 Resume Intelligence' : '🎤 Communication Hub';
      const moduleColor = '#0F766E';

      const resumeNavItems = [
        { tab: 'resume_dashboard', icon: '🏠', label: 'Dashboard' },
        { tab: 'resume_analysis', icon: '🔍', label: 'ATS Analysis' },
        { tab: 'resume_builder', icon: '📝', label: 'Resume Builder' },
      ];
      const commNavItems = [
        { tab: 'communication_dashboard', icon: '🏠', label: 'Dashboard' },
        { tab: 'daily_challenge', icon: '📅', label: 'Daily Challenge' },
        { tab: 'coaching', icon: '🗣️', label: 'Speak Analysis' },
        { tab: 'conversation_partner', icon: '🎭', label: 'AI Conversation' },
        { tab: 'interviews', icon: '🎙️', label: 'Mock Interviews' },
      ];
      const navItems = isResume ? resumeNavItems : commNavItems;

      const isTabActive = (tab) => activeTab === tab;

      return (
        <div className="premium-module-shell" style={{ display: 'flex', height: '100vh', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', background: '#F8F3EA', overflow: 'hidden' }}>
          {/* Module Sidebar */}
          <aside className="premium-module-sidebar" style={{ width: '218px', minWidth: '218px', background: 'linear-gradient(180deg, #0c6b64 0%, #0F766E 100%)', display: 'flex', flexDirection: 'column', boxShadow: '4px 0 28px rgba(9,77,72,0.22)', zIndex: 10 }}>
            {/* Brand Header */}
            <div style={{ padding: '1.2rem 1rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.9rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '9px', padding: '7px', border: '1px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
                  <svg viewBox="0 0 64 64" fill="none" style={{ width: '18px', height: '18px', display: 'block' }}>
                    <circle cx="32" cy="32" r="28" stroke="#d9c299" strokeWidth="2.5" />
                    <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#d9c299" strokeWidth="3" />
                    <circle cx="32" cy="36" r="2" fill="#d9c299" />
                  </svg>
                </div>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#fffaf5', letterSpacing: '-0.02em' }}>VisionVoice AI</span>
              </div>
              {/* Active module pill */}
              <div style={{ background: 'rgba(0,0,0,0.18)', borderRadius: '10px', padding: '9px 11px', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div style={{ fontSize: '0.58rem', fontWeight: 700, color: 'rgba(216,187,134,0.65)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '3px' }}>Active Module</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#d8bb86', flexShrink: 0, boxShadow: '0 0 6px rgba(216,187,134,0.5)' }} />
                  <span style={{ fontSize: '0.83rem', fontWeight: 800, color: '#fffaf5', letterSpacing: '-0.01em' }}>{moduleTitle.replace(/📄 |🎤 /g, '')}</span>
                </div>
              </div>
            </div>

            {/* Back to Hub */}
            <div style={{ padding: '0.7rem 0.875rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <button
                onClick={() => { setActiveModule(null); setActiveTab('welcome'); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', padding: '0.5rem 0.75rem', color: 'rgba(247,244,239,0.65)', fontWeight: 600, fontSize: '0.77rem', cursor: 'pointer', transition: 'all 0.18s', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.12)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.18)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(247,244,239,0.65)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <path d="M19 12H5M5 12l7 7M5 12l7-7" />
                </svg>
                Back to Hub
              </button>
            </div>

            {/* Nav Items */}
            <nav style={{ flex: 1, padding: '0.7rem 0.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ fontSize: '0.57rem', fontWeight: 700, color: 'rgba(216,187,134,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 0.4rem', marginBottom: '6px', marginTop: '2px' }}>Navigation</div>
              {navItems.map(item => {
                const isActive = activeTab === item.tab;
                return (
                  <button
                    key={item.label}
                    onClick={() => setActiveTab(item.tab)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: '0.6rem',
                      padding: '0.58rem 0.7rem', borderRadius: '10px',
                      border: 'none',
                      background: isActive ? 'rgba(255,255,255,0.12)' : 'transparent',
                      color: isActive ? '#fff' : 'rgba(247,244,239,0.6)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.82rem', cursor: 'pointer', textAlign: 'left',
                      transition: 'all 0.15s',
                      fontFamily: 'inherit',
                      position: 'relative',
                      boxShadow: isActive ? 'inset 0 0 0 1px rgba(255,255,255,0.08)' : 'none',
                    }}
                    onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; e.currentTarget.style.color = '#fffaf5'; } }}
                    onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(247,244,239,0.6)'; } }}
                  >
                    {isActive && <div style={{ position: 'absolute', left: 0, top: '18%', bottom: '18%', width: '3px', borderRadius: '0 2px 2px 0', background: '#d8bb86' }} />}
                    <div style={{ width: '27px', height: '27px', borderRadius: '7px', background: isActive ? 'rgba(216,187,134,0.15)' : 'rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: isActive ? '1px solid rgba(216,187,134,0.2)' : '1px solid rgba(255,255,255,0.05)' }}>
                      <span style={{ fontSize: '0.78rem' }}>{item.icon}</span>
                    </div>
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {isActive && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#d8bb86', flexShrink: 0 }} />}
                  </button>
                );
              })}
            </nav>

            {/* User Footer */}
            <div style={{ padding: '0.875rem', borderTop: '1px solid rgba(255,255,255,0.07)', background: 'rgba(0,0,0,0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(216,187,134,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1.5px solid rgba(216,187,134,0.3)', boxShadow: '0 0 0 3px rgba(216,187,134,0.06)' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#ecd8b3' }}>
                    {(user.profile?.full_name || user.username || 'U')[0].toUpperCase()}
                  </span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '3px' }}>
                    {user.profile?.full_name || user.username}
                  </div>
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#FBBF24', background: 'rgba(251,191,36,0.12)', padding: '1px 6px', borderRadius: '4px' }}>⚡ Lv {level}</span>
                    {activeModule === 'communication' && (
                      <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#F87171', background: 'rgba(248,113,113,0.12)', padding: '1px 6px', borderRadius: '4px' }}>🔥 {streak}d</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                style={{ width: '100%', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.18)', color: '#f87171', borderRadius: '8px', padding: '7px 0', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, transition: 'all 0.18s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.2)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)'; e.currentTarget.style.color = '#fca5a5'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.18)'; e.currentTarget.style.color = '#f87171'; }}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Sign Out
              </button>
            </div>
          </aside>

          {/* Module Main Content */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Suspense fallback={<SuspenseFallback />}>
              {renderActiveWorkspace()}
            </Suspense>
          </div>
        </div>
      );
    }

    return (
      <div className="theme-light premium-hub-shell" style={{ background: '#F8F3EA', minHeight: '100vh', display: 'flex', flexDirection: 'column', color: '#2F3E46', fontFamily: "'Inter', sans-serif" }}>
        {isHubView ? (
          <header className="premium-hub-header" style={{ background: '#FFFFFF', borderBottom: '1px solid rgba(15, 118, 110, 0.08)', padding: '1.25rem 2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(15, 118, 110, 0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <svg viewBox="0 0 64 64" fill="none" style={{ width: '36px', height: '36px' }}>
                <circle cx="32" cy="32" r="28" stroke="#0F766E" strokeWidth="2.5" />
                <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#0F766E" strokeWidth="3" />
                <circle cx="32" cy="36" r="2" fill="#0F766E" />
              </svg>
              <span style={{ fontWeight: 900, fontSize: '1.3rem', color: '#0F766E', letterSpacing: '-0.02em' }}>VisionVoice AI</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#2F3E46', textTransform: 'uppercase' }}>
                  {user.profile?.full_name || user.username}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#5C6E6D', fontWeight: 700 }}>
                  {getDepartmentFromRegisterNumber(user.profile?.register_number)}
                </div>
              </div>
              <button 
                onClick={handleLogout}
                style={{ border: '1px solid #EF4444', color: '#EF4444', padding: '0.5rem 1.25rem', borderRadius: '10px', background: 'transparent', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                Log Out
              </button>
            </div>
          </header>
        ) : (
          <div style={{ background: '#FFFFFF', borderBottom: '1px solid rgba(15, 118, 110, 0.08)', height: '64px', padding: '0 2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(15, 118, 110, 0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button 
                onClick={() => setActiveTab('welcome')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#FFFFFF', border: '1px solid rgba(15, 118, 110, 0.15)', padding: '0.5rem 1rem', borderRadius: '10px', fontWeight: 800, cursor: 'pointer', color: '#0F766E', fontSize: '0.85rem', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(15, 118, 110, 0.05)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
              >
                ← Back to Hub
              </button>
              <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#2F3E46' }}>| {getWorkspaceTitle()}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {activeModule === 'communication' && (
                <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', color: '#D97706', padding: '0.4rem 0.85rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 800, fontSize: '0.8rem' }}>
                  🔥 Streak: {streak}d
                </div>
              )}
              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', padding: '0.4rem 0.85rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 800, fontSize: '0.8rem' }}>
                ⚡ Level {level}
              </div>
            </div>
          </div>
        )}

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {isHubView ? (
            <div className="premium-hub-content" style={{ padding: '1.5rem 1.25rem', maxWidth: '1100px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
              {/* Banner */}
              <div className="premium-hub-hero" style={{ background: 'linear-gradient(135deg, #094d48 0%, #0e7c7b 100%)', borderRadius: '16px', padding: '1.5rem', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '1.5rem', boxShadow: '0 8px 20px rgba(9, 77, 72, 0.12)' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9, display: 'block', marginBottom: '0.25rem' }}>SDE Placement Readiness Hub</span>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 900, margin: '0 0 0.25rem' }}>Welcome back, {user.profile?.full_name || user.username}!</h2>
                  <p style={{ margin: 0, opacity: 0.8, fontSize: '0.8rem', fontWeight: 500 }}>Track your milestones, prepare resumes, and polish your communication skills.</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.15)', paddingRight: '1.5rem' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#34D399' }}>{overallReadiness}%</div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 800, opacity: 0.8 }}>READINESS INDEX</div>
                  </div>
                  <div style={{ textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.15)', paddingRight: '1.5rem' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#FBBF24' }}>{level}</div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 800, opacity: 0.8 }}>CURRENT LEVEL</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#F87171' }}>{streak}d</div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 800, opacity: 0.8 }}>STREAK FLAME</div>
                  </div>
                </div>
                <div style={{ width: '100%', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.875rem', marginTop: '0.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, opacity: 0.9 }}>Target Role: <strong>{user.profile?.target_role || 'Not set'}</strong></span>
                  <button 
                    onClick={() => setActiveTab('roadmap')}
                    style={{ background: '#EAB308', color: '#0F766E', border: 'none', padding: '0.45rem 1rem', borderRadius: '8px', fontWeight: 800, cursor: 'pointer', fontSize: '0.75rem', boxShadow: '0 4px 12px rgba(234, 179, 8, 0.2)', transition: 'all 0.2s' }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.backgroundColor = '#F59E0B'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.backgroundColor = '#EAB308'; }}
                  >
                    View SDE Placement Roadmap
                  </button>
                </div>
              </div>

              {/* Grid Cards — redesigned */}
              <div className="premium-hub-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>

                {/* CARD A: Resume Intelligence */}
                <div style={{
                  background: '#FFFFFF',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  border: '1px solid rgba(15,118,110,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 2px 16px rgba(15,118,110,0.06), 0 1px 3px rgba(0,0,0,0.04)',
                  transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1), box-shadow 0.28s cubic-bezier(0.4,0,0.2,1)',
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(15,118,110,0.12), 0 4px 10px rgba(0,0,0,0.05)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 16px rgba(15,118,110,0.06), 0 1px 3px rgba(0,0,0,0.04)'; }}
                >
                  {/* Card header */}
                  <div style={{ background: 'linear-gradient(135deg, #053d39 0%, #0c6b64 50%, #0F766E 100%)', padding: '1.1rem 1.25rem 1.25rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', right: '-30px', top: '-30px', width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
                    <div style={{ position: 'absolute', right: '10px', bottom: '-40px', width: '70px', height: '70px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }} />
                    <div style={{ position: 'absolute', left: '-20px', bottom: '-20px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(216,187,134,0.05)' }} />
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', position: 'relative' }}>
                      <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: '12px', padding: '0.55rem', border: '1px solid rgba(255,255,255,0.18)', flexShrink: 0, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#d9c299" strokeWidth="2.2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: '0 0 2px', fontWeight: 800, fontSize: '1rem', color: '#fff', letterSpacing: '-0.025em' }}>Resume Intelligence</h3>
                        <p style={{ margin: 0, fontSize: '0.7rem', color: 'rgba(255,255,255,0.65)', fontWeight: 500 }}>ATS Analysis · Builder · JD Match</p>
                      </div>
                      <div style={{ background: 'rgba(216,187,134,0.2)', border: '1px solid rgba(216,187,134,0.3)', borderRadius: '6px', padding: '3px 8px', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.6rem', fontWeight: 800, color: '#d8bb86', textTransform: 'uppercase', letterSpacing: '0.06em' }}>AI-Powered</span>
                      </div>
                    </div>
                    {/* Score mini-bar */}
                    {latestAnalysis && (
                      <div style={{ display: 'flex', gap: '10px', marginTop: '1rem', position: 'relative' }}>
                        {[
                          { label: 'ATS', val: latestAnalysis.ats_score, color: '#34D399' },
                          { label: 'Format', val: latestAnalysis.resume_score, color: '#60A5FA' },
                          { label: 'JD', val: latestAnalysis.jd_match_score > 0 ? latestAnalysis.jd_match_score : null, color: '#FBBF24' },
                        ].map(s => (
                          <div key={s.label} style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                              <span style={{ fontSize: '0.6rem', fontWeight: 700, color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase' }}>{s.label}</span>
                              <span style={{ fontSize: '0.6rem', fontWeight: 800, color: s.color }}>{s.val !== null ? `${s.val}%` : '—'}</span>
                            </div>
                            <div style={{ height: '3px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${s.val || 0}%`, background: s.color, borderRadius: '2px', transition: 'width 0.6s ease' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '1.1rem 1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <p style={{ margin: '0 0 1rem', color: '#5C6E6D', fontSize: '0.78rem', fontWeight: 500, lineHeight: 1.6 }}>
                      Evaluate your resume against top industry standards and build ATS-optimised resumes that get noticed.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '1.1rem' }}>
                      {[
                        { icon: '🔍', label: 'ATS Analysis', bg: '#EEF9F7', color: '#0F766E', border: 'rgba(15,118,110,0.12)' },
                        { icon: '🏗️', label: 'Resume Builder', bg: '#F5F3FF', color: '#7C3AED', border: 'rgba(124,58,237,0.12)' },
                        { icon: '🎯', label: 'JD Matching', bg: '#FFF0F6', color: '#DB2777', border: 'rgba(219,39,119,0.12)' },
                        { icon: '📊', label: 'Score Report', bg: '#FFF7ED', color: '#C2410C', border: 'rgba(194,65,12,0.12)' },
                      ].map(f => (
                        <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: f.bg, borderRadius: '9px', padding: '7px 10px', border: `1px solid ${f.border}` }}>
                          <span style={{ fontSize: '0.82rem' }}>{f.icon}</span>
                          <span style={{ fontSize: '0.71rem', fontWeight: 700, color: f.color }}>{f.label}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: 'auto' }}>
                      <button
                        onClick={() => { setActiveModule('resume'); setActiveTab('resume_dashboard'); }}
                        style={{ width: '100%', padding: '0.6rem 1rem', background: 'linear-gradient(135deg, #0F766E 0%, #14B8A6 100%)', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '0.82rem', color: '#fff', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 14px rgba(15,118,110,0.25)', transition: 'all 0.25s' }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(15,118,110,0.3)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(15,118,110,0.25)'; }}
                      >
                        <span>Open Module</span>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* CARD B: Communication Hub */}
                <div style={{
                  background: '#FFFFFF',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  border: '1px solid rgba(124,58,237,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 2px 16px rgba(124,58,237,0.06), 0 1px 3px rgba(0,0,0,0.04)',
                  transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1), box-shadow 0.28s cubic-bezier(0.4,0,0.2,1)',
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(124,58,237,0.12), 0 4px 10px rgba(0,0,0,0.05)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 16px rgba(124,58,237,0.06), 0 1px 3px rgba(0,0,0,0.04)'; }}
                >
                  {/* Card header */}
                  <div style={{ background: 'linear-gradient(135deg, #2D0A6B 0%, #4C1D95 50%, #7C3AED 100%)', padding: '1.1rem 1.25rem 1.25rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', right: '-30px', top: '-30px', width: '100px', height: '100px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
                    <div style={{ position: 'absolute', right: '10px', bottom: '-40px', width: '70px', height: '70px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)' }} />
                    <div style={{ position: 'absolute', left: '-20px', bottom: '-20px', width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(221,214,254,0.05)' }} />
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', position: 'relative' }}>
                      <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: '12px', padding: '0.55rem', border: '1px solid rgba(255,255,255,0.18)', flexShrink: 0, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#DDD6FE" strokeWidth="2.2">
                          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" y1="19" x2="12" y2="23" />
                          <line x1="8" y1="23" x2="16" y2="23" />
                        </svg>
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: '0 0 2px', fontWeight: 800, fontSize: '1rem', color: '#fff', letterSpacing: '-0.025em' }}>Communication Hub</h3>
                        <p style={{ margin: 0, fontSize: '0.7rem', color: 'rgba(255,255,255,0.65)', fontWeight: 500 }}>Daily Challenge · Speak · AI Coach</p>
                      </div>
                      <div style={{ background: 'rgba(221,214,254,0.15)', border: '1px solid rgba(221,214,254,0.25)', borderRadius: '6px', padding: '3px 8px', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.6rem', fontWeight: 800, color: '#DDD6FE', textTransform: 'uppercase', letterSpacing: '0.06em' }}>AI-Powered</span>
                      </div>
                    </div>
                    {/* Streak/XP mini-bar */}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '1rem', position: 'relative' }}>
                      {[
                        { label: 'Streak', val: `${streak}d`, icon: '🔥', color: '#FBBF24' },
                        { label: 'Level', val: `${level}`, icon: '⚡', color: '#A78BFA' },
                        { label: 'XP', val: `${xp}`, icon: '✨', color: '#34D399' },
                      ].map(s => (
                        <div key={s.label} style={{ flex: 1, background: 'rgba(255,255,255,0.07)', borderRadius: '8px', padding: '6px 8px', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 900, color: s.color }}>{s.icon} {s.val}</div>
                          <div style={{ fontSize: '0.56rem', fontWeight: 700, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ padding: '1.1rem 1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <p style={{ margin: '0 0 1rem', color: '#5C6E6D', fontSize: '0.78rem', fontWeight: 500, lineHeight: 1.6 }}>
                      Hone your technical speaking and viva skills using interactive AI conversation and real-time feedback.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '1.1rem' }}>
                      {[
                        { icon: '📅', label: 'Daily Challenge', bg: '#F5F3FF', color: '#7C3AED', border: 'rgba(124,58,237,0.12)' },
                        { icon: '🗣️', label: 'Speak Analysis', bg: '#EEF9F7', color: '#0F766E', border: 'rgba(15,118,110,0.12)' },
                        { icon: '🎭', label: 'AI Conversation', bg: '#FFF0F6', color: '#DB2777', border: 'rgba(219,39,119,0.12)' },
                        { icon: '🎙️', label: 'Mock Interviews', bg: '#FFF7ED', color: '#C2410C', border: 'rgba(194,65,12,0.12)' },
                      ].map(f => (
                        <div key={f.label} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: f.bg, borderRadius: '9px', padding: '7px 10px', border: `1px solid ${f.border}` }}>
                          <span style={{ fontSize: '0.82rem' }}>{f.icon}</span>
                          <span style={{ fontSize: '0.71rem', fontWeight: 700, color: f.color }}>{f.label}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: 'auto' }}>
                      <button
                        onClick={() => { setActiveModule('communication'); setActiveTab('communication_dashboard'); }}
                        style={{ width: '100%', padding: '0.6rem 1rem', background: 'linear-gradient(135deg, #4C1D95 0%, #7C3AED 100%)', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '0.82rem', color: '#fff', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 14px rgba(124,58,237,0.25)', transition: 'all 0.25s' }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(124,58,237,0.3)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(124,58,237,0.25)'; }}
                      >
                        <span>Open Module</span>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <Suspense fallback={<SuspenseFallback />}>
                {renderActiveWorkspace()}
              </Suspense>
            </div>
          )}
        </main>
      </div>
    );
  }

  // Group active checks for sidebar hover-reveal navigation
  const isResumeActive = activeTab === 'resume_analysis' || activeTab === 'resume_builder' || activeTab === 'resume' || activeTab === 'resume_dashboard';
  const isCommActive = activeTab === 'coaching' || activeTab === 'daily_challenge' || activeTab === 'conversation_partner' || activeTab === 'communication_dashboard';
  const isCareerActive = activeTab === 'interviews' || activeTab === 'career_coach' || activeTab === 'roadmap';

  // Logged in -> Show Premium Sidebar Layout Dashboard
  return (
    <div className="app-container-layout">
      {/* Left Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <svg className="sidebar-logo-svg" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="28" stroke="#14B8A6" strokeWidth="2.5" />
            <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#14B8A6" strokeWidth="3" />
            <circle cx="32" cy="36" r="2" fill="#14B8A6" />
          </svg>
          <span className="sidebar-title">VisionVoice AI</span>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            type="button" 
            className={`nav-item-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
            <span>Dashboard</span>
          </button>

          {/* SECTION 1: RESUME INTELLIGENCE */}
          <div className="sidebar-nav-group">
            <button 
              type="button" 
              className={`nav-item-btn ${isResumeActive ? 'active' : ''}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span>Resume Intelligence</span>
              <svg className="chevron-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <div className="sidebar-sub-nav">
              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'resume_analysis' ? 'active' : ''}`}
                onClick={() => setActiveTab('resume_analysis')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
                <span>Resume Analysis</span>
              </button>

              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'resume_builder' ? 'active' : ''}`}
                onClick={() => setActiveTab('resume_builder')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>Resume Builder</span>
              </button>
            </div>
          </div>

          {/* SECTION 2: COMMUNICATION COACH */}
          <div className="sidebar-nav-group">
            <button 
              type="button" 
              className={`nav-item-btn ${isCommActive ? 'active' : ''}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              </svg>
              <span>Communication Coach</span>
              <svg className="chevron-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <div className="sidebar-sub-nav">
              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'coaching' ? 'active' : ''}`}
                onClick={() => setActiveTab('coaching')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                </svg>
                <span>Speak Analysis</span>
              </button>

              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'daily_challenge' ? 'active' : ''}`}
                onClick={() => setActiveTab('daily_challenge')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                <span>Daily Challenge</span>
              </button>

              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'conversation_partner' ? 'active' : ''}`}
                onClick={() => setActiveTab('conversation_partner')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Conversation Partner</span>
              </button>
            </div>
          </div>

          {/* SECTION 3: ASSESSMENT & COACHING */}
          <div className="sidebar-nav-group">
            <button 
              type="button" 
              className={`nav-item-btn ${isCareerActive ? 'active' : ''}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>Assessment & Coaching</span>
              <svg className="chevron-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <div className="sidebar-sub-nav">
              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'interviews' ? 'active' : ''}`}
                onClick={() => setActiveTab('interviews')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                <span>Mock Interviews</span>
              </button>

              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'career_coach' ? 'active' : ''}`}
                onClick={() => setActiveTab('career_coach')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span>Career Coach</span>
              </button>

              <button 
                type="button" 
                className={`nav-sub-item-btn ${activeTab === 'roadmap' ? 'active' : ''}`}
                onClick={() => setActiveTab('roadmap')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <span>Smart Career Roadmap</span>
              </button>
            </div>
          </div>
        </nav>
        
        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="avatar-letter">
              {(user.profile?.full_name || user.username)[0].toUpperCase()}
            </div>
            <div className="user-profile-text">
              <span className="avatar-username" title={user.profile?.full_name || user.username}>
                {user.profile?.full_name || user.username}
              </span>
              <span className="avatar-dept">
                {getDepartmentFromRegisterNumber(user.profile?.register_number)}
              </span>
            </div>
          </div>
          <button onClick={handleLogout} className="sidebar-logout-btn" title="Sign Out">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Right Content Workspace */}
      <main className="main-content-workspace">
        <Suspense fallback={<SuspenseFallback />}>
          {/* TAB 1: STUDENT DASHBOARD */}
          {activeTab === 'dashboard' && (
            <Dashboard
              user={user}
              setUser={setUser}
              token={token}
              API_BASE={API_BASE}
              latestAnalysis={latestAnalysis}
              commAnalytics={commAnalytics}
              setActiveTab={setActiveTab}
            />
          )}

          {/* TAB 2: RESUME INTELLIGENCE */}
          {(activeTab === 'resume_analysis' || activeTab === 'resume_builder' || activeTab === 'resume') && (
            <Resume
              token={token}
              API_BASE={API_BASE}
              fetchWithAuth={fetchWithAuth}
              selectedRoles={selectedRoles}
              latestAnalysis={latestAnalysis}
              setLatestAnalysis={setLatestAnalysis}
              resumeHistory={resumeHistory}
              setResumeHistory={setResumeHistory}
              initialSubView={activeTab === 'resume_builder' ? 'builder' : activeTab === 'resume_analysis' ? 'analysis' : 'menu'}
            />
          )}

          {/* TAB 3: MOCK INTERVIEWS */}
          {activeTab === 'interviews' && (
            <MockInterviews
              token={token}
              API_BASE={API_BASE}
              user={user}
            />
          )}

          {/* TAB 4: COMMUNICATION COACH */}
          {activeTab === 'coaching' && (
            <CommunicationCoach
              token={token}
              API_BASE={API_BASE}
              commAnalytics={commAnalytics}
              fetchWithAuth={fetchWithAuth}
            />
          )}

          {/* TAB 7: DAILY CHALLENGE */}
          {activeTab === 'daily_challenge' && (
            <DailyChallenge
              token={token}
              API_BASE={API_BASE}
              user={user}
              setUser={setUser}
              fetchWithAuth={fetchWithAuth}
            />
          )}

          {/* TAB 8: CONVERSATION PARTNER */}
          {activeTab === 'conversation_partner' && (
            <ConversationPartner
              token={token}
              API_BASE={API_BASE}
              user={user}
              setUser={setUser}
              fetchWithAuth={fetchWithAuth}
            />
          )}

          {/* TAB 5: CAREER COACH */}
          {activeTab === 'career_coach' && (
            <CareerCoach
              user={user}
              latestAnalysis={latestAnalysis}
              token={token}
              API_BASE={API_BASE}
              fetchWithAuth={fetchWithAuth}
            />
          )}

          {/* TAB 6: SMART CAREER ROADMAP */}
          {activeTab === 'roadmap' && (
            <SmartRoadmap
              token={token}
              API_BASE={API_BASE}
              user={user}
              setUser={setUser}
              fetchWithAuth={fetchWithAuth}
              setActiveTab={setActiveTab}
            />
          )}
        </Suspense>
      </main>
    </div>
  );
}

export default App;

