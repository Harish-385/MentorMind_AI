import React from 'react';

const ResumeDashboard = ({ setActiveTab, latestAnalysis, resumeHistory, user }) => {
  const ats = latestAnalysis?.ats_score ?? null;
  const fmt = latestAnalysis?.resume_score ?? null;
  const jd = (latestAnalysis?.jd_match_score > 0) ? latestAnalysis.jd_match_score : null;

  const getColor = (score) => {
    if (score === null) return '#94A3B8';
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const getLabel = (score, type) => {
    if (score === null) return 'Not Analyzed';
    if (type === 'ats') return score >= 80 ? 'Excellent' : score >= 60 ? 'Average' : 'Needs Work';
    if (type === 'fmt') return score >= 80 ? 'Well Formatted' : score >= 60 ? 'Needs Polish' : 'Poor';
    return score >= 80 ? 'Great Match' : score >= 60 ? 'Good Match' : 'Low Match';
  };

  const overallScore = ats !== null
    ? (jd !== null
        ? Math.round(((ats || 0) + (fmt || 0) + (jd || 0)) / 3)
        : Math.round(((ats || 0) + (fmt || 0)) / 2))
    : null;

  const handleDownloadFullReport = async () => {
    const name = user?.profile?.full_name || user?.username || 'Student';
    const now = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

    const strengths = latestAnalysis?.strengths || [];
    const weaknesses = latestAnalysis?.weaknesses || [];
    const recommendations = latestAnalysis?.recommendations || [];
    const detected = latestAnalysis?.detected_skills || [];
    const missing = latestAnalysis?.skill_gap?.missing_skills || latestAnalysis?.skill_gaps?.map(g => g.skill_name) || [];

    const listItems = (arr) => arr.length
      ? arr.map(i => `<li style="margin:4px 0;color:#374151;">${typeof i === 'string' ? i : (i.recommendation || i.skill_name || JSON.stringify(i))}</li>`).join('')
      : '<li style="color:#9CA3AF;">No data available</li>';

    const historyRows = resumeHistory?.slice().reverse().slice(0, 5).map((h, i) => `
      <tr style="border-bottom:1px solid #E5E7EB;">
        <td style="padding:10px 12px;font-weight:600;">Upload #${resumeHistory.length - i}</td>
        <td style="padding:10px 12px;text-align:center;font-weight:700;color:${getColor(h.ats_score)};">${h.ats_score ?? '-'}%</td>
        <td style="padding:10px 12px;text-align:center;font-weight:700;color:${getColor(h.resume_score)};">${h.resume_score ?? '-'}%</td>
        <td style="padding:10px 12px;text-align:center;font-weight:700;color:${getColor(h.jd_match_score > 0 ? h.jd_match_score : null)};">${h.jd_match_score > 0 ? h.jd_match_score + '%' : 'N/A'}</td>
        <td style="padding:10px 12px;text-align:center;color:#6B7280;font-size:12px;">${h.created_at ? new Date(h.created_at).toLocaleDateString() : 'N/A'}</td>
      </tr>
    `).join('') || `<tr><td colspan="5" style="padding:16px;text-align:center;color:#9CA3AF;">No upload history yet</td></tr>`;

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Resume Intelligence Report - ${name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #1F2937; font-size: 13px; line-height: 1.6; }
    .page { max-width: 820px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #064f4b 0%, #0e7c7b 100%); color: #fff; padding: 36px 40px; border-radius: 12px; margin-bottom: 32px; }
    .header h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { color: rgba(255,255,255,0.8); margin-top: 4px; font-size: 13px; }
    .header .meta { margin-top: 16px; display: flex; gap: 24px; font-size: 12px; color: rgba(255,255,255,0.7); }
    .score-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 28px; }
    .score-box { background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 10px; padding: 18px 16px; text-align: center; }
    .score-box .label { font-size: 10px; font-weight: 700; color: #6B7280; text-transform: uppercase; letter-spacing: 0.08em; }
    .score-box .value { font-size: 30px; font-weight: 800; margin: 6px 0 2px; }
    .score-box .tag { font-size: 10px; font-weight: 700; }
    .section { margin-bottom: 24px; }
    .section h2 { font-size: 14px; font-weight: 800; color: #064f4b; border-bottom: 2px solid #E5E7EB; padding-bottom: 6px; margin-bottom: 14px; text-transform: uppercase; letter-spacing: 0.06em; }
    ul { padding-left: 20px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .chip { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; }
    .chip.present { background: #D1FAE5; color: #065F46; }
    .chip.missing { background: #FEE2E2; color: #991B1B; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #F3F4F6; padding: 10px 12px; text-align: left; font-size: 10px; font-weight: 700; color: #6B7280; text-transform: uppercase; letter-spacing: 0.06em; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 11px; }
    @media print { body { background: #fff; } .page { padding: 24px; } }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <h1>Resume Intelligence Report</h1>
    <p>AI-powered resume evaluation powered by VisionVoice</p>
    <div class="meta">
      <span>Student: <strong style="color:#fff;">${name}</strong></span>
      <span>Department: <strong style="color:#fff;">${user?.profile?.department || 'N/A'}</strong></span>
      <span>Generated: <strong style="color:#fff;">${now}</strong></span>
    </div>
  </div>

  <div class="score-grid">
    <div class="score-box">
      <div class="label">Overall Score</div>
      <div class="value" style="color:${getColor(overallScore)};">${overallScore !== null ? overallScore + '%' : 'N/A'}</div>
      <div class="tag" style="color:${getColor(overallScore)};">${overallScore !== null ? (overallScore >= 75 ? 'Strong Profile' : 'Needs Improvement') : 'No Data'}</div>
    </div>
    <div class="score-box">
      <div class="label">ATS Score</div>
      <div class="value" style="color:${getColor(ats)};">${ats !== null ? ats + '%' : 'N/A'}</div>
      <div class="tag" style="color:${getColor(ats)};">${getLabel(ats, 'ats')}</div>
    </div>
    <div class="score-box">
      <div class="label">Format Score</div>
      <div class="value" style="color:${getColor(fmt)};">${fmt !== null ? fmt + '%' : 'N/A'}</div>
      <div class="tag" style="color:${getColor(fmt)};">${getLabel(fmt, 'fmt')}</div>
    </div>
    <div class="score-box">
      <div class="label">JD Match</div>
      <div class="value" style="color:${getColor(jd)};">${jd !== null ? jd + '%' : 'N/A'}</div>
      <div class="tag" style="color:${getColor(jd)};">${getLabel(jd, 'jd')}</div>
    </div>
  </div>

  <div class="section">
    <h2>Strengths</h2>
    <ul>${listItems(strengths)}</ul>
  </div>

  <div class="section">
    <h2>Areas for Improvement</h2>
    <ul>${listItems(weaknesses)}</ul>
  </div>

  <div class="section">
    <h2>AI Recommendations</h2>
    <ul>${listItems(recommendations)}</ul>
  </div>

  <div class="section">
    <h2>Skills Analysis</h2>
    <p style="font-weight:700;color:#374151;margin-bottom:6px;">Detected Skills:</p>
    <div class="chips">${detected.length ? detected.map(s => `<span class="chip present">${s}</span>`).join('') : '<span style="color:#9CA3AF;font-size:12px;">No skills data</span>'}</div>
    <p style="font-weight:700;color:#374151;margin:14px 0 6px;">Missing / Recommended Skills:</p>
    <div class="chips">${missing.length ? missing.map(s => `<span class="chip missing">${s}</span>`).join('') : '<span style="color:#9CA3AF;font-size:12px;">No gaps identified</span>'}</div>
  </div>

  <div class="section">
    <h2>Recent Scoring History</h2>
    <table style="width:100%;">
      <thead>
        <tr>
          <th>Run</th>
          <th style="text-align:center;">ATS Score</th>
          <th style="text-align:center;">Format Score</th>
          <th style="text-align:center;">JD Match Score</th>
          <th style="text-align:center;">Date</th>
        </tr>
      </thead>
      <tbody>
        ${historyRows}
      </tbody>
    </table>
  </div>

  <div class="footer">VisionVoice AI &bull; Resume Intelligence Report &bull; ${now}</div>
</div>
</body></html>`;

    try {
      const loadHtml2Pdf = () => {
        return new Promise((resolve, reject) => {
          if (window.html2pdf) {
            resolve(window.html2pdf);
            return;
          }
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
          script.onload = () => resolve(window.html2pdf);
          script.onerror = reject;
          document.head.appendChild(script);
        });
      };

      const html2pdf = await loadHtml2Pdf();
      const element = document.createElement('div');
      element.innerHTML = htmlContent;

      const opt = {
        margin:       10,
        filename:     `${name.replace(/\s+/g, '_')}_Resume_Report.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error('PDF report download error:', err);
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(htmlContent);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 500);
      }
    }
  };

  const ScoreGauge = ({ score, label, color, sublabel }) => (
    <div style={{
      background: '#fff',
      border: `2px solid ${score !== null ? color + '33' : '#E5E7EB'}`,
      borderRadius: '20px',
      padding: '28px 20px',
      textAlign: 'center',
      flex: 1,
      minWidth: '140px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '4px',
        background: score !== null ? color : '#E5E7EB',
        borderRadius: '20px 20px 0 0',
      }} />
      <div style={{
        width: '80px', height: '80px', borderRadius: '50%', margin: '0 auto 16px',
        background: score !== null ? color + '15' : '#F3F4F6',
        border: `3px solid ${score !== null ? color : '#E5E7EB'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column',
      }}>
        <span style={{ fontSize: '22px', fontWeight: 900, color: score !== null ? color : '#94A3B8' }}>
          {score !== null ? `${score}` : '—'}
        </span>
        {score !== null && <span style={{ fontSize: '10px', color: '#9CA3AF', fontWeight: 600 }}>/ 100</span>}
      </div>
      <div style={{ fontSize: '12px', fontWeight: 800, color: '#374151', marginBottom: '4px' }}>{label}</div>
      <div style={{
        fontSize: '10px', fontWeight: 700, color: score !== null ? color : '#94A3B8',
        background: score !== null ? color + '15' : '#F3F4F6',
        padding: '2px 10px', borderRadius: '20px', display: 'inline-block',
      }}>
        {sublabel}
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
            Resume Intelligence
          </div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
            Your Resume Dashboard
          </h2>
          <p style={{ margin: '6px 0 0', opacity: 0.75, fontSize: '0.88rem' }}>
            AI-powered ATS analysis, formatting scores, and actionable recommendations
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={handleDownloadFullReport}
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
      </div>

      {/* Score Gauges */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <ScoreGauge
          score={overallScore}
          label="Overall Score"
          color={getColor(overallScore)}
          sublabel={overallScore !== null ? (overallScore >= 75 ? 'Strong Profile' : 'Needs Improvement') : 'Upload Resume'}
        />
        <ScoreGauge
          score={ats}
          label="ATS Score"
          color={getColor(ats)}
          sublabel={getLabel(ats, 'ats')}
        />
        <ScoreGauge
          score={fmt}
          label="Format Score"
          color={getColor(fmt)}
          sublabel={getLabel(fmt, 'fmt')}
        />
        <ScoreGauge
          score={jd}
          label="JD Match"
          color={getColor(jd)}
          sublabel={getLabel(jd, 'jd')}
        />
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '28px' }}>
        {[
          { icon: '🔍', label: 'ATS Analysis', desc: 'Upload & analyze your resume', tab: 'resume_analysis', color: '#0F766E', bg: 'linear-gradient(135deg, #EEF9F7, #F0FDF9)', border: 'rgba(15,118,110,0.15)' },
          { icon: '🏗️', label: 'Resume Builder', desc: 'Build an ATS-optimized resume', tab: 'resume_builder', color: '#7C3AED', bg: 'linear-gradient(135deg, #F5F3FF, #FAF5FF)', border: 'rgba(124,58,237,0.15)' },
          { icon: '🎯', label: 'JD Matching', desc: 'Match with job descriptions', tab: 'resume_analysis', color: '#DB2777', bg: 'linear-gradient(135deg, #FFF0F6, #FDF2F8)', border: 'rgba(219,39,119,0.15)' },
        ].map(item => (
          <button
            key={item.label}
            onClick={() => setActiveTab(item.tab)}
            style={{
              background: item.bg,
              border: `1px solid ${item.border}`,
              borderRadius: '16px',
              padding: '20px',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.22s cubic-bezier(0.4,0,0.2,1)',
              boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 12px 28px ${item.border.replace('0.15', '0.2')}`; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.03)'; }}
          >
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px', boxShadow: `0 2px 8px ${item.border}`, border: `1px solid ${item.border}` }}>
              <span style={{ fontSize: '1.1rem' }}>{item.icon}</span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: item.color, marginBottom: '4px' }}>{item.label}</div>
            <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500, lineHeight: 1.4 }}>{item.desc}</div>
            <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, color: item.color }}>
              Open <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </div>
          </button>
        ))}
      </div>

      {/* Analysis Content */}
      {latestAnalysis ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          {/* Strengths */}
          <div style={{ background: '#fff', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 800, color: '#065F46', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>✅</span> Strengths
            </h3>
            {(latestAnalysis.strengths || []).length ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(latestAnalysis.strengths || []).slice(0, 5).map((s, i) => (
                  <li key={i} style={{ fontSize: '0.82rem', color: '#374151', background: '#F0FDF4', padding: '8px 12px', borderRadius: '8px', fontWeight: 500 }}>
                    {typeof s === 'string' ? s : s.strength}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: '#9CA3AF', fontSize: '0.82rem', margin: 0 }}>Upload a resume to see strengths</p>
            )}
          </div>

          {/* Weaknesses */}
          <div style={{ background: '#fff', border: '1px solid rgba(239,68,68,0.15)', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 800, color: '#991B1B', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>⚠️</span> Areas to Improve
            </h3>
            {(latestAnalysis.weaknesses || []).length ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(latestAnalysis.weaknesses || []).slice(0, 5).map((w, i) => (
                  <li key={i} style={{ fontSize: '0.82rem', color: '#374151', background: '#FFF7F7', padding: '8px 12px', borderRadius: '8px', fontWeight: 500 }}>
                    {typeof w === 'string' ? w : w.weakness}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: '#9CA3AF', fontSize: '0.82rem', margin: 0 }}>No weaknesses data</p>
            )}
          </div>
        </div>
      ) : (
        <div style={{
          background: '#fff',
          border: '2px dashed rgba(15,118,110,0.2)',
          borderRadius: '16px',
          padding: '48px',
          textAlign: 'center',
          marginBottom: '24px',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📄</div>
          <h3 style={{ color: '#0F766E', fontWeight: 800, margin: '0 0 8px' }}>No Resume Analyzed Yet</h3>
          <p style={{ color: '#6B7280', fontSize: '0.88rem', margin: '0 0 20px' }}>
            Upload your resume to get ATS scores, formatting analysis, and personalized recommendations.
          </p>
          <button
            onClick={() => setActiveTab('resume_analysis')}
            style={{
              background: 'linear-gradient(135deg, #0F766E, #14B8A6)',
              color: '#fff',
              border: 'none',
              padding: '12px 28px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
            }}
          >
            Analyze My Resume →
          </button>
        </div>
      )}

      {/* Recommendations */}
      {latestAnalysis?.recommendations?.length > 0 && (
        <div style={{ background: '#fff', border: '1px solid rgba(15,118,110,0.1)', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 800, color: '#0F766E', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>💡</span> AI Recommendations
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {latestAnalysis.recommendations.slice(0, 5).map((rec, i) => (
              <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', background: '#F8FDF9', padding: '10px 14px', borderRadius: '10px', borderLeft: '3px solid #10B981' }}>
                <span style={{ fontWeight: 800, color: '#10B981', fontSize: '0.85rem', minWidth: '20px' }}>{i + 1}.</span>
                <span style={{ fontSize: '0.83rem', color: '#374151', lineHeight: 1.5 }}>
                  {typeof rec === 'string' ? rec : (rec.recommendation || rec.text || JSON.stringify(rec))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Skills Analysis */}
      {latestAnalysis && (
        <div style={{ background: '#fff', border: '1px solid rgba(15,118,110,0.1)', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 800, color: '#0F766E' }}>🧠 Skills Analysis</h3>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#065F46', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>Detected Skills</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(latestAnalysis.detected_skills || []).length
                ? latestAnalysis.detected_skills.map((s, i) => (
                  <span key={i} style={{ background: '#D1FAE5', color: '#065F46', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>{s}</span>
                ))
                : <span style={{ color: '#9CA3AF', fontSize: '0.82rem' }}>No detected skills</span>}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#991B1B', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>Missing Skills</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {(latestAnalysis.skill_gap?.missing_skills || latestAnalysis.skill_gaps || []).length
                ? (latestAnalysis.skill_gap?.missing_skills || latestAnalysis.skill_gaps).map((g, i) => (
                  <span key={i} style={{ background: '#FEE2E2', color: '#991B1B', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>
                    {g.skill_name || g}
                  </span>
                ))
                : <span style={{ color: '#9CA3AF', fontSize: '0.82rem' }}>No skill gaps identified</span>}
            </div>
          </div>
        </div>
      )}

      {/* Upload History */}
      {resumeHistory?.length > 0 && (
        <div style={{ background: '#fff', border: '1px solid rgba(15,118,110,0.1)', borderRadius: '16px', padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0F766E' }}>📊 Upload History</h3>
            <button onClick={() => setActiveTab('resume_analysis')} style={{ background: 'none', border: 'none', color: '#0F766E', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
              View Full Analytics →
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #E5E7EB' }}>
                  {['Version', 'ATS Score', 'Format', 'JD Match', 'Date'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, color: '#6B7280', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resumeHistory.slice().reverse().slice(0, 5).map((h, i) => (
                  <tr key={h.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: '#374151' }}>Upload #{resumeHistory.length - i}</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: getColor(h.ats_score) }}>{h.ats_score ?? '-'}%</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: getColor(h.resume_score) }}>{h.resume_score ?? '-'}%</td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: getColor(h.jd_match_score > 0 ? h.jd_match_score : null) }}>{h.jd_match_score > 0 ? `${h.jd_match_score}%` : 'N/A'}</td>
                    <td style={{ padding: '10px 12px', color: '#9CA3AF', fontSize: '11px' }}>{h.created_at ? new Date(h.created_at).toLocaleDateString() : 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResumeDashboard;
