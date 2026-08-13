import React, { useState, useEffect } from 'react';

// Build skill-specific resource URLs from the resource text
const buildResourceUrl = (type, text, skillName) => {
  const q = encodeURIComponent(text || skillName || '');
  const skill = encodeURIComponent(skillName || '');
  if (type === 'doc') {
    const lower = (text || '').toLowerCase();
    if (lower.includes('geeksforgeeks') || lower.includes('gfg')) {
      return `https://www.geeksforgeeks.org/search/?q=${skill}`;
    }
    if (lower.includes('python')) return 'https://docs.python.org/3/';
    if (lower.includes('sql') || lower.includes('database')) return `https://www.w3schools.com/sql/`;
    if (lower.includes('system design')) return 'https://github.com/donnemartin/system-design-primer';
    if (lower.includes('java')) return 'https://docs.oracle.com/en/java/';
    return `https://www.geeksforgeeks.org/search/?q=${skill}`;
  }
  if (type === 'youtube') {
    return `https://www.youtube.com/results?search_query=${q}`;
  }
  if (type === 'practice') {
    const lower = (text || '').toLowerCase();
    if (lower.includes('leetcode')) return `https://leetcode.com/problemset/?search=${skill}`;
    if (lower.includes('hackerrank')) return `https://www.hackerrank.com/domains/`;
    return `https://leetcode.com/problemset/?search=${skill}`;
  }
  return '#';
};

// Map milestone category to in-app tab for navigation
const getInAppTab = (category) => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('communication') || cat.includes('verbal') || cat.includes('speech')) return 'coaching';
  if (cat.includes('resume') || cat.includes('ats')) return 'resume_analysis';
  if (cat.includes('interview') || cat.includes('mock') || cat.includes('hr') || cat.includes('behavioral')) return 'interviews';
  return null;
};

const SmartRoadmap = ({ token, API_BASE, user, setUser, fetchWithAuth, setActiveTab, activeSkillTarget, setActiveSkillTarget }) => {
  // Advisor states loaded from backend
  const [advisorData, setAdvisorData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [targetCompany, setTargetCompany] = useState('Zoho');
  const [regenerating, setRegenerating] = useState(false);
  const [expandedMilestone, setExpandedMilestone] = useState(null);
  const [error, setError] = useState('');
  const [adapting, setAdapting] = useState(false);

  // Custom skill roadmap states
  const [customSkillInput, setCustomSkillInput] = useState('');

  // List of target companies
  const companies = ['Zoho', 'TCS', 'Infosys', 'HCL', 'Accenture', 'Amazon', 'Microsoft'];

  useEffect(() => {
    fetchAdvisorData(targetCompany, activeSkillTarget);
  }, [token, targetCompany, activeSkillTarget]);

  const fetchAdvisorData = async (company, skill = '') => {
    if (!token || !fetchWithAuth) return;
    setLoading(true);
    setError('');
    try {
      const url = skill
        ? `${API_BASE}/api/learning/advisor/?learn_skill=${encodeURIComponent(skill)}`
        : `${API_BASE}/api/learning/advisor/?target_company=${company}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setAdvisorData(data);
      } else {
        setError(`Couldn't generate the roadmap (server returned ${response.status}). Please try again.`);
      }
    } catch (err) {
      console.error('Error fetching advisor roadmap:', err);
      setError('Network error while generating the roadmap. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (taskId) => {
    if (!token || !fetchWithAuth) return;
    
    // Optimistic toggle
    if (advisorData) {
      const updatedMilestones = advisorData.milestones.map(m => {
        if (m.id === taskId) {
          const newCompleted = !m.completed;
          return {
            ...m,
            completed: newCompleted,
            progress_percentage: newCompleted ? 100 : 0
          };
        }
        return m;
      });

      const completedCount = updatedMilestones.filter(m => m.completed).length;
      const progressPercentage = Math.round((completedCount / updatedMilestones.length) * 100);

      setAdvisorData(prev => ({
        ...prev,
        milestones: updatedMilestones,
        weekly_review: {
          ...prev.weekly_review,
          tasks_completed: completedCount,
          progress_percentage: progressPercentage
        }
      }));
    }

    setAdapting(true);
    try {
      const response = await fetch(`${API_BASE}/api/learning/tasks/${taskId}/complete/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        // Trigger profile sync to update XP on top bar
        if (setUser && user) {
          const updatedProfile = { ...user.profile, xp: (user.profile?.xp || 0) + 50 };
          setUser({ ...user, profile: updatedProfile });
        }
        // Re-fetch to sync calculations (and pick up any adaptive re-plan of remaining milestones)
        await fetchAdvisorData(targetCompany, activeSkillTarget);
      } else {
        setError(`Couldn't update task status (server returned ${response.status}).`);
      }
    } catch (err) {
      console.error('Error completing task:', err);
      setError('Network error while updating task status.');
    } finally {
      setAdapting(false);
    }
  };

  const handleRegeneratePathway = async () => {
    if (!token || !fetchWithAuth) return;
    setRegenerating(true);
    setError('');
    try {
      const url = activeSkillTarget
        ? `${API_BASE}/api/learning/advisor/?learn_skill=${encodeURIComponent(activeSkillTarget)}&force_regen=true`
        : `${API_BASE}/api/learning/advisor/?target_company=${targetCompany}&force_regen=true`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setAdvisorData(data);
      } else {
        setError(`Couldn't regenerate the roadmap (server returned ${response.status}). Please try again.`);
      }
    } catch (err) {
      console.error('Error regenerating roadmap:', err);
      setError('Network error while regenerating the roadmap.');
    } finally {
      setRegenerating(false);
    }
  };

  const toggleMilestoneExpand = (milestoneId) => {
    setExpandedMilestone(prev => (prev === milestoneId ? null : milestoneId));
  };

  return (
    <div className="advisor-dashboard-root">
      {/* ── HIGH FIDELITY EMBEDDED STYLES (Outfit + Teal Palette) ── */}
      <style>{`
        .advisor-dashboard-root {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          padding: 0 0 20px 0;
          text-align: left;
        }

        /* Grid Layouts */
        .advisor-dashboard-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 20px;
          margin-bottom: 20px;
        }
        @media (max-width: 1024px) {
          .advisor-dashboard-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Cards */
        .advisor-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 20px 24px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.03);
          box-sizing: border-box;
          margin-bottom: 16px;
        }
        .advisor-card h2 {
          font-size: 20px;
          font-weight: 800;
          color: #2E3135;
          margin: 0 0 6px 0;
        }
        .advisor-card-subtitle {
          font-size: 13.5px;
          color: #8BA1A0;
          margin: 0 0 20px 0;
          display: block;
        }

        /* Placement score widgets */
        .readiness-score-header {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 16px;
          border-bottom: 1px solid #FAF8F5;
          padding-bottom: 20px;
        }
        .readiness-gauge-radial {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: conic-gradient(#1F2022 calc(var(--score) * 1%), rgba(46, 49, 53, 0.1) 0);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .readiness-gauge-radial::before {
          content: '';
          position: absolute;
          width: 60px;
          height: 60px;
          background: #FFFFFF;
          border-radius: 50%;
        }
        .readiness-gauge-text {
          position: relative;
          font-size: 18px;
          font-weight: 800;
          color: #2E3135;
        }
        .readiness-score-details h3 {
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          color: #2E3135;
        }

        /* Readiness Breakdown grid */
        .readiness-breakdown-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        @media (max-width: 480px) {
          .readiness-breakdown-grid {
            grid-template-columns: 1fr;
          }
        }
        .breakdown-bar-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .breakdown-bar-info {
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          font-weight: 700;
          color: #5C6E6D;
        }
        .breakdown-bar-track {
          height: 6px;
          background: rgba(46, 49, 53, 0.08);
          border-radius: 3px;
          overflow: hidden;
        }
        .breakdown-bar-fill {
          height: 100%;
          background: #1F2022;
          border-radius: 3px;
          transition: width 0.4s ease;
        }

        /* Skill gaps */
        .skill-gap-layout {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 16px;
        }
        .skill-gap-card {
          border-radius: 16px;
          padding: 18px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.01);
        }
        .skill-gap-card.strengths {
          background: rgba(46, 49, 53, 0.06);
          color: #1F2022;
          border: 1px solid rgba(46, 49, 53, 0.15);
        }
        .skill-gap-card.weaknesses {
          background: rgba(245, 158, 11, 0.06);
          color: #854D0E;
          border: 1px solid rgba(245, 158, 11, 0.15);
        }
        .skill-list-bullets {
          list-style: none;
          padding: 0;
          margin: 12px 0 0 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 13.5px;
          font-weight: 700;
        }

        /* AI coach recommendation */
        .advisor-coach-insight {
          background: linear-gradient(135deg, #26282C 0%, #151618 100%);
          border: none;
          color: #F8F3EA;
        }
        .coach-insight-layout {
          display: flex;
          gap: 20px;
          align-items: flex-start;
        }
        .coach-topic-title {
          font-size: 17px;
          font-weight: 800;
          color: #1F2022;
          margin: 0 0 8px 0;
        }
        .coach-topic-reason {
          font-size: 14px;
          line-height: 1.6;
          color: #E2E8F0;
          font-style: italic;
          margin: 0 0 16px 0;
        }
        .coach-meta-badges {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .coach-meta-badge {
          background: rgba(46, 49, 53, 0.15);
          color: #1F2022;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
        }

        /* Milestones Timeline */
        .timeline-container {
          position: relative;
          padding-left: 36px;
          margin-top: 16px;
        }
        .timeline-container::before {
          content: '';
          position: absolute;
          left: 15px;
          top: 8px;
          bottom: 8px;
          width: 2px;
          background: rgba(46, 49, 53, 0.12);
        }
        .milestone-node {
          position: relative;
          margin-bottom: 28px;
        }
        .milestone-dot-marker {
          position: absolute;
          left: -32px;
          top: 4px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #FFFFFF;
          border: 2px solid rgba(46, 49, 53, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 800;
          color: #2E3135;
          z-index: 2;
          cursor: pointer;
        }
        .milestone-dot-marker.completed {
          background: #1F2022;
          border-color: #1F2022;
          color: #FFFFFF;
        }
        .milestone-collapsible-card {
          background: #FFFFFF;
          border: 1px solid rgba(46, 49, 53, 0.08);
          border-radius: 20px;
          padding: 20px 24px;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.01);
          transition: border-color 0.2s;
        }
        .milestone-collapsible-card:hover {
          border-color: rgba(46, 49, 53, 0.2);
        }
        .milestone-header-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: pointer;
        }
        .milestone-category-pill {
          font-size: 10px;
          font-weight: 700;
          color: #2E3135;
          background: rgba(46, 49, 53, 0.06);
          padding: 2px 8px;
          border-radius: 4px;
          text-transform: uppercase;
        }
        .milestone-duration-pill {
          font-size: 11px;
          color: #8BA1A0;
          font-weight: 700;
        }
        .milestone-details-expanded {
          border-top: 1px solid rgba(46, 49, 53, 0.06);
          margin-top: 16px;
          padding-top: 16px;
        }

        /* Target company prep checklist styling */
        .company-checklist-row {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 12px;
          margin-top: 16px;
        }
        .company-checklist-item {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #FAF8F5;
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13.5px;
          font-weight: 700;
        }
        .checklist-check {
          color: #10B981;
        }
        .checklist-cross {
          color: #EF4444;
        }

        /* Expandable detail lists */
        .expanded-subtopics-list {
          list-style: none;
          padding: 0;
          margin: 0 0 16px 0;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
          font-size: 13px;
        }
        .expanded-subtopic-bullet {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #5C6E6D;
          font-weight: 600;
        }

        /* Resources grids */
        .resources-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        @media (max-width: 600px) {
          .resources-grid {
            grid-template-columns: 1fr;
          }
        }
        .resource-link-card {
          background: #FAF8F5;
          border: 1px solid rgba(46, 49, 53, 0.04);
          border-radius: 10px;
          padding: 10px;
          text-decoration: none;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .resource-link-card span {
          font-size: 10.5px;
          color: #8BA1A0;
          text-transform: uppercase;
          font-weight: 700;
        }
        .resource-link-card strong {
          font-size: 12px;
          color: #2E3135;
        }

        /* XP widget in card */
        .xp-rewards-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(46, 49, 53, 0.03);
          border-radius: 12px;
          padding: 12px 18px;
          border: 1px dashed rgba(46, 49, 53, 0.3);
          margin-bottom: 16px;
        }
        .xp-rewards-bar span {
          font-size: 13.5px;
          font-weight: 700;
          color: #2E3135;
        }
      `}</style>

      {/* HEADER SECTION */}
      <section style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#2E3135', margin: '0 0 6px 0' }}>AI Placement Coach & Mentor</h1>
          <p style={{ fontSize: '15px', color: '#5C6E6D', margin: '0' }}>Dynamic learning path with real-time preparation metrics and weakness-targeted roadmap milestones.</p>
        </div>
        <div>
          <button 
            className="premium-btn" 
            onClick={handleRegeneratePathway}
            disabled={regenerating}
            style={{
              background: '#2E3135',
              color: '#F8F3EA',
              border: 'none',
              padding: '12px 28px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '14.5px',
              cursor: 'pointer',
              boxShadow: '0 4px 15px rgba(46, 49, 53, 0.15)',
              transition: 'all 0.2s'
            }}
          >
            {regenerating ? 'Regenerating Roadmap...' : 'Regenerate Pathway ✨'}
          </button>
        </div>
      </section>

      {error && (
        <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#B91C1C', borderRadius: '12px', padding: '12px 18px', marginBottom: '20px', fontSize: '13.5px', fontWeight: '700' }}>
          ⚠ {error}
        </div>
      )}

      {loading && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#2E3135', fontWeight: '700' }}>
          Consulting AI placement engine details...
        </div>
      )}

      {!loading && advisorData && (
        <div>
          {adapting && (
            <div style={{ background: 'rgba(46, 49, 53, 0.08)', border: '1px dashed rgba(46, 49, 53, 0.35)', color: '#2E3135', borderRadius: '12px', padding: '10px 18px', marginBottom: '16px', fontSize: '13px', fontWeight: '700' }}>
              🤖 Re-optimizing your remaining roadmap based on progress...
            </div>
          )}
          {advisorData.ai_generated === false && (
            <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', color: '#92400E', borderRadius: '12px', padding: '10px 18px', marginBottom: '16px', fontSize: '13px', fontWeight: '700' }}>
              ⚠ The AI couldn't generate a custom plan this time, so a general starter roadmap is shown. Try "Regenerate Pathway" to retry.
            </div>
          )}
          {/* XP & Streak Rewards Bar */}
          <div className="xp-rewards-bar">
            <span>🏆 Level {Math.floor((advisorData.xp || 0) / 500) + 1} Placement Aspirant</span>
            <span style={{ color: '#1F2022' }}>⚡ {advisorData.xp || 0} XP Earned &bull; 🔥 {advisorData.streak || 0} Days active</span>
          </div>

          <div className="advisor-dashboard-grid">
            {/* LEFT COLUMN */}
            <div>
              {/* Placement Readiness Score Dashboard */}
              <div className="advisor-card">
                <div className="readiness-score-header">
                  <div 
                    className="readiness-gauge-radial" 
                    style={{ '--score': advisorData.readiness_scores.overall }}
                  >
                    <div className="readiness-gauge-text">
                      {advisorData.readiness_scores.overall}%
                    </div>
                  </div>
                  <div className="readiness-score-details">
                    <h3>{activeSkillTarget ? 'Skill Growth Index' : 'Placement Readiness Index'}</h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13.5px', color: '#5C6E6D' }}>Calculated dynamically based on resume analysis, mock interviews, and communication scores.</p>
                  </div>
                </div>

                <div className="readiness-breakdown-grid">
                  {[
                    { label: "Technical Skills", value: advisorData.readiness_scores.technical },
                    { label: "Projects Strength", value: advisorData.readiness_scores.projects },
                    { label: "Resume Alignment", value: advisorData.readiness_scores.resume },
                    { label: "Communication Fluency", value: advisorData.readiness_scores.communication },
                    { label: "Interview Readiness", value: advisorData.readiness_scores.interview },
                    { label: "Industry Readiness", value: advisorData.readiness_scores.industry }
                  ].map((bar, idx) => (
                    <div key={idx} className="breakdown-bar-item">
                      <div className="breakdown-bar-info">
                        <span>{bar.label}</span>
                        <span>{bar.value}%</span>
                      </div>
                      <div className="breakdown-bar-track">
                        <div className="breakdown-bar-fill" style={{ width: `${bar.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Milestone Tracker timeline */}
              <div className="advisor-card">
                <h2>Milestone Timeline Tracker</h2>
                <span className="advisor-card-subtitle">Generated strictly from target weaknesses. Click checkbox to complete and click milestone to reveal resources.</span>

                <div className="timeline-container">
                  {advisorData.milestones.map((m, idx) => {
                    const isExpanded = expandedMilestone === m.id;
                    return (
                      <div key={m.id || idx} className="milestone-node">
                        <div 
                          className={`milestone-dot-marker ${m.completed ? 'completed' : ''}`}
                          onClick={() => handleToggleTask(m.id)}
                          title="Toggle Completion Status"
                        >
                          {m.completed ? "✓" : idx + 1}
                        </div>

                        <div className="milestone-collapsible-card">
                          <div className="milestone-header-row" onClick={() => toggleMilestoneExpand(m.id)}>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                                <span className="milestone-category-pill">{m.category}</span>
                                <span style={{ fontSize: '11px', color: m.difficulty === 'Hard' ? '#EF4444' : m.difficulty === 'Medium' ? '#F59E0B' : '#10B981', fontWeight: '800', textTransform: 'uppercase' }}>
                                  {m.difficulty}
                                </span>
                                <span className="milestone-duration-pill">({m.duration})</span>
                              </div>
                              <h4 style={{ margin: '0 0 4px 0', fontSize: '15.5px', fontWeight: '800', color: '#2E3135' }}>
                                {m.milestone_name}
                              </h4>
                              <p style={{ margin: 0, fontSize: '13px', color: '#5C6E6D', lineHeight: '1.4' }}>
                                {m.description}
                              </p>
                            </div>
                            <div style={{ fontSize: '18px', color: '#2E3135', paddingLeft: '16px' }}>
                              {isExpanded ? "▲" : "▼"}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="milestone-details-expanded">
                              {/* Subtopics */}
                              <span style={{ fontSize: '11px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Milestone Checklist</span>
                              <ul className="expanded-subtopics-list">
                                {m.details.map((sub, sIdx) => (
                                  <li key={sIdx} className="expanded-subtopic-bullet">
                                    <span>&bull;</span> {sub}
                                  </li>
                                ))}
                              </ul>

                              {/* Resources */}
                              <span style={{ fontSize: '11px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Recommended Placement Resources</span>
                              <div className="resources-grid">
                                <a
                                  className="resource-link-card"
                                  href={buildResourceUrl('doc', m.resources.official_doc, m.milestone_name)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <span>Documentation</span>
                                  <strong>{m.resources.official_doc || "Official Guide"}</strong>
                                </a>
                                <a
                                  className="resource-link-card"
                                  href={buildResourceUrl('youtube', m.resources.youtube_resource, m.milestone_name)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <span>YouTube Tutorial</span>
                                  <strong>{m.resources.youtube_resource || "Learning Playlist"}</strong>
                                </a>
                                <a
                                  className="resource-link-card"
                                  href={buildResourceUrl('practice', m.resources.practice_platform, m.milestone_name)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <span>Practice Challenges</span>
                                  <strong>{m.resources.practice_platform || "Problem Platform"}</strong>
                                </a>
                              </div>

                              {/* In-app navigation shortcuts */}
                              {(() => {
                                const appTab = getInAppTab(m.category);
                                return (
                                  <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {appTab === 'resume_analysis' && setActiveTab && (
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('resume_analysis')}
                                        style={{ background: 'rgba(46, 49, 53,0.08)', border: '1px solid rgba(46, 49, 53,0.2)', color: '#2E3135', fontSize: '12px', fontWeight: '700', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer' }}
                                      >
                                        📄 Practice in Resume Intelligence →
                                      </button>
                                    )}
                                    {appTab === 'coaching' && setActiveTab && (
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('coaching')}
                                        style={{ background: 'rgba(124,58,237,0.07)', border: '1px solid rgba(124,58,237,0.2)', color: '#7C3AED', fontSize: '12px', fontWeight: '700', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer' }}
                                      >
                                        🎙️ Practice in Communication Hub →
                                      </button>
                                    )}
                                    {appTab === 'interviews' && setActiveTab && (
                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('interviews')}
                                        style={{ background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.2)', color: '#B45309', fontSize: '12px', fontWeight: '700', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer' }}
                                      >
                                        💻 Practice in Mock Interviews →
                                      </button>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div>
              {/* AI Career Coach Insights */}
              <div className="advisor-card advisor-coach-insight">
                <div className="coach-insight-layout">
                  <div style={{ fontSize: '32px' }}>🧙</div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#1F2022', margin: '0 0 8px 0' }}>AI Coach Focus</h3>
                    <strong className="coach-topic-title">
                      Current Target: {advisorData.current_focus.topic}
                    </strong>
                    <p className="coach-topic-reason">
                      "{advisorData.current_focus.reason}"
                    </p>
                    <div className="coach-meta-badges">
                      <span className="coach-meta-badge">Priority: {advisorData.current_focus.priority}</span>
                      <span className="coach-meta-badge">Duration: {advisorData.current_focus.estimated_completion}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Custom Skill Learning Inputs */}
              <div className="advisor-card">
                <h2>Custom Skill Roadmap</h2>
                <span className="advisor-card-subtitle">Tell the AI Coach what specific skill or technology you want to learn.</span>
                
                <div style={{ display: 'flex', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    placeholder="E.g., learn Rust, Go, GraphQL, Kubernetes..."
                    value={customSkillInput}
                    onChange={(e) => setCustomSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && customSkillInput.trim()) {
                        setActiveSkillTarget(customSkillInput.trim());
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: '200px',
                      background: '#FFFFFF',
                      border: '1px solid rgba(46, 49, 53, 0.15)',
                      borderRadius: '8px',
                      padding: '10px 14px',
                      fontSize: '14.5px',
                      outline: 'none',
                      color: '#2F3E46'
                    }}
                  />
                  <button
                    onClick={() => {
                      if (customSkillInput.trim()) {
                        setActiveSkillTarget(customSkillInput.trim());
                      }
                    }}
                    className="premium-btn"
                    style={{
                      background: '#2E3135',
                      color: '#F8F3EA',
                      border: 'none',
                      padding: '10px 20px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Learn Skill 🚀
                  </button>
                  {activeSkillTarget && (
                    <button
                      onClick={() => {
                        setActiveSkillTarget('');
                        setCustomSkillInput('');
                      }}
                      className="premium-btn"
                      style={{
                        background: 'rgba(239, 68, 68, 0.08)',
                        color: '#EF4444',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        padding: '10px 20px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Clear Target ✗
                    </button>
                  )}
                </div>
              </div>

              {/* Company Preparation Tracker / Custom Target Tracker */}
              <div className="advisor-card">
                <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  {activeSkillTarget ? (
                    <div>
                      <h2>Custom Tracker: {activeSkillTarget}</h2>
                      <span className="advisor-card-subtitle" style={{ marginBottom: 0 }}>Custom required skill preparation checkpoints.</span>
                    </div>
                  ) : (
                    <div>
                      <h2>Company-Based Tracker</h2>
                      <span className="advisor-card-subtitle" style={{ marginBottom: 0 }}>Required skill preparation checklists.</span>
                    </div>
                  )}
                  <div>
                    {!activeSkillTarget && (
                      <select
                        value={targetCompany}
                        onChange={(e) => setTargetCompany(e.target.value)}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid rgba(46, 49, 53, 0.15)',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '13.5px',
                          fontWeight: '700',
                          color: '#2E3135',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        {companies.map(c => (
                          <option key={c} value={c}>{c} Target</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="company-checklist-row">
                  {advisorData.company_checklist.map((item, idx) => (
                    <div key={idx} className="company-checklist-item">
                      <span className={item.status ? "checklist-check" : "checklist-cross"}>
                        {item.status ? "✓" : "✗"}
                      </span>
                      <span>{item.skill_name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weekly AI Review */}
              <div className="advisor-card">
                <h2>Weekly AI Review</h2>
                <span className="advisor-card-subtitle">Automatically compiles activity logs weekly.</span>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Tasks Completed</span>
                    <strong style={{ color: '#2E3135' }}>{advisorData.weekly_review.tasks_completed} Milestones</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Roadmap Progress</span>
                    <strong style={{ color: '#1F2022' }}>{advisorData.weekly_review.progress_percentage}%</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Strongest Area</span>
                    <strong style={{ color: '#10B981' }}>{advisorData.weekly_review.strongest_area}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Weakest Area</span>
                    <strong style={{ color: '#EF4444' }}>{advisorData.weekly_review.weakest_area}</strong>
                  </div>
                  <div style={{ borderTop: '1px solid #F8F3EA', paddingTop: '12px', background: '#FFFBEB', padding: '10px 14px', borderRadius: '8px', fontSize: '12.5px', color: '#78350F', lineHeight: '1.4' }}>
                    <strong>Next Action recommendation:</strong> {advisorData.weekly_review.recommendations}
                  </div>
                </div>
              </div>

              {/* Skill Gap Analysis Panel */}
              <div className="advisor-card">
                <h2>Skill Gap Analysis</h2>
                <span className="advisor-card-subtitle">Automatically comparing your profile stack to target roles.</span>
                
                <div className="skill-gap-layout">
                  <div className="skill-gap-card strengths">
                    <strong>✓ Key Strengths</strong>
                    <ul className="skill-list-bullets">
                      {advisorData.strengths.map((s, idx) => (
                        <li key={idx}>⚡ {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="skill-gap-card weaknesses">
                    <strong>⚠ Target Weaknesses</strong>
                    <ul className="skill-list-bullets">
                      {advisorData.weaknesses.map((w, idx) => (
                        <li key={idx}>🚨 {w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartRoadmap;
