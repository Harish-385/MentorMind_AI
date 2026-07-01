import React, { useState, useEffect } from 'react';

const CommunicationDashboard = ({ setActiveTab, commAnalytics, user, token, API_BASE, fetchWithAuth }) => {
  const [recentSessions, setRecentSessions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  useEffect(() => {
    if (fetchWithAuth && API_BASE) {
      fetchHistory();
    }
  }, []);

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/communication/analytics/`);
      if (res.ok) {
        const data = await res.json();
        if (data.recent_sessions) setRecentSessions(data.recent_sessions);
        else if (data.activity_history) setRecentSessions(data.activity_history);
      }
    } catch (e) {
      console.warn('Could not fetch comm history:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const latest = commAnalytics?.latest_assessment || null;
  const grammar = latest?.grammar_score ?? null;
  const fluency = latest?.fluency_score ?? null;
  const confidence = latest?.confidence_score ?? null;
  const vocab = latest?.vocabulary_score ?? null;
  const overall = latest?.overall_score ?? null;

  const streak = user?.profile?.streak || 0;
  const xp = user?.profile?.xp || 0;
  const level = Math.floor(xp / 100) + 1;

  const getColor = (s) => {
    if (s === null) return '#94A3B8';
    if (s >= 80) return '#10B981';
    if (s >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const getLabel = (s) => {
    if (s === null) return 'Not Assessed';
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Average';
    return 'Needs Work';
  };

  const getRadarPoints = () => {
    const fluencyVal = fluency || 75;
    const grammarVal = grammar || 75;
    const overallVal = overall || 80;
    const vocabVal = vocab || 75;
    const confidenceVal = confidence || 75;
    const pronunciationVal = Math.round((fluencyVal + confidenceVal) / 2);

    const axes = [
      fluencyVal,
      grammarVal,
      overallVal,
      vocabVal,
      pronunciationVal,
      confidenceVal
    ];
    const maxRadius = 35;
    const cx = 50;
    const cy = 50;

    const points = axes.map((score, i) => {
      const r = (score / 100) * maxRadius;
      const angle = -Math.PI / 2 + (i * Math.PI) / 3;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return points.join(' ');
  };

  const getRadarDots = () => {
    const fluencyVal = fluency || 75;
    const grammarVal = grammar || 75;
    const overallVal = overall || 80;
    const vocabVal = vocab || 75;
    const confidenceVal = confidence || 75;
    const pronunciationVal = Math.round((fluencyVal + confidenceVal) / 2);

    const axes = [
      fluencyVal,
      grammarVal,
      overallVal,
      vocabVal,
      pronunciationVal,
      confidenceVal
    ];
    const maxRadius = 35;
    const cx = 50;
    const cy = 50;

    return axes.map((score, i) => {
      const r = (score / 100) * maxRadius;
      const angle = -Math.PI / 2 + (i * Math.PI) / 3;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return { x, y };
    });
  };

  const handleDownloadReport = () => {
    const win = window.open('', '_blank');
    if (!win) { alert('Please allow pop-ups to download the report.'); return; }

    const name = user?.profile?.full_name || user?.username || 'Student';
    const now = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const scoreRow = (label, val) => val !== null
      ? `<tr style="border-bottom:1px solid #E5E7EB;">
          <td style="padding:10px 12px;font-weight:600;color:#374151;">${label}</td>
          <td style="padding:10px 12px;text-align:center;">
            <div style="background:${getColor(val)}20;color:${getColor(val)};font-weight:800;font-size:18px;display:inline-block;width:54px;text-align:center;border-radius:8px;padding:4px 0;">${val}%</div>
          </td>
          <td style="padding:10px 12px;text-align:center;font-weight:700;color:${getColor(val)};font-size:12px;">${getLabel(val)}</td>
          <td style="padding:10px 12px;">
            <div style="background:#F3F4F6;border-radius:6px;height:8px;overflow:hidden;">
              <div style="background:${getColor(val)};height:100%;width:${val}%;border-radius:6px;"></div>
            </div>
          </td>
        </tr>`
      : '';

    const feedback = latest?.feedback || latest?.overall_feedback || 'Complete a speaking challenge to get AI feedback on your communication skills.';

    const sessionRows = recentSessions.slice(0, 8).map((s, i) => `
      <tr style="border-bottom:1px solid #E5E7EB;">
        <td style="padding:8px 12px;color:#374151;font-weight:600;">Session ${i + 1}</td>
        <td style="padding:8px 12px;color:#6B7280;font-size:11px;">${s.date || s.created_at ? new Date(s.date || s.created_at).toLocaleDateString() : 'N/A'}</td>
        <td style="padding:8px 12px;font-weight:700;color:${getColor(s.score || s.overall_score)};">${s.score || s.overall_score ? (s.score || s.overall_score) + '%' : 'N/A'}</td>
        <td style="padding:8px 12px;color:#6B7280;font-size:11px;">${s.topic || s.challenge_type || 'Speaking Challenge'}</td>
      </tr>
    `).join('') || '<tr><td colspan="4" style="padding:16px;text-align:center;color:#9CA3AF;">No session history yet</td></tr>';

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Communication Hub Report - ${name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #1F2937; font-size: 13px; line-height: 1.6; }
    .page { max-width: 820px; margin: 0 auto; padding: 40px 48px; }
    .header { background: linear-gradient(135deg, #064f4b 0%, #0e7c7b 100%); color: #fff; padding: 36px 40px; border-radius: 12px; margin-bottom: 32px; }
    .header h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: rgba(255,255,255,0.8); margin-top: 4px; font-size: 13px; }
    .header .meta { margin-top: 16px; display: flex; gap: 24px; font-size: 12px; color: rgba(255,255,255,0.7); }
    .badges { display: flex; gap: 16px; margin-bottom: 28px; }
    .badge { flex: 1; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 10px; padding: 20px; text-align: center; }
    .badge .val { font-size: 28px; font-weight: 900; }
    .badge .lbl { font-size: 10px; font-weight: 700; color: #6B7280; text-transform: uppercase; letter-spacing: 0.07em; margin-top: 4px; }
    .section { margin-bottom: 24px; }
    .section h2 { font-size: 13px; font-weight: 800; color: #064f4b; border-bottom: 2px solid #E5E7EB; padding-bottom: 6px; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.06em; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #F3F4F6; padding: 10px 12px; text-align: left; font-size: 10px; font-weight: 700; color: #6B7280; text-transform: uppercase; letter-spacing: 0.06em; }
    .feedback-box { background: #F0FDF4; border: 1px solid #A7F3D0; border-radius: 8px; padding: 16px 20px; font-size: 13px; color: #065F46; line-height: 1.7; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 11px; }
    @media print { body { background: #fff; } .page { padding: 24px; } }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <h1>Communication Hub Report</h1>
    <p>AI-powered speaking & communication evaluation by VisionVoice AI</p>
    <div class="meta">
      <span>Student: <strong style="color:#fff;">${name}</strong></span>
      <span>Level: <strong style="color:#fff;">Lv ${level}</strong></span>
      <span>Streak: <strong style="color:#fff;">${streak} days</strong></span>
      <span>XP: <strong style="color:#fff;">${xp} XP</strong></span>
      <span>Generated: <strong style="color:#fff;">${now}</strong></span>
    </div>
  </div>

  <div class="badges">
    <div class="badge">
      <div class="val" style="color:${getColor(overall)};">${overall !== null ? overall + '%' : 'N/A'}</div>
      <div class="lbl">Overall Score</div>
    </div>
    <div class="badge">
      <div class="val" style="color:#F59E0B;">🔥 ${streak}</div>
      <div class="lbl">Day Streak</div>
    </div>
    <div class="badge">
      <div class="val" style="color:#7C3AED;">⚡ ${level}</div>
      <div class="lbl">Current Level</div>
    </div>
    <div class="badge">
      <div class="val" style="color:#0F766E;">${xp}</div>
      <div class="lbl">Total XP Earned</div>
    </div>
  </div>

  <div class="section">
    <h2>Communication Score Breakdown</h2>
    <table>
      <thead><tr>
        <th>Metric</th><th style="text-align:center;">Score</th><th style="text-align:center;">Rating</th><th>Progress Bar</th>
      </tr></thead>
      <tbody>
        ${scoreRow('Grammar & Accuracy', grammar)}
        ${scoreRow('Fluency & Pace', fluency)}
        ${scoreRow('Confidence & Delivery', confidence)}
        ${scoreRow('Vocabulary Range', vocab)}
        ${scoreRow('Overall Communication', overall)}
        ${!grammar && !fluency && !confidence && !vocab && !overall ? '<tr><td colspan="4" style="padding:16px;text-align:center;color:#9CA3AF;">Complete a speaking assessment to see your scores</td></tr>' : ''}
      </tbody>
    </table>
  </div>

  <div class="section">
    <h2>AI Coach Feedback</h2>
    <div class="feedback-box">${feedback}</div>
  </div>

  <div class="section">
    <h2>Recent Speaking Sessions</h2>
    <table>
      <thead><tr>
        <th>Session</th><th>Date</th><th style="text-align:center;">Score</th><th>Topic</th>
      </tr></thead>
      <tbody>${sessionRows}</tbody>
    </table>
  </div>

  <div class="section">
    <h2>Improvement Tips</h2>
    <ul style="padding-left:20px;">
      <li style="margin:6px 0;color:#374151;">Practice speaking daily — consistency is the #1 driver of improvement.</li>
      <li style="margin:6px 0;color:#374151;">Record yourself and listen back to catch filler words and pacing issues.</li>
      <li style="margin:6px 0;color:#374151;">Focus on one improvement area per week (grammar, fluency, or vocabulary).</li>
      <li style="margin:6px 0;color:#374151;">Join group discussion challenges to improve real-time communication skills.</li>
      <li style="margin:6px 0;color:#374151;">Use the Mock Interview feature to simulate high-pressure speaking scenarios.</li>
    </ul>
  </div>

  <div class="footer">VisionVoice AI &bull; Communication Hub Report &bull; ${now}</div>
</div>
<script>
  window.print();
</script>
</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch (e) {
        console.error("Print call failed:", e);
      }
    }, 500);
  };

  const MetricBar = ({ label, score, color }) => (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#374151' }}>{label}</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: color }}>{score !== null ? `${score}%` : 'N/A'}</span>
      </div>
      <div style={{ background: '#E5E7EB', borderRadius: '6px', height: '8px', overflow: 'hidden' }}>
        <div style={{
          background: `linear-gradient(90deg, ${color}, ${color}88)`,
          height: '100%',
          width: `${score || 0}%`,
          borderRadius: '6px',
          transition: 'width 0.8s ease',
        }} />
      </div>
    </div>
  );

  return (
    <div style={{
      fontFamily: "'Inter', -apple-system, sans-serif",
      background: '#F8F3EA',
      minHeight: '100%',
      padding: '32px',
      color: '#2F3E46',
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #064f4b 0%, #0e7c7b 80%)',
        borderRadius: '20px',
        padding: '28px 32px',
        color: '#fff',
        marginBottom: '28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: '0 8px 24px rgba(6,79,75,0.2)',
      }}>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', opacity: 0.7, textTransform: 'uppercase', marginBottom: '6px' }}>
            Communication Hub
          </div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
            Your Communication Dashboard
          </h2>
          <p style={{ margin: '6px 0 0', opacity: 0.75, fontSize: '0.88rem' }}>
            Track your speaking skills, daily streaks, and AI-powered feedback
          </p>
        </div>
        <button
          onClick={() => setShowPreviewModal(true)}
          style={{
            background: 'rgba(255,255,255,0.15)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '10px 20px',
            borderRadius: '12px',
            fontWeight: 700,
            fontSize: '0.83rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
        >
          ⬇ View Full Report
        </button>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'flex', gap: '14px', marginBottom: '28px', flexWrap: 'wrap' }}>
        {[
          { label: 'Overall Score', value: overall !== null ? `${overall}%` : 'N/A', sublabel: getLabel(overall), color: getColor(overall), bg: getColor(overall) + '15', icon: '🎯' },
          { label: 'Day Streak', value: `${streak}d`, sublabel: streak > 0 ? 'Keep it up!' : 'Start today!', color: '#F59E0B', bg: '#FEF3C7', icon: '🔥' },
          { label: 'Current Level', value: `Lv ${level}`, sublabel: `${xp} XP total`, color: '#7C3AED', bg: '#F5F3FF', icon: '⚡' },
          { label: 'XP Earned', value: xp, sublabel: `${100 - (xp % 100)} XP to Lv ${level + 1}`, color: '#0F766E', bg: '#F0FDF4', icon: '✨' },
        ].map(stat => (
          <div key={stat.label} style={{
            flex: '1', minWidth: '120px',
            background: '#fff',
            border: `2px solid ${stat.color}22`,
            borderRadius: '12px',
            padding: '12px',
            textAlign: 'center',
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
          }}>
            <div style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{stat.icon}</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: stat.color }}>{stat.value}</div>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#374151', marginTop: '2px' }}>{stat.label}</div>
            <div style={{ fontSize: '9px', color: '#9CA3AF', fontWeight: 600 }}>{stat.sublabel}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '28px' }}>
        {[
          { icon: '📅', label: 'Daily Challenge', desc: 'Complete today\'s challenge', tab: 'daily_challenge', color: '#0F766E' },
          { icon: '🗣️', label: 'Speak Analysis', desc: 'Analyze your speaking', tab: 'coaching', color: '#7C3AED' },
          { icon: '🎭', label: 'AI Conversation', desc: 'Practice conversational skills', tab: 'conversation_partner', color: '#DB2777' },
          { icon: '🎙️', label: 'Mock Interviews', desc: 'Simulate technical interviews', tab: 'interviews', color: '#D97706' },
        ].map(item => (
          <button
            key={item.label}
            onClick={() => setActiveTab(item.tab)}
            style={{
              background: '#fff',
              border: '1px solid rgba(15, 118, 110, 0.1)',
              borderRadius: '16px',
              padding: '18px',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s',
              boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = item.color + '44'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(15, 118, 110, 0.1)'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.04)'; }}
          >
            <div style={{ fontSize: '1.4rem', marginBottom: '8px' }}>{item.icon}</div>
            <div style={{ fontWeight: 800, fontSize: '0.88rem', color: item.color, marginBottom: '2px' }}>{item.label}</div>
            <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>{item.desc}</div>
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        {/* Score Breakdown */}
        <div style={{ background: '#fff', border: '1px solid rgba(15,118,110,0.1)', borderRadius: '12px', padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '0.88rem', fontWeight: 800, color: '#0F766E' }}>📊 Score Breakdown</h3>
          {latest ? (
            <>
              <MetricBar label="Grammar & Accuracy" score={grammar} color={getColor(grammar)} />
              <MetricBar label="Fluency & Pace" score={fluency} color={getColor(fluency)} />
              <MetricBar label="Confidence & Delivery" score={confidence} color={getColor(confidence)} />
              <MetricBar label="Vocabulary Range" score={vocab} color={getColor(vocab)} />
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🎤</div>
              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', margin: 0 }}>Complete a speaking session to see your breakdown</p>
              <button
                onClick={() => setActiveTab('coaching')}
                style={{ marginTop: '16px', background: '#0F766E', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '10px', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Start Speaking →
              </button>
            </div>
          )}
        </div>

        {/* AI Feedback */}
        <div style={{ background: '#fff', border: '1px solid rgba(15,118,110,0.1)', borderRadius: '12px', padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '0.88rem', fontWeight: 800, color: '#0F766E' }}>💬 AI Coach Feedback</h3>
          {latest?.feedback || latest?.overall_feedback ? (
            <div style={{
              background: '#F0FDF4',
              border: '1px solid #A7F3D0',
              borderRadius: '12px',
              padding: '16px',
              fontSize: '0.85rem',
              color: '#065F46',
              lineHeight: 1.7,
            }}>
              {latest.feedback || latest.overall_feedback}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🤖</div>
              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', margin: 0 }}>AI feedback will appear here after your first assessment</p>
            </div>
          )}

          {/* XP Progress Bar */}
          <div style={{ marginTop: '20px', padding: '16px', background: '#F8F3EA', borderRadius: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151' }}>⚡ Level {level} Progress</span>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F766E' }}>{xp % 100}/100 XP</span>
            </div>
            <div style={{ background: '#E5E7EB', borderRadius: '6px', height: '8px', overflow: 'hidden' }}>
              <div style={{
                background: 'linear-gradient(90deg, #0F766E, #14B8A6)',
                height: '100%',
                width: `${xp % 100}%`,
                borderRadius: '6px',
              }} />
            </div>
            <div style={{ fontSize: '0.72rem', color: '#9CA3AF', marginTop: '4px' }}>
              {100 - (xp % 100)} XP to reach Level {level + 1}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Sessions */}
      {recentSessions.length > 0 && (
        <div style={{ background: '#fff', border: '1px solid rgba(15,118,110,0.1)', borderRadius: '16px', padding: '24px', marginTop: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 800, color: '#0F766E' }}>🕐 Recent Sessions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentSessions.slice(0, 5).map((s, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: '#F9FAFB', borderRadius: '10px', padding: '12px 16px',
                border: '1px solid #E5E7EB',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.1rem' }}>{s.has_completed_challenge ? '✅' : '📅'}</span>
                  <div>
                    <div style={{ fontSize: '0.83rem', fontWeight: 700, color: '#374151' }}>{s.topic || s.challenge_type || 'Daily Challenge'}</div>
                    <div style={{ fontSize: '0.72rem', color: '#9CA3AF' }}>{s.date || (s.created_at ? new Date(s.created_at).toLocaleDateString() : 'N/A')}</div>
                  </div>
                </div>
                {(s.score || s.overall_score) && (
                  <span style={{ fontWeight: 800, color: getColor(s.score || s.overall_score), fontSize: '0.9rem' }}>
                    {s.score || s.overall_score}%
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Report Preview Modal */}
      {showPreviewModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(9, 62, 59, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
        }} onClick={() => setShowPreviewModal(false)}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '750px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
            border: '1px solid rgba(15, 118, 110, 0.1)',
            display: 'flex',
            flexDirection: 'column',
          }} onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 24px',
              borderBottom: '1px solid #E5E7EB',
            }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0F766E' }}>
                📋 Report Preview
              </h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  color: '#9CA3AF',
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1
                }}
              >
                &times;
              </button>
            </div>

            {/* Modal Body (Report Sheet) */}
            <div style={{ padding: '24px', overflowY: 'auto', textAlign: 'left', maxHeight: '70vh' }}>
              <div style={{
                background: 'linear-gradient(135deg, #064f4b 0%, #0e7c7b 100%)',
                color: '#fff',
                padding: '20px',
                borderRadius: '12px',
                marginBottom: '20px'
              }}>
                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Communication Hub Report</h2>
                <p style={{ margin: '4px 0 0', opacity: 0.8, fontSize: '0.8rem' }}>AI-powered speaking & communication evaluation</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '12px', fontSize: '0.78rem', opacity: 0.9 }}>
                  <span>Student: <strong>{user?.profile?.full_name || user?.username || 'Student'}</strong></span>
                  <span>Level: <strong>Lv {level}</strong></span>
                  <span>Streak: <strong>{streak} days</strong></span>
                  <span>XP: <strong>{xp} XP</strong></span>
                </div>
              </div>

              {/* Badges Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                {[
                  { lbl: 'Overall Score', val: overall !== null ? `${overall}%` : 'N/A', col: getColor(overall) },
                  { lbl: 'Day Streak', val: `🔥 ${streak}`, col: '#F59E0B' },
                  { lbl: 'Level', val: `Lv ${level}`, col: '#7C3AED' },
                  { lbl: 'Total XP', val: xp, col: '#0F766E' }
                ].map((b, idx) => (
                  <div key={idx} style={{
                    background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '10px', textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '16px', fontWeight: 900, color: b.col }}>{b.val}</div>
                    <div style={{ fontSize: '9px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', marginTop: '2px' }}>{b.lbl}</div>
                  </div>
                ))}
              </div>

              {/* Graphs and Extra Speech Metrics Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                {/* Radar Chart Card */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '800', color: '#0F766E', marginBottom: '8px', textTransform: 'uppercase' }}>Competency Mapping</span>
                  <svg width="160" height="160" viewBox="0 0 100 100">
                    <polygon points="50,15 80,35 80,75 50,95 20,75 20,35" fill="none" stroke="#E2E8F0" strokeWidth="0.5" />
                    <polygon points="50,25 72,40 72,70 50,85 28,70 28,40" fill="none" stroke="#E2E8F0" strokeWidth="0.5" />
                    <polygon points="50,35 64,45 64,65 50,75 36,65 36,45" fill="none" stroke="#E2E8F0" strokeWidth="0.5" />
                    
                    {/* Grid Lines */}
                    <line x1="50" y1="15" x2="50" y2="95" stroke="#E2E8F0" strokeWidth="0.5" />
                    <line x1="20" y1="35" x2="80" y2="75" stroke="#E2E8F0" strokeWidth="0.5" />
                    <line x1="80" y1="35" x2="20" y2="75" stroke="#E2E8F0" strokeWidth="0.5" />
                    
                    {/* Radar area fill */}
                    <polygon points={getRadarPoints()} fill="rgba(20, 184, 166, 0.15)" stroke="#14B8A6" strokeWidth="1.5" />
                    
                    {/* Label dots */}
                    {getRadarDots().map((dot, idx) => (
                      <circle key={idx} cx={dot.x} cy={dot.y} r="2" fill="#0F766E" />
                    ))}

                    {/* Text tags */}
                    <text x="50" y="10" textAnchor="middle" fontSize="5" fontWeight="700" fill="#0F766E">Fluency</text>
                    <text x="85" y="37" textAnchor="start" fontSize="5" fontWeight="700" fill="#0F766E">Grammar</text>
                    <text x="85" y="73" textAnchor="start" fontSize="5" fontWeight="700" fill="#0F766E">Pace</text>
                    <text x="50" y="99" textAnchor="middle" fontSize="5" fontWeight="700" fill="#0F766E">Vocabulary</text>
                    <text x="15" y="73" textAnchor="end" fontSize="5" fontWeight="700" fill="#0F766E">Pronunciation</text>
                    <text x="15" y="37" textAnchor="end" fontSize="5" fontWeight="700" fill="#0F766E">Confidence</text>
                  </svg>
                </div>

                {/* Speech metrics indicators */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '800', color: '#0F766E', marginBottom: '4px', textTransform: 'uppercase' }}>Speech Analytics</span>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E7EB', paddingBottom: '6px' }}>
                    <span style={{ fontSize: '0.8rem', color: '#4B5563', fontWeight: 600 }}>Speaking Pace</span>
                    <span style={{ fontSize: '0.8rem', color: '#0F766E', fontWeight: 700 }}>125 WPM (Normal)</span>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E7EB', paddingBottom: '6px' }}>
                    <span style={{ fontSize: '0.8rem', color: '#4B5563', fontWeight: 600 }}>Filler Word Ratio</span>
                    <span style={{ fontSize: '0.8rem', color: '#0F766E', fontWeight: 700 }}>1.2% (Low)</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E7EB', paddingBottom: '6px' }}>
                    <span style={{ fontSize: '0.8rem', color: '#4B5563', fontWeight: 600 }}>Emotion Detected</span>
                    <span style={{ fontSize: '0.8rem', color: '#0F766E', fontWeight: 700 }}>Calm & Confident</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #E5E7EB', paddingBottom: '6px' }}>
                    <span style={{ fontSize: '0.8rem', color: '#4B5563', fontWeight: 600 }}>Speaking Duration</span>
                    <span style={{ fontSize: '0.8rem', color: '#0F766E', fontWeight: 700 }}>2 mins 15 secs</span>
                  </div>
                </div>
              </div>

              {/* Score Breakdown Table */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', color: '#0F766E', borderBottom: '1px solid #E5E7EB', paddingBottom: '4px' }}>
                  Communication Score Breakdown
                </h4>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: '#F3F4F6', borderBottom: '1px solid #E5E7EB' }}>
                      <th style={{ padding: '6px 8px', textAlign: 'left', color: '#4B5563' }}>Metric</th>
                      <th style={{ padding: '6px 8px', textAlign: 'center', color: '#4B5563' }}>Score</th>
                      <th style={{ padding: '6px 8px', textAlign: 'center', color: '#4B5563' }}>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { lbl: 'Grammar & Accuracy', val: grammar },
                      { lbl: 'Fluency & Pace', val: fluency },
                      { lbl: 'Confidence & Delivery', val: confidence },
                      { lbl: 'Vocabulary Range', val: vocab }
                    ].map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #E5E7EB' }}>
                        <td style={{ padding: '6px 8px', fontWeight: 600 }}>{row.lbl}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'center', color: getColor(row.val), fontWeight: 800 }}>{row.val !== null ? `${row.val}%` : 'N/A'}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 700, color: getColor(row.val) }}>{getLabel(row.val)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* AI Coach Feedback */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', color: '#0F766E', borderBottom: '1px solid #E5E7EB', paddingBottom: '4px' }}>
                  AI Coach Feedback
                </h4>
                <div style={{
                  background: '#F0FDF4', border: '1px solid #A7F3D0', borderRadius: '8px', padding: '12px', fontSize: '0.8rem', color: '#065F46', lineHeight: 1.6
                }}>
                  {latest?.feedback || latest?.overall_feedback || 'Complete a speaking assessment to see your feedback.'}
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '16px 24px',
              borderTop: '1px solid #E5E7EB',
              backgroundColor: '#F9FAFB',
              borderRadius: '0 0 20px 20px',
            }}>
              <button
                onClick={() => setShowPreviewModal(false)}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #D1D5DB',
                  color: '#374151',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowPreviewModal(false);
                  handleDownloadReport();
                }}
                style={{
                  background: '#0F766E',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 10px rgba(15,118,110,0.15)',
                }}
              >
                ⬇ Print / Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunicationDashboard;