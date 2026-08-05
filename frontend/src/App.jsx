import React, { useState, useEffect, Suspense, lazy, useRef } from 'react';
import './App.css';
import './premium-theme.css';
import resumeIllustration from './assets/resume_icon.png';
import communicationIllustration from './assets/mic_icon.png';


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

const API_BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || 'http://localhost:8000';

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
  const [showHubProfileModal, setShowHubProfileModal] = useState(false);

  // Active navigation tab ('dashboard', 'resume', 'interviews', 'coaching', 'roadmap')
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSkillTarget, setActiveSkillTarget] = useState('');

  // Active module for student users: null | 'resume' | 'communication'
  const [activeModule, setActiveModule] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Resume & Career analysis state
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [commAnalytics, setCommAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifModal, setShowNotifModal] = useState(false);

  // Verify and fetch profile
  useEffect(() => {
    if (token) {
      fetchProfile(token);
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const fetchProfile = async (accessToken) => {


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

        if (data.username !== '0000' && !visitLoggedRef.current) {
          visitLoggedRef.current = true;
          fetch(`${API_BASE}/api/communication/visit/`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            }
          }).then(vRes => {
            if (vRes.ok) {
              fetch(`${API_BASE}/api/auth/profile/`, {
                headers: {
                  'Authorization': `Bearer ${accessToken}`,
                  'Content-Type': 'application/json',
                }
              }).then(pRes => {
                if (pRes.ok) {
                  pRes.json().then(newData => {
                    setUser(newData);
                  });
                }
              });
            }
          }).catch(err => console.error("Error logging visit:", err));
        }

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
  const visitLoggedRef = useRef(false);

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

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/auth/notifications/`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/auth/notifications/mark-read/`, {
        method: 'POST',
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error("Error marking all read:", err);
    }
  };

  const handleMarkOneRead = async (id) => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/auth/notifications/${id}/mark-read/`, {
        method: 'POST',
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error("Error marking read:", err);
    }
  };

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [token]);

  const renderNotificationBell = () => {
    const hasUnread = notifications.some(n => !n.is_read);
    return (
      <button
        type="button"
        className="header-notification-icon"
        onClick={() => setShowNotifModal(true)}
        style={{ outline: 'none' }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {hasUnread && <span className="notif-badge" />}
      </button>
    );
  };

  const renderNotificationModal = () => {
    if (!showNotifModal) return null;

    const hasUnread = notifications.some(n => !n.is_read);

    const formatTime = (timeStr) => {
      try {
        const d = new Date(timeStr);
        return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      } catch (e) {
        return timeStr;
      }
    };

    return (
      <div className="notif-modal-overlay" onClick={() => setShowNotifModal(false)}>
        <div className="notif-modal" onClick={e => e.stopPropagation()}>
          <div className="notif-modal-header">
            <h4>🔔 Notifications</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {hasUnread && (
                <button className="notif-mark-all-btn" onClick={handleMarkAllRead}>
                  Mark all as read
                </button>
              )}
              <button className="notif-close-btn" onClick={() => setShowNotifModal(false)}>
                &times;
              </button>
            </div>
          </div>
          <div className="notif-modal-body">
            {notifications.length === 0 ? (
              <div className="notif-empty-state">
                <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span style={{ fontSize: '13.5px', fontWeight: 600 }}>No notifications yet</span>
              </div>
            ) : (
              notifications.map(notif => (
                <div
                  key={notif.id}
                  className={`notif-item ${notif.is_read ? '' : 'unread'}`}
                  onClick={() => handleMarkOneRead(notif.id)}
                >
                  <span className="notif-item-title">{notif.title}</span>
                  <span className="notif-item-message">{notif.message}</span>
                  <span className="notif-item-time">{formatTime(notif.created_at)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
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
      setActiveTab('overview');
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
      visitLoggedRef.current = false;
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

  const handleOpenHubProfileModal = () => {
    setProfileForm({
      full_name: user?.profile?.full_name || '',
      cgpa: user?.profile?.cgpa || '',
      career_goal: user?.profile?.career_goal || '',
    });
    const roles = user?.profile?.target_role
      ? user.profile.target_role.split(',').map(r => r.trim()).filter(Boolean)
      : [];
    setSelectedRoles(roles);
    setShowHubProfileModal(true);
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
        setTimeout(() => {
          setUpdateSuccessMsg('');
          setShowHubProfileModal(false);
        }, 1200);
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
          <span className="loader-text">Loading Learn2Lead AI...</span>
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
          if (user.username === '0000') setActiveTab('overview');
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
                <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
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
              <circle cx="32" cy="32" r="28" stroke="#ffffff" strokeWidth="2.5" />
              <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#ffffff" strokeWidth="3" />
              <circle cx="32" cy="36" r="2" fill="#ffffff" />
            </svg>
            <span className="sidebar-title">Learn2Lead Admin</span>
          </div>

          <nav className="sidebar-nav" style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 180px)', padding: '16px' }}>
            <button
              type="button"
              className={`nav-sub-item-btn ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <path d="M7 17l5-5 3 3 5-5" />
                <path d="M17 7h3v3" />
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
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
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
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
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
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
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
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
                <line x1="12" y1="19" x2="12" y2="22" />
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
                <circle cx="18" cy="18" r="3" />
                <circle cx="6" cy="6" r="3" />
                <circle cx="18" cy="6" r="3" />
                <path d="M18 9V6H9a3 3 0 0 0-3 3v6" />
                <line x1="6" y1="12" x2="18" y2="12" />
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
                <rect x="3" y="11" width="18" height="10" rx="2" />
                <circle cx="12" cy="5" r="2" />
                <path d="M12 7v4" />
                <line x1="8" y1="16" x2="8" y2="16" />
                <line x1="16" y1="16" x2="16" y2="16" />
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
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
                <path d="M9 6V4h6v2" />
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
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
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
                <path d="M3 3v18h18" />
                <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3" />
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
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34" />
                <path d="M12 2a6 6 0 0 1 6 6v3c0 2.2-1.8 4-4 4h-4a4 4 0 0 1-4-4V8a6 6 0 0 1 6-6z" />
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
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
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
        <main className="main-content-workspace" style={{ position: 'relative' }}>
          <div style={{ position: 'sticky', top: 0, zIndex: 90, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 32px', background: '#FFFFFF', borderBottom: '1px solid rgba(15, 118, 110, 0.08)', boxShadow: '0 4px 20px rgba(15, 118, 110, 0.01)' }}>
            <span style={{ fontSize: '15px', fontWeight: 800, color: '#0F766E', textTransform: 'capitalize' }}>
              Admin Panel — {activeTab.replace('_', ' ')}
            </span>
            {renderNotificationBell()}
          </div>
          <Suspense fallback={<SuspenseFallback />}>
            <AdminDashboard activeSection={activeTab} onNavigate={setActiveTab} />
          </Suspense>
        </main>
        {renderNotificationModal()}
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
              notificationBell={renderNotificationBell()}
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
              activeSkillTarget={activeSkillTarget}
              setActiveSkillTarget={setActiveSkillTarget}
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
      const moduleTitle = isResume ? 'Resume Intelligence' : 'Communication Hub';
      const moduleColor = '#1a1a1a';

      const navIcon = (d) => (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
          {d}
        </svg>
      );
      const ICONS = {
        home: navIcon(<><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h14V10" /></>),
        search: navIcon(<><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>),
        edit: navIcon(<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>),
        calendar: navIcon(<><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>),
        mic: navIcon(<><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v1a7 7 0 0 1-14 0v-1" /><line x1="12" y1="19" x2="12" y2="22" /></>),
        chat: navIcon(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />),
        video: navIcon(<><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-4v12l-6-4" /></>),
      };

      const resumeNavItems = [
        { tab: 'resume_dashboard', icon: ICONS.home, label: 'Dashboard' },
        { tab: 'resume_analysis', icon: ICONS.search, label: 'ATS Analysis' },
        { tab: 'resume_builder', icon: ICONS.edit, label: 'Resume Builder' },
      ];
      const commNavItems = [
        { tab: 'communication_dashboard', icon: ICONS.home, label: 'Dashboard' },
        { tab: 'daily_challenge', icon: ICONS.calendar, label: 'Daily Challenge' },
        { tab: 'coaching', icon: ICONS.mic, label: 'Speak Analysis' },
        { tab: 'conversation_partner', icon: ICONS.chat, label: 'AI Conversation' },
        { tab: 'interviews', icon: ICONS.video, label: 'Mock Interviews' },
      ];
      const navItems = isResume ? resumeNavItems : commNavItems;

      const isTabActive = (tab) => activeTab === tab;

      return (
        <div className="premium-module-shell" style={{ display: 'flex', height: '100vh', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', overflow: 'hidden', padding: '10px', gap: '10px', boxSizing: 'border-box' }}>
          {/* Module Sidebar */}
          <aside className={`premium-module-sidebar${sidebarOpen ? '' : ' collapsed'}`} style={{ background: '#2E3135', display: 'flex', flexDirection: 'column', zIndex: 10, transition: 'width 0.16s cubic-bezier(0.16, 1, 0.3, 1), min-width 0.16s cubic-bezier(0.16, 1, 0.3, 1)', overflow: 'hidden', boxShadow: '0 8px 28px rgba(0,0,0,0.15)', borderRadius: '22px', height: '100%' }}>
            {/* Brand Header */}
            <div style={{ padding: sidebarOpen ? '1.2rem 1rem 1rem' : '1.2rem 0.6rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.9rem', justifyContent: sidebarOpen ? 'flex-start' : 'center' }}>
                <div style={{ background: 'rgba(255,255,255,0.14)', borderRadius: '9px', padding: '7px', flexShrink: 0, boxShadow: '0 4px 10px rgba(0,0,0,0.18)', transition: 'transform 0.2s ease', border: '1px solid rgba(255,255,255,0.18)' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.06)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                >
                  <svg viewBox="0 0 64 64" fill="none" style={{ width: '18px', height: '18px', display: 'block' }}>
                    <circle cx="32" cy="32" r="28" stroke="#ffffff" strokeWidth="2.5" />
                    <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#ffffff" strokeWidth="3" />
                    <circle cx="32" cy="36" r="2" fill="#ffffff" />
                  </svg>
                </div>
                {sidebarOpen && <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#ffffff', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>Learn2Lead AI</span>}
              </div>
              {/* Active module pill */}
              {sidebarOpen && (
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', padding: '9px 11px', border: '1px solid rgba(255,255,255,0.16)' }}>
                  <div style={{ fontSize: '0.58rem', fontWeight: 700, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '3px' }}>Active Module</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#B18B5E', flexShrink: 0, boxShadow: '0 0 0 3px rgba(177,139,94,0.25)', animation: 'mm-pulse-dot 2s ease-in-out infinite' }} />
                    <span style={{ fontSize: '0.83rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>{moduleTitle}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Back to Hub */}
            <div style={{ padding: sidebarOpen ? '0.7rem 0.875rem' : '0.7rem 0.6rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <button
                onClick={() => { setActiveModule(null); setActiveTab('welcome'); }}
                title="Back to Hub"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: sidebarOpen ? 'flex-start' : 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '9px', padding: sidebarOpen ? '0.5rem 0.75rem' : '0.5rem', color: 'rgba(255,255,255,0.75)', fontWeight: 600, fontSize: '0.77rem', cursor: 'pointer', transition: 'all 0.18s ease', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.transform = 'translateX(2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.transform = 'translateX(0)'; }}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <path d="M19 12H5M5 12l7 7M5 12l7-7" />
                </svg>
                {sidebarOpen && 'Back to Hub'}
              </button>
            </div>

            {/* Nav Items */}
            <nav style={{ flex: 1, padding: sidebarOpen ? '0.7rem 0.75rem' : '0.7rem 0.6rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {sidebarOpen && <div style={{ fontSize: '0.57rem', fontWeight: 700, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 0.4rem', marginBottom: '6px', marginTop: '2px' }}>Navigation</div>}
              {navItems.map(item => {
                const isActive = activeTab === item.tab;
                return (
                  <button
                    key={item.label}
                    onClick={() => setActiveTab(item.tab)}
                    title={item.label}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', justifyContent: sidebarOpen ? 'flex-start' : 'center', gap: '0.6rem',
                      padding: sidebarOpen ? '0.58rem 0.7rem' : '0.58rem 0',
                      borderRadius: '10px',
                      border: 'none',
                      background: isActive ? 'rgba(255,255,255,0.18)' : 'transparent',
                      color: isActive ? '#fff' : 'rgba(255,255,255,0.68)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.82rem', cursor: 'pointer', textAlign: 'left',
                      transition: 'all 0.2s ease',
                      fontFamily: 'inherit',
                      position: 'relative',
                      boxShadow: isActive ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
                      transform: isActive ? 'translateX(2px)' : 'translateX(0)',
                    }}
                    onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.transform = 'translateX(2px)'; } }}
                    onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.68)'; e.currentTarget.style.transform = 'translateX(0)'; } }}
                  >
                    {isActive && <div style={{ position: 'absolute', left: '-0.75rem', top: '18%', bottom: '18%', width: '3px', borderRadius: '0 2px 2px 0', background: '#B18B5E' }} />}
                    <div style={{ width: '27px', height: '27px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {item.icon}
                    </div>
                    {sidebarOpen && <span style={{ flex: 1, whiteSpace: 'nowrap' }}>{item.label}</span>}
                  </button>
                );
              })}
            </nav>

            {/* User Footer */}
            <div style={{ padding: sidebarOpen ? '0.875rem' : '0.6rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: sidebarOpen ? 'flex-start' : 'center', gap: '0.6rem', marginBottom: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(255,255,255,0.2)' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#ffffff' }}>
                    {(user.profile?.full_name || user.username || 'U')[0].toUpperCase()}
                  </span>
                </div>
                {sidebarOpen && (
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '3px' }}>
                      {user.profile?.full_name || user.username}
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#fff', background: 'rgba(255,255,255,0.16)', padding: '1px 6px', borderRadius: '4px' }}>Lv {level}</span>
                      {activeModule === 'communication' && (
                        <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#fff', background: 'rgba(255,255,255,0.16)', padding: '1px 6px', borderRadius: '4px' }}>{streak}d</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={handleLogout}
                title="Sign Out"
                style={{ width: '100%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', color: 'rgba(255,255,255,0.8)', borderRadius: '8px', padding: '7px 0', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, transition: 'all 0.18s ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#DC2626'; e.currentTarget.style.borderColor = '#DC2626'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.16)'; e.currentTarget.style.color = 'rgba(255,255,255,0.8)'; }}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                {sidebarOpen && 'Sign Out'}
              </button>
            </div>
          </aside>

          {/* Module Main Content */}
          <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>



            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 32px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <button
                  onClick={() => setSidebarOpen(o => !o)}
                  title={sidebarOpen ? 'Collapse menu' : 'Expand menu'}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', background: '#2E3135', border: '1px solid #2E3135', color: '#FFFFFF', cursor: 'pointer', flexShrink: 0 }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#3A3D42'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#2E3135'; }}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="4" y1="7" x2="20" y2="7" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="17" x2="20" y2="17" />
                  </svg>
                </button>
                {activeTab !== 'resume_dashboard' && (
                  <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2E3135' }}>
                    {getWorkspaceTitle()}
                  </span>
                )}
              </div>
              {renderNotificationBell()}
            </div>
            <div style={{ position: 'relative', zIndex: 1, flex: 1, overflowY: 'auto' }}>
              <Suspense fallback={<SuspenseFallback />}>
                {renderActiveWorkspace()}
              </Suspense>
            </div>
          </div>
          {renderNotificationModal()}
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
              <span style={{ fontWeight: 900, fontSize: '1.3rem', color: '#0F766E', letterSpacing: '-0.02em' }}>Learn2Lead AI</span>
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
              {renderNotificationBell()}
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
              {renderNotificationBell()}
            </div>
          </div>
        )}

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {isHubView ? (
            <div className="premium-hub-content" style={{ padding: '1.5rem 1.25rem', maxWidth: '1100px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
              {/* Banner */}
              <div className="premium-hub-hero" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', position: 'relative' }}>
                {/* Mountain peak background graphic */}
                <svg viewBox="0 0 500 220" className="premium-hub-hero-mountain">
                  <defs>
                    <linearGradient id="mountainHighlight" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#80CBC4" />
                      <stop offset="40%" stopColor="#26A69A" />
                      <stop offset="100%" stopColor="#00695C" />
                    </linearGradient>
                    <linearGradient id="mountainShadow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#005B52" />
                      <stop offset="100%" stopColor="#00332E" />
                    </linearGradient>
                    <linearGradient id="fogGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FAF5EE" stopOpacity="0" />
                      <stop offset="30%" stopColor="#FAF5EE" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#FAF5EE" stopOpacity="1" />
                    </linearGradient>
                  </defs>

                  {/* Peak 4 (Leftmost, lowest, back) */}
                  <path d="M 100 220 C 125 200, 155 170, 180 150 Q 176 185, 172 220 Z" fill="url(#mountainHighlight)" />
                  <path d="M 180 150 C 200 170, 220 195, 240 220 L 172 220 Q 176 185, 180 150 Z" fill="url(#mountainShadow)" />

                  {/* Peak 3 (Mid-left, back) */}
                  <path d="M 150 220 C 180 190, 215 155, 250 120 Q 245 170, 240 220 Z" fill="url(#mountainHighlight)" />
                  <path d="M 250 120 C 275 150, 300 185, 320 220 L 240 220 Q 245 170, 250 120 Z" fill="url(#mountainShadow)" />

                  {/* Peak 2 (Mid-right, midground) */}
                  <path d="M 210 220 C 245 175, 285 130, 320 80 Q 312 150, 305 220 Z" fill="url(#mountainHighlight)" />
                  <path d="M 320 80 C 345 130, 375 175, 400 220 L 305 220 Q 312 150, 320 80 Z" fill="url(#mountainShadow)" />

                  {/* Peak 1 (Rightmost, highest, foreground) */}
                  <path d="M 280 220 C 320 160, 360 100, 400 35 Q 392 127, 385 220 Z" fill="url(#mountainHighlight)" />
                  <path d="M 400 35 C 425 90, 455 155, 480 220 L 385 220 Q 392 127, 400 35 Z" fill="url(#mountainShadow)" />

                  {/* Flagpole on Peak 1 */}
                  <line x1="400" y1="35" x2="400" y2="8" stroke="#004D40" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="400" cy="8" r="1.5" fill="#004D40" />

                  {/* Flag on Peak 1 */}
                  <path d="M 400 8 C 410 6, 418 12, 428 8 L 428 20 C 418 24, 410 18, 400 20 Z" fill="#00796B" />

                  {/* Mist Overlay at the bottom */}
                  <rect x="0" y="150" width="500" height="70" fill="url(#fogGrad)" />
                </svg>

                {/* Hero Content layout */}
                <div className="premium-hub-hero-container">
                  {/* Left Column: Welcome & Target Role */}
                  <div className="premium-hub-hero-left">
                    <div>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#0F766E', display: 'block', marginBottom: '0.5rem' }}>SDE Placement Readiness Hub</span>
                      <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#044E49', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        Welcome back, {user.profile?.full_name || user.username}!{' '}
                        <span
                          onClick={handleOpenHubProfileModal}
                          style={{ cursor: 'pointer', display: 'inline-block', transition: 'transform 0.2s' }}
                          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.15)'}
                          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                          title="Click to edit profile"
                        >
                          👋
                        </span>
                      </h2>
                      <p style={{ margin: 0, color: '#4A5568', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.5 }}>
                        Track your milestones, prepare resumes, and polish your communication skills.
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#FAF6EE', borderRadius: '9999px', padding: '5px 8px 5px 5px', border: '1px solid rgba(15, 118, 110, 0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.02)', width: 'fit-content' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', flexShrink: 0 }}>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="12" r="5" />
                          <circle cx="12" cy="12" r="1" fill="currentColor" />
                          <line x1="12" y1="1" x2="12" y2="3" />
                          <line x1="12" y1="21" x2="12" y2="23" />
                          <line x1="1" y1="12" x2="3" y2="12" />
                          <line x1="21" y1="12" x2="23" y2="12" />
                        </svg>
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#2D3748', whiteSpace: 'nowrap' }}>
                        Target Role: <span style={{ color: '#0F766E', fontWeight: 800 }}>{user.profile?.target_role || 'Not set'}</span>
                      </span>

                      <div style={{ width: '1px', height: '14px', background: 'rgba(15, 118, 110, 0.15)', flexShrink: 0 }} />

                      <button
                        onClick={handleOpenHubProfileModal}
                        title="Edit Target Role"
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: '4px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '50%',
                          color: '#0F766E',
                          transition: 'background-color 0.2s, transform 0.2s',
                          width: '24px',
                          height: '24px',
                          flexShrink: 0
                        }}
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(15, 118, 110, 0.08)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.transform = 'scale(1)'; }}
                      >
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Middle Column: Metrics + Button */}
                  <div className="premium-hub-hero-right">
                    {/* Metrics Section */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      {[
                        {
                          label: 'READINESS INDEX', val: `${overallReadiness}%`, pct: overallReadiness,
                          icon: (
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 17l6-6 4 4 7-8" /><path d="M15 7h5v5" />
                            </svg>
                          ),
                        },
                        {
                          label: 'CURRENT LEVEL', val: `${level}`, pct: 100,
                          icon: (
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z" />
                            </svg>
                          ),
                        },
                        {
                          label: 'STREAK FLAME', val: `${streak}d`, pct: 100,
                          icon: (
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#0F766E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2c1.5 3-2 5-2 8a4 4 0 0 0 8 0c1 1.5 1 3.5 1 4.5a7 7 0 1 1-14 0C5 10 9 8 12 2Z" />
                            </svg>
                          ),
                        },
                      ].map((m, i) => (
                        <div key={m.label} className="analytics-metric-card" style={{ animationDelay: `${i * 0.08}s` }}>
                          <div className="analytics-metric-icon-ring" style={{ '--pct': m.pct }}>
                            {m.icon}
                          </div>
                          <div className="analytics-metric-value">{m.val}</div>
                          <div className="analytics-metric-label">{m.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Button */}
                    <button
                      onClick={() => setActiveTab('roadmap')}
                      style={{ background: '#0F766E', color: '#FFFFFF', border: 'none', padding: '0.75rem 1.6rem', borderRadius: '12px', fontWeight: 800, cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 12px rgba(15, 118, 110, 0.15)', transition: 'all 0.2s', fontFamily: 'inherit' }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#0D615B'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#0F766E'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                      <span>View SDE Placement Roadmap</span>
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>

                  {/* Spacer for mountain graphics (prevent overlaps on desktop) */}
                  <div className="premium-hub-hero-spacer" />
                </div>
              </div>

              {/* Edit Personal Information Modal */}
              {showHubProfileModal && (
                <div
                  onClick={() => setShowHubProfileModal(false)}
                  style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 22, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{ background: '#FFFFFF', borderRadius: '16px', padding: '1.75rem', width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#0F766E' }}>Edit Personal Information</h3>
                      <button onClick={() => setShowHubProfileModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer', color: '#5C6E6D', lineHeight: 1 }}>&times;</button>
                    </div>

                    <form onSubmit={handleProfileUpdate}>
                      {updateSuccessMsg && (
                        <div style={{ background: '#ECFDF5', color: '#059669', padding: '0.6rem 0.9rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', marginBottom: '1rem' }}>{updateSuccessMsg}</div>
                      )}

                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#2F3E46', marginBottom: '0.35rem' }}>Full Name</label>
                      <input
                        type="text"
                        name="full_name"
                        required
                        value={profileForm.full_name}
                        onChange={handleProfileFormChange}
                        placeholder="e.g. Harish S"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(15,118,110,0.2)', fontSize: '0.9rem', marginBottom: '1rem' }}
                      />

                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#2F3E46', marginBottom: '0.35rem' }}>Target Role</label>
                      <input
                        type="text"
                        value={selectedRoles.join(', ')}
                        onChange={(e) => setSelectedRoles(e.target.value.split(',').map(r => r.trim()).filter(Boolean))}
                        placeholder="e.g. Software Engineer, AI / ML Engineer"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(15,118,110,0.2)', fontSize: '0.9rem', marginBottom: '1rem' }}
                      />

                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#2F3E46', marginBottom: '0.35rem' }}>Career Goal</label>
                      <textarea
                        rows="3"
                        name="career_goal"
                        value={profileForm.career_goal}
                        onChange={handleProfileFormChange}
                        placeholder="e.g. Proactive Software Engineer passionate about AI-driven web applications..."
                        style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(15,118,110,0.2)', fontSize: '0.9rem', marginBottom: '1.25rem', resize: 'vertical', fontFamily: 'inherit' }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                        <button type="button" onClick={() => setShowHubProfileModal(false)} style={{ background: 'transparent', border: '1px solid rgba(15,118,110,0.2)', color: '#5C6E6D', padding: '0.55rem 1.1rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                          Cancel
                        </button>
                        <button type="submit" disabled={isUpdating} style={{ background: '#0F766E', color: '#FFFFFF', border: 'none', padding: '0.55rem 1.3rem', borderRadius: '8px', fontWeight: 800, fontSize: '0.85rem', cursor: isUpdating ? 'not-allowed' : 'pointer', opacity: isUpdating ? 0.7 : 1 }}>
                          {isUpdating ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Grid Cards — redesigned */}
              <div className="premium-hub-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>

                {/* CARD A: Resume Intelligence */}
                <div className="hub-module-card" style={{
                  position: 'relative',
                  overflow: 'hidden',
                  background: 'linear-gradient(150deg, #e8f5f2 0%, #cfe9e3 55%, #bfe2da 100%)',
                  borderRadius: '28px',
                  border: '1px solid rgba(15, 118, 110, 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 10px 30px rgba(15, 118, 110, 0.08)',
                  transition: 'all 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
                  padding: '2rem 2rem 2.5rem',
                  boxSizing: 'border-box',
                  minHeight: '460px'
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 18px 44px rgba(15, 118, 110, 0.16)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(15, 118, 110, 0.08)'; }}
                >
                  {/* Decorative curved waves */}
                  <svg viewBox="0 0 400 460" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <path d="M 80 -20 C 200 100, 200 300, 60 480" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
                    <path d="M 140 -20 C 260 110, 260 320, 120 480" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="1.5" />
                    <path d="M 300 500 C 230 400, 260 220, 400 140" fill="none" stroke="rgba(15,118,110,0.16)" strokeWidth="1.5" />
                    <path d="M 340 500 C 270 400, 300 230, 420 150" fill="none" stroke="rgba(15,118,110,0.09)" strokeWidth="1.5" />
                    <circle cx="330" cy="40" r="70" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <circle cx="330" cy="40" r="95" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
                  </svg>
                  {/* Decorative bubbles */}
                  <div style={{ position: 'absolute', width: '210px', height: '210px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.55), rgba(255,255,255,0) 70%)', top: '-90px', right: '-60px', pointerEvents: 'none' }} />
                  <div style={{ position: 'absolute', width: '140px', height: '140px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(15,118,110,0.14), rgba(15,118,110,0) 70%)', bottom: '-50px', left: '10%', pointerEvents: 'none' }} />
                  <div style={{ position: 'absolute', width: '14px', height: '14px', borderRadius: '50%', background: 'rgba(255,255,255,0.7)', top: '18%', right: '30%', pointerEvents: 'none' }} />
                  <div style={{ position: 'absolute', width: '9px', height: '9px', borderRadius: '50%', background: 'rgba(255,255,255,0.55)', bottom: '16%', right: '10%', pointerEvents: 'none' }} />

                  <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', boxShadow: '0 6px 16px rgba(15,118,110,0.3)' }}>
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                      </svg>
                    </div>

                    <h3 style={{ margin: '0 0 10px', fontWeight: 900, fontSize: '1.5rem', color: '#044E49', letterSpacing: '-0.02em' }}>Resume Intelligence</h3>
                    <p style={{ margin: '0 0 1.5rem', color: '#3F5350', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.6, maxWidth: '78%' }}>
                      Evaluate your resume against top industry standards and build ATS-optimised resumes that get noticed.
                    </p>

                    {/* Tags / Subfeatures */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '1.5rem', maxWidth: '78%' }}>
                      {[
                        { icon: '🔍', label: 'ATS Analysis', tab: 'resume_analysis' },
                        { icon: '📝', label: 'Resume Builder', tab: 'resume_builder' },
                        { icon: '🎯', label: 'JD Matching', tab: 'resume_analysis' },
                        { icon: '📊', label: 'Score Report', tab: 'resume_dashboard' }
                      ].map(f => (
                        <button
                          key={f.label}
                          onClick={() => { setActiveModule('resume'); setActiveTab(f.tab); }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '7px',
                            background: 'rgba(255,255,255,0.7)',
                            border: 'none',
                            borderRadius: '999px', padding: '8px 16px', cursor: 'pointer',
                            transition: 'all 0.2s', fontFamily: 'inherit', fontSize: '0.78rem',
                            fontWeight: 700, color: '#044E49', boxShadow: '0 2px 8px rgba(15,118,110,0.06)'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#FFFFFF'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.7)'; }}
                        >
                          <span style={{ fontSize: '0.9rem' }}>{f.icon}</span>
                          <span>{f.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Open Button */}
                    <button
                      onClick={() => { setActiveModule('resume'); setActiveTab('resume_dashboard'); }}
                      style={{
                        background: '#0F766E', color: '#FFFFFF', border: 'none',
                        padding: '1rem 1.75rem', borderRadius: '9999px', fontWeight: 800,
                        fontSize: '0.9rem', cursor: 'pointer', width: '100%', maxWidth: '340px', marginTop: 'auto',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        boxShadow: '0 8px 20px rgba(15, 118, 110, 0.3)', transition: 'all 0.2s', fontFamily: 'inherit'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#0D615B'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#0F766E'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                      <span>Open</span>
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>

                  {/* Floating illustration, bottom-right inset */}
                  <img src={resumeIllustration} alt="Resume Intelligence" style={{ position: 'absolute', right: '1.5rem', bottom: '5.5rem', width: '150px', height: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 14px 22px rgba(15,118,110,0.28))', transform: 'rotate(-2deg)' }} />
                </div>

                {/* CARD B: Communication Hub */}
                <div className="hub-module-card" style={{
                  position: 'relative',
                  overflow: 'hidden',
                  background: 'linear-gradient(150deg, #e9f4f2 0%, #d3e8e4 55%, #c3ddd8 100%)',
                  borderRadius: '28px',
                  border: '1px solid rgba(15, 118, 110, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 10px 30px rgba(15, 118, 110, 0.07)',
                  transition: 'all 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
                  padding: '2rem 2rem 2.5rem',
                  boxSizing: 'border-box',
                  minHeight: '460px'
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 18px 44px rgba(15, 118, 110, 0.14)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(15, 118, 110, 0.07)'; }}
                >
                  {/* Decorative curved waves */}
                  <svg viewBox="0 0 400 460" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <path d="M 80 -20 C 200 100, 200 300, 60 480" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
                    <path d="M 140 -20 C 260 110, 260 320, 120 480" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="1.5" />
                    <path d="M 300 500 C 230 400, 260 220, 400 140" fill="none" stroke="rgba(15,118,110,0.16)" strokeWidth="1.5" />
                    <path d="M 340 500 C 270 400, 300 230, 420 150" fill="none" stroke="rgba(15,118,110,0.09)" strokeWidth="1.5" />
                    <circle cx="330" cy="40" r="70" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
                    <circle cx="330" cy="40" r="95" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
                  </svg>
                  {/* Decorative bubbles */}
                  <div style={{ position: 'absolute', width: '210px', height: '210px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.5), rgba(255,255,255,0) 70%)', top: '-90px', right: '-60px', pointerEvents: 'none' }} />
                  <div style={{ position: 'absolute', width: '140px', height: '140px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(15,118,110,0.14), rgba(15,118,110,0) 70%)', bottom: '-50px', left: '10%', pointerEvents: 'none' }} />
                  <div style={{ position: 'absolute', width: '14px', height: '14px', borderRadius: '50%', background: 'rgba(255,255,255,0.7)', top: '18%', right: '30%', pointerEvents: 'none' }} />
                  <div style={{ position: 'absolute', width: '9px', height: '9px', borderRadius: '50%', background: 'rgba(255,255,255,0.55)', bottom: '16%', right: '10%', pointerEvents: 'none' }} />

                  <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', boxShadow: '0 6px 16px rgba(15,118,110,0.3)' }}>
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                    </div>

                    <h3 style={{ margin: '0 0 10px', fontWeight: 900, fontSize: '1.5rem', color: '#044E49', letterSpacing: '-0.02em' }}>Communication Hub</h3>
                    <p style={{ margin: '0 0 1.25rem', color: '#3F5350', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.6, maxWidth: '78%' }}>
                      Hone your technical speaking and viva skills using interactive AI conversations and real-time feedback.
                    </p>

                    {/* Stat pills */}
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '1.25rem' }}>
                      {[
                        { icon: '🔥', val: `${streak}d`, label: 'STREAK' },
                        { icon: '⚡', val: `${level}`, label: 'LEVEL' },
                        { icon: '⭐', val: `${xp}`, label: 'XP' },
                      ].map(s => (
                        <div key={s.label} style={{ background: 'rgba(255,255,255,0.7)', borderRadius: '12px', padding: '7px 12px', textAlign: 'center', minWidth: '62px', boxShadow: '0 2px 8px rgba(15,118,110,0.06)' }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: 900, color: '#044E49' }}>{s.icon} {s.val}</div>
                          <div style={{ fontSize: '0.52rem', fontWeight: 800, color: '#3F5350', letterSpacing: '0.05em' }}>{s.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Tags / Subfeatures */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '1.5rem', maxWidth: '78%' }}>
                      {[
                        { icon: '📅', label: 'Daily Challenge', tab: 'daily_challenge' },
                        { icon: '🗣️', label: 'Speak Analysis', tab: 'coaching' },
                        { icon: '🎭', label: 'AI Conversation', tab: 'conversation_partner' },
                        { icon: '🎙️', label: 'Mock Interviews', tab: 'interviews' }
                      ].map(f => (
                        <button
                          key={f.label}
                          onClick={() => { setActiveModule('communication'); setActiveTab(f.tab); }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '7px',
                            background: 'rgba(255,255,255,0.7)',
                            border: 'none',
                            borderRadius: '999px', padding: '8px 16px', cursor: 'pointer',
                            transition: 'all 0.2s', fontFamily: 'inherit', fontSize: '0.78rem',
                            fontWeight: 700, color: '#044E49', boxShadow: '0 2px 8px rgba(15,118,110,0.06)'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#FFFFFF'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.7)'; }}
                        >
                          <span style={{ fontSize: '0.9rem' }}>{f.icon}</span>
                          <span>{f.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Open Button */}
                    <button
                      onClick={() => { setActiveModule('communication'); setActiveTab('communication_dashboard'); }}
                      style={{
                        background: '#0F766E', color: '#FFFFFF', border: 'none',
                        padding: '1rem 1.75rem', borderRadius: '9999px', fontWeight: 800,
                        fontSize: '0.9rem', cursor: 'pointer', width: '100%', maxWidth: '340px', marginTop: 'auto',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                        boxShadow: '0 8px 20px rgba(15, 118, 110, 0.3)', transition: 'all 0.2s', fontFamily: 'inherit'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#0D615B'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#0F766E'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                      <span>Open</span>
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>

                  {/* Floating illustration, bottom-right inset */}
                  <img src={communicationIllustration} alt="Communication Hub" style={{ position: 'absolute', right: '1.5rem', bottom: '5.5rem', width: '150px', height: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 14px 22px rgba(15,118,110,0.24))', transform: 'rotate(2deg)' }} />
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
          <span className="sidebar-title">Learn2Lead AI</span>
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
              setActiveSkillTarget={setActiveSkillTarget}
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
              activeSkillTarget={activeSkillTarget}
              setActiveSkillTarget={setActiveSkillTarget}
            />
          )}
        </Suspense>
      </main>
      {renderNotificationModal()}
    </div>
  );
}

export default App;

