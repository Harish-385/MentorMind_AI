import React, { useState, useEffect } from 'react';
import ResumeBuilderView from './resume_builder';
import ResumeAnalysisView, { ResumeMenuView } from './resume_analysis';


const Resume = ({
  token,
  API_BASE,
  fetchWithAuth,
  selectedRoles,
  latestAnalysis,
  setLatestAnalysis,
  resumeHistory,
  setResumeHistory,
  initialSubView
}) => {
  // Local resume states
  const [resumeSubView, setResumeSubView] = useState(initialSubView || 'menu'); // 'menu', 'analysis', 'builder'
  const [selectedTemplate, setSelectedTemplate] = useState('teal');
  const [builderStep, setBuilderStep] = useState('templates'); // 'templates', 'editor'

  // Sync sub-view state when navigation prop changes
  useEffect(() => {
    if (initialSubView) {
      setResumeSubView(initialSubView);
      if (initialSubView === 'builder') {
        setBuilderStep('templates');
      }
    }
  }, [initialSubView]);
  const [resumeFile, setResumeFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [jobDescriptionInput, setJobDescriptionInput] = useState('');
  const [isMatchingJd, setIsMatchingJd] = useState(false);
  const [jdMatchResults, setJdMatchResults] = useState(null);

  const [resumeFormData, setResumeFormData] = useState({
    fullName: 'Harish S',
    email: 'harish9123456@gmail.com',
    phone: '+91 98765 43210',
    linkedin: 'linkedin.com/in/harish-s',
    summary: 'Proactive Software Engineer with experience in Python, Django, SQL, and React. Passionate about building robust AI-driven web applications.',
    education: [
      { school: 'VisionVoice Institute', degree: 'B.E. Computer Science', year: '2026', gpa: '8.8 CGPA' }
    ],
    experience: [
      { company: 'TechSolutions Inc', role: 'Frontend Developer Intern', year: '2025 - Present', bullets: 'Built responsive React components with Vite.\nOptimized dashboard load times by 20%.' }
    ],
    projects: [
      { title: 'VisionVoice AI Portal', tech: 'React, Django, PostgreSQL, Groq', bullets: 'Designed and deployed a smart interview prep portal.' }
    ],
    skills: 'React, JavaScript, Python, Django, SQL, PostgreSQL, HTML, CSS, Git'
  });

  const handleResumeUpload = async (file) => {
    if (!file) return;
    setResumeFile(file);
    setIsAnalyzing(true);
    setJdMatchResults(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // 1. Upload file
      const uploadRes = await fetchWithAuth(`${API_BASE}/api/resume/upload/`, {
        method: 'POST',
        body: formData,
      });

      let uploadData = {};
      try {
        uploadData = await uploadRes.json();
      } catch (e) {
        console.error("Failed to parse upload response JSON:", e);
      }

      if (!uploadRes.ok) {
        alert(uploadData.detail || 'Failed to upload resume file.');
        setIsAnalyzing(false);
        return;
      }

      // 2. Trigger analysis
      const targetRoleStr = (selectedRoles && selectedRoles.join) ? selectedRoles.join(', ') : 'General Student';
      const analyzeRes = await fetchWithAuth(`${API_BASE}/api/resume/analyze/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target_role: targetRoleStr
        }),
      });

      let analyzeData = {};
      try {
        analyzeData = await analyzeRes.json();
      } catch (e) {
        console.error("Failed to parse analysis response JSON:", e);
      }

      if (analyzeRes.ok) {
        setLatestAnalysis(analyzeData);
        // Refresh analysis history
        const historyRes = await fetchWithAuth(`${API_BASE}/api/resume/analytics/`);
        let historyData = {};
        try {
          historyData = await historyRes.json();
        } catch (e) {}
        if (historyRes.ok && historyData.history) {
          setResumeHistory(historyData.history);
        }
      } else {
        alert(analyzeData.detail || 'Failed to analyze resume.');
      }
    } catch (err) {
      console.error('Resume upload/analysis error:', err);
      alert('Network error during resume analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleJdMatch = async () => {
    if (!jobDescriptionInput.trim()) return;

    if (!latestAnalysis) {
      alert('Please upload and analyze your resume first before comparing with a job description.');
      return;
    }

    setIsMatchingJd(true);
    setJdMatchResults(null);

    try {
      const response = await fetchWithAuth(`${API_BASE}/api/resume/jd-match/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          job_description: jobDescriptionInput
        }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch (e) {
        console.error('Failed to parse JD match response JSON:', e);
      }

      if (response.ok) {
        setJdMatchResults(data);
        // Refresh latest analysis and history to update jd_match_score
        const analysisRes = await fetchWithAuth(`${API_BASE}/api/resume/analytics/`);
        let analysisData = {};
        try {
          analysisData = await analysisRes.json();
        } catch (e) {}
        if (analysisRes.ok) {
          if (analysisData.latest_analysis) setLatestAnalysis(analysisData.latest_analysis);
          if (analysisData.history) setResumeHistory(analysisData.history);
        }
      } else {
        alert(data.detail || 'Failed to match job description.');
      }
    } catch (err) {
      console.error('JD match error:', err);
      alert('Failed to connect to the server. Please ensure the backend is running and try again.');
    } finally {
      setIsMatchingJd(false);
    }
  };

  const handlePrintResume = async () => {
    // Choose theme colors based on selected template
    const themes = {
      teal:      { primary: '#0F766E', secondary: '#E6F4F1', accent: '#14B8A6' },
      indigo:    { primary: '#4F46E5', secondary: '#EEF2FF', accent: '#6366F1' },
      crimson:   { primary: '#BE123C', secondary: '#FFF1F2', accent: '#E11D48' },
      charcoal:  { primary: '#374151', secondary: '#F3F4F6', accent: '#6B7280' },
      slate:     { primary: '#475569', secondary: '#F1F5F9', accent: '#64748B' },
      mono:      { primary: '#0F0F0F', secondary: '#F9FAFB', accent: '#374151' },
      emerald:   { primary: '#059669', secondary: '#ECFDF5', accent: '#10B981' },
      stone:     { primary: '#57534E', secondary: '#F5F5F4', accent: '#78716C' },
      olive:     { primary: '#65A30D', secondary: '#F7FEE7', accent: '#84CC16' },
      mint:      { primary: '#10B981', secondary: '#F0FDF4', accent: '#34D399' },
      lavender:  { primary: '#7C3AED', secondary: '#F5F3FF', accent: '#A78BFA' },
      cyan:      { primary: '#0891B2', secondary: '#ECFEFF', accent: '#22D3EE' },
      silver:    { primary: '#4B5563', secondary: '#F3F4F6', accent: '#9CA3AF' },
      copper:    { primary: '#B45309', secondary: '#FFF7ED', accent: '#F59E0B' },
      amber:     { primary: '#D97706', secondary: '#FEF3C7', accent: '#F59E0B' },
      cobalt:    { primary: '#1D4ED8', secondary: '#EFF6FF', accent: '#3B82F6' },
      bronze:    { primary: '#78350F', secondary: '#FEF3C7', accent: '#B45309' },
      navy:      { primary: '#1E3A8A', secondary: '#EFF6FF', accent: '#3B82F6' },
      gold:      { primary: '#B45309', secondary: '#FEFDF0', accent: '#D97706' },
      teal_dark: { primary: '#0D9488', secondary: '#F0FDFA', accent: '#14B8A6' },
      platinum:  { primary: '#6B7280', secondary: '#F9FAFB', accent: '#9CA3AF' },
      sand:      { primary: '#A27B5C', secondary: '#FDFBF7', accent: '#C8B6A6' },
      sky:       { primary: '#0284C7', secondary: '#F0F9FF', accent: '#38BDF8' },
      violet:    { primary: '#7C3AED', secondary: '#FAF5FF', accent: '#A78BFA' },
      ruby:      { primary: '#E11D48', secondary: '#FFF1F2', accent: '#F43F5E' },
      plum:      { primary: '#9333EA', secondary: '#FDF4FF', accent: '#C084FC' },
      peach:     { primary: '#EA580C', secondary: '#FFF7ED', accent: '#FB923C' },
      rust:      { primary: '#C2410C', secondary: '#FFF8F6', accent: '#F97316' },
      forest:    { primary: '#15803D', secondary: '#F0FDF4', accent: '#22C55E' },
      rose:      { primary: '#E11D48', secondary: '#FFF1F2', accent: '#F43F5E' },
      sunset:    { primary: '#EA580C', secondary: '#FFF8F0', accent: '#FB923C' }
    };
    const { primary: primaryColor, secondary: secondaryColor, accent: accentColor } = themes[selectedTemplate] || themes.teal;

    const esc = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const educationHtml = (resumeFormData.education || []).map(edu => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(edu.school)}</strong>
          <span class="date">${esc(edu.year)}</span>
        </div>
        <div class="entry-sub">${esc(edu.degree)} ${edu.gpa ? '&mdash; ' + esc(edu.gpa) : ''}</div>
      </div>`).join('');

    const experienceHtml = (resumeFormData.experience || []).map(exp => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(exp.company)}</strong>
          <span class="date">${esc(exp.year)}</span>
        </div>
        <div class="entry-sub">${esc(exp.role)}</div>
        <div class="bullets">${esc(exp.bullets).split('\n').filter(Boolean).map(b => `<div class="bullet-line">• ${b.replace(/^[•\-\*]\s*/, '')}</div>`).join('')}</div>
      </div>`).join('');

    const projectsHtml = (resumeFormData.projects || []).map(proj => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(proj.title)}</strong>
          ${proj.tech ? `<span class="tech-badge">${esc(proj.tech)}</span>` : ''}
        </div>
        <div class="bullets">${esc(proj.bullets).split('\n').filter(Boolean).map(b => `<div class="bullet-line">• ${b.replace(/^[•\-\*]\s*/, '')}</div>`).join('')}</div>
      </div>`).join('');

    const certificationsHtml = (resumeFormData.certifications || []).map(c => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(c.title)}</strong>
          <span class="date">${esc(c.year)}</span>
        </div>
        <div class="entry-sub">${esc(c.authority)}</div>
      </div>`).join('');

    const achievementsHtml = (resumeFormData.achievements || []).map(a => `
      <div class="bullet-line">• ${esc(a.title)}</div>`).join('');

    const skillsFormatted = (resumeFormData.skills || '')
      .split(',').map(s => s.trim()).filter(Boolean)
      .map(s => `<span class="skill-chip">${esc(s)}</span>`).join('');

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(resumeFormData.fullName)} — Resume</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page { size: A4; margin: 18mm 20mm; }
    body {
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      color: #1F2937;
      font-size: 12.5px;
      line-height: 1.55;
      background: #fff;
    }
    .resume-wrap { max-width: 780px; margin: 0 auto; }
    /* Header */
    .resume-header {
      border-bottom: 2.5px solid ${primaryColor};
      padding-bottom: 14px;
      margin-bottom: 20px;
    }
    .name {
      font-size: 24px;
      font-weight: 800;
      color: ${primaryColor};
      letter-spacing: -0.4px;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    .contact-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
      font-size: 11.5px;
      color: #6B7280;
    }
    .contact-row span::before { content: "• "; color: ${accentColor}; }
    .contact-row span:first-child::before { content: ""; }
    /* Section */
    .section { margin-bottom: 17px; }
    .section-title {
      font-size: 11px;
      font-weight: 800;
      color: ${primaryColor};
      text-transform: uppercase;
      letter-spacing: 0.1em;
      border-bottom: 1px solid #E5E7EB;
      padding-bottom: 4px;
      margin-bottom: 10px;
    }
    /* Entry */
    .entry { margin-bottom: 11px; }
    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-weight: 700;
      color: #111827;
      font-size: 12.5px;
      margin-bottom: 2px;
    }
    .entry-sub { font-size: 11.5px; color: #6B7280; font-style: italic; margin-bottom: 3px; }
    .date { font-size: 11px; font-weight: 600; color: #9CA3AF; white-space: nowrap; margin-left: 8px; }
    .tech-badge { font-size: 10px; font-weight: 600; color: ${primaryColor}; background: ${secondaryColor}; padding: 1px 7px; border-radius: 4px; margin-left: 8px; }
    /* Bullets */
    .bullets { margin-top: 3px; }
    .bullet-line { font-size: 12px; color: #374151; padding-left: 6px; margin-bottom: 2px; }
    /* Skills */
    .skills-grid { display: flex; flex-wrap: wrap; gap: 5px; }
    .skill-chip { background: ${secondaryColor}; color: ${primaryColor}; padding: 3px 9px; border-radius: 5px; font-size: 11px; font-weight: 700; }
    /* Summary */
    .summary-text { font-size: 12.5px; color: #374151; line-height: 1.65; text-align: justify; }
    @media print {
      body { background: #fff; }
      .resume-wrap { margin: 0; }
      a { color: inherit; text-decoration: none; }
    }
  </style>
</head>
<body>
<div class="resume-wrap">
  <div class="resume-header">
    <div class="name">${esc(resumeFormData.fullName)}</div>
    <div class="contact-row">
      ${resumeFormData.email ? `<span>${esc(resumeFormData.email)}</span>` : ''}
      ${resumeFormData.phone ? `<span>${esc(resumeFormData.phone)}</span>` : ''}
      ${resumeFormData.linkedin ? `<span>${esc(resumeFormData.linkedin)}</span>` : ''}
    </div>
  </div>

  ${resumeFormData.summary ? `
  <div class="section">
    <div class="section-title">Professional Summary</div>
    <div class="summary-text">${esc(resumeFormData.summary)}</div>
  </div>` : ''}

  ${(resumeFormData.education || []).length ? `
  <div class="section">
    <div class="section-title">Education</div>
    ${educationHtml}
  </div>` : ''}

  ${(resumeFormData.experience || []).length ? `
  <div class="section">
    <div class="section-title">Work Experience</div>
    ${experienceHtml}
  </div>` : ''}

  ${(resumeFormData.projects || []).length ? `
  <div class="section">
    <div class="section-title">Projects</div>
    ${projectsHtml}
  </div>` : ''}

  ${resumeFormData.skills ? `
  <div class="section">
    <div class="section-title">Technical Skills</div>
    <div class="skills-grid">${skillsFormatted}</div>
  </div>` : ''}

  ${(resumeFormData.certifications || []).length ? `
  <div class="section">
    <div class="section-title">Certifications</div>
    ${certificationsHtml}
  </div>` : ''}

  ${(resumeFormData.achievements || []).length ? `
  <div class="section">
    <div class="section-title">Achievements</div>
    <div class="bullets">${achievementsHtml}</div>
  </div>` : ''}
</div>
</body>
</html>`;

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
        filename:     `${(resumeFormData.fullName || 'Resume').replace(/\s+/g, '_')}_Resume.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error('PDF download error:', err);
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => printWindow.print(), 500);
      }
    }
  };

  const handleDownloadDocx = () => {
    // Choose theme colors based on selected template
    const themes = {
      teal:      { primary: '#0F766E', secondary: '#E6F4F1', accent: '#14B8A6' },
      indigo:    { primary: '#4F46E5', secondary: '#EEF2FF', accent: '#6366F1' },
      crimson:   { primary: '#BE123C', secondary: '#FFF1F2', accent: '#E11D48' },
      charcoal:  { primary: '#374151', secondary: '#F3F4F6', accent: '#6B7280' },
      slate:     { primary: '#475569', secondary: '#F1F5F9', accent: '#64748B' },
      mono:      { primary: '#0F0F0F', secondary: '#F9FAFB', accent: '#374151' },
      emerald:   { primary: '#059669', secondary: '#ECFDF5', accent: '#10B981' },
      stone:     { primary: '#57534E', secondary: '#F5F5F4', accent: '#78716C' },
      olive:     { primary: '#65A30D', secondary: '#F7FEE7', accent: '#84CC16' },
      mint:      { primary: '#10B981', secondary: '#F0FDF4', accent: '#34D399' },
      lavender:  { primary: '#7C3AED', secondary: '#F5F3FF', accent: '#A78BFA' },
      cyan:      { primary: '#0891B2', secondary: '#ECFEFF', accent: '#22D3EE' },
      silver:    { primary: '#4B5563', secondary: '#F3F4F6', accent: '#9CA3AF' },
      copper:    { primary: '#B45309', secondary: '#FFF7ED', accent: '#F59E0B' },
      amber:     { primary: '#D97706', secondary: '#FEF3C7', accent: '#F59E0B' },
      cobalt:    { primary: '#1D4ED8', secondary: '#EFF6FF', accent: '#3B82F6' },
      bronze:    { primary: '#78350F', secondary: '#FEF3C7', accent: '#B45309' },
      navy:      { primary: '#1E3A8A', secondary: '#EFF6FF', accent: '#3B82F6' },
      gold:      { primary: '#B45309', secondary: '#FEFDF0', accent: '#D97706' },
      teal_dark: { primary: '#0D9488', secondary: '#F0FDFA', accent: '#14B8A6' },
      platinum:  { primary: '#6B7280', secondary: '#F9FAFB', accent: '#9CA3AF' },
      sand:      { primary: '#A27B5C', secondary: '#FDFBF7', accent: '#C8B6A6' },
      sky:       { primary: '#0284C7', secondary: '#F0F9FF', accent: '#38BDF8' },
      violet:    { primary: '#7C3AED', secondary: '#FAF5FF', accent: '#A78BFA' },
      ruby:      { primary: '#E11D48', secondary: '#FFF1F2', accent: '#F43F5E' },
      plum:      { primary: '#9333EA', secondary: '#FDF4FF', accent: '#C084FC' },
      peach:     { primary: '#EA580C', secondary: '#FFF7ED', accent: '#FB923C' },
      rust:      { primary: '#C2410C', secondary: '#FFF8F6', accent: '#F97316' },
      forest:    { primary: '#15803D', secondary: '#F0FDF4', accent: '#22C55E' },
      rose:      { primary: '#E11D48', secondary: '#FFF1F2', accent: '#F43F5E' },
      sunset:    { primary: '#EA580C', secondary: '#FFF8F0', accent: '#FB923C' }
    };
    const { primary: primaryColor, secondary: secondaryColor, accent: accentColor } = themes[selectedTemplate] || themes.teal;

    const esc = (str) => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const educationHtml = (resumeFormData.education || []).map(edu => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(edu.school)}</strong>
          <span class="date">${esc(edu.year)}</span>
        </div>
        <div class="entry-sub">${esc(edu.degree)} ${edu.gpa ? '&mdash; ' + esc(edu.gpa) : ''}</div>
      </div>`).join('');

    const experienceHtml = (resumeFormData.experience || []).map(exp => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(exp.company)}</strong>
          <span class="date">${esc(exp.year)}</span>
        </div>
        <div class="entry-sub">${esc(exp.role)}</div>
        <div class="bullets">${esc(exp.bullets).split('\n').filter(Boolean).map(b => `<div class="bullet-line">• ${b.replace(/^[•\-\*]\s*/, '')}</div>`).join('')}</div>
      </div>`).join('');

    const projectsHtml = (resumeFormData.projects || []).map(proj => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(proj.title)}</strong>
          ${proj.tech ? `<span class="tech-badge">${esc(proj.tech)}</span>` : ''}
        </div>
        <div class="bullets">${esc(proj.bullets).split('\n').filter(Boolean).map(b => `<div class="bullet-line">• ${b.replace(/^[•\-\*]\s*/, '')}</div>`).join('')}</div>
      </div>`).join('');

    const certificationsHtml = (resumeFormData.certifications || []).map(c => `
      <div class="entry">
        <div class="entry-header">
          <strong>${esc(c.title)}</strong>
          <span class="date">${esc(c.year)}</span>
        </div>
        <div class="entry-sub">${esc(c.authority)}</div>
      </div>`).join('');

    const achievementsHtml = (resumeFormData.achievements || []).map(a => `
      <div class="bullet-line">• ${esc(a.title)}</div>`).join('');

    const skillsFormatted = (resumeFormData.skills || '')
      .split(',').map(s => s.trim()).filter(Boolean)
      .map(s => `<span class="skill-chip">${esc(s)}</span>`).join('');

    const htmlContent = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="UTF-8">
  <title>${esc(resumeFormData.fullName)} — Resume</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    body {
      font-family: Arial, sans-serif;
      color: #1F2937;
      font-size: 11pt;
      line-height: 1.5;
    }
    .resume-wrap { width: 100%; max-width: 6.5in; margin: 0 auto; }
    .resume-header {
      border-bottom: 3px solid ${primaryColor};
      padding-bottom: 10px;
      margin-bottom: 15px;
    }
    .name {
      font-size: 20pt;
      font-weight: bold;
      color: ${primaryColor};
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .contact-row {
      font-size: 10pt;
      color: #6B7280;
      margin-bottom: 10px;
    }
    .contact-row span { margin-right: 15px; }
    .section { margin-bottom: 15px; }
    .section-title {
      font-size: 11pt;
      font-weight: bold;
      color: ${primaryColor};
      text-transform: uppercase;
      border-bottom: 1px solid #E5E7EB;
      padding-bottom: 3px;
      margin-bottom: 8px;
    }
    .entry { margin-bottom: 10px; }
    .entry-header {
      font-weight: bold;
      color: #111827;
      font-size: 11pt;
      margin-bottom: 2px;
    }
    .entry-sub { font-size: 10pt; color: #6B7280; font-style: italic; margin-bottom: 3px; }
    .date { font-weight: normal; color: #6B7280; float: right; }
    .bullet-line { font-size: 10pt; color: #374151; margin-bottom: 2px; }
    .skills-grid { margin-top: 5px; }
    .skill-chip { background: ${secondaryColor}; color: ${primaryColor}; padding: 2px 6px; border-radius: 4px; font-size: 9.5pt; font-weight: bold; margin-right: 5px; display: inline-block; }
    .summary-text { font-size: 10.5pt; color: #374151; text-align: justify; }
  </style>
</head>
<body>
<div class="resume-wrap">
  <div class="resume-header">
    <div class="name">${esc(resumeFormData.fullName)}</div>
    <div class="contact-row">
      ${resumeFormData.email ? `<span>${esc(resumeFormData.email)}</span>` : ''}
      ${resumeFormData.phone ? `<span>${esc(resumeFormData.phone)}</span>` : ''}
      ${resumeFormData.linkedin ? `<span>${esc(resumeFormData.linkedin)}</span>` : ''}
    </div>
  </div>

  ${resumeFormData.summary ? `
  <div class="section">
    <div class="section-title">Professional Summary</div>
    <div class="summary-text">${esc(resumeFormData.summary)}</div>
  </div>` : ''}

  ${(resumeFormData.education || []).length ? `
  <div class="section">
    <div class="section-title">Education</div>
    ${educationHtml}
  </div>` : ''}

  ${(resumeFormData.experience || []).length ? `
  <div class="section">
    <div class="section-title">Work Experience</div>
    ${experienceHtml}
  </div>` : ''}

  ${(resumeFormData.projects || []).length ? `
  <div class="section">
    <div class="section-title">Projects</div>
    ${projectsHtml}
  </div>` : ''}

  ${resumeFormData.skills ? `
  <div class="section">
    <div class="section-title">Technical Skills</div>
    <div class="skills-grid">${skillsFormatted}</div>
  </div>` : ''}

  ${(resumeFormData.certifications || []).length ? `
  <div class="section">
    <div class="section-title">Certifications</div>
    ${certificationsHtml}
  </div>` : ''}

  ${(resumeFormData.achievements || []).length ? `
  <div class="section">
    <div class="section-title">Achievements</div>
    <div class="bullets">${achievementsHtml}</div>
  </div>` : ''}
</div>
</body>
</html>`;

    const blob = new Blob(['\ufeff' + htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(resumeFormData.fullName || 'Resume').replace(/\s+/g, '_')}_Resume.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="dashboard-content-page">
      {/* SUB-VIEW 1: MENU SCREEN */}
      {resumeSubView === 'menu' && (
        <ResumeMenuView 
          setResumeSubView={setResumeSubView}
          setBuilderStep={setBuilderStep}
          latestAnalysis={latestAnalysis}
          resumeHistory={resumeHistory}
        />
      )}

      {/* SUB-VIEW 2: ANALYSIS DASHBOARD */}
      {resumeSubView === 'analysis' && (
        <ResumeAnalysisView 
          setResumeSubView={setResumeSubView}
          selectedRoles={selectedRoles}
          latestAnalysis={latestAnalysis}
          resumeHistory={resumeHistory}
          isAnalyzing={isAnalyzing}
          resumeFile={resumeFile}
          handleResumeUpload={handleResumeUpload}
          jobDescriptionInput={jobDescriptionInput}
          setJobDescriptionInput={setJobDescriptionInput}
          isMatchingJd={isMatchingJd}
          jdMatchResults={jdMatchResults}
          handleJdMatch={handleJdMatch}
        />
      )}

      {/* SUB-VIEW 3: RESUME BUILDER */}
      {resumeSubView === 'builder' && (
        <ResumeBuilderView 
          setResumeSubView={setResumeSubView}
          builderStep={builderStep}
          setBuilderStep={setBuilderStep}
          selectedTemplate={selectedTemplate}
          setSelectedTemplate={setSelectedTemplate}
          resumeFormData={resumeFormData}
          setResumeFormData={setResumeFormData}
          handlePrintResume={handlePrintResume}
          handleDownloadDocx={handleDownloadDocx}
        />
      )}
    </div>
  );
};

export default Resume;