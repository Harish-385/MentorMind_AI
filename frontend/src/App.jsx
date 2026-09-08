import React, { useState, useEffect, Suspense, lazy, useRef } from 'react';
import './App.css';
import './premium-theme.css';
import resumeIllustration from './assets/notepad1.png';
import communicationIllustration from './assets/mic1.png';


import StaffDashboard from './components/admin/StaffDashboard';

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
const Auth = lazy(() => import('./components/accounts/PremiumSignUp'));
const SuspenseFallback = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 200, color: '#d8bb86', fontFamily: 'inherit', fontSize: 14 }}>
    Loading...
  </div>
);

const API_BASE = (import.meta.env && import.meta.env.VITE_API_BASE)
  ? import.meta.env.VITE_API_BASE
  : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? '' : 'http://localhost:8000');

const getDepartmentFromRegisterNumber = (registerNumber) => {
  if (!registerNumber) return 'General';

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

  // Module flags: { moduleKey: 'visible' | 'hidden' | 'maintenance' }
  const [moduleFlags, setModuleFlags] = useState(() => {
    try { return JSON.parse(localStorage.getItem('admin_module_flags') || '{}'); } catch { return {}; }
  });
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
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

  // Active navigation tab — admin defaults to 'overview', student to 'dashboard'
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSkillTarget, setActiveSkillTarget] = useState('');

  // Active module for student users: null | 'resume' | 'communication'
  const [activeModule, setActiveModule] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(true);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);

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

      let data = {};
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else if (!response.ok) {
        setIsLoading(false);
        return;
      }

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

        if (data.username === '0000') {
          setActiveTab('overview');
        } else {
          setActiveTab('dashboard');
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

    if (!window.isSwitchingUser) {
      localStorage.removeItem('switched_from_admin');
    }

    if (data.must_change_password) {
      setMustChangePassword(true);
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
      localStorage.removeItem('switched_from_admin');
      setIsLoading(false);
      setActiveTab('dashboard');
      setActiveModule(null);
      setLatestAnalysis(null);
      setResumeHistory([]);
      setCommAnalytics(null);
    }
  };

  const handleSwitchUser = async (username) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/switch-user/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (res.ok) {
        // Navigate to correct default tab for the switched role
        if (username === '0000' || localStorage.getItem('switched_from_admin') === 'true' && username === localStorage.getItem('original_admin_username')) {
          setActiveTab('overview');
          localStorage.removeItem('switched_from_admin');
          localStorage.removeItem('original_admin_username');
        } else {
          setActiveTab('dashboard');
          setActiveModule(null);
          localStorage.setItem('switched_from_admin', 'true');
        }
        window.isSwitchingUser = true;
        handleAuthSuccess(data);
        window.isSwitchingUser = false;
      } else {
        alert(data.detail || 'Failed to switch user.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error.');
    }
  };

  const renderSwitchUserDropdown = () => {
    const isAdmin = user?.username === '0000';
    const isSwitchedFromAdmin = localStorage.getItem('switched_from_admin') === 'true';

    if (!isAdmin && !isSwitchedFromAdmin) {
      return null;
    }

    const originalAdmin = localStorage.getItem('original_admin_username') || '0000';
    const targetRole = isAdmin ? '953623243090' : originalAdmin;
    const label = isAdmin ? 'Switch to Student' : 'Switch to Admin';
    const icon = isAdmin ? (
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    );

    return (
      <div style={{ userSelect: 'none' }}>
        <button
          onClick={() => handleSwitchUser(targetRole)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            padding: '6px 12px',
            borderRadius: '10px',
            border: '1.5px solid rgba(38,40,44,0.15)',
            background: '#FFFFFF',
            color: '#26282C',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 1px 4px rgba(38,40,44,0.06)',
            transition: 'all 0.15s',
            fontFamily: 'inherit',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'rgba(38,40,44,0.3)';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(38,40,44,0.1)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'rgba(38,40,44,0.15)';
            e.currentTarget.style.boxShadow = '0 1px 4px rgba(38,40,44,0.06)';
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', color: isAdmin ? '#2563EB' : '#B8860B' }}>
            {icon}
          </span>
          <span>{label}</span>
        </button>
      </div>
    );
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
            <circle cx="32" cy="32" r="30" stroke="#454950" strokeWidth="2" strokeDasharray="10 5" className="spin-dash" />
            <circle cx="32" cy="32" r="22" fill="#454950" opacity="0.1" />
            <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#454950" strokeWidth="3" />
            <circle cx="32" cy="36" r="3" fill="#454950" />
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
        alert('Password updated successfully!');
      }
    } catch { setChangePwError('Network error. Please try again.'); }
    setChangePwLoading(false);
  };

  const renderChangePasswordModal = () => {
    return (
      <div style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)'
      }}>
        <div style={{
          background: '#ffffff',
          borderRadius: '20px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          boxShadow: '0 24px 64px rgba(15, 23, 42, 0.22)',
          padding: '36px', width: '100%', maxWidth: '400px',
          position: 'relative'
        }}>
          <button
            onClick={() => setMustChangePassword(false)}
            style={{
              position: 'absolute', top: '16px', right: '16px',
              background: 'none', border: 'none', fontSize: '20px',
              color: '#8BA1A0', cursor: 'pointer', fontWeight: 'bold'
            }}
            title="Skip and use default password"
          >
            ✕
          </button>

          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{
              width: '52px', height: '52px', borderRadius: '50%',
              background: 'rgba(99,102,241,0.1)', color: '#6366F1',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px'
            }}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <h2 style={{ margin: '0 0 6px', color: '#1F2022', fontSize: '18px', fontWeight: '800' }}>Set Your Password</h2>
            <p style={{ margin: 0, color: '#5C6E6D', fontSize: '13px', lineHeight: 1.5 }}>
              Choose a new unique password. You can also skip this and keep using the default password.
            </p>
          </div>

          <form onSubmit={handleChangePw}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#2F3E46', marginBottom: '6px' }}>New Password</label>
              <input
                type="password"
                value={changePwForm.new_password}
                onChange={e => setChangePwForm(p => ({ ...p, new_password: e.target.value }))}
                placeholder="Minimum 6 characters"
                required
                style={{
                  width: '100%', padding: '11px 14px', borderRadius: '10px',
                  border: '1px solid #ECE5DD', background: '#FAFAFA',
                  color: '#1F2022', fontSize: '13.5px', boxSizing: 'border-box', outline: 'none'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#2F3E46', marginBottom: '6px' }}>Confirm Password</label>
              <input
                type="password"
                value={changePwForm.confirm_password}
                onChange={e => setChangePwForm(p => ({ ...p, confirm_password: e.target.value }))}
                placeholder="Re-enter your password"
                required
                style={{
                  width: '100%', padding: '11px 14px', borderRadius: '10px',
                  border: '1px solid #ECE5DD', background: '#FAFAFA',
                  color: '#1F2022', fontSize: '13.5px', boxSizing: 'border-box', outline: 'none'
                }}
              />
            </div>
            {changePwError && (
              <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', color: '#EF4444', fontSize: '12.5px' }}>
                {changePwError}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="submit"
                disabled={changePwLoading}
                style={{
                  width: '100%', padding: '12px', borderRadius: '12px', fontSize: '13.5px', fontWeight: '800',
                  cursor: changePwLoading ? 'not-allowed' : 'pointer', background: 'var(--mm-brand, #26282C)', color: '#fff', border: 'none'
                }}
              >
                {changePwLoading ? 'Saving…' : 'Set Password & Continue'}
              </button>
              <button
                type="button"
                onClick={() => setMustChangePassword(false)}
                style={{
                  width: '100%', padding: '11px', borderRadius: '12px', fontSize: '13px', fontWeight: '700',
                  cursor: 'pointer', background: 'transparent', color: '#5C6E6D', border: '1px solid #ECE5DD'
                }}
              >
                Skip & Keep Default Password
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Admin Workspace
  if (user.username === '0000') {
    return (
      <div className="app-container-layout">
        {/* Left Admin Sidebar */}
        <aside className={`sidebar ${!adminSidebarOpen ? 'collapsed' : ''}`} style={{ transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)' }}>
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

            <button
              type="button"
              className={`nav-sub-item-btn ${activeTab === 'module_control' ? 'active' : ''}`}
              onClick={() => setActiveTab('module_control')}
              style={{ paddingLeft: '12px' }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 17h7M17.5 14v7" />
              </svg>
              <span>Module Control</span>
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
          <div style={{ position: 'sticky', top: 0, zIndex: 90, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px', background: '#FFFFFF', borderBottom: '1px solid rgba(38, 40, 44, 0.08)', boxShadow: '0 4px 20px rgba(38, 40, 44, 0.01)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {/* Admin Sidebar Hamburger */}
              <button
                onClick={() => setAdminSidebarOpen(o => !o)}
                title={adminSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', width: '34px', height: '34px', borderRadius: '9px', border: '1.5px solid rgba(38,40,44,0.12)', background: '#F8F9FA', cursor: 'pointer', transition: 'all 0.15s', flexShrink: 0, padding: 0 }}
                onMouseEnter={e => { e.currentTarget.style.background = '#26282C'; e.currentTarget.style.borderColor = '#26282C'; Array.from(e.currentTarget.querySelectorAll('span')).forEach(s => { s.style.background = '#fff'; }); }}
                onMouseLeave={e => { e.currentTarget.style.background = '#F8F9FA'; e.currentTarget.style.borderColor = 'rgba(38,40,44,0.12)'; Array.from(e.currentTarget.querySelectorAll('span')).forEach(s => { s.style.background = '#26282C'; }); }}
              >
                <span style={{ display: 'block', width: '14px', height: '2px', borderRadius: '2px', background: '#26282C', transition: 'all 0.15s' }} />
                <span style={{ display: 'block', width: adminSidebarOpen ? '10px' : '14px', height: '2px', borderRadius: '2px', background: '#26282C', transition: 'all 0.2s' }} />
                <span style={{ display: 'block', width: '14px', height: '2px', borderRadius: '2px', background: '#26282C', transition: 'all 0.15s' }} />
              </button>
              <span style={{ fontSize: '15px', fontWeight: 800, color: '#26282C', textTransform: 'capitalize' }}>
                Admin Panel — {activeTab.replace(/_/g, ' ')}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {renderSwitchUserDropdown()}
              {renderNotificationBell()}
            </div>
          </div>
          <Suspense fallback={<SuspenseFallback />}>
            <AdminDashboard activeSection={activeTab} onNavigate={setActiveTab} onSwitchUser={handleSwitchUser} fetchWithAuth={fetchWithAuth} />
          </Suspense>
        </main>
        {renderNotificationModal()}
        {mustChangePassword && renderChangePasswordModal()}
      </div>
    );
  }

  // Student Workspace (Non-Admin student users)
  if (user && user.username !== '0000') {
    if (user.staff_profile && localStorage.getItem('switched_from_admin') !== 'true') {
      return <StaffDashboard user={user} setToken={setToken} setUser={setUser} />;
    }
    const isHubView = (activeTab === 'welcome' || activeTab === 'dashboard') && !activeModule;

    // Compute SDE overall readiness index using existing dashboard logic
    const resumeScore = latestAnalysis?.ats_score || 85;
    const commScore = commAnalytics?.latest_assessment?.overall_score || 90;
    const interviewScore = 82;
    const overallReadiness = Math.round((resumeScore + commScore + interviewScore + 67) / 4);

    const streak = user.profile?.streak || 0;
    const xp = user.profile?.xp || 0;
    const level = Math.floor(xp / 100) + 1;

    // Maintenance page component
    const MaintenancePage = ({ label }) => (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '60vh', gap: '20px', fontFamily: 'inherit', padding: '2rem' }}>
        <div style={{ width: '80px', height: '80px', background: 'linear-gradient(135deg,#FEF3C7,#FDE68A)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(245,158,11,0.2)' }}>
          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>
        <div style={{ textAlign: 'center', maxWidth: '340px' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1F2937', margin: '0 0 8px', letterSpacing: '-0.02em' }}>Under Maintenance</h2>
          <p style={{ fontSize: '0.9rem', color: '#6B7280', margin: 0, lineHeight: 1.6 }}>
            <strong style={{ color: '#374151' }}>{label}</strong> is temporarily unavailable while we make improvements. Please check back soon.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', background: '#FEF3C7', borderRadius: '10px', border: '1px solid #FDE68A' }}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#92400E' }}>We'll be back shortly. Contact your admin for more info.</span>
        </div>
      </div>
    );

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
        case 'latex_editor':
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
              initialSubView={activeTab === 'resume_builder' ? 'builder' : activeTab === 'resume_analysis' ? 'analysis' : activeTab === 'latex_editor' ? 'latex_editor' : 'menu'}
            />
          );
        case 'interviews': {
          const f = moduleFlags['interviews'] || 'visible';
          if (f === 'maintenance') return <MaintenancePage label="Mock Interviews" />;
          return (<MockInterviews token={token} API_BASE={API_BASE} user={user} fetchWithAuth={fetchWithAuth} />);
        }
        case 'coaching': {
          const f = moduleFlags['coaching'] || 'visible';
          if (f === 'maintenance') return <MaintenancePage label="Speak Analysis" />;
          return (<CommunicationCoach token={token} API_BASE={API_BASE} commAnalytics={commAnalytics} fetchWithAuth={fetchWithAuth} />);
        }
        case 'daily_challenge': {
          const f = moduleFlags['daily_challenge'] || 'visible';
          if (f === 'maintenance') return <MaintenancePage label="Daily Challenge" />;
          return (<DailyChallenge token={token} API_BASE={API_BASE} user={user} setUser={setUser} fetchWithAuth={fetchWithAuth} />);
        }
        case 'conversation_partner': {
          const f = moduleFlags['conversation_partner'] || 'visible';
          if (f === 'maintenance') return <MaintenancePage label="AI Conversation" />;
          return (<ConversationPartner token={token} API_BASE={API_BASE} user={user} setUser={setUser} fetchWithAuth={fetchWithAuth} />);
        }
        case 'resume_analysis':
        case 'resume_builder':
        case 'resume':
        case 'latex_editor': {
          const fKey = activeTab === 'resume_builder' ? 'resume_builder' : activeTab === 'latex_editor' ? 'latex_editor' : 'resume_analysis';
          const f = moduleFlags[fKey] || 'visible';
          if (f === 'maintenance') return <MaintenancePage label={activeTab === 'resume_builder' ? 'Resume Builder' : activeTab === 'latex_editor' ? 'LaTeX Editor' : 'ATS Analysis'} />;
          return (<Resume token={token} API_BASE={API_BASE} fetchWithAuth={fetchWithAuth} selectedRoles={selectedRoles} latestAnalysis={latestAnalysis} setLatestAnalysis={setLatestAnalysis} resumeHistory={resumeHistory} setResumeHistory={setResumeHistory} initialSubView={activeTab === 'resume_builder' ? 'builder' : activeTab === 'resume_analysis' ? 'analysis' : activeTab === 'latex_editor' ? 'latex_editor' : 'menu'} />);
        }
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
        case 'latex_editor': return 'LaTeX Resume Editor';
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
        gift: navIcon(<><polyline points="20 12 20 22 4 22 4 12" /><rect x="2" y="7" width="20" height="5" /><line x1="12" y1="22" x2="12" y2="7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></>),
        trendingUp: navIcon(<><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></>),
        settings: navIcon(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></>),
        history: navIcon(<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>)
      };

      // Module key -> tab mapping for maintenance gate
      const moduleTabKeys = {
        resume_dashboard: 'resume_dashboard', resume_analysis: 'resume_analysis', resume_builder: 'resume_builder', latex_editor: 'latex_editor',
        communication_dashboard: 'communication_dashboard', daily_challenge: 'daily_challenge',
        coaching: 'coaching', conversation_partner: 'conversation_partner', interviews: 'interviews',
      };
      const resumeNavItemsBase = [
        { tab: 'resume_dashboard', icon: ICONS.home, label: 'Dashboard', key: 'resume_dashboard' },
        { tab: 'resume_analysis', icon: ICONS.search, label: 'ATS Analysis', key: 'resume_analysis' },
        { tab: 'resume_builder', icon: ICONS.edit, label: 'Resume Builder', key: 'resume_builder' },
        { tab: 'latex_editor', icon: ICONS.edit, label: 'LaTeX Editor', key: 'latex_editor' },
      ];
      const commNavItemsBase = [
        { tab: 'communication_dashboard', icon: ICONS.home, label: 'Dashboard', key: 'communication_dashboard' },
        { tab: 'daily_challenge', icon: ICONS.mic, label: 'Daily Challenge', key: 'daily_challenge' },
        { tab: 'coaching', icon: ICONS.trendingUp, label: 'Speak Analysis', key: 'coaching' },
        { tab: 'conversation_partner', icon: ICONS.chat, label: 'AI Conversation', key: 'conversation_partner' },
        { tab: 'interviews', icon: ICONS.video, label: 'Mock Interviews', key: 'interviews' },
      ];
      const allBase = isResume ? resumeNavItemsBase : commNavItemsBase;
      const navItems = allBase.filter(item => item.key === 'latex_editor' || (moduleFlags[item.key] || 'visible') !== 'hidden');

      const isTabActive = (tab) => activeTab === tab;

      const isNavExpanded = sidebarOpen;

      return (
        <div className="premium-module-shell" style={{ display: 'flex', height: '100vh', fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', overflow: 'hidden', padding: '10px', gap: '10px', boxSizing: 'border-box' }}>
          {/* Module Sidebar */}
          <aside
            className={`premium-module-sidebar${isNavExpanded ? '' : ' collapsed'}`}
            style={{ width: activeModule === 'communication' ? (sidebarOpen ? '260px' : '96px') : undefined, background: '#26282C', display: 'flex', flexDirection: 'column', zIndex: 10, transition: 'width 0.16s cubic-bezier(0.16, 1, 0.3, 1), min-width 0.16s cubic-bezier(0.16, 1, 0.3, 1)', overflow: 'hidden', boxShadow: '0 8px 28px rgba(0,0,0,0.15)', borderRadius: '22px', height: '100%' }}>
            {/* Brand Header */}
            <div style={{ padding: isNavExpanded ? '1.2rem 1rem 1rem' : '1.2rem 0.6rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.9rem', justifyContent: isNavExpanded ? 'flex-start' : 'center' }}>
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
                {isNavExpanded && <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#ffffff', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>Learn2Lead AI</span>}
              </div>
              {/* Active module pill */}
              {isNavExpanded && (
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
            <div style={{ padding: isNavExpanded ? '0.7rem 0.875rem' : '0.7rem 0.6rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <button
                onClick={() => { setActiveModule(null); setActiveTab('welcome'); }}
                title="Back to Hub"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: isNavExpanded ? 'flex-start' : 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '9px', padding: isNavExpanded ? '0.5rem 0.75rem' : '0.5rem', color: 'rgba(255,255,255,0.75)', fontWeight: 600, fontSize: '0.77rem', cursor: 'pointer', transition: 'all 0.18s ease', fontFamily: 'inherit' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.transform = 'translateX(2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.transform = 'translateX(0)'; }}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                  <path d="M19 12H5M5 12l7 7M5 12l7-7" />
                </svg>
                {isNavExpanded && 'Back to Hub'}
              </button>
            </div>

            {/* Nav Items */}
            <nav style={{ flex: 1, padding: isNavExpanded ? '0.7rem 0.75rem' : '0.7rem 0.6rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {isNavExpanded && <div style={{ fontSize: '0.57rem', fontWeight: 700, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 0.4rem', marginBottom: '6px', marginTop: '2px' }}>Navigation</div>}
              {navItems.map(item => {
                const isActive = activeTab === item.tab;
                const flag = moduleFlags[item.key] || 'visible';
                const isMaintenance = flag === 'maintenance';
                return (
                  <button
                    key={item.label}
                    onClick={() => setActiveTab(item.tab)}
                    title={isMaintenance ? `${item.label} — Under Maintenance` : item.label}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', justifyContent: isNavExpanded ? 'flex-start' : 'center', gap: '0.6rem',
                      padding: isNavExpanded ? '0.58rem 0.7rem' : '0.58rem 0',
                      borderRadius: '10px',
                      border: 'none',
                      background: isActive ? '#EADCC8' : 'transparent',
                      color: isActive ? '#1F2022' : isMaintenance ? 'rgba(255,200,100,0.75)' : 'rgba(255,255,255,0.68)',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.82rem', cursor: 'pointer', textAlign: 'left',
                      transition: 'all 0.2s ease',
                      fontFamily: 'inherit',
                      position: 'relative',
                      boxShadow: isActive ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
                      transform: isActive ? 'translateX(2px)' : 'translateX(0)',
                    }}
                    onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateX(2px)'; } }}
                    onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.transform = 'translateX(0)'; } }}
                  >
                    {isActive && <div style={{ position: 'absolute', left: activeModule === 'communication' ? '0' : '-0.75rem', top: '18%', bottom: '18%', width: activeModule === 'communication' ? '4px' : '3px', borderRadius: '0 4px 4px 0', background: activeModule === 'communication' ? '#C89A63' : '#26282C' }} />}
                    <div style={{ width: '27px', height: '27px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: isActive && activeModule === 'communication' ? '#1F2022' : 'inherit', position: 'relative' }}>
                      {item.icon}
                      {isMaintenance && (
                        <span style={{ position: 'absolute', top: '-3px', right: '-3px', width: '8px', height: '8px', borderRadius: '50%', background: '#F59E0B', border: '1.5px solid #26282C' }} />
                      )}
                    </div>
                    {isNavExpanded && (
                      <span style={{ flex: 1, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        {item.label}
                        {isMaintenance && <span style={{ fontSize: '9px', background: 'rgba(245,158,11,0.25)', color: '#F59E0B', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, letterSpacing: '0.06em' }}>MAINT.</span>}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* User Footer */}
            <div style={{ padding: isNavExpanded ? '0.875rem' : '0.6rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: isNavExpanded ? 'flex-start' : 'center', gap: '0.6rem', marginBottom: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(255,255,255,0.2)' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#ffffff' }}>
                    {(user.profile?.full_name || user.username || 'U')[0].toUpperCase()}
                  </span>
                </div>
                {isNavExpanded && (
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
                {isNavExpanded && 'Sign Out'}
              </button>
            </div>
          </aside>

          {/* Module Main Content */}
          <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>



            <div style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 32px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <button
                  onClick={() => setSidebarOpen(o => !o)}
                  title={sidebarOpen ? 'Collapse menu' : 'Expand menu'}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', background: '#26282C', border: '1px solid #26282C', color: '#FFFFFF', cursor: 'pointer', flexShrink: 0 }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#34373C'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#26282C'; }}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="4" y1="7" x2="20" y2="7" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="17" x2="20" y2="17" />
                  </svg>
                </button>
                {activeTab !== 'resume_dashboard' && (
                  <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#2E3135' }}>
                    {getWorkspaceTitle()}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {renderSwitchUserDropdown()}
                {renderNotificationBell()}
              </div>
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
      <div className="theme-light premium-hub-shell" style={{ background: '#F8F3EA', minHeight: '100vh', display: 'flex', flexDirection: 'column', color: '#2F3E46', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        {isHubView ? (
          <header className="premium-hub-header" style={{ position: 'relative', zIndex: 10, background: '#FFFFFF', borderBottom: '1px solid rgba(38, 40, 44, 0.08)', padding: '1.25rem 2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(38, 40, 44, 0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <svg viewBox="0 0 64 64" fill="none" style={{ width: '36px', height: '36px' }}>
                <circle cx="32" cy="32" r="28" stroke="#26282C" strokeWidth="2.5" />
                <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#26282C" strokeWidth="3" />
                <circle cx="32" cy="36" r="2" fill="#26282C" />
              </svg>
              <span style={{ fontWeight: 900, fontSize: '1.3rem', color: '#26282C', letterSpacing: '-0.02em' }}>Learn2Lead AI</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#2F3E46', textTransform: 'uppercase' }}>
                  {user.first_name || user.profile?.full_name || user.username}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#5C6E6D', fontWeight: 700 }}>
                  {user.staff_profile
                    ? `${user.staff_profile.role_type} - ${user.staff_profile.department}`
                    : (user.username === '0000' ? 'System Administrator' : getDepartmentFromRegisterNumber(user.profile?.register_number))}
                </div>
              </div>
              {renderSwitchUserDropdown()}
              {renderNotificationBell()}
              <button
                onClick={handleLogout}
                style={{ border: '1px solid #EF4444', color: '#EF4444', padding: '0.4rem 1rem', borderRadius: '10px', background: 'transparent', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                Log Out
              </button>
            </div>
          </header>
        ) : (
          <div style={{ position: 'relative', zIndex: 10, background: '#FFFFFF', borderBottom: '1px solid rgba(38, 40, 44, 0.08)', height: '64px', padding: '0 2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(38, 40, 44, 0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button
                onClick={() => setActiveTab('welcome')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#FFFFFF', border: '1px solid rgba(38, 40, 44, 0.15)', padding: '0.5rem 1rem', borderRadius: '10px', fontWeight: 800, cursor: 'pointer', color: '#26282C', fontSize: '0.85rem', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(38, 40, 44, 0.05)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
              >
                ← Back to Hub
              </button>
              <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#2F3E46' }}>| {getWorkspaceTitle()}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {activeModule === 'communication' && (
                <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', color: '#D97706', padding: '0.4rem 0.85rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 800, fontSize: '0.75rem' }}>
                  🔥 Streak: {streak}d
                </div>
              )}
              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#059669', padding: '0.4rem 0.85rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 800, fontSize: '0.75rem' }}>
                ⚡ Level {level}
              </div>
              {renderNotificationBell()}
            </div>
          </div>
        )}

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {isHubView ? (
            <div className="premium-hub-content" style={{ padding: '2rem', maxWidth: '1440px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
              {/* Hero Section */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '2rem' }}>

                {/* Left: Welcome & Target Role */}
                <div style={{ flex: 1, minWidth: '320px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#6F6F6F', display: 'block', marginBottom: '0.5rem' }}>SDE Placement Readiness Hub</span>
                  <h2 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#1F2022', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', letterSpacing: '-0.03em' }}>
                    Welcome back, {user.first_name || user.profile?.full_name || user.username}!{' '}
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
                  <p style={{ margin: '0 0 1.25rem', color: '#6F6F6F', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.5 }}>
                    Track your milestones, prepare resumes, and polish your communication skills.
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#FFFFFF', borderRadius: '9999px', padding: '6px 10px 6px 6px', border: '1px solid #ECE5DD', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', width: 'fit-content' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#1F2022', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', flexShrink: 0 }}>
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <circle cx="12" cy="12" r="5" />
                        <circle cx="12" cy="12" r="1" fill="currentColor" />
                        <line x1="12" y1="1" x2="12" y2="3" />
                        <line x1="12" y1="21" x2="12" y2="23" />
                        <line x1="1" y1="12" x2="3" y2="12" />
                        <line x1="21" y1="12" x2="23" y2="12" />
                      </svg>
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#6F6F6F', whiteSpace: 'nowrap' }}>
                      Target Role: <span style={{ color: '#1F2022', fontWeight: 800 }}>{user.profile?.target_role || 'Not set'}</span>
                    </span>
                    <div style={{ width: '1px', height: '16px', background: '#ECE5DD', margin: '0 4px' }} />
                    <button
                      onClick={handleOpenHubProfileModal}
                      title="Edit Target Role"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6F6F6F', transition: 'color 0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.color = '#1F2022'; }}
                      onMouseLeave={e => { e.currentTarget.style.color = '#6F6F6F'; }}
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Right: Stats Bar & Button */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1rem' }}>

                  {/* Horizontal Stats Bar */}
                  <div style={{ background: '#26282C', borderRadius: '22px', display: 'flex', alignItems: 'center', padding: '1rem 2rem', gap: '2.5rem', boxShadow: '0 12px 32px rgba(38, 40, 44, 0.15)' }}>

                    {/* Readiness Index */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ position: 'relative', width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg viewBox="0 0 36 36" style={{ position: 'absolute', width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                          <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
                          <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#C89A63" strokeWidth="3" strokeDasharray={`${overallReadiness}, 100`} style={{ transition: 'stroke-dasharray 1s ease-out' }} />
                        </svg>
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'relative', zIndex: 1 }}>
                          <path d="M3 17l6-6 4 4 7-8" /><path d="M15 7h5v5" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ color: '#FFFFFF', fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.1 }}>{overallReadiness}%</div>
                        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Readiness Index</div>
                      </div>
                    </div>

                    <div style={{ width: '1px', height: '36px', background: 'rgba(255,255,255,0.1)' }} />

                    {/* Level */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(200, 154, 99, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#C89A63" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ color: '#FFFFFF', fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.1 }}>{level}</div>
                        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Current Level</div>
                      </div>
                    </div>

                    <div style={{ width: '1px', height: '36px', background: 'rgba(255,255,255,0.1)' }} />

                    {/* Streak */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(200, 154, 99, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#C89A63" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2c1.5 3-2 5-2 8a4 4 0 0 0 8 0c1 1.5 1 3.5 1 4.5a7 7 0 1 1-14 0C5 10 9 8 12 2Z" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ color: '#FFFFFF', fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.1 }}>{streak}d</div>
                        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Streak Flame</div>
                      </div>
                    </div>

                  </div>

                  {/* Roadmap Button */}
                  <button
                    onClick={() => setActiveTab('roadmap')}
                    style={{ background: '#26282C', color: '#FFFFFF', border: 'none', padding: '0.85rem 1.75rem', borderRadius: '14px', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 8px 24px rgba(38, 40, 44, 0.2)', transition: 'all 0.2s', fontFamily: 'inherit' }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#3B4046'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#26282C'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <span>View SDE Placement Roadmap</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>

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
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#26282C' }}>Edit Personal Information</h3>
                      <button onClick={() => setShowHubProfileModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer', color: '#5C6E6D', lineHeight: 1 }}>&times;</button>
                    </div>

                    <form onSubmit={handleProfileUpdate}>
                      {updateSuccessMsg && (
                        <div style={{ background: '#F8F3EA', color: '#C89A63', padding: '0.6rem 0.9rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', marginBottom: '1rem', border: '1px solid #EFE2D0' }}>{updateSuccessMsg}</div>
                      )}

                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#2F3E46', marginBottom: '0.35rem' }}>Full Name</label>
                      <input
                        type="text"
                        name="full_name"
                        required
                        value={profileForm.full_name}
                        onChange={handleProfileFormChange}
                        placeholder="e.g. Harish S"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #ECE5DD', fontSize: '0.85rem', marginBottom: '1rem', background: '#F7F3ED', color: '#1F2022' }}
                      />

                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#2F3E46', marginBottom: '0.35rem' }}>Target Role</label>
                      <input
                        type="text"
                        value={selectedRoles.join(', ')}
                        onChange={(e) => setSelectedRoles(e.target.value.split(',').map(r => r.trim()).filter(Boolean))}
                        placeholder="e.g. Software Engineer, AI / ML Engineer"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #ECE5DD', fontSize: '0.85rem', marginBottom: '1rem', background: '#F7F3ED', color: '#1F2022' }}
                      />

                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#2F3E46', marginBottom: '0.35rem' }}>Career Goal</label>
                      <textarea
                        rows="3"
                        name="career_goal"
                        value={profileForm.career_goal}
                        onChange={handleProfileFormChange}
                        placeholder="e.g. Proactive Software Engineer passionate about AI-driven web applications..."
                        style={{ width: '100%', boxSizing: 'border-box', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #ECE5DD', fontSize: '0.85rem', marginBottom: '1.25rem', resize: 'vertical', fontFamily: 'inherit', background: '#F7F3ED', color: '#1F2022' }}
                      />

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                        <button type="button" onClick={() => setShowHubProfileModal(false)} style={{ background: '#FFFFFF', border: '1px solid #ECE5DD', color: '#6F6F6F', padding: '0.55rem 1.1rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                          Cancel
                        </button>
                        <button type="submit" disabled={isUpdating} style={{ background: '#26282C', color: '#FFFFFF', border: 'none', padding: '0.55rem 1.3rem', borderRadius: '8px', fontWeight: 800, fontSize: '0.85rem', cursor: isUpdating ? 'not-allowed' : 'pointer', opacity: isUpdating ? 0.7 : 1 }}>
                          {isUpdating ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Grid Cards — redesigned (Cards Section) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>

                {/* CARD A: Resume Intelligence */}
                <div style={{
                  background: 'linear-gradient(135deg, #FFFBF8 0%, #FEF9F6 40%, #FBF7F3 70%, #F4EFEA 100%)',
                  borderRadius: '28px',
                  border: '1px solid #ECE5DD',
                  display: 'flex',
                  boxShadow: '0 15px 45px rgba(0,0,0,0.03)',
                  transition: 'all 0.2s ease',
                  padding: '1.75rem 1.5rem',
                  boxSizing: 'border-box',
                  minHeight: '320px',
                  position: 'relative'
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 20px 50px rgba(0,0,0,0.06)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 15px 45px rgba(0,0,0,0.03)'; }}
                >

                  <button
                    onClick={() => { setActiveModule('resume'); setActiveTab('resume_dashboard'); }}
                    style={{ position: 'absolute', top: '1.75rem', right: '1.5rem', background: '#26282C', color: '#FFFFFF', border: 'none', padding: '0.4rem 1rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', zIndex: 10, display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(38,40,44,0.2)' }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.backgroundColor = '#1F2022'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.backgroundColor = '#26282C'; }}
                  >
                    Enter Now
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                  </button>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', zIndex: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '14px', background: '#C89A63', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                      </div>
                      <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1.15rem', color: '#1F2022', letterSpacing: '-0.02em' }}>Resume Intelligence</h3>
                    </div>

                    <p style={{ margin: '0 0 1.25rem', color: '#6F6F6F', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.5, maxWidth: '90%' }}>
                      Evaluate your resume against top industry standards and build ATS-optimised resumes that get noticed.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '240px' }}>
                      {[
                        { icon: '🔍', label: 'ATS Analysis', tab: 'resume_analysis' },
                        { icon: '📝', label: 'Resume Builder', tab: 'resume_builder' },
                        { icon: '💻', label: 'LaTeX Editor', tab: 'latex_editor' },
                        { icon: '📊', label: 'Score Report', tab: 'resume_dashboard' }
                      ].map(f => (
                        <button
                          key={f.label}
                          onClick={() => { setActiveModule('resume'); setActiveTab(f.tab); }}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            background: '#FFFFFF',
                            border: '1px solid #ECE5DD',
                            borderRadius: '12px', padding: '0.5rem 1rem', cursor: 'pointer',
                            transition: 'all 0.2s', fontFamily: 'inherit',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.02)', width: '100%'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#F7F3ED'; e.currentTarget.style.borderColor = '#EFE2D0'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.borderColor = '#ECE5DD'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '1rem' }}>{f.icon}</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1F2022' }}>{f.label}</span>
                          </div>
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#1F2022" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right Side Illustration */}
                  <div style={{ position: 'absolute', right: '2rem', bottom: '2rem', width: '180px', height: '220px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1 }}>
                    <img src={resumeIllustration} alt="Resume Intelligence" style={{ position: 'relative', zIndex: 2, width: '160px', height: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 15px 30px rgba(0,0,0,0.1))', mixBlendMode: 'multiply' }} />
                    {/* Sparkles */}
                    <svg viewBox="0 0 24 24" width="24" height="24" style={{ position: 'absolute', top: '20px', left: '0px', color: '#C89A63' }} fill="currentColor">
                      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z" />
                    </svg>
                    <svg viewBox="0 0 24 24" width="16" height="16" style={{ position: 'absolute', top: '-10px', right: '20px', color: '#C89A63' }} fill="currentColor">
                      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z" />
                    </svg>
                  </div>
                </div>

                {/* CARD B: Communication Hub */}
                <div style={{
                  background: 'linear-gradient(135deg, #FFFBF8 0%, #FEF9F6 40%, #FBF7F3 70%, #F4EFEA 100%)',
                  borderRadius: '28px',
                  border: '1px solid #ECE5DD',
                  display: 'flex',
                  boxShadow: '0 15px 45px rgba(0,0,0,0.03)',
                  transition: 'all 0.2s ease',
                  padding: '1.75rem 1.5rem',
                  boxSizing: 'border-box',
                  minHeight: '320px',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 20px 50px rgba(0,0,0,0.06)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 15px 45px rgba(0,0,0,0.03)'; }}
                >

                  <button
                    onClick={() => { setActiveModule('communication'); setActiveTab('communication_dashboard'); }}
                    style={{ position: 'absolute', top: '1.75rem', right: '1.5rem', background: '#26282C', color: '#FFFFFF', border: 'none', padding: '0.4rem 1rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', zIndex: 10, display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(38,40,44,0.2)' }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.backgroundColor = '#1F2022'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.backgroundColor = '#26282C'; }}
                  >
                    Enter Now
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                  </button>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', zIndex: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '14px', background: '#C89A63', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                      </div>
                      <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1.15rem', color: '#1F2022', letterSpacing: '-0.02em' }}>Communication Hub</h3>
                    </div>

                    <p style={{ margin: '0 0 1.25rem', color: '#6F6F6F', fontSize: '0.85rem', fontWeight: 500, lineHeight: 1.5, maxWidth: '90%' }}>
                      Hone your technical speaking and viva skills using interactive AI conversations and real-time feedback.
                    </p>

                    <div style={{ display: 'flex', gap: '10px', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                      {[
                        { icon: '🔥', val: `${streak}d`, label: 'STREAK' },
                        { icon: '⚡', val: `Level ${level}`, label: 'LEVEL' },
                        { icon: '⭐', val: `${xp} XP`, label: 'XP' },
                      ].map((s, idx) => (
                        <div key={idx} style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #ECE5DD', padding: '6px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', minWidth: '60px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '0.85rem' }}>{s.icon}</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#1F2022' }}>{s.val}</span>
                          </div>
                          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: '#6F6F6F', letterSpacing: '0.05em', marginTop: '2px' }}>{s.label}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '240px' }}>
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
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            background: '#FFFFFF',
                            border: '1px solid #ECE5DD',
                            borderRadius: '12px', padding: '0.5rem 1rem', cursor: 'pointer',
                            transition: 'all 0.2s', fontFamily: 'inherit',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.02)', width: '100%'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#F7F3ED'; e.currentTarget.style.borderColor = '#EFE2D0'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.borderColor = '#ECE5DD'; }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '1rem' }}>{f.icon}</span>
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1F2022' }}>{f.label}</span>
                          </div>
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#1F2022" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right Side Illustration */}
                  <div style={{ position: 'absolute', right: '0.5rem', bottom: '2rem', width: '200px', height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1, flexDirection: 'column' }}>
                    {/* Sound Waves (Concentric Filled Circles in Beige) */}
                    <div style={{ position: 'absolute', width: '200px', height: '200px', borderRadius: '50%', background: '#FBF7F3', opacity: 0.7, top: '-40px', right: '-40px' }} />
                    <div style={{ position: 'absolute', width: '200px', height: '200px', borderRadius: '50%', background: '#FEF9F6', opacity: 0.9, top: '0px', right: '0px', boxShadow: '0 0 40px rgba(244, 239, 234, 0.5)' }} />
                    <div style={{ position: 'absolute', width: '140px', height: '140px', borderRadius: '50%', background: '#F4EFEA', opacity: 0.5, top: '40px', right: '40px' }} />

                    {/* Mic Image */}
                    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                      <img src={communicationIllustration} alt="Communication Hub" style={{ position: 'relative', zIndex: 2, width: '150px', height: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 15px 30px rgba(0,0,0,0.15))', mixBlendMode: 'multiply' }} />
                    </div>
                  </div>
                </div>

              </div>
            </div>) : (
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
  const isResumeActive = activeTab === 'resume_analysis' || activeTab === 'resume_builder' || activeTab === 'resume' || activeTab === 'resume_dashboard' || activeTab === 'latex_editor';
  const isCommActive = activeTab === 'coaching' || activeTab === 'daily_challenge' || activeTab === 'conversation_partner' || activeTab === 'communication_dashboard';
  const isCareerActive = activeTab === 'interviews' || activeTab === 'career_coach' || activeTab === 'roadmap';

  // Logged in -> Show Premium Sidebar Layout Dashboard
  return (
    <div className="app-container-layout">
      {/* Left Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <svg className="sidebar-logo-svg" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="28" stroke="#C89B63" strokeWidth="2.5" />
            <path d="M22 36C22 28 26 24 32 24C38 24 42 28 42 36" stroke="#C89B63" strokeWidth="3" />
            <circle cx="32" cy="36" r="2" fill="#C89B63" />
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

              <button
                type="button"
                className={`nav-sub-item-btn ${activeTab === 'latex_editor' ? 'active' : ''}`}
                onClick={() => setActiveTab('latex_editor')}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
                <span>LaTeX Resume Editor</span>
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
              {(user.first_name || user.profile?.full_name || user.username)[0].toUpperCase()}
            </div>
            <div className="user-profile-text">
              <span className="avatar-username" title={user.first_name || user.profile?.full_name || user.username}>
                {user.first_name || user.profile?.full_name || user.username}
              </span>
              <span className="avatar-dept">
                {user.staff_profile
                  ? `${user.staff_profile.role_type} - ${user.staff_profile.department}`
                  : (user.username === '0000' ? 'System Administrator' : getDepartmentFromRegisterNumber(user.profile?.register_number))}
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
              fetchWithAuth={fetchWithAuth}
            />
          )}

          {/* TAB 2: RESUME INTELLIGENCE */}
          {(activeTab === 'resume_analysis' || activeTab === 'resume_builder' || activeTab === 'resume' || activeTab === 'latex_editor') && (
            <Resume
              token={token}
              API_BASE={API_BASE}
              fetchWithAuth={fetchWithAuth}
              selectedRoles={selectedRoles}
              latestAnalysis={latestAnalysis}
              setLatestAnalysis={setLatestAnalysis}
              resumeHistory={resumeHistory}
              setResumeHistory={setResumeHistory}
              initialSubView={activeTab === 'resume_builder' ? 'builder' : activeTab === 'resume_analysis' ? 'analysis' : activeTab === 'latex_editor' ? 'latex_editor' : 'menu'}
            />
          )}

          {/* TAB 3: MOCK INTERVIEWS */}
          {activeTab === 'interviews' && (
            <MockInterviews
              token={token}
              API_BASE={API_BASE}
              user={user}
              fetchWithAuth={fetchWithAuth}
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
      {mustChangePassword && renderChangePasswordModal()}
    </div>
  );
}

export default App;

