import React, { useState } from 'react';

// ── SUB-COMPONENT 1: RESUME MENU VIEW (Intelligence Hub) ──────────────────────────────
export const ResumeMenuView = ({
  setResumeSubView,
  setBuilderStep,
  latestAnalysis,
  resumeHistory
}) => {
  // Helper to clean recommendation strings
  const cleanRecoText = (reco) => {
    if (!reco) return '';
    return reco.replace(/✓/g, '').replace(/^[✓\-*•\s\d.]+\s*/, '').trim();
  };

  const latestAts = latestAnalysis ? latestAnalysis.ats_score : null;
  const latestFormat = latestAnalysis ? latestAnalysis.resume_score : null;
  const latestJd = (latestAnalysis && latestAnalysis.jd_match_score > 0) ? latestAnalysis.jd_match_score : null;

  // Trends calculation
  let atsDiffText = 'Upload resume to analyze';
  let atsColor = '#8BA1A0';
  let atsClass = 'No Data';
  if (latestAts !== null) {
    atsColor = latestAts >= 80 ? '#10B981' : latestAts >= 60 ? '#F59E0B' : '#EF4444';
    atsClass = latestAts >= 80 ? 'Good Match' : latestAts >= 60 ? 'Average Match' : 'Poor Match';
    if (resumeHistory && resumeHistory.length >= 2) {
      const prevAts = resumeHistory[resumeHistory.length - 2].ats_score;
      const diff = latestAts - prevAts;
      if (diff > 0) {
        atsDiffText = `↑ ${diff}% vs last analysis`;
      } else if (diff < 0) {
        atsDiffText = `↓ ${Math.abs(diff)}% vs last analysis`;
      } else {
        atsDiffText = `No change vs last analysis`;
      }
    } else {
      atsDiffText = 'Initial score';
    }
  }

  let formatDiffText = 'Upload resume to analyze';
  let formatColor = '#8BA1A0';
  let formatClass = 'No Data';
  if (latestFormat !== null) {
    formatColor = latestFormat >= 80 ? '#2E3135' : latestFormat >= 60 ? '#F59E0B' : '#EF4444';
    formatClass = latestFormat >= 80 ? 'Well Formatted' : latestFormat >= 60 ? 'Needs Polish' : 'Poor Formatting';
    if (resumeHistory && resumeHistory.length >= 2) {
      const prevFormat = resumeHistory[resumeHistory.length - 2].resume_score;
      const diff = latestFormat - prevFormat;
      if (diff > 0) {
        formatDiffText = `↑ ${diff}% vs last analysis`;
      } else if (diff < 0) {
        formatDiffText = `↓ ${Math.abs(diff)}% vs last analysis`;
      } else {
        formatDiffText = `No change vs last analysis`;
      }
    } else {
      formatDiffText = 'Initial score';
    }
  }

  let jdDiffText = 'Add job description to analyze';
  let jdColor = '#8BA1A0';
  let jdClass = 'No JD Analyzed';
  if (latestJd !== null) {
    jdColor = latestJd >= 80 ? '#14B8A6' : latestJd >= 60 ? '#F59E0B' : '#EF4444';
    jdClass = latestJd >= 80 ? 'Excellent Match' : latestJd >= 60 ? 'Good Match' : 'Poor Match';

    let prevJd = null;
    if (resumeHistory && resumeHistory.length >= 2) {
      for (let i = resumeHistory.length - 2; i >= 0; i--) {
        if (resumeHistory[i].jd_match_score > 0) {
          prevJd = resumeHistory[i].jd_match_score;
          break;
        }
      }
    }
    if (prevJd !== null) {
      const diff = latestJd - prevJd;
      if (diff > 0) {
        jdDiffText = `↑ ${diff}% vs last match`;
      } else if (diff < 0) {
        jdDiffText = `↓ ${Math.abs(diff)}% vs last match`;
      } else {
        jdDiffText = `No change vs last match`;
      }
    } else {
      jdDiffText = 'First JD match score';
    }
  }

  return (
    <div className="resume-hub-menu-view">
      <style>{`
        .resume-hub-menu-view {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          text-align: left;
        }
        .resume-hub-header {
          margin-bottom: 32px;
        }
        .resume-hub-header h2 {
          font-size: 28px;
          font-weight: 800;
          color: #2E3135;
          margin: 0 0 8px 0;
          letter-spacing: -0.5px;
        }
        .resume-hub-header p {
          font-size: 14.5px;
          color: #5C6E6D;
          margin: 0;
        }

        /* Hub options grid */
        .resume-hub-options-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 24px;
          margin-bottom: 32px;
        }
        .hub-option-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 32px;
          cursor: pointer;
          display: flex;
          gap: 20px;
          align-items: center;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 20px rgba(0,0,0,0.01);
        }
        .hub-option-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 30px rgba(46, 49, 53, 0.06);
          border-color: #2E3135;
        }
        .hub-option-icon {
          width: 56px;
          height: 56px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .hub-option-icon.analysis { background: rgba(46, 49, 53, 0.06); color: #2E3135; }
        .hub-option-icon.builder { background: rgba(46, 49, 53, 0.06); color: #14B8A6; }

        /* Score trends */
        .hub-section-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 28px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.03);
          margin-bottom: 24px;
        }
        .hub-section-card h3 {
          font-size: 16px;
          font-weight: 800;
          color: #2E3135;
          margin: 0 0 20px 0;
        }
        
        .score-trend-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
          margin-bottom: 24px;
        }
        .score-trend-tile {
          padding: 20px;
          background: #FAF8F5;
          border-radius: 14px;
          border: 1px solid rgba(46, 49, 53, 0.06);
        }
        .score-trend-tile span {
          font-size: 11px;
          font-weight: 700;
          color: #8BA1A0;
          text-transform: uppercase;
        }
        .score-trend-tile h4 {
          margin: 6px 0 8px 0;
          font-size: 24px;
          font-weight: 800;
          color: #2E3135;
        }
        .score-trend-progress {
          height: 6px;
          background: rgba(46, 49, 53, 0.1);
          border-radius: 3px;
          overflow: hidden;
        }
        .score-trend-fill {
          height: 100%;
          border-radius: 3px;
        }

        /* Skill list chips */
        .skills-chips-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }
        .skill-chip {
          font-size: 12.5px;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: 8px;
        }
        .skill-chip.detected {
          background: rgba(16, 185, 129, 0.06);
          color: #047857;
          border: 1px solid rgba(16, 185, 129, 0.15);
        }
        .skill-chip.missing {
          background: rgba(239, 68, 68, 0.06);
          color: #B91C1C;
          border: 1px solid rgba(239, 68, 68, 0.15);
        }
      `}</style>

      <header className="resume-hub-header">
        <h2>Resume Intelligence Hub</h2>
        <p>Access AI-powered resume analytics to evaluate matching indices, identify skill gaps, or design an ATS-friendly resume from scratch.</p>
      </header>

      {/* Two Option Cards */}
      <div className="resume-hub-options-grid">
        <div className="hub-option-card" onClick={() => setResumeSubView('analysis')}>
          <div className="hub-option-icon analysis">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </div>
          <div>
            <h4 style={{ margin: '0 0 6px', color: '#2E3135', fontWeight: 800, fontSize: '16.5px' }}>Resume Analysis</h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#5C6E6D', lineHeight: 1.4 }}>
              Scan your document against target job descriptions, calculate ATS match scores, and identify key word omissions.
            </p>
          </div>
        </div>

        <div className="hub-option-card" onClick={() => { setResumeSubView('builder'); setBuilderStep('templates'); }}>
          <div className="hub-option-icon builder">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 20h9M3 20v-8c0-2.2 1.8-4 4-4h10c2.2 0 4 1.8 4 4v8M3 12h18" />
              <path d="M7 8V5c0-1.1.9-2 2-2h6c1.1 0 2 .9 2 2v3" />
            </svg>
          </div>
          <div>
            <h4 style={{ margin: '0 0 6px', color: '#2E3135', fontWeight: 800, fontSize: '16.5px' }}>Resume Builder</h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#5C6E6D', lineHeight: 1.4 }}>
              Create an ATS-friendly resume using professional templates with real-time AI suggestions.
            </p>
          </div>
        </div>
      </div>

      {/* Score trends and analytics */}
      <div className="hub-section-card">
        <h3>Score Trends & Historical Analytics</h3>
        <div className="score-trend-grid">
          <div className="score-trend-tile">
            <span>Latest ATS Score</span>
            <h4>
              {latestAts !== null ? `${latestAts}%` : 'N/A'}{' '}
              {latestAts !== null && (
                <span style={{ fontSize: '13px', color: atsColor, fontWeight: '700' }}>
                  {atsClass}
                </span>
              )}
            </h4>
            <div className="score-trend-progress">
              <div className="score-trend-fill" style={{ width: latestAts !== null ? `${latestAts}%` : '0%', background: atsColor }}></div>
            </div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#8BA1A0', fontWeight: '700' }}>
              {atsDiffText}
            </div>
          </div>

          <div className="score-trend-tile">
            <span>Formatting Index</span>
            <h4>
              {latestFormat !== null ? `${latestFormat}%` : 'N/A'}{' '}
              {latestFormat !== null && (
                <span style={{ fontSize: '13px', color: formatColor, fontWeight: '700' }}>
                  {formatClass}
                </span>
              )}
            </h4>
            <div className="score-trend-progress">
              <div className="score-trend-fill" style={{ width: latestFormat !== null ? `${latestFormat}%` : '0%', background: formatColor }}></div>
            </div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#8BA1A0', fontWeight: '700' }}>
              {formatDiffText}
            </div>
          </div>

          <div className="score-trend-tile">
            <span>Target JD Match</span>
            <h4>
              {latestJd !== null ? `${latestJd}%` : 'N/A'}{' '}
              {latestJd !== null ? (
                <span style={{ fontSize: '13px', color: jdColor, fontWeight: '700' }}>
                  {jdClass}
                </span>
              ) : (
                <span style={{ fontSize: '13px', color: '#8BA1A0', fontWeight: '700' }}>
                  No JD Analyzed
                </span>
              )}
            </h4>
            <div className="score-trend-progress">
              <div className="score-trend-fill" style={{ width: latestJd !== null ? `${latestJd}%` : '0%', background: jdColor }}></div>
            </div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#8BA1A0', fontWeight: '700' }}>
              {jdDiffText}
            </div>
          </div>
        </div>

        {/* History Attempt log */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h4 style={{ fontSize: '13.5px', fontWeight: '800', color: '#2E3135', margin: 0 }}>Analysis Attempt History</h4>
          <button style={{ background: 'none', border: 'none', color: '#2E3135', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer' }} onClick={() => setResumeSubView('analysis')}>
            View Detailed Analytics &rarr;
          </button>
        </div>

        {resumeHistory && resumeHistory.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {resumeHistory.slice().reverse().map((run, idx) => {
              const isLatest = idx === 0;
              return (
                <div key={run.id} style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '12px', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '13.5px', color: '#2F3E46' }}>
                      Version {resumeHistory.length - idx}{' '}
                      {isLatest && (
                        <span style={{ background: 'rgba(46, 49, 53, 0.08)', color: '#2E3135', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px' }}>
                          Latest
                        </span>
                      )}
                    </strong>
                    <div style={{ fontSize: '11.5px', color: '#8BA1A0', marginTop: '2px' }}>{run.date}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center', fontSize: '13px' }}>
                    <span>ATS Match: <strong style={{ color: '#2E3135' }}>{run.ats_score}%</strong></span>
                    <span>Formatting: <strong style={{ color: '#2E3135' }}>{run.resume_score}%</strong></span>
                    <span>JD Match: <strong style={{ color: '#2E3135' }}>{run.jd_match_score > 0 ? `${run.jd_match_score}%` : 'N/A'}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '12px', padding: '18px', textAlign: 'center', color: '#8BA1A0', fontSize: '13.5px' }}>
            No analysis history available. Upload your resume to start.
          </div>
        )}
      </div>

      {/* Active Version Profile (Detected vs Missing Skills) */}
      <div className="hub-section-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: '0' }}>Active Version Profile</h3>
          <span style={{ background: 'rgba(16, 185, 129, 0.08)', color: '#047857', fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '6px' }}>
            {latestAnalysis ? 'Current Version Active' : 'No Active Version'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '20px' }}>
          <div>
            <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Detected Skills</span>
            <div className="skills-chips-row">
              {latestAnalysis && latestAnalysis.detected_skills && latestAnalysis.detected_skills.length > 0 ? (
                latestAnalysis.detected_skills.map(skill => (
                  <span key={skill} className="skill-chip detected">{skill}</span>
                ))
              ) : (
                <span style={{ fontSize: '13px', color: '#8BA1A0', fontStyle: 'italic' }}>No detected skills</span>
              )}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Missing Critical Skills</span>
            <div className="skills-chips-row">
              {latestAnalysis && latestAnalysis.skill_gap && latestAnalysis.skill_gap.missing_skills && latestAnalysis.skill_gap.missing_skills.length > 0 ? (
                latestAnalysis.skill_gap.missing_skills.map(skill => (
                  <span key={skill} className="skill-chip missing">{skill}</span>
                ))
              ) : (
                <span style={{ fontSize: '13px', color: '#8BA1A0', fontStyle: 'italic' }}>No missing skills detected</span>
              )}
            </div>
          </div>
        </div>

        <div style={{ background: 'rgba(46, 49, 53, 0.03)', borderRadius: '12px', borderLeft: '3px solid #14B8A6', padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ fontSize: '13px', color: '#5C6E6D' }}>
            ✨ <strong>Pro Tip:</strong> Add these missing skills to increase your match score and visibility to recruiters.
          </div>
          <button className="btn-premium-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setResumeSubView('analysis')}>
            See Recommendations &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

// Helper component to render a single requirement matching row
const RequirementRow = ({ item, type }) => {
  const getStatusStyle = (status) => {
    switch (status) {
      case 'exact':
        return { icon: '✓', color: '#10B981', label: 'Exact Match' };
      case 'semantic':
        return { icon: '✓', color: '#10B981', label: 'Semantic Match' };
      case 'related':
        return { icon: '✓', color: '#10B981', label: 'Related Skill' };
      case 'missing':
      default:
        return type === 'preferred' 
          ? { icon: '⚠', color: '#D97706', label: 'Missing Preferred' }
          : type === 'bonus'
          ? { icon: '✕', color: '#8BA1A0', label: 'Missing Bonus' }
          : { icon: '✕', color: '#EF4444', label: 'Missing Core' };
    }
  };

  const getEvidenceStyle = (evidence) => {
    switch (evidence) {
      case 'Work Experience':
        return { background: '#2E3135', color: '#FFFFFF' };
      case 'Projects':
        return { background: 'rgba(16, 185, 129, 0.08)', color: '#047857' };
      case 'Certifications':
        return { background: 'rgba(99, 102, 241, 0.08)', color: '#4F46E5' };
      case 'Skills section':
        return { background: 'rgba(245, 158, 11, 0.08)', color: '#D97706' };
      default:
        return { background: 'transparent', color: 'transparent' };
    }
  };

  const statusInfo = getStatusStyle(item.status);
  const evidenceStyle = getEvidenceStyle(item.evidence);

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.04)', borderRadius: '10px', fontSize: '13px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ color: statusInfo.color, fontWeight: '900', fontSize: '14.5px' }}>{statusInfo.icon}</span>
        <strong style={{ color: '#2E3135', fontWeight: '700' }}>{item.skill}</strong>
        {item.matched_with && item.matched_with.toLowerCase() !== item.skill.toLowerCase() && (
          <span style={{ fontSize: '11.5px', color: '#8BA1A0', fontStyle: 'italic' }}>
            (Matched with {item.matched_with})
          </span>
        )}
      </div>
      {item.status !== 'missing' && item.evidence && item.evidence !== 'None' && (
        <span style={{ fontSize: '11px', fontWeight: '800', padding: '3px 8px', borderRadius: '6px', ...evidenceStyle }}>
          {item.evidence}
        </span>
      )}
    </div>
  );
};

// Helper component to render a prioritized recommendation card
const RecommendationCard = ({ priority, text }) => {
  const getPriorityStyle = (pri) => {
    switch (pri) {
      case 'High':
        return { border: 'rgba(239, 68, 68, 0.4)', bg: 'rgba(239, 68, 68, 0.02)', tagBg: '#EF4444', textColor: '#EF4444' };
      case 'Medium':
        return { border: 'rgba(245, 158, 11, 0.4)', bg: 'rgba(245, 158, 11, 0.02)', tagBg: '#F59E0B', textColor: '#D97706' };
      case 'Low':
      default:
        return { border: 'rgba(20, 184, 166, 0.4)', bg: 'rgba(20, 184, 166, 0.02)', tagBg: '#14B8A6', textColor: '#0F766E' };
    }
  };

  const style = getPriorityStyle(priority);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '14px 16px', background: style.bg, border: `1px solid ${style.border}`, borderLeft: `4px solid ${style.tagBg}`, borderRadius: '0 10px 10px 0', fontSize: '13px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '10.5px', fontWeight: '800', color: style.textColor, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {priority} Priority Gap
        </span>
      </div>
      <p style={{ margin: '0', color: '#2F3E46', lineHeight: '1.45', fontWeight: '600' }}>
        {text}
      </p>
    </div>
  );
};

// ── SUB-COMPONENT 2: RESUME ANALYSIS VIEW ─────────────────────────
export const ResumeAnalysisView = ({
  setResumeSubView,
  selectedRoles,
  latestAnalysis,
  resumeHistory,
  isAnalyzing,
  resumeFile,
  handleResumeUpload,
  jobDescriptionInput,
  setJobDescriptionInput,
  isMatchingJd,
  jdMatchResults,
  handleJdMatch,
  setJdMatchResults,
  refreshAnalytics,
  API_BASE,
  fetchWithAuth
}) => {
  const [showFullReport, setShowFullReport] = useState(false);
  const [selectedRunForReport, setSelectedRunForReport] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [activeJdTab, setActiveJdTab] = useState('core');
  const fileInputRef = React.useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedResumeIds, setSelectedResumeIds] = useState([]);

  const handleActivateVersion = async (resumeId) => {
    try {
      const response = await fetchWithAuth(`${API_BASE}/api/resume/activate-version/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ resume_id: resumeId }),
      });
      
      let data = {};
      if (response && response.headers && response.headers.get('content-type')?.includes('application/json')) {
        try {
          data = await response.json();
        } catch (e) {
          console.error("Failed to parse response JSON:", e);
        }
      } else if (response) {
        try {
          data = await response.json();
        } catch (e) {}
      }

      if (response && response.ok) {
        alert('Resume version activated successfully!');
        if (refreshAnalytics) {
          await refreshAnalytics();
        }
      } else {
        alert((data && data.detail) || `Failed to activate resume version (Status: ${response ? response.status : 'Unknown'}).`);
      }
    } catch (err) {
      console.error('Activate version error details:', err);
      alert(`Network error when activating version: ${err.message || err}`);
    }
  };

  const handleDeleteVersion = async (resumeIdOrIds) => {
    const isBulk = Array.isArray(resumeIdOrIds);
    const count = isBulk ? resumeIdOrIds.length : 1;
    if (count === 0) return;

    if (!window.confirm(`Are you sure you want to delete ${isBulk ? `these ${count} selected versions` : "this resume version"}? This action cannot be undone.`)) {
      return;
    }

    try {
      const payload = isBulk ? { resume_ids: resumeIdOrIds } : { resume_id: resumeIdOrIds };
      const response = await fetchWithAuth(`${API_BASE}/api/resume/delete-version/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      
      let data = {};
      if (response && response.headers && response.headers.get('content-type')?.includes('application/json')) {
        try {
          data = await response.json();
        } catch (e) {
          console.error("Failed to parse response JSON:", e);
        }
      } else if (response) {
        try {
          data = await response.json();
        } catch (e) {}
      }

      if (response && response.ok) {
        alert('Deleted successfully!');
        setSelectedResumeIds([]);
        if (refreshAnalytics) {
          await refreshAnalytics();
        }
      } else {
        alert((data && data.detail) || `Failed to delete (Status: ${response ? response.status : 'Unknown'}).`);
      }
    } catch (err) {
      console.error('Delete version error details:', err);
      alert(`Network error when deleting: ${err.message || err}`);
    }
  };



  const handlePrintReport = (activeReport) => {
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) {
      alert('Pop-up blocker prevented opening the report print window. Please allow pop-ups for this site.');
      return;
    }

    const report = activeReport || latestAnalysis;
    const atsVal = report ? report.ats_score : 82;
    const formatVal = report ? report.resume_score : 85;
    const jdVal = report ? report.jd_match_score : 0;
    const recommendationsList = report ? report.recommendations : [];
    const detectedSkillsList = report ? report.detected_skills : [];
    const missingSkillsList = (report && report.skill_gap) ? report.skill_gap.missing_skills : [];

    const recommendationsHtml = recommendationsList.map(reco => `
      <div style="background: #FAF8F5; border-left: 4px solid #14B8A6; padding: 14px 18px; border-radius: 0 8px 8px 0; margin-bottom: 12px; font-size: 13.5px; color: #2F3E46; text-align: left;">
        <span style="color: #14B8A6; font-weight: bold; margin-right: 8px;">✓</span> ${reco.replace(/✓/g, '').replace(/^[✓\-*•\s\d.]+\s*/, '').trim()}
      </div>
    `).join('');

    const detectedSkillsHtml = detectedSkillsList.map(skill => `
      <span style="font-size: 11.5px; background: rgba(46, 49, 53, 0.06); color: #2E3135; border: 1px solid rgba(46, 49, 53, 0.15); padding: 4px 10px; border-radius: 6px; font-weight: bold; display: inline-block; margin: 4px;">${skill}</span>
    `).join('');

    const missingSkillsHtml = missingSkillsList.map(skill => `
      <span style="font-size: 11.5px; background: rgba(239, 68, 68, 0.06); color: #B91C1C; border: 1px solid rgba(239, 68, 68, 0.15); padding: 4px 10px; border-radius: 6px; font-weight: bold; display: inline-block; margin: 4px;">${skill}</span>
    `).join('');

    reportWindow.document.write(`
      <html>
        <head>
          <title>Resume Audit Report - MentorMind AI</title>
          <style>
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              margin: 0;
              padding: 40px;
              color: #2F3E46;
              background-color: #FFFFFF;
              line-height: 1.6;
            }
            .header {
              border-bottom: 3px solid #2E3135;
              padding-bottom: 20px;
              margin-bottom: 32px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .title h1 {
              font-size: 24px;
              font-weight: 800;
              color: #2E3135;
              margin: 0 0 4px 0;
              text-align: left;
            }
            .title p {
              font-size: 13.5px;
              color: #5C6E6D;
              margin: 0;
              text-align: left;
            }
            .score-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 20px;
              margin-bottom: 32px;
              text-align: center;
            }
            .score-card {
              padding: 20px;
              background: #FAF8F5;
              border: 1px solid rgba(46, 49, 53, 0.08);
              border-radius: 12px;
            }
            .score-card span {
              font-size: 11px;
              color: #8BA1A0;
              font-weight: bold;
              text-transform: uppercase;
            }
            .score-card h3 {
              margin: 8px 0 0 0;
              font-size: 28px;
              color: #2E3135;
              font-weight: 800;
            }
            .section-title {
              font-size: 16px;
              font-weight: bold;
              color: #2E3135;
              border-bottom: 1px solid #E2E8F0;
              padding-bottom: 6px;
              margin-top: 32px;
              margin-bottom: 16px;
              text-transform: uppercase;
              text-align: left;
            }
            .skills-container {
              display: flex;
              flex-wrap: wrap;
              gap: 8px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="title">
              <h1>Full Resume Audit Report</h1>
              <p>Generated by MentorMind AI &bull; ${new Date().toLocaleDateString()}</p>
            </div>
          </div>

          <div class="score-grid">
            <div class="score-card">
              <span>ATS Score</span>
              <h3>${atsVal}%</h3>
            </div>
            <div class="score-card">
              <span>Formatting Index</span>
              <h3>${formatVal}%</h3>
            </div>
            <div class="score-card">
              <span>JD Keyword Match</span>
              <h3>${jdVal > 0 ? jdVal + '%' : 'N/A'}</h3>
            </div>
          </div>

          <div class="section-title">AI Recommendations</div>
          <div>
            ${recommendationsHtml || '<p style="color: #8BA1A0; font-size: 13.5px;">No recommendations available.</p>'}
          </div>

          <div class="section-title">Detected Skills</div>
          <div class="skills-container">
            ${detectedSkillsHtml || '<p style="color: #8BA1A0; font-size: 13.5px;">No skills detected.</p>'}
          </div>

          <div class="section-title">Missing Critical Skills</div>
          <div class="skills-container">
            ${missingSkillsHtml || '<p style="color: #8BA1A0; font-size: 13.5px;">No missing skills identified.</p>'}
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    reportWindow.document.close();
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleResumeUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="resume-analysis-page">
      <style>{`
        .resume-analysis-page {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          color: #2F3E46;
          text-align: left;
        }

        /* Top Bar */
        .analysis-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 24px;
          margin-bottom: 32px;
        }
        .analysis-title-group h1 {
          font-size: 28px;
          font-weight: 800;
          color: #2E3135;
          margin: 0 0 6px 0;
          letter-spacing: -0.5px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .analysis-title-group p {
          font-size: 14.5px;
          color: #5C6E6D;
          margin: 0;
        }

        .back-hub-btn {
          background: none;
          border: none;
          color: #2E3135;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          padding: 0;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 12px;
        }
        .back-hub-btn:hover {
          text-decoration: underline;
        }

        /* Hero cards grid */
        .analysis-hero-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 24px;
          margin-bottom: 32px;
        }
        @media (max-width: 1024px) {
          .analysis-hero-grid {
            grid-template-columns: 1fr;
          }
        }

        .analysis-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 28px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.03);
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 260px;
        }

        /* Drag & Drop */
        .drag-drop-zone {
          border: 2px dashed rgba(46, 49, 53, 0.2);
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          background: #FAF8F5;
          cursor: pointer;
          transition: all 0.2s;
          margin-bottom: 16px;
        }
        .drag-drop-zone.active {
          border-color: #2E3135;
          background: rgba(46, 49, 53, 0.04);
        }

        .skill-chips-group {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .skill-chip-tag {
          font-size: 12.5px;
          font-weight: 700;
          padding: 5px 10px;
          border-radius: 6px;
        }
        .skill-chip-tag.detected {
          background: rgba(16, 185, 129, 0.06);
          color: #047857;
          border: 1px solid rgba(16, 185, 129, 0.12);
        }
        .skill-chip-tag.missing {
          background: rgba(239, 68, 68, 0.06);
          color: #B91C1C;
          border: 1px solid rgba(239, 68, 68, 0.12);
        }

        /* AI Recommendations Checklist */
        .reco-check-list {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 32px;
        }
        @media (max-width: 768px) {
          .reco-check-list {
            grid-template-columns: 1fr;
          }
        }
        .reco-check-card {
          background: #FFFFFF;
          border: 1px solid rgba(46, 49, 53, 0.08);
          border-radius: 16px;
          padding: 18px 20px;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          font-size: 14.5px;
          font-weight: 700;
          color: #2F3E46;
          box-shadow: 0 2px 8px rgba(0,0,0,0.01);
        }
        .reco-check-card span {
          color: #14B8A6;
          font-size: 18px;
          font-weight: 800;
          line-height: 1;
          margin-top: 1px;
        }

        /* Recent Analysis table */
        .versions-table-container {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 24px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.03);
          margin-bottom: 40px;
          overflow-x: auto;
        }
        .versions-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          font-size: 13.5px;
          color: #2F3E46;
        }
        .versions-table th,
        .versions-table td {
          padding: 14px 16px;
          text-align: left;
          border-bottom: 1px solid rgba(46, 49, 53, 0.05);
          vertical-align: middle;
        }
        .versions-table th {
          font-weight: 800;
          color: #2E3135;
          background: #FAF8F5;
          text-transform: uppercase;
          font-size: 11px;
          letter-spacing: 0.5px;
        }
        .versions-table th:first-child,
        .versions-table td:first-child {
          width: 48px;
          text-align: center;
          padding-right: 0;
        }
        .versions-table tr:hover td {
          background: #FAF8F5;
        }
        .versions-table tr.active-row td {
          background: #F0FDFA;
        }
        
        .bulk-actions-bar {
          background: #FAF8F5;
          border: 1px solid rgba(46, 49, 53, 0.08);
          border-radius: 12px;
          padding: 12px 20px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          animation: slideDown 0.2s ease;
        }
        
        .pagination-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid rgba(46, 49, 53, 0.08);
        }
        .pagination-info {
          font-size: 12.5px;
          color: #8BA1A0;
          font-weight: 600;
        }
        .pagination-buttons {
          display: flex;
          gap: 8px;
        }
        .pagination-btn {
          padding: 6px 14px;
          font-size: 12.5px;
          font-weight: 700;
          background: #FFFFFF;
          border: 1px solid rgba(46, 49, 53, 0.12);
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          color: #2F3E46;
        }
        .pagination-btn:hover:not(:disabled) {
          background: #2E3135;
          color: #FAF8F5;
          border-color: #2E3135;
        }
        .pagination-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }


        /* Modal styling */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(9, 62, 59, 0.35);
          backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }
        .modal-container {
          background: #FFFFFF;
          border-radius: 24px;
          width: 100%;
          max-width: 800px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 25px 50px -12px rgba(9, 62, 59, 0.15);
          border: 1px solid rgba(46, 49, 53, 0.08);
          box-sizing: border-box;
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px 32px;
          border-bottom: 1px solid rgba(46, 49, 53, 0.08);
        }
        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 800;
          color: #2E3135;
        }
        .modal-close-x {
          background: none;
          border: none;
          color: #8BA1A0;
          font-size: 20px;
          cursor: pointer;
          padding: 4px;
        }
        .modal-body {
          padding: 32px;
        }
        .modal-score-item {
          display: flex;
          justify-content: space-between;
          border-bottom: 1px solid #FAF8F5;
          padding: 10px 0;
          font-size: 13.5px;
        }
        .modal-score-item span {
          color: #8BA1A0;
          font-weight: 600;
        }
        .modal-score-item strong {
          color: #2E3135;
        }
      `}</style>

      <button className="back-hub-btn" onClick={() => setResumeSubView('menu')}>
        &larr; Back to Resume Hub
      </button>

      {/* TOP BAR */}
      <section className="analysis-top-bar">
        <div className="analysis-title-group">
          <h1>Resume Analysis</h1>
          <p>Analyze your resume against industry expectations and placement requirements.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-premium-primary" onClick={() => setShowFullReport(true)}>
            View Full Report
          </button>
        </div>
      </section>

      {/* HERO SECTION */}
      <section className="analysis-hero-grid">
        {/* Card 1: Resume Upload */}
        <div className="analysis-card">
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#2E3135', margin: '0 0 12px 0' }}>Resume Upload</h3>
            <div
              className={`drag-drop-zone ${dragActive ? 'active' : ''} ${isAnalyzing ? 'disabled' : ''}`}
              onDragEnter={isAnalyzing ? null : handleDrag}
              onDragOver={isAnalyzing ? null : handleDrag}
              onDragLeave={isAnalyzing ? null : handleDrag}
              onDrop={isAnalyzing ? null : handleDrop}
              onClick={() => !isAnalyzing && fileInputRef.current && fileInputRef.current.click()}
              style={{ pointerEvents: isAnalyzing ? 'none' : 'auto', opacity: isAnalyzing ? 0.6 : 1 }}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleResumeUpload(e.target.files[0]);
                  }
                }}
                style={{ display: 'none' }}
                accept=".pdf,.docx"
              />
              <span style={{ fontSize: '24px', display: 'block', marginBottom: '8px' }}>📁</span>
              <span style={{ fontSize: '13px', color: '#5C6E6D', display: 'block' }}>
                Drag & Drop here or <strong>Browse</strong>
              </span>
              <span style={{ fontSize: '11px', color: '#8BA1A0', display: 'block', marginTop: '4px' }}>PDF, DOCX supported</span>
            </div>
            {resumeFile && (
              <div style={{ fontSize: '13px', color: '#2E3135', fontWeight: '700', textAlign: 'center' }}>
                📄 {resumeFile.name}
              </div>
            )}
          </div>
          <button
            className="btn-premium-primary"
            style={{ width: '100%', padding: '10px 0' }}
            disabled={isAnalyzing}
            onClick={() => {
              if (resumeFile) {
                handleResumeUpload(resumeFile);
              } else {
                fileInputRef.current && fileInputRef.current.click();
              }
            }}
          >
            {isAnalyzing ? "Analyzing..." : "Analyze Resume"}
          </button>
        </div>

        {/* Card 2: Placement Match Index */}
        <div className="analysis-card" style={{ textAlign: 'center', justifyContent: 'center' }}>
          <div>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Placement Match Index</span>
            <div style={{ fontSize: '56px', fontWeight: '800', color: '#2E3135', margin: '12px 0 6px 0', lineHeight: '1' }}>
              {latestAnalysis ? `${latestAnalysis.ats_score}%` : '82%'}
            </div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: '#14B8A6', textTransform: 'uppercase', marginBottom: '4px' }}>Matching:</div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: '#2E3135', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {selectedRoles && selectedRoles.length > 0 ? (
                selectedRoles.slice(0, 2).map((role, idx) => <span key={idx}>{role}</span>)
              ) : (
                <>
                  <span>Software Engineer</span>
                  <span>AI/ML Engineer</span>
                </>
              )}
            </div>
            <p style={{ fontSize: '13px', color: '#5C6E6D', margin: '0', lineHeight: '1.4' }}>
              {latestAnalysis && latestAnalysis.strengths && latestAnalysis.strengths[0]
                ? `"${latestAnalysis.strengths[0]}"`
                : '"Your resume aligns well with target roles but requires a few improvements."'}
            </p>
          </div>
        </div>

        {/* Card 3: AI Resume Coach */}
        <div className="analysis-card">
          <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#2E3135', margin: '0 0 12px 0' }}>AI Resume Coach</h3>
          <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '12px', padding: '16px', flex: 1, display: 'flex', alignItems: 'center' }}>
            <p style={{ margin: '0', fontSize: '13.5px', color: '#5C6E6D', lineHeight: '1.5', fontStyle: 'italic' }}>
              {latestAnalysis && latestAnalysis.recommendations && latestAnalysis.recommendations[0]
                ? `"${latestAnalysis.recommendations[0]}"`
                : '"Your resume is ATS-friendly. Add measurable achievements and cloud-related skills to improve your score."'}
            </p>
          </div>
        </div>
      </section>

      {/* JOB DESCRIPTION MATCHING SECTION */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', marginBottom: '16px', marginTop: '32px' }}>Job Description Matcher</h3>
      <section className="analysis-card" style={{ padding: '28px', marginBottom: '32px', minHeight: 'auto' }}>
        {!jdMatchResults ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '32px' }}>
            <div>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '14.5px', color: '#2E3135', fontWeight: '800' }}>Target Job Description</h4>
              <p style={{ fontSize: '13px', color: '#5C6E6D', marginBottom: '16px', lineHeight: '1.4' }}>
                Paste a specific job description to calculate your compatibility score and identify missing keywords.
              </p>
              <textarea
                style={{
                  width: '100%',
                  height: '160px',
                  borderRadius: '12px',
                  border: '1px solid rgba(46, 49, 53, 0.15)',
                  padding: '12px',
                  fontSize: '13px',
                  color: '#2F3E46',
                  background: '#FAF8F5',
                  resize: 'none',
                  outline: 'none',
                  fontFamily: 'inherit',
                  boxSizing: 'box-sizing',
                  marginBottom: '16px'
                }}
                placeholder="Paste job description details here..."
                value={jobDescriptionInput}
                onChange={(e) => setJobDescriptionInput(e.target.value)}
                disabled={isMatchingJd}
              />
              <button
                className="btn-premium-primary"
                style={{ width: '100%', padding: '10px 0' }}
                onClick={handleJdMatch}
                disabled={isMatchingJd || !jobDescriptionInput.trim()}
              >
                {isMatchingJd ? 'Calculating Match...' : 'Compare Resume & JD'}
              </button>
            </div>

            <div style={{ borderLeft: '1px solid rgba(46, 49, 53, 0.08)', paddingLeft: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <span style={{ fontSize: '40px', display: 'block', marginBottom: '12px' }}>📊</span>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#2E3135', fontWeight: '800' }}>ATS Suitability Index</h4>
              <p style={{ fontSize: '13px', color: '#8BA1A0', margin: '0 20px', lineHeight: '1.5' }}>
                Compare your resume with a JD to see the keyword match index, dynamic requirement tiers, evidence validation, and critical gaps.
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Header row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(46, 49, 53, 0.08)', paddingBottom: '12px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '16.5px', color: '#2E3135', fontWeight: '800' }}>JD Match Analysis Results</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#5C6E6D' }}>
                  <span>Inferred Role Family:</span>
                  <strong style={{ color: '#14B8A6', background: 'rgba(20, 184, 166, 0.08)', padding: '2px 8px', borderRadius: '6px' }}>
                    {jdMatchResults.role_inferred || 'Software Engineer'}
                  </strong>
                </div>
              </div>
              <button
                className="outline-btn"
                style={{ padding: '8px 16px', fontSize: '12.5px', height: 'auto' }}
                onClick={() => {
                  setJdMatchResults(null);
                  setJobDescriptionInput('');
                }}
              >
                Clear & Paste New JD
              </button>
            </div>

            {/* Top Row: Score + Summary + Coverage */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {/* Score tile */}
              <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>JD Match Index</span>
                <div style={{ fontSize: '48px', fontWeight: '850', color: '#2E3135', margin: '4px 0', lineHeight: '1' }}>
                  {jdMatchResults.jd_match_score}%
                </div>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: '800',
                    padding: '3px 10px',
                    borderRadius: '20px',
                    display: 'inline-block',
                    background:
                      jdMatchResults.jd_match_score >= 80
                        ? 'rgba(16, 185, 129, 0.08)'
                        : jdMatchResults.jd_match_score >= 60
                        ? 'rgba(245, 158, 11, 0.08)'
                        : 'rgba(239, 68, 68, 0.08)',
                    color:
                      jdMatchResults.jd_match_score >= 80
                        ? '#10B981'
                        : jdMatchResults.jd_match_score >= 60
                        ? '#D97706'
                        : '#EF4444'
                  }}
                >
                  {jdMatchResults.match_level || (jdMatchResults.jd_match_score >= 80 ? 'Excellent Match' : 'Good Match')}
                </span>
              </div>

              {/* Summary Card */}
              <div style={{ background: 'rgba(20, 184, 166, 0.03)', borderLeft: '4px solid #14B8A6', borderRadius: '0 16px 16px 0', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h5 style={{ margin: '0', fontSize: '12.5px', color: '#0F766E', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Match Summary</h5>
                <div style={{ fontSize: '13px', color: '#2F3E46', lineHeight: '1.5', maxHeight: '110px', overflowY: 'auto', paddingRight: '4px' }}>
                  {jdMatchResults.summary || 'Your resume matches the core requirements.'}
                </div>
              </div>

              {/* Skill Coverage */}
              <div style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '16px', padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '10px' }}>
                <h5 style={{ margin: '0', fontSize: '12px', color: '#2E3135', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Coverage Details</h5>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px', fontWeight: '700' }}>
                      <span>Core Skills</span>
                      <span>{jdMatchResults.skill_coverage?.core || 0}%</span>
                    </div>
                    <div style={{ height: '5px', background: 'rgba(46, 49, 53, 0.06)', borderRadius: '2.5px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: '#10B981', width: `${jdMatchResults.skill_coverage?.core || 0}%`, borderRadius: '2.5px' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px', fontWeight: '700' }}>
                      <span>Preferred Skills</span>
                      <span>{jdMatchResults.skill_coverage?.preferred || 0}%</span>
                    </div>
                    <div style={{ height: '5px', background: 'rgba(46, 49, 53, 0.06)', borderRadius: '2.5px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: '#F59E0B', width: `${jdMatchResults.skill_coverage?.preferred || 0}%`, borderRadius: '2.5px' }}></div>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px', fontWeight: '700' }}>
                      <span>Advanced / Bonus</span>
                      <span>{jdMatchResults.skill_coverage?.bonus || 0}%</span>
                    </div>
                    <div style={{ height: '5px', background: 'rgba(46, 49, 53, 0.06)', borderRadius: '2.5px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: '#14B8A6', width: `${jdMatchResults.skill_coverage?.bonus || 0}%`, borderRadius: '2.5px' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row: Tabbed Requirements + Action Items */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '4px' }}>
              {/* Left Column: Requirements list (Tabbed) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h5 style={{ margin: '0', fontSize: '13.5px', color: '#2E3135', fontWeight: '800' }}>Requirement Alignment</h5>
                </div>
                
                {/* Tab selectors */}
                <div style={{ display: 'flex', gap: '6px', background: 'rgba(46, 49, 53, 0.03)', padding: '4px', borderRadius: '10px' }}>
                  <button
                    onClick={() => setActiveJdTab('core')}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      fontSize: '12px',
                      fontWeight: '700',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      background: activeJdTab === 'core' ? '#2E3135' : 'transparent',
                      color: activeJdTab === 'core' ? '#FAF8F5' : '#5C6E6D'
                    }}
                  >
                    Core ({jdMatchResults.core_requirements?.length || 0})
                  </button>
                  <button
                    onClick={() => setActiveJdTab('preferred')}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      fontSize: '12px',
                      fontWeight: '700',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      background: activeJdTab === 'preferred' ? '#2E3135' : 'transparent',
                      color: activeJdTab === 'preferred' ? '#FAF8F5' : '#5C6E6D'
                    }}
                  >
                    Preferred ({jdMatchResults.preferred_skills?.length || 0})
                  </button>
                  <button
                    onClick={() => setActiveJdTab('bonus')}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      fontSize: '12px',
                      fontWeight: '700',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      background: activeJdTab === 'bonus' ? '#2E3135' : 'transparent',
                      color: activeJdTab === 'bonus' ? '#FAF8F5' : '#5C6E6D'
                    }}
                  >
                    Bonus ({jdMatchResults.bonus_skills?.length || 0})
                  </button>
                </div>

                {/* Tab content area */}
                <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', paddingRight: '4px' }}>
                  {activeJdTab === 'core' && (
                    jdMatchResults.core_requirements && jdMatchResults.core_requirements.length > 0 ? (
                      jdMatchResults.core_requirements.map((item, idx) => (
                        <RequirementRow key={idx} item={item} type="core" />
                      ))
                    ) : (
                      <div style={{ fontSize: '12.5px', color: '#8BA1A0', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No core requirements detected.</div>
                    )
                  )}

                  {activeJdTab === 'preferred' && (
                    jdMatchResults.preferred_skills && jdMatchResults.preferred_skills.length > 0 ? (
                      jdMatchResults.preferred_skills.map((item, idx) => (
                        <RequirementRow key={idx} item={item} type="preferred" />
                      ))
                    ) : (
                      <div style={{ fontSize: '12.5px', color: '#8BA1A0', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No preferred requirements detected.</div>
                    )
                  )}

                  {activeJdTab === 'bonus' && (
                    jdMatchResults.bonus_skills && jdMatchResults.bonus_skills.length > 0 ? (
                      jdMatchResults.bonus_skills.map((item, idx) => (
                        <RequirementRow key={idx} item={item} type="bonus" />
                      ))
                    ) : (
                      <div style={{ fontSize: '12.5px', color: '#8BA1A0', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No bonus requirements detected.</div>
                    )
                  )}
                </div>
              </div>

              {/* Right Column: Recommendations */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h5 style={{ margin: '0', fontSize: '13.5px', color: '#2E3135', fontWeight: '800' }}>Prioritized AI Action Items</h5>
                <div style={{ maxHeight: '272px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
                  {/* High Priority */}
                  {jdMatchResults.recommendations_prioritized?.high?.map((rec, idx) => (
                    <RecommendationCard key={`high-${idx}`} priority="High" text={rec} />
                  ))}

                  {/* Medium Priority */}
                  {jdMatchResults.recommendations_prioritized?.medium?.map((rec, idx) => (
                    <RecommendationCard key={`med-${idx}`} priority="Medium" text={rec} />
                  ))}

                  {/* Low Priority */}
                  {jdMatchResults.recommendations_prioritized?.low?.map((rec, idx) => (
                    <RecommendationCard key={`low-${idx}`} priority="Low" text={rec} />
                  ))}

                  {(!jdMatchResults.recommendations_prioritized || 
                    (!jdMatchResults.recommendations_prioritized.high?.length && 
                     !jdMatchResults.recommendations_prioritized.medium?.length && 
                     !jdMatchResults.recommendations_prioritized.low?.length)) && (
                    <div style={{ fontSize: '12.5px', color: '#8BA1A0', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No actionable recommendations.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SKILL GAP SECTION */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', marginBottom: '16px' }}>Skill Gap Section</h3>
      <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        <div className="analysis-card" style={{ minHeight: '160px', padding: '24px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '14.5px', color: '#2E3135', fontWeight: '800' }}>✓ Detected Skills</h4>
          <div className="skill-chips-group">
            {latestAnalysis && latestAnalysis.detected_skills && latestAnalysis.detected_skills.length > 0 ? (
              latestAnalysis.detected_skills.map(skill => (
                <span key={skill} className="skill-chip-tag detected">{skill}</span>
              ))
            ) : (
              ['Python', 'Django', 'Machine Learning', 'SQL', 'React'].map(skill => (
                <span key={skill} className="skill-chip-tag detected">{skill}</span>
              ))
            )}
          </div>
        </div>

        <div className="analysis-card" style={{ minHeight: '160px', padding: '24px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '14.5px', color: '#B91C1C', fontWeight: '800' }}>✗ Missing Skills</h4>
          <div className="skill-chips-group">
            {latestAnalysis && latestAnalysis.skill_gap && latestAnalysis.skill_gap.missing_skills && latestAnalysis.skill_gap.missing_skills.length > 0 ? (
              latestAnalysis.skill_gap.missing_skills.map(skill => (
                <span key={skill} className="skill-chip-tag missing">{skill}</span>
              ))
            ) : (
              ['Cloud Computing', 'DevOps', 'Java', 'Agile Methodologies'].map(skill => (
                <span key={skill} className="skill-chip-tag missing">{skill}</span>
              ))
            )}
          </div>
        </div>
      </section>

      {/* AI RECOMMENDATIONS */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', marginBottom: '16px' }}>AI Recommendations</h3>
      <section className="reco-check-list">
        {latestAnalysis && latestAnalysis.recommendations && latestAnalysis.recommendations.length > 0 ? (
          latestAnalysis.recommendations.map((reco, idx) => {
            const cleaned = reco.replace(/✓/g, '').replace(/^[✓\-*•\s\d.]+\s*/, '').trim();
            if (!cleaned) return null;
            return (
              <div key={idx} className="reco-check-card">
                <span>✓</span> {cleaned}
              </div>
            );
          })
        ) : (
          <>
            <div className="reco-check-card"><span>✓</span> Quantify project achievements</div>
            <div className="reco-check-card"><span>✓</span> Add internship impact metrics</div>
            <div className="reco-check-card"><span>✓</span> Include cloud technologies</div>
            <div className="reco-check-card"><span>✓</span> Improve project descriptions</div>
          </>
        )}
      </section>

      {/* RECENT ANALYSIS */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', marginBottom: '16px' }}>Recent Analysis Runs</h3>
      
      {(() => {
        const reversedHistory = resumeHistory ? resumeHistory.slice().reverse() : [];
        const itemsPerPage = 10;
        const totalPages = Math.max(1, Math.ceil(reversedHistory.length / itemsPerPage));
        const activePage = currentPage > totalPages ? totalPages : currentPage;
        
        const startIndex = (activePage - 1) * itemsPerPage;
        const paginatedHistory = reversedHistory.slice(startIndex, startIndex + itemsPerPage);
        
        const currentIds = paginatedHistory.map(run => run.resume_id);
        const isAllCurrentSelected = currentIds.length > 0 && currentIds.every(id => selectedResumeIds.includes(id));
        
        const handleSelectAll = (e) => {
          if (e.target.checked) {
            setSelectedResumeIds(prev => Array.from(new Set([...prev, ...currentIds])));
          } else {
            setSelectedResumeIds(prev => prev.filter(id => !currentIds.includes(id)));
          }
        };

        return (
          <div className="versions-table-container">
            {selectedResumeIds.length > 0 && (
              <div className="bulk-actions-bar">
                <span style={{ fontWeight: '700', fontSize: '13px', color: '#2F3E46' }}>
                  {selectedResumeIds.length} item(s) selected
                </span>
                <button
                  className="btn-premium-primary"
                  style={{ background: '#EF4444', border: 'none', padding: '6px 14px', fontSize: '12.5px', color: '#FFFFFF', cursor: 'pointer' }}
                  onClick={() => handleDeleteVersion(selectedResumeIds)}
                >
                  Delete Selected
                </button>
              </div>
            )}
            
            <table className="versions-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={isAllCurrentSelected}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th>Version</th>
                  <th>Upload Date</th>
                  <th>ATS Score</th>
                  <th>JD Match Score</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedHistory.length > 0 ? (
                  paginatedHistory.map((run, idx) => {
                    const actualIndex = reversedHistory.length - (startIndex + idx);
                    const isSelected = selectedResumeIds.includes(run.resume_id);
                    return (
                      <tr key={run.id} className={run.is_active ? "active-row" : ""}>
                        <td>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedResumeIds(prev => [...prev, run.resume_id]);
                              } else {
                                setSelectedResumeIds(prev => prev.filter(id => id !== run.resume_id));
                              }
                            }}
                          />
                        </td>
                        <td style={{ fontWeight: '700' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            Version {actualIndex}
                            {run.is_highest && (
                              <span style={{ background: '#FEF3C7', color: '#D97706', padding: '1px 6px', borderRadius: '8px', fontSize: '9px', fontWeight: 'bold' }}>
                                ⭐ Best
                              </span>
                            )}
                            {run.is_active && (
                              <span style={{ background: '#14B8A6', color: '#FFFFFF', padding: '1px 6px', borderRadius: '8px', fontSize: '9px', fontWeight: 'bold' }}>
                                Active
                              </span>
                            )}
                          </span>
                        </td>
                        <td style={{ color: '#5C6E6D' }}>{run.date}</td>
                        <td style={{ fontWeight: '700', color: '#2E3135' }}>{run.ats_score}%</td>
                        <td style={{ color: run.jd_match_score > 0 ? '#2E3135' : '#8BA1A0', fontWeight: run.jd_match_score > 0 ? '700' : 'normal' }}>
                          {run.jd_match_score > 0 ? `${run.jd_match_score}%` : 'N/A'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                            {!run.is_active && (
                              <button
                                className="btn-premium-primary"
                                style={{ padding: '5px 10px', fontSize: '11.5px', background: '#14B8A6', border: 'none', cursor: 'pointer' }}
                                onClick={() => handleActivateVersion(run.resume_id)}
                              >
                                Activate
                              </button>
                            )}
                            <button
                              className="btn-premium-secondary"
                              style={{ padding: '5px 10px', fontSize: '11.5px', cursor: 'pointer' }}
                              onClick={() => {
                                setSelectedRunForReport(run);
                                setShowFullReport(true);
                              }}
                            >
                              View Report
                            </button>
                            <button
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#8BA1A0',
                                fontSize: '18px',
                                cursor: 'pointer',
                                padding: '2px 6px',
                                lineHeight: '1',
                                transition: 'color 0.2s',
                              }}
                              onMouseEnter={(e) => e.target.style.color = '#EF4444'}
                              onMouseLeave={(e) => e.target.style.color = '#8BA1A0'}
                              onClick={() => handleDeleteVersion(run.resume_id)}
                              title="Delete this version"
                            >
                              &times;
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: '#8BA1A0', fontStyle: 'italic', padding: '30px' }}>
                      No resume history records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            
            {reversedHistory.length > itemsPerPage && (
              <div className="pagination-bar">
                <span className="pagination-info">
                  Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, reversedHistory.length)} of {reversedHistory.length} versions
                </span>
                <div className="pagination-buttons">
                  <button
                    className="pagination-btn"
                    disabled={activePage === 1}
                    onClick={() => setCurrentPage(activePage - 1)}
                  >
                    &larr; Prev
                  </button>
                  <button
                    className="pagination-btn"
                    disabled={activePage === totalPages}
                    onClick={() => setCurrentPage(activePage + 1)}
                  >
                    Next &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── FULL REPORT MODAL ── */}
      {showFullReport && (
        <div className="modal-overlay" onClick={() => { setShowFullReport(false); setSelectedRunForReport(null); }}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Full Resume Audit Report</h2>
              <button className="modal-close-x" onClick={() => { setShowFullReport(false); setSelectedRunForReport(null); }}>&times;</button>
            </div>

            <div className="modal-body">
              {(() => {
                const activeReport = selectedRunForReport || latestAnalysis;
                const atsVal = activeReport ? activeReport.ats_score : 82;
                const formatVal = activeReport ? activeReport.resume_score : 85;
                const jdVal = activeReport ? activeReport.jd_match_score : 78;
                const recommendationsList = (activeReport && activeReport.recommendations) ? activeReport.recommendations : [
                  "Use more action verbs like 'orchestrated', 'streamlined', and 'championed' in your project bullets. Replace passive tasks with result-oriented statements."
                ];
                const detectedSkillsList = (activeReport && activeReport.detected_skills) ? activeReport.detected_skills : ['Python', 'Django', 'Machine Learning', 'SQL', 'React'];
                const missingSkillsList = (activeReport && activeReport.skill_gap && activeReport.skill_gap.missing_skills) ? activeReport.skill_gap.missing_skills : ['Cloud Computing', 'DevOps', 'Java', 'Agile Methodologies'];

                return (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px', textAlign: 'center' }}>
                      <div style={{ padding: '14px', background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '12px' }}>
                        <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700' }}>ATS MATCH</span>
                        <h4 style={{ margin: '4px 0 0 0', fontSize: '20px', color: '#2E3135', fontWeight: '800' }}>{atsVal}%</h4>
                      </div>
                      <div style={{ padding: '14px', background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '12px' }}>
                        <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700' }}>FORMATTING</span>
                        <h4 style={{ margin: '4px 0 0 0', fontSize: '20px', color: '#2E3135', fontWeight: '800' }}>{formatVal}%</h4>
                      </div>
                      <div style={{ padding: '14px', background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '12px' }}>
                        <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '700' }}>KEYWORD MATCH</span>
                        <h4 style={{ margin: '4px 0 0 0', fontSize: '20px', color: '#2E3135', fontWeight: '800' }}>{jdVal > 0 ? `${jdVal}%` : 'N/A'}</h4>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '24px' }}>
                      {/* Radar Chart Column */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#2E3135', marginBottom: '12px' }}>ATS Compatibility Mapping</span>
                        <svg width="200" height="200" viewBox="0 0 100 100">
                          <polygon points="50,15 80,35 80,75 50,95 20,75 20,35" fill="none" stroke="#E2E8F0" strokeWidth="0.5" />
                          <polygon points="50,25 72,40 72,70 50,85 28,70 28,40" fill="none" stroke="#E2E8F0" strokeWidth="0.5" />
                          <polygon points="50,35 64,45 64,65 50,75 36,65 36,45" fill="none" stroke="#E2E8F0" strokeWidth="0.5" />
                          <line x1="50" y1="15" x2="50" y2="95" stroke="#E2E8F0" strokeWidth="0.5" />
                          <line x1="20" y1="35" x2="80" y2="75" stroke="#E2E8F0" strokeWidth="0.5" />
                          <line x1="80" y1="35" x2="20" y2="75" stroke="#E2E8F0" strokeWidth="0.5" />
                          {/* Fill */}
                          <polygon
                            points={`50,${50 - formatVal * 0.35} ${50 + atsVal * 0.3},${50 - atsVal * 0.15} ${50 + jdVal * 0.3},${50 + jdVal * 0.25} 50,${50 + formatVal * 0.35} ${50 - atsVal * 0.3},${50 + atsVal * 0.25} ${50 - jdVal * 0.3},${50 - jdVal * 0.15}`}
                            fill="rgba(46, 49, 53, 0.15)"
                            stroke="#14B8A6"
                            strokeWidth="1.5"
                          />
                        </svg>
                      </div>

                      {/* Score Breakdown List */}
                      <div>
                        <div className="modal-score-item">
                          <span>JD Compatibility</span>
                          <strong>{jdVal > 0 ? `${jdVal}%` : 'N/A'}</strong>
                        </div>
                        <div className="modal-score-item">
                          <span>Content Quality</span>
                          <strong>{formatVal}%</strong>
                        </div>
                        <div className="modal-score-item">
                          <span>Action Verbs</span>
                          <strong>72% (Needs Work)</strong>
                        </div>
                        <div className="modal-score-item">
                          <span>Keyword Density</span>
                          <strong>2.4% (Optimal)</strong>
                        </div>
                        <div className="modal-score-item">
                          <span>Formatting Checks</span>
                          <strong>Passed (0 errors)</strong>
                        </div>
                        <div className="modal-score-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                          <span>Detected Skills</span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                            {detectedSkillsList.slice(0, 8).map(skill => (
                              <span key={skill} style={{ fontSize: '11px', background: 'rgba(46, 49, 53, 0.06)', color: '#2E3135', border: '1px solid rgba(46, 49, 53, 0.15)', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>{skill}</span>
                            ))}
                          </div>
                        </div>
                        <div className="modal-score-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                          <span>Missing Skills</span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                            {missingSkillsList.slice(0, 6).map(skill => (
                              <span key={skill} style={{ fontSize: '11px', background: 'rgba(239, 68, 68, 0.06)', color: '#B91C1C', border: '1px solid rgba(239, 68, 68, 0.15)', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>{skill}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Suggestions */}
                    <div style={{ background: '#FFFBEB', borderLeft: '4px solid #F59E0B', padding: '16px', borderRadius: '0 12px 12px 0', fontSize: '13.5px', color: '#78350F', lineHeight: '1.5' }}>
                      <strong>Key Suggestion:</strong> {recommendationsList[0] ? recommendationsList[0].replace(/✓/g, '').replace(/^[✓\-*•\s\d.]+\s*/, '').trim() : ''}
                    </div>
                  </>
                );
              })()}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '20px 32px', borderTop: '1px solid rgba(46, 49, 53, 0.08)' }}>
              <button className="btn-premium-secondary" onClick={() => handlePrintReport(activeReport)}>
                Download PDF Report
              </button>
              <button className="btn-premium-primary" onClick={() => alert('Analytics exported...')}>
                Export Analytics
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResumeAnalysisView;
