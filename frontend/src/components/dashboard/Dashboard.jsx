import React, { useState, useEffect } from 'react';

const Dashboard = ({
  user,
  setUser,
  token,
  API_BASE,
  latestAnalysis,
  commAnalytics,
  setActiveTab,
  setActiveSkillTarget
}) => {
  // Local states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [balancerQuery, setBalancerQuery] = useState('');
  const [isBalancerLoading, setIsBalancerLoading] = useState(false);
  const [loadBalancerResult, setLoadBalancerResult] = useState(null);

  // Profile Form states (for edit modal)
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    cgpa: '',
    career_goal: '',
  });
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [customRoleInput, setCustomRoleInput] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');

  // Handle load balancer search routing
  const handleLoadBalancerSearch = async () => {
    if (!balancerQuery.trim()) return;
    setIsBalancerLoading(true);
    setLoadBalancerResult(null);

    try {
      const response = await fetch(`${API_BASE}/api/load-balancer/route/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: balancerQuery }),
      });
      const data = await response.json();
      if (response.ok) {
        setLoadBalancerResult(data);
      } else {
        alert(data.detail || 'Load Balancer routing failed.');
      }
    } catch (err) {
      console.error('Load balancer route error:', err);
      alert('Network error during AI routing.');
    } finally {
      setIsBalancerLoading(false);
    }
  };

  // Open profile edit modal and load current user details
  const handleOpenProfileModal = () => {
    if (user) {
      setProfileForm({
        full_name: user.profile?.full_name || '',
        cgpa: user.profile?.cgpa || '',
        career_goal: user.profile?.career_goal || '',
      });
      const roles = user.profile?.target_role
        ? user.profile.target_role.split(',').map(r => r.trim()).filter(Boolean)
        : [];
      setSelectedRoles(roles);
    }
    setShowProfileModal(true);
  };

  // Handle Profile Form update
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    setProfileSuccessMsg('');

    const getGraduationYear = (reg) => {
      if (!reg) return 2027;
      const cleanReg = reg.trim();
      let joinYearCode = '';
      if (cleanReg.includes('-')) {
        const parts = cleanReg.split('-');
        if (parts.length >= 2) joinYearCode = parts[1].trim();
      } else if (cleanReg.length === 12 && /^\d+$/.test(cleanReg)) {
        joinYearCode = cleanReg.substring(4, 6);
      }
      const joinYear = 2000 + parseInt(joinYearCode, 10);
      return isNaN(joinYear) ? 2027 : joinYear + 4;
    };

    const getDepartment = (reg) => {
      if (!reg) return 'General Student';
      const cleanReg = reg.trim();
      let deptCode = '';
      if (cleanReg.includes('-')) {
        const parts = cleanReg.split('-');
        if (parts.length >= 3) deptCode = parts[2].trim();
      } else if (cleanReg.length === 12 && /^\d+$/.test(cleanReg)) {
        deptCode = cleanReg.substring(6, 9);
      }
      const deptMapping = {
        '243': 'AD', '105': 'EEE', '244': 'CSBS', '104': 'CSE',
        '103': 'CIVIL', '205': 'IT', '106': 'ECE', '114': 'MECH', '321': 'AI&ML'
      };
      return deptMapping[deptCode] || 'General Student';
    };

    const payload = {
      full_name: profileForm.full_name,
      cgpa: profileForm.cgpa ? parseFloat(profileForm.cgpa) : null,
      career_goal: profileForm.career_goal,
      target_role: selectedRoles.join(', '),
      graduation_year: getGraduationYear(user.profile?.register_number),
      department: getDepartment(user.profile?.register_number),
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
        setProfileSuccessMsg('Profile updated successfully!');
        setTimeout(() => {
          setProfileSuccessMsg('');
          setShowProfileModal(false);
        }, 1500);
      } else {
        alert('Failed to update profile. Please verify your entries.');
      }
    } catch (err) {
      console.error('Profile update error:', err);
      alert('Network error. Failed to update profile.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Dynamic calculations for readiness scores
  const resumeScore = latestAnalysis?.ats_score || 85;
  const commScore = commAnalytics?.latest_assessment?.overall_score || 90;
  const interviewScore = 82;
  const careerReadiness = Math.round((resumeScore + commScore + interviewScore + 67) / 4);

  return (
    <div className="premium-dashboard-root">
      {/* ── HIGH FIDELITY EMBEDDED STYLES (Apple + Notion + Linear inspired) ── */}
      <style>{`
        .premium-dashboard-root {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          padding: 32px;
          min-height: 100vh;
        }

        /* Hero Container */
        .hero-section-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 32px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.03);
          margin-bottom: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 24px;
        }
        .hero-title-group h1 {
          font-size: 26px;
          font-weight: 800;
          color: #2E3135;
          margin: 0 0 6px 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .hero-title-group p {
          font-size: 14.5px;
          color: #5C6E6D;
          margin: 0 0 16px 0;
        }
        .hero-badges-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .hero-badge {
          background: #F8F3EA;
          color: #2E3135;
          font-size: 12.5px;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: 8px;
          border: 1px solid rgba(46, 49, 53, 0.08);
        }

        .cta-btn-teal {
          background: #2E3135;
          color: #F8F3EA;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 14.5px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 4px 15px rgba(46, 49, 53, 0.15);
        }
        .cta-btn-teal:hover {
          background: #3B4046;
          transform: translateY(-1px);
        }

        /* Grid Layouts */
        .dashboard-grid-3cols {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 24px;
          margin-bottom: 24px;
        }

        .kpi-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
          margin-bottom: 24px;
        }

        /* Cards Styles */
        .premium-card-20 {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 24px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.03);
          box-sizing: border-box;
          position: relative;
        }
        .kpi-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .kpi-label {
          font-size: 13.5px;
          font-weight: 700;
          color: #5C6E6D;
          margin-bottom: 8px;
          display: block;
        }
        .kpi-score {
          font-size: 32px;
          font-weight: 800;
          color: #2E3135;
          line-height: 1.1;
        }
        .kpi-trend {
          font-size: 12px;
          color: #C89B63;
          font-weight: 700;
          margin-top: 4px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        /* SVG progress ring */
        .progress-ring-svg {
          transform: rotate(-90deg);
        }
        .progress-ring-circle-bg {
          fill: none;
          stroke: #F8F3EA;
        }
        .progress-ring-circle-fill {
          fill: none;
          stroke: #C89B63;
          stroke-linecap: round;
          transition: stroke-dashoffset 0.35s;
        }

        /* Agent Hub Grid */
        .agent-hub-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 20px;
          margin-bottom: 24px;
        }
        .agent-hub-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 24px;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.01);
          cursor: pointer;
        }
        .agent-hub-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 30px rgba(46, 49, 53, 0.06);
          border-color: #2E3135;
        }
        .agent-hub-title {
          font-size: 16px;
          font-weight: 800;
          color: #2E3135;
          margin: 0 0 12px 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .agent-hub-bullets {
          list-style: none;
          padding: 0;
          margin: 0 0 20px 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .agent-hub-bullets li {
          font-size: 13px;
          color: #5C6E6D;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .agent-hub-bullets li::before {
          content: '•';
          color: #C89B63;
          font-weight: 800;
        }

        /* Contribution Grid */
        .heatmap-grid {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 4px;
          margin-top: 16px;
        }
        .heatmap-cell {
          aspect-ratio: 1;
          border-radius: 2px;
          transition: transform 0.1s;
        }
        .heatmap-cell:hover {
          transform: scale(1.15);
        }
        .heatmap-cell.level-0 { background-color: #F8F3EA; }
        .heatmap-cell.level-1 { background-color: #A3DFD9; }
        .heatmap-cell.level-2 { background-color: #C89B63; }
        .heatmap-cell.level-3 { background-color: #2E3135; }
        .heatmap-cell.level-4 { background-color: #052624; }

        /* Timeline and timeline elements */
        .timeline-card-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-top: 16px;
        }
        .timeline-item {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(46, 49, 53, 0.06);
        }
        .timeline-item:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }
        .timeline-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #C89B63;
          margin-top: 5px;
          flex-shrink: 0;
        }
        .timeline-text h5 {
          margin: 0;
          font-size: 13.5px;
          font-weight: 700;
          color: #2F3E46;
        }
        .timeline-text span {
          font-size: 11px;
          color: #8BA1A0;
        }

        /* Mentor Advice Card */
        .mentor-advice-card {
          background: linear-gradient(135deg, #093E3B 0%, #052624 100%);
          color: #F8F3EA;
          border: none;
        }
        .mentor-quote {
          font-size: 14px;
          line-height: 1.6;
          font-style: italic;
          margin-bottom: 16px;
        }

        /* Quick actions button panel */
        .quick-actions-panel {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
          margin-top: 16px;
        }
        .quick-action-btn {
          background: #FAF8F5;
          border: 1px solid rgba(46, 49, 53, 0.12);
          padding: 12px;
          border-radius: 10px;
          font-size: 12.5px;
          font-weight: 700;
          color: #2E3135;
          cursor: pointer;
          text-align: center;
          transition: all 0.2s;
        }
        .quick-action-btn:hover {
          background: rgba(46, 49, 53, 0.05);
          border-color: #2E3135;
        }

        /* Search input styling in Header */
        .header-search-box {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        .search-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }
        .search-input-wrapper input {
          border: 1px solid rgba(46, 49, 53, 0.2);
          border-radius: 12px;
          padding: 8px 14px 8px 36px;
          font-size: 13.5px;
          outline: none;
          width: 240px;
          background: #FFFFFF;
          color: #2F3E46;
          transition: all 0.2s;
        }
        .search-input-wrapper input:focus {
          border-color: #2E3135;
          width: 280px;
          box-shadow: 0 0 0 2px rgba(46, 49, 53, 0.1);
        }

        /* Profile edit modal */
        .modal-overlay-bg {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(9, 62, 59, 0.3);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
          padding: 20px;
        }
        .modal-content-panel {
          background-color: #FFFFFF;
          border-radius: 24px;
          width: 100%;
          max-width: 580px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 40px rgba(9, 62, 59, 0.1);
          border: 1px solid rgba(46, 49, 53, 0.08);
          box-sizing: border-box;
        }
        .modal-title-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid rgba(46, 49, 53, 0.08);
        }
        .modal-title-row h2 {
          font-size: 18px;
          font-weight: 800;
          color: #2E3135;
          margin: 0;
        }
        .modal-close-x {
          background: none;
          border: none;
          color: #8BA1A0;
          font-size: 20px;
          cursor: pointer;
          padding: 4px;
        }
        .modal-body-panel {
          padding: 24px;
        }
        .modal-form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
        }
        .modal-form-group label {
          font-size: 13.5px;
          font-weight: 700;
          color: #2E3135;
        }
        .modal-form-group input,
        .modal-form-group textarea {
          border: 1px solid rgba(46, 49, 53, 0.2);
          border-radius: 10px;
          padding: 10px 12px;
          font-size: 14px;
          color: #2F3E46;
          font-family: inherit;
          outline: none;
        }
        .modal-form-group input:focus,
        .modal-form-group textarea:focus {
          border-color: #2E3135;
        }
        .role-tags-selection-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 10px;
        }
        .role-selection-pill {
          background-color: #FAF8F5;
          border: 1px solid rgba(46, 49, 53, 0.12);
          color: #5C6E6D;
          font-size: 12px;
          font-weight: 600;
          padding: 5px 12px;
          border-radius: 16px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .role-selection-pill.selected {
          background-color: #2E3135;
          color: #FFFFFF;
          border-color: #2E3135;
        }
        .save-profile-indicator {
          background-color: rgba(16, 185, 129, 0.08);
          color: #047857;
          border: 1px solid rgba(16, 185, 129, 0.15);
          font-size: 13.5px;
          font-weight: 700;
          padding: 8px 12px;
          border-radius: 8px;
          text-align: center;
          margin-bottom: 12px;
        }
      `}</style>

      {/* HEADER SECTION */}
      <header className="header-search-box">
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#2E3135', margin: '0' }}>Learn2Lead Portal</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Ask AI Search Input */}
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Ask Learn2Lead AI..."
              value={balancerQuery}
              onChange={(e) => setBalancerQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleLoadBalancerSearch();
              }}
            />
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#2E3135" strokeWidth="2.5" style={{ position: 'absolute', left: '12px' }}>
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>

          <button
            type="button"
            className="cta-btn-teal"
            style={{ padding: '8px 16px', fontSize: '13px' }}
            onClick={handleLoadBalancerSearch}
            disabled={isBalancerLoading}
          >
            {isBalancerLoading ? 'Classifying...' : 'Ask AI ✨'}
          </button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="hero-section-card">
        <div className="hero-title-group">
          <h1>
            Welcome back, {user?.profile?.full_name || user?.username || 'Harish'} 👋
            <button
              onClick={handleOpenProfileModal}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '16px' }}
              title="Edit Profile"
            >
              ✏️
            </button>
          </h1>
          <p style={{ margin: '0 0 16px 0' }}>AI & Data Science Student &bull; Graduation Year 2027 &bull; Current Career Goal: AI/ML Engineer</p>
          <div className="hero-badges-row">
            <span className="hero-badge">Placement Readiness Score: {careerReadiness}%</span>
            <span className="hero-badge">Target Role: AI/ML Engineer</span>
          </div>
        </div>

        <div>
          <button className="cta-btn-teal" onClick={() => setActiveTab('roadmap')}>
            Continue Learning &rarr;
          </button>
        </div>
      </section>

      {/* TOP KPI CARDS SECTION */}
      <section className="kpi-cards-grid">
        {/* KPI 1: Resume Score */}
        <div className="premium-card-20 kpi-card">
          <div>
            <span className="kpi-label">Resume Score</span>
            <span className="kpi-score">{resumeScore}</span>
            <span className="kpi-trend">📈 +8% vs last month</span>
          </div>
          <div>
            <svg width="48" height="48" className="progress-ring-svg">
              <circle cx="24" cy="24" r="18" className="progress-ring-circle-bg" strokeWidth="3" />
              <circle
                cx="24" cy="24" r="18"
                className="progress-ring-circle-fill"
                strokeWidth="3"
                strokeDasharray="113"
                strokeDashoffset={113 - (113 * resumeScore / 100)}
              />
            </svg>
          </div>
        </div>

        {/* KPI 2: Communication Score */}
        <div className="premium-card-20 kpi-card">
          <div>
            <span className="kpi-label">Communication Score</span>
            <span className="kpi-score">{commScore}</span>
            <span className="kpi-trend">📈 +12% vs last week</span>
          </div>
          <div>
            <svg width="48" height="48" className="progress-ring-svg">
              <circle cx="24" cy="24" r="18" className="progress-ring-circle-bg" strokeWidth="3" />
              <circle
                cx="24" cy="24" r="18"
                className="progress-ring-circle-fill"
                strokeWidth="3"
                strokeDasharray="113"
                strokeDashoffset={113 - (113 * commScore / 100)}
              />
            </svg>
          </div>
        </div>

        {/* KPI 3: Interview Readiness */}
        <div className="premium-card-20 kpi-card">
          <div>
            <span className="kpi-label">Interview Readiness</span>
            <span className="kpi-score">{interviewScore}</span>
            <span className="kpi-trend">📈 +5% vs yesterday</span>
          </div>
          <div>
            <svg width="48" height="48" className="progress-ring-svg">
              <circle cx="24" cy="24" r="18" className="progress-ring-circle-bg" strokeWidth="3" />
              <circle
                cx="24" cy="24" r="18"
                className="progress-ring-circle-fill"
                strokeWidth="3"
                strokeDasharray="113"
                strokeDashoffset={113 - (113 * interviewScore / 100)}
              />
            </svg>
          </div>
        </div>

        {/* KPI 4: Career Readiness */}
        <div className="premium-card-20 kpi-card">
          <div>
            <span className="kpi-label">Career Readiness</span>
            <span className="kpi-score">{careerReadiness}</span>
            <span className="kpi-trend">📈 +10% vs last week</span>
          </div>
          <div>
            <svg width="48" height="48" className="progress-ring-svg">
              <circle cx="24" cy="24" r="18" className="progress-ring-circle-bg" strokeWidth="3" />
              <circle
                cx="24" cy="24" r="18"
                className="progress-ring-circle-fill"
                strokeWidth="3"
                strokeDasharray="113"
                strokeDashoffset={113 - (113 * careerReadiness / 100)}
              />
            </svg>
          </div>
        </div>
      </section>

      {/* AGENT HUB SECTION */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', marginBottom: '16px' }}>Agent Hub</h3>
      <section className="agent-hub-grid">
        {/* Resume Agent Card */}
        <div className="agent-hub-card" onClick={() => setActiveTab('resume_analysis')}>
          <h4 className="agent-hub-title">📄 Resume Intelligence</h4>
          <ul className="agent-hub-bullets">
            <li>ATS Optimization</li>
            <li>Resume Builder</li>
            <li>Resume Analyzer</li>
          </ul>
        </div>

        {/* Comm Coach Card */}
        <div className="agent-hub-card" onClick={() => setActiveTab('coaching')}>
          <h4 className="agent-hub-title">🎙️ Communication Coach</h4>
          <ul className="agent-hub-bullets">
            <li>Speak Analysis</li>
            <li>Daily Challenge</li>
            <li>AI Conversation</li>
          </ul>
        </div>

        {/* Mock Interview Card */}
        <div className="agent-hub-card" onClick={() => setActiveTab('interviews')}>
          <h4 className="agent-hub-title">💻 Mock Interviews</h4>
          <ul className="agent-hub-bullets">
            <li>HR Interview</li>
            <li>Technical Interview</li>
            <li>Behavioral Interview</li>
          </ul>
        </div>

        {/* Career Coach Card */}
        <div className="agent-hub-card" onClick={() => setActiveTab('career_coach')}>
          <h4 className="agent-hub-title">💡 Career Coach</h4>
          <ul className="agent-hub-bullets">
            <li>AI Recommendations</li>
            <li>Skill Gap Analysis</li>
          </ul>
        </div>

        {/* Smart Roadmap Card */}
        <div className="agent-hub-card" onClick={() => setActiveTab('roadmap')}>
          <h4 className="agent-hub-title">polyline 🎯 Smart Roadmap</h4>
          <ul className="agent-hub-bullets">
            <li>Personalized Learning Path</li>
          </ul>
        </div>
      </section>

      {/* THREE COLUMN GRID: Daily Focus / Practice Consistency / Timeline */}
      <section className="dashboard-grid-3cols">
        {/* 1. Daily Focus */}
        <div className="premium-card-20">
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#2E3135', margin: '0 0 16px 0' }}>Daily Focus</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: '#FAF8F5', padding: '12px 14px', borderRadius: '10px', borderLeft: '3px solid #C89B63' }}>
              <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700', textTransform: 'uppercase' }}>Today's Challenge</span>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', fontWeight: '700', color: '#2E3135' }}>"The Impact of AI on Future Jobs" Speak Challenge</p>
            </div>

            <div style={{ background: '#FAF8F5', padding: '12px 14px', borderRadius: '10px', borderLeft: '3px solid #2E3135' }}>
              <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700', textTransform: 'uppercase' }}>AI Recommended Activity</span>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', fontWeight: '700', color: '#2E3135' }}>Complete Technical Mock Interview</p>
            </div>

            <div style={{ background: '#FAF8F5', padding: '12px 14px', borderRadius: '10px', borderLeft: '3px solid #5C6E6D' }}>
              <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700', textTransform: 'uppercase' }}>Remaining Goal</span>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', fontWeight: '700', color: '#2E3135' }}>Solve 3 LeetCode problems</p>
            </div>
          </div>
        </div>

        {/* 2. Practice Consistency (Calendar) */}
        <div className="premium-card-20">
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#2E3135', margin: '0 0 4px 0' }}>Practice Consistency</h3>
          <p style={{ fontSize: '12px', color: '#8BA1A0', margin: '0 0 12px 0' }}>Daily streak: <strong>12 Days</strong> &bull; Challenge completion: <strong>85%</strong></p>

          {/* GitHub style contributions calendar */}
          <div className="heatmap-grid">
            {/* Generate 36 mock cells representing 12 weeks of career activities */}
            {[
              2, 1, 0, 3, 1, 2, 4, 3, 0, 1, 2, 4,
              3, 2, 1, 0, 4, 3, 2, 1, 2, 3, 1, 0,
              4, 2, 1, 3, 0, 1, 4, 2, 3, 1, 2, 3
            ].map((level, idx) => (
              <div
                key={idx}
                className={`heatmap-cell level-${level}`}
                title={`Level ${level} Activity`}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#8BA1A0', marginTop: '10px' }}>
            <span>Less</span>
            <div style={{ display: 'flex', gap: '2px' }}>
              <span style={{ width: '10px', height: '10px', background: '#F8F3EA', borderRadius: '1px' }}></span>
              <span style={{ width: '10px', height: '10px', background: '#A3DFD9', borderRadius: '1px' }}></span>
              <span style={{ width: '10px', height: '10px', background: '#C89B63', borderRadius: '1px' }}></span>
              <span style={{ width: '10px', height: '10px', background: '#2E3135', borderRadius: '1px' }}></span>
              <span style={{ width: '10px', height: '10px', background: '#052624', borderRadius: '1px' }}></span>
            </div>
            <span>More</span>
          </div>
        </div>

        {/* 3. Recent Activity Timeline */}
        <div className="premium-card-20">
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#2E3135', margin: '0 0 12px 0' }}>Recent Activity</h3>
          <div className="timeline-card-list">
            <div className="timeline-item">
              <div className="timeline-dot" />
              <div className="timeline-text">
                <h5>Resume analyzed</h5>
                <span>Score improved to {resumeScore}/100 &bull; 2h ago</span>
              </div>
            </div>

            <div className="timeline-item">
              <div className="timeline-dot" />
              <div className="timeline-text">
                <h5>Communication challenge completed</h5>
                <span>Pacing clarity evaluated &bull; 1d ago</span>
              </div>
            </div>

            <div className="timeline-item">
              <div className="timeline-dot" />
              <div className="timeline-text">
                <h5>Mock interview attempted</h5>
                <span>Completed HR selection round &bull; 2d ago</span>
              </div>
            </div>

            <div className="timeline-item">
              <div className="timeline-dot" />
              <div className="timeline-text">
                <h5>New roadmap milestone unlocked</h5>
                <span>Generative AI foundations active &bull; 3d ago</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM SECTION: AI Mentor Card & Quick Actions */}
      <section className="dashboard-grid-3cols" style={{ gridTemplateColumns: '1.8fr 1.2fr' }}>
        {/* AI Mentor Advice */}
        <div className="premium-card-20 mentor-advice-card">
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#C89B63', margin: '0 0 12px 0' }}>🧙 AI Mentor Insight</h3>
          <p className="mentor-quote">
            "Good evening Harish. Your communication score increased by 8% this week. Recommended next step: Complete Technical Mock Interview."
          </p>
          <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#A3DFD9', fontWeight: '700' }}>Learn2Lead Advisor AI</span>
            <button
              className="cta-btn-teal"
              style={{ background: '#C89B63', color: '#052624', padding: '6px 12px', borderRadius: '8px', fontSize: '12.5px', boxShadow: 'none' }}
              onClick={() => setActiveTab('interviews')}
            >
              Start Technical Interview &rarr;
            </button>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="premium-card-20">
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#2E3135', margin: '0 0 12px 0' }}>Quick Actions</h3>
          <div className="quick-actions-panel">
            <button className="quick-action-btn" onClick={() => setActiveTab('resume_analysis')}>Analyze Resume</button>
            <button className="quick-action-btn" onClick={() => setActiveTab('daily_challenge')}>Start Daily Challenge</button>
            <button className="quick-action-btn" onClick={() => setActiveTab('conversation_partner')}>Practice Conversation</button>
            <button className="quick-action-btn" onClick={() => setActiveTab('interviews')}>Start Mock Interview</button>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE DIALOG MODAL: EDIT CAREER PROFILE ── */}
      {showProfileModal && (
        <div className="modal-overlay-bg" onClick={() => setShowProfileModal(false)}>
          <div className="modal-content-panel" onClick={(e) => e.stopPropagation()}>

            <div className="modal-title-row">
              <h2>Edit Career Profile</h2>
              <button className="modal-close-x" onClick={() => setShowProfileModal(false)}>&times;</button>
            </div>

            <form onSubmit={handleSaveProfile} className="modal-body-panel">
              {profileSuccessMsg && (
                <div className="save-profile-indicator">{profileSuccessMsg}</div>
              )}

              <div className="modal-form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, full_name: e.target.value }))}
                  placeholder="e.g. Harish S"
                />
              </div>

              <div className="modal-form-group">
                <label>Current CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  required
                  value={profileForm.cgpa}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, cgpa: e.target.value }))}
                  placeholder="e.g. 8.8"
                />
              </div>

              <div className="modal-form-group">
                <label>Target Career Roles (Toggle selection)</label>
                <div className="role-tags-selection-grid">
                  {[
                    'Software Engineer',
                    'Frontend Developer',
                    'Backend Developer',
                    'Full Stack Developer',
                    'AI / ML Engineer',
                    'Data Scientist',
                    'UI/UX Designer',
                    'DevOps Engineer',
                    'Mobile Developer',
                    'Cloud Engineer'
                  ].map((role) => {
                    const isSelected = selectedRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        className={`role-selection-pill ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedRoles(prev =>
                            prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
                          );
                        }}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Add custom role..."
                    value={customRoleInput}
                    onChange={(e) => setCustomRoleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = customRoleInput.trim();
                        if (val && !selectedRoles.includes(val)) {
                          setSelectedRoles(prev => [...prev, val]);
                        }
                        setCustomRoleInput('');
                      }
                    }}
                    style={{ flex: 1, padding: '6px 10px', fontSize: '13px' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customRoleInput.trim();
                      if (val && !selectedRoles.includes(val)) {
                        setSelectedRoles(prev => [...prev, val]);
                      }
                      setCustomRoleInput('');
                    }}
                    style={{
                      padding: '6px 12px',
                      backgroundColor: '#2E3135',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '700'
                    }}
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="modal-form-group">
                <label>Career Goal / Target Industry</label>
                <textarea
                  rows="3"
                  value={profileForm.career_goal}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, career_goal: e.target.value }))}
                  placeholder="e.g. Proactive Software Engineer passionate about AI-driven web applications..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <button type="button" className="quick-action-btn" style={{ border: 'none' }} onClick={() => setShowProfileModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="cta-btn-teal" disabled={isUpdatingProfile}>
                  {isUpdatingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ── INTERACTIVE DIALOG MODAL: AI ROUTER RESULT (LOAD BALANCER) ── */}
      {loadBalancerResult && (
        <div className="modal-overlay-bg" onClick={() => setLoadBalancerResult(null)}>
          <div className="modal-content-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>

            <div className="modal-title-row">
              <h2>🪄 Learn2Lead AI Specialty Router</h2>
              <button className="modal-close-x" onClick={() => setLoadBalancerResult(null)}>&times;</button>
            </div>

            <div className="modal-body-panel">
              <div style={{ marginBottom: '14px' }}>
                <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700', textTransform: 'uppercase' }}>User Request:</span>
                <p style={{ margin: '4px 0 0 0', fontStyle: 'italic', fontWeight: '600', fontSize: '14px' }}>
                  "{loadBalancerResult.query}"
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', margin: '16px 0' }}>
                <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '8px', padding: '12px' }}>
                  <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '600', textTransform: 'uppercase' }}>Routed Intent</span>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#2E3135' }}>{loadBalancerResult.intent?.toUpperCase()}</div>
                </div>
                <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '8px', padding: '12px' }}>
                  <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '600', textTransform: 'uppercase' }}>Specialist Agent</span>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#2F3E46' }}>{loadBalancerResult.routed_agent}</div>
                </div>
              </div>

              <div style={{ background: '#FFFBEB', borderLeft: '4px solid #F59E0B', padding: '12px', fontSize: '12.5px', color: '#78350F', borderRadius: '0 8px 8px 0', marginBottom: '16px', lineHeight: '1.4' }}>
                <strong>Routing Reasoning:</strong> {loadBalancerResult.reasoning}
              </div>

              <button
                type="button"
                className="cta-btn-teal"
                style={{ width: '100%', padding: '12px', justifyContent: 'center' }}
                onClick={() => {
                  const intentMap = {
                    'resume': 'resume_analysis',
                    'communication': 'coaching',
                    'interview': 'interviews',
                    'career': 'roadmap'
                  };
                  const dest = intentMap[loadBalancerResult.intent] || 'dashboard';
                  if (loadBalancerResult.intent === 'career' && loadBalancerResult.target_skill) {
                    setActiveSkillTarget(loadBalancerResult.target_skill);
                  }
                  setActiveTab(dest);
                  setLoadBalancerResult(null);
                  setBalancerQuery('');
                }}
              >
                Go to Specialist Agent &rarr;
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;