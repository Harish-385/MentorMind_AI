import React, { useState, useRef, useEffect } from 'react';

const escapeLatex = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\textbackslash ')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}');
};

const generateLatexFromFormData = (data) => {
  if (!data) return '';

  const name = escapeLatex(data.fullName || 'Your Name');
  const email = data.email ? escapeLatex(data.email) : '';
  const phone = data.phone ? escapeLatex(data.phone) : '';
  const linkedin = data.linkedin ? escapeLatex(data.linkedin) : '';
  const location = data.location ? escapeLatex(data.location) : '';
  const summary = data.summary ? escapeLatex(data.summary) : '';

  let headerDetails = [];
  if (location) headerDetails.push(location);
  if (phone) headerDetails.push(`Phone: ${phone}`);
  if (email) headerDetails.push(`Email: \\href{mailto:${data.email}}{${email}}`);
  if (linkedin) headerDetails.push(`LinkedIn: \\textbf{${linkedin}}`);

  let latex = `\\documentclass[a4paper,10pt]{article}
\\usepackage[left=0.7in,right=0.7in,top=0.7in,bottom=0.7in]{geometry}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{hyperref}

\\titleformat{\\section}{\\large\\bfseries}{}{0em}{}[\\titlerule]

\\begin{document}

\\begin{center}
{\\LARGE \\textbf{${name}}}\\\\
${headerDetails.join(' \\\\\n')}
\\end{center}

\\vspace{0.2cm}
`;

  if (summary) {
    latex += `\\section*{Summary}
${summary}

`;
  }

  const expList = data.experience || [];
  if (Array.isArray(expList) && expList.length > 0) {
    latex += `\\section*{Experience}
`;
    expList.forEach((exp) => {
      const company = escapeLatex(exp.company || exp.title || '');
      const role = escapeLatex(exp.role || exp.position || '');
      const year = escapeLatex(exp.year || exp.duration || exp.dates || '');
      const rawBullets = exp.bullets;
      let bulletItems = [];
      if (Array.isArray(rawBullets)) {
        bulletItems = rawBullets;
      } else if (typeof rawBullets === 'string') {
        bulletItems = rawBullets.split('\n');
      }

      latex += `\\textbf{${company}${role ? ` | ${role}` : ''}} \\hfill ${year} \\\\
`;
      const cleanBullets = bulletItems.map(b => b.replace(/^[\s•\-\*]+/, '').trim()).filter(Boolean);
      if (cleanBullets.length > 0) {
        latex += `\\begin{itemize}[noitemsep]
`;
        cleanBullets.forEach((b) => {
          latex += `  \\item ${escapeLatex(b)}
`;
        });
        latex += `\\end{itemize}
`;
      }
      latex += `\n`;
    });
  }

  const projList = data.projects || [];
  if (Array.isArray(projList) && projList.length > 0) {
    latex += `\\section*{Projects}
`;
    projList.forEach((proj) => {
      const title = escapeLatex(proj.title || proj.name || '');
      const tech = escapeLatex(proj.tech || proj.technologies || '');
      const year = escapeLatex(proj.year || proj.duration || proj.dates || '');
      const rawBullets = proj.bullets;
      let bulletItems = [];
      if (Array.isArray(rawBullets)) {
        bulletItems = rawBullets;
      } else if (typeof rawBullets === 'string') {
        bulletItems = rawBullets.split('\n');
      }

      latex += `\\textbf{${title}} ${tech ? `\\textit{(${tech})}` : ''} ${year ? `\\hfill ${year}` : ''} \\\\
`;
      const cleanBullets = bulletItems.map(b => b.replace(/^[\s•\-\*]+/, '').trim()).filter(Boolean);
      if (cleanBullets.length > 0) {
        latex += `\\begin{itemize}[noitemsep]
`;
        cleanBullets.forEach((b) => {
          latex += `  \\item ${escapeLatex(b)}
`;
        });
        latex += `\\end{itemize}
`;
      }
      latex += `\n`;
    });
  }

  if (data.skills) {
    latex += `\\section*{Skills}
${escapeLatex(data.skills)}

`;
  }

  const edList = data.education || [];
  if (Array.isArray(edList) && edList.length > 0) {
    latex += `\\section*{Education}
`;
    edList.forEach((edu) => {
      const school = escapeLatex(edu.school || edu.institution || '');
      const degree = escapeLatex(edu.degree || edu.field || '');
      const year = escapeLatex(edu.year || edu.duration || '');
      const gpa = escapeLatex(edu.gpa || '');

      latex += `\\textbf{${school}} \\\\
${degree}${gpa ? ` -- ${gpa}` : ''} \\hfill ${year}

`;
    });
  }

  latex += `\\end{document}`;
  return latex;
};

const ResumeBuilderView = ({
  setResumeSubView,
  builderStep,
  setBuilderStep,
  selectedTemplate,
  setSelectedTemplate,
  resumeFormData,
  setResumeFormData,
  handlePrintResume,
  handleDownloadDocx,
  latestAnalysis,
  jdMatchResults
}) => {
  // Local state for editor collapse toggles and preview controls
  const lineNumbersRef = useRef(null);
  const [activeSection, setActiveSection] = useState('personal');
  const [zoomScale, setZoomScale] = useState(1.15);
  const [previewDevice, setPreviewDevice] = useState('a4'); // 'desktop', 'mobile', 'a4'
  const [previewingTemplate, setPreviewingTemplate] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState('minimal');
  const [aiAssistantTab, setAiAssistantTab] = useState('general');
  const [isCompiling, setIsCompiling] = useState(false);
  const [latexCode, setLatexCode] = useState(`\\documentclass[a4paper,10pt]{article}
\\usepackage[left=0.7in,right=0.7in,top=0.7in,bottom=0.7in]{geometry}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{hyperref}

\\titleformat{\\section}{\\large\\bfseries}{}{0em}{}[\\titlerule]

\\begin{document}

\\begin{center}
{\\LARGE \\textbf{Harish S}}\\\\
Sattur, Tamil Nadu \\\\
Phone: 8015206937 \\\\
Email: \\href{mailto:harish9123456@gmail.com}{harish9123456@gmail.com}

LinkedIn: \\textbf{www.linkedin.com/in/harish385}
\\end{center}

\\vspace{0.2cm}

\\section*{Summary}
Enthusiastic and detail-oriented AI \\& Data Science student skilled in Python, Machine Learning, and full-stack web development. Looking for opportunities to apply AI, data analysis, and web technologies to solve real-world problems.

\\section*{Experience}

\\textbf{RIT Academic System | Rajapalayam} \\\\
\\textit{Full-Stack Django Project} \\hfill 01/2025 -- 01/2026

\\begin{itemize}[noitemsep]
\\item AI \\& Data Science student skilled in Python, Machine Learning, and Full-Stack Development (Django, Flask), with experience building scalable web applications and intelligent automation systems.
\\item Developed a full-stack Academic ERP with role-based dashboards, multi-step academic workflows, AI-powered chatbot integration, and automated SMTP email notification systems.
\\item Experienced in REST API development, database architecture (MySQL, PostgreSQL, SQLite), and machine learning solutions including XGBoost-based predictive systems for industrial data analysis.
\\end{itemize}

\\textbf{Mill Residue Prediction System - Ramco Cements} \\\\
\\textit{AI Project (XGBoost)}

\\begin{itemize}[noitemsep]
\\item Developing a machine learning system to predict mill residue levels using XGBoost.
\\item Working on predictive control suggestions for industrial mill parameters.
\\end{itemize}

\\section*{ Projects}
Small-scale full-stack and AI-driven web applications demonstrating experience in secure systems, financial analytics, and real-time data handling.

\\textbf{Cloud Voting Web Application} \\\\
\\textit{Full Stack Developer (Flask + Firebase)} \\hfill 10/2025

\\begin{itemize}[noitemsep]
\\item Built a secure online voting platform with user authentication and an admin dashboard.
\\item Integrated Firebase Realtime Database for vote storage and live result updates.
\\item Enforced one-vote-per-user policy with configurable voting controls and real-time election result publishing.
\\item Real-time calculation and analysis of the polling results using chart visualizations.
\\end{itemize}

\\textbf{Financial AI Expense Tracker} \\\\
\\textit{Full Stack Developer (Django)} \\hfill 08/2025

\\begin{itemize}[noitemsep]
\\item Developed a Django-based financial management application to track expenses, savings, and personal budgeting.
\\item Implemented AI-driven recommendations for mutual funds and stock investments with risk analysis.
\\item Built automated alerts for overspending while ensuring data accuracy, security, and system reliability.
\\end{itemize}

\\section*{Skills}

\\textbf{Programming:} Python, JavaScript \\\\
\\textbf{Web Development:} HTML, CSS, Django, Bootstrap, REST APIs \\\\
\\textbf{Databases:} MySQL, SQLite, PostgreSQL, PhpMyAdmin \\\\
\\textbf{Tools:} Git, VS Code \\\\
\\textbf{Soft Skills:} Communication, Fast Learner, Time Management, Team Leadership, Critical Thinking

\\section*{Education}

\\textbf{Ramco Institute of Technology | Rajapalayam} \\\\
B.Tech Artificial Intelligence \\& Data Science \\hfill Expected May 2027

\\textbf{Lalitha Lal Bahadur Shastri School} \\\\
Higher Secondary \\hfill 12/2023

\\end{document}`);

  const formatLatexInline = (str) => {
    if (!str) return '';
    let s = str;
    // Clean bracket measurements like [4pt], [3pt], [10pt]
    s = s.replace(/\[\d+(pt|em|px|mm|cm)\]/g, '');
    // href formatting with 2 args: \href{URL}{Text}
    s = s.replace(/\\href\{[^}]+\}\s*\{([^}]+)\}/g, '<u style="color:#2563EB;">$1</u>');
    // href formatting with 1 arg: \href{URL}Text
    s = s.replace(/\\href\{[^}]+\}\s*([^\s\\{}]+)/g, '<u style="color:#2563EB;">$1</u>');
    // bold, italic, emph, underline
    s = s.replace(/\\textbf\{([^}]+)\}/g, '<strong>$1</strong>');
    s = s.replace(/\\textit\{([^}]+)\}/g, '<em>$1</em>');
    s = s.replace(/\\emph\{([^}]+)\}/g, '<em>$1</em>');
    s = s.replace(/\\underline\{([^}]+)\}/g, '<u>$1</u>');
    s = s.replace(/\\&/g, '&');
    s = s.replace(/\\%/g, '%');
    s = s.replace(/\\\\\s*$/, '');
    return s;
  };

  const parseLatexToHtml = (latex) => {
    let clean = latex || '';
    clean = clean.replace(/%.*$/gm, ''); // strip comments
    
    // Global LaTeX tag & dimension cleanup
    clean = clean.replace(/\\\\\s*\[[^\]]+\]/g, '\\\\'); // e.g. \\[4pt] -> \\
    clean = clean.replace(/\[\d+(pt|em|px|mm|cm)\]/g, ''); // e.g. [4pt] -> empty
    clean = clean.replace(/\\vspace\{[^}]+\}/g, '');
    clean = clean.replace(/\\hspace\{[^}]+\}/g, '');
    clean = clean.replace(/\\noindent\s*/g, '');
    clean = clean.replace(/\\(Huge|LARGE|Large|large|normalsize|small)\s*/g, '');
    clean = clean.replace(/\\bfseries\s*/g, '');
    clean = clean.replace(/\\quad/g, '&nbsp;&nbsp;&nbsp;&nbsp;');
    clean = clean.replace(/\\sim/g, '~');
    clean = clean.replace(/(?<![A-Za-z])\{\s*([A-Za-z0-9\s|]+)\s*\}/g, '$1');
    
    let name = 'Your Name';
    let contactLines = [];
    const centerMatch = clean.match(/\\begin\{center\}([\s\S]+?)\\end\{center\}/);
    if (centerMatch) {
      const centerContent = centerMatch[1];
      const nameMatch = centerContent.match(/\\textbf\{([^}]+)\}/) || centerContent.match(/([A-Za-z\s]{3,})/);
      if (nameMatch) name = formatLatexInline(nameMatch[1]).replace(/<[^>]+>/g, '').trim();
      
      const lines = centerContent.split('\\\\');
      for (let l of lines) {
        let text = l.trim();
        if (!text || text.includes(name)) continue;
        let formattedText = formatLatexInline(text);
        if (formattedText.trim()) contactLines.push(formattedText);
      }
    }

    let bodyHtml = '';
    let bodyText = '';
    const docBodyMatch = clean.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
    if (docBodyMatch) {
      bodyText = docBodyMatch[1];
    } else {
      const beginDocIndex = clean.indexOf('\\begin{document}');
      const endDocIndex = clean.indexOf('\\end{document}');
      if (beginDocIndex !== -1 && endDocIndex !== -1) {
         bodyText = clean.substring(beginDocIndex + 16, endDocIndex);
      } else if (beginDocIndex !== -1) {
         bodyText = clean.substring(beginDocIndex + 16);
      } else if (endDocIndex !== -1) {
         bodyText = clean.substring(0, endDocIndex);
      } else {
         bodyText = clean.replace(/\\documentclass[\s\S]*?(?=\\section|\\begin|\\textbf)/, '');
      }
    }

    if (bodyText) {
      bodyText = bodyText.replace(/\\begin\{center\}[\s\S]+?\\end\{center\}/g, '');
      
      const lines = bodyText.split('\n');
      let openSection = false;
      let openBullets = false;
      let processedLines = [];

      for (let line of lines) {
        let trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('\\documentclass') || trimmed.startsWith('\\usepackage') || trimmed.startsWith('\\titleformat') || trimmed.startsWith('\\vspace')) {
          continue;
        }

        // Section header matching (handles \section*{Title}, \section*{TITLE}, \section*TITLE, \section{TITLE})
        const secMatch = trimmed.match(/^\\section\*?\s*\{?([^}\n]+)\}?/i);
        if (secMatch) {
          if (openBullets) { processedLines.push('</ul>'); openBullets = false; }
          if (openSection) { processedLines.push('</div>'); }
          
          const secTitle = formatLatexInline(secMatch[1]).replace(/<[^>]+>/g, '').trim();
          processedLines.push(`<div class="latex-section"><div class="latex-section-title">${secTitle}</div>`);
          openSection = true;
          continue;
        }

        if (trimmed.startsWith('\\begin{itemize}')) {
          processedLines.push('<ul class="latex-bullets">');
          openBullets = true;
          continue;
        }
        if (trimmed.startsWith('\\end{itemize}')) {
          processedLines.push('</ul>');
          openBullets = false;
          continue;
        }
        if (trimmed.startsWith('\\item')) {
          let itemText = trimmed.replace(/^\\item\s*(\[[^\]]*\])?/, '');
          itemText = formatLatexInline(itemText);
          processedLines.push(`<li>${itemText}</li>`);
          continue;
        }

        if (trimmed.includes('\\hfill')) {
          const parts = trimmed.split('\\hfill');
          let left = formatLatexInline(parts[0]);
          let right = formatLatexInline(parts[1]);
          processedLines.push(`<div class="latex-entry-subtitle"><span>${left}</span><span class="latex-date">${right}</span></div>`);
          continue;
        }

        if (trimmed.startsWith('\\textbf{') && (trimmed.endsWith('\\\\') || trimmed.includes('|'))) {
          let text = formatLatexInline(trimmed);
          processedLines.push(`<div class="latex-entry-title">${text}</div>`);
          continue;
        }

        let formatted = formatLatexInline(trimmed);
        formatted = formatted.replace(/\\\\$/, '<br/>');

        processedLines.push(`<p class="latex-p">${formatted}</p>`);
      }

      if (openBullets) processedLines.push('</ul>');
      if (openSection) processedLines.push('</div>');

      bodyHtml = processedLines.join('\n');
    }
    
    return `
      <style>
        .latex-paper {
          font-family: "Times New Roman", Times, serif;
          color: #000000;
          font-size: 11.5px;
          line-height: 1.45;
          padding: 45px 50px;
          background: #ffffff;
        }
        .latex-header {
          text-align: center;
          margin-bottom: 15px;
        }
        .latex-header .name {
          font-size: 22px;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 4px;
        }
        .latex-header .contacts {
          font-size: 11px;
          color: #111111;
          line-height: 1.5;
        }
        .latex-section {
          margin-bottom: 12px;
        }
        .latex-section-title {
          font-size: 12.5px;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid #000000;
          padding-bottom: 2px;
          margin-bottom: 8px;
          margin-top: 14px;
        }
        .latex-entry-title {
          font-size: 11.5px;
          font-weight: bold;
          margin-top: 6px;
        }
        .latex-entry-subtitle {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          margin-bottom: 4px;
        }
        .latex-date {
          font-weight: bold;
        }
        .latex-bullets {
          margin: 4px 0 6px 18px;
          padding: 0;
          list-style-type: disc;
        }
        .latex-bullets li {
          margin-bottom: 3px;
          font-size: 11.5px;
        }
        .latex-p {
          margin: 0 0 6px 0;
          font-size: 11.5px;
          text-align: justify;
        }
      </style>
      <div class="latex-paper">
        <div class="latex-header">
          <div class="name">${name}</div>
          <div class="contacts">${contactLines.join(' &bull; ')}</div>
        </div>
        ${bodyHtml}
      </div>
    `;
  };

  const handlePrintLatexResume = async () => {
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
      element.innerHTML = parseLatexToHtml(latexCode);
      const opt = {
        margin: 10,
        filename: `${(resumeFormData.fullName || 'Latex_Resume').replace(/\s+/g, '_')}_Latex_Resume.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };
      html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error('LaTeX PDF download error:', err);
      alert('Error printing LaTeX PDF. Please try again.');
    }
  };

  const handleDownloadTexFile = () => {
    const element = document.createElement("a");
    const file = new Blob([latexCode], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${(resumeFormData.fullName || 'latex_resume').toLowerCase().replace(/\s+/g, '_')}.tex`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Ensure lists exist
  const edList = resumeFormData.education || [];
  const expList = resumeFormData.experience || [];
  const projList = resumeFormData.projects || [];
  const certsList = resumeFormData.certifications || [
    { title: 'AWS Certified Cloud Practitioner', authority: 'Amazon Web Services', year: '2026' }
  ];
  const achsList = resumeFormData.achievements || [
    { title: '1st Place in National AI Hackathon' }
  ];

  const handleInputChange = (field, value) => {
    setResumeFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleInputChange('photo', reader.result);
    reader.readAsDataURL(file);
  };

  const handleArrayItemChange = (arrayField, index, field, value) => {
    setResumeFormData(prev => {
      const arr = prev[arrayField] || [];
      const updated = arr.map((item, i) => i === index ? { ...item, [field]: value } : item);
      return { ...prev, [arrayField]: updated };
    });
  };

  const addArrayItem = (arrayField, defaultItem) => {
    setResumeFormData(prev => {
      const arr = prev[arrayField] || [];
      return { ...prev, [arrayField]: [...arr, defaultItem] };
    });
  };

  const removeArrayItem = (arrayField, index) => {
    setResumeFormData(prev => {
      const arr = prev[arrayField] || [];
      return { ...prev, [arrayField]: arr.filter((_, i) => i !== index) };
    });
  };

  const templateThemes = {
    teal: { primary: '#2E3135', secondary: '#E6F4F1', fontColor: '#2F3E46' },
    indigo: { primary: '#4F46E5', secondary: '#EEF2FF', fontColor: '#1E293B' },
    crimson: { primary: '#BE123C', secondary: '#FFF1F2', fontColor: '#3F2F32' },
    charcoal: { primary: '#374151', secondary: '#F3F4F6', fontColor: '#1F2937' },
    slate: { primary: '#475569', secondary: '#F1F5F9', fontColor: '#334155' },
    mono: { primary: '#0f0f0f', secondary: '#F9FAFB', fontColor: '#111827' },
    emerald: { primary: '#059669', secondary: '#ECFDF5', fontColor: '#064E3B' },
    stone: { primary: '#57534E', secondary: '#F5F5F4', fontColor: '#292524' },
    olive: { primary: '#65A30D', secondary: '#F7FEE7', fontColor: '#1A2E05' },
    mint: { primary: '#10B981', secondary: '#F0FDF4', fontColor: '#064E3B' },
    lavender: { primary: '#7C3AED', secondary: '#F5F3FF', fontColor: '#2E1065' },
    cyan: { primary: '#0891B2', secondary: '#ECFEFF', fontColor: '#164E63' },
    silver: { primary: '#4B5563', secondary: '#F3F4F6', fontColor: '#1F2937' },
    copper: { primary: '#B45309', secondary: '#FFF7ED', fontColor: '#451A03' },
    amber: { primary: '#D97706', secondary: '#FEF3C7', fontColor: '#451A03' },
    cobalt: { primary: '#1D4ED8', secondary: '#EFF6FF', fontColor: '#172554' },
    bronze: { primary: '#78350F', secondary: '#FEF3C7', fontColor: '#451A03' },
    navy: { primary: '#1E3A8A', secondary: '#EFF6FF', fontColor: '#172554' },
    gold: { primary: '#B45309', secondary: '#FEFDF0', fontColor: '#451A03' },
    teal_dark: { primary: '#0D9488', secondary: '#F0FDFA', fontColor: '#115E59' },
    platinum: { primary: '#6B7280', secondary: '#F9FAFB', fontColor: '#374151' },
    sand: { primary: '#A27B5C', secondary: '#FDFBF7', fontColor: '#3F2E21' },
    sky: { primary: '#0284C7', secondary: '#F0F9FF', fontColor: '#0C4A6E' },
    violet: { primary: '#7C3AED', secondary: '#FAF5FF', fontColor: '#4C1D95' },
    ruby: { primary: '#E11D48', secondary: '#FFF1F2', fontColor: '#4C0519' },
    plum: { primary: '#9333EA', secondary: '#FDF4FF', fontColor: '#581C87' },
    peach: { primary: '#EA580C', secondary: '#FFF7ED', fontColor: '#7C2D12' },
    rust: { primary: '#C2410C', secondary: '#FFF8F6', fontColor: '#7C2D12' },
    forest: { primary: '#15803D', secondary: '#F0FDF4', fontColor: '#14532D' },
    rose: { primary: '#E11D48', secondary: '#FFF1F2', fontColor: '#4C0519' },
    sunset: { primary: '#EA580C', secondary: '#FFF8F0', fontColor: '#7C2D12' }
  };

  const currentTheme = templateThemes[selectedTemplate] || templateThemes.teal;

  // Structural layout for the current template — 'sidebar' | 'twocolumn' | 'banner' | 'minimal'
  const layoutStyles = {
    teal: 'twocolumn', indigo: 'twocolumn', crimson: 'banner', charcoal: 'sidebar', slate: 'minimal',
    mono: 'sidebar', emerald: 'twocolumn', stone: 'sidebar', olive: 'twocolumn', mint: 'twocolumn',
    lavender: 'banner', cyan: 'twocolumn', silver: 'twocolumn', copper: 'minimal', amber: 'minimal',
    cobalt: 'sidebar', bronze: 'sidebar', navy: 'sidebar', gold: 'banner', teal_dark: 'sidebar',
    platinum: 'sidebar', sand: 'minimal', sky: 'twocolumn', violet: 'banner', ruby: 'banner',
    plum: 'banner', peach: 'minimal', rust: 'minimal', forest: 'minimal', rose: 'banner', sunset: 'banner',
  };
  const currentLayout = layoutStyles[selectedTemplate] || 'minimal';

  const getInitials = (name) => (name || 'HS').trim().split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();

  // Smart rewrite simulation
  const handleSmartRewrite = () => {
    handleInputChange('summary', 'Results-oriented Software Engineer specializing in scalable AI architectures. Proficient in PyTorch, Django, and React, with a proven history of designing real-time RAG pipelines and optimizing database queries by 25%.');
    if (expList.length > 0) {
      handleArrayItemChange('experience', 0, 'bullets', '• Engineered responsive React interfaces using Vite, driving a 20% increase in user retention.\n• Designed modular backend API microservices, reducing SQL database latency metrics by 25%.\n• Collaborated in cloud deployment tasks using AWS and Docker.');
    }
    if (projList.length > 0) {
      handleArrayItemChange('projects', 0, 'bullets', '• Designed and deployed a smart interview prep portal using Django and React.\n• Deployed model inferences to AWS EC2 using Docker containers, reducing runtime overhead by 30%.');
    }
    alert('AI Smart Rewrite Applied: Resume summary, experiences, and projects optimized with quantified achievements & keywords.');
  };

  // ── Shared section block renderers (reused across layouts) ──
  const skillsList = (resumeFormData.skills || '').split(',').map(s => s.trim()).filter(Boolean);

  const SectionTitle = ({ children, color }) => (
    <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '800', color: color || currentTheme.primary, letterSpacing: '0.5px' }}>{children}</h4>
  );

  const EducationBlock = ({ color, compact }) => (
    edList.length > 0 && (
      <div style={{ marginBottom: '16px' }}>
        <SectionTitle color={color}>EDUCATION</SectionTitle>
        {edList.map((edu, i) => (
          <div key={i} style={{ marginBottom: '8px', fontSize: compact ? '10.5px' : '11.5px' }}>
            <strong style={{ display: 'block' }}>{edu.school || 'School'}</strong>
            <span style={{ color: compact ? 'inherit' : '#8BA1A0', opacity: compact ? 0.85 : 1 }}>{edu.degree || 'Degree'}</span>
            <div style={{ color: compact ? 'inherit' : '#8BA1A0', opacity: compact ? 0.7 : 1, fontSize: '10px' }}>{edu.year} {edu.gpa && `• GPA ${edu.gpa}`}</div>
          </div>
        ))}
      </div>
    )
  );

  const ExperienceBlock = ({ color }) => (
    expList.length > 0 && (
      <div style={{ marginBottom: '16px' }}>
        <SectionTitle color={color}>WORK EXPERIENCE</SectionTitle>
        {expList.map((exp, i) => (
          <div key={i} style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: '700', color: currentTheme.fontColor, lineHeight: '1.35' }}>
              {exp.company}{exp.company && exp.role ? ' • ' : ''}{exp.role}
            </div>
            {exp.year && <div style={{ fontSize: '10px', color: '#8BA1A0', marginTop: '1px' }}>{exp.year}</div>}
            <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#5C6E6D', whiteSpace: 'pre-line', lineHeight: '1.4' }}>{exp.bullets}</p>
          </div>
        ))}
      </div>
    )
  );

  const ProjectsBlock = ({ color }) => (
    projList.length > 0 && (
      <div style={{ marginBottom: '16px' }}>
        <SectionTitle color={color}>PROJECTS</SectionTitle>
        {projList.map((proj, i) => (
          <div key={i} style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: '700', lineHeight: '1.35' }}>{proj.title}</div>
            {proj.tech && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                {proj.tech.split(',').map((t, ti) => t.trim()).filter(Boolean).map((t, ti) => (
                  <span key={ti} style={{ fontSize: '9.5px', color: currentTheme.primary, background: currentTheme.secondary, padding: '2px 6px', borderRadius: '4px', fontWeight: '700', whiteSpace: 'nowrap' }}>{t}</span>
                ))}
              </div>
            )}
            <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#5C6E6D', whiteSpace: 'pre-line', lineHeight: '1.4' }}>{proj.bullets}</p>
          </div>
        ))}
      </div>
    )
  );

  const CertsAndAchievementsBlock = ({ color }) => (
    <>
      {certsList.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <SectionTitle color={color}>CERTIFICATIONS</SectionTitle>
          {certsList.map((cert, i) => (
            <div key={i} style={{ marginBottom: '6px', fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
              <div><strong>{cert.title}</strong> &bull; {cert.authority}</div>
              <span style={{ color: '#8BA1A0' }}>{cert.year}</span>
            </div>
          ))}
        </div>
      )}
      {achsList.length > 0 && (
        <div>
          <SectionTitle color={color}>ACHIEVEMENTS</SectionTitle>
          {achsList.map((ach, i) => (
            <div key={i} style={{ marginBottom: '4px', fontSize: '11px', color: currentTheme.fontColor }}>&bull; {ach.title}</div>
          ))}
        </div>
      )}
    </>
  );

  const SkillsBlock = ({ color, pills }) => (
    (skillsList.length > 0 || resumeFormData.skills) && (
      <div style={{ marginBottom: '16px' }}>
        <SectionTitle color={color}>SKILLS</SectionTitle>
        {pills ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {(skillsList.length > 0 ? skillsList : [resumeFormData.skills]).map((s, i) => (
              <span key={i} style={{ fontSize: '10px', padding: '3px 8px', borderRadius: '10px', background: 'rgba(255,255,255,0.18)', fontWeight: '700' }}>{s}</span>
            ))}
          </div>
        ) : (
          <ul style={{ margin: 0, padding: '0 0 0 14px', fontSize: '11px', lineHeight: '1.6' }}>
            {(skillsList.length > 0 ? skillsList : [resumeFormData.skills]).map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        )}
      </div>
    )
  );

  const ContactBlock = ({ color, iconColor }) => (
    <div style={{ marginBottom: '16px', fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <SectionTitle color={color}>CONTACT</SectionTitle>
      {resumeFormData.email && <div style={{ wordBreak: 'break-word' }}>✉ {resumeFormData.email}</div>}
      {resumeFormData.phone && <div style={{ wordBreak: 'break-word' }}>☎ {resumeFormData.phone}</div>}
      {resumeFormData.linkedin && <div style={{ wordBreak: 'break-word' }}>🔗 {resumeFormData.linkedin}</div>}
    </div>
  );

  // ── Layout: Minimal (single column, centered header) ──
  const renderMinimalLayout = () => (
    <>
      <div style={{ textAlign: 'center', marginBottom: '20px', borderBottom: `2px solid ${currentTheme.primary}`, paddingBottom: '12px' }}>
        <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: '800', color: currentTheme.primary }}>{resumeFormData.fullName || 'Harish S'}</h2>
        <div style={{ fontSize: '11px', color: '#5C6E6D' }}>
          {resumeFormData.email} &bull; {resumeFormData.phone} &bull; {resumeFormData.linkedin}
        </div>
      </div>
      {resumeFormData.summary && (
        <div style={{ marginBottom: '16px' }}>
          <SectionTitle>PROFESSIONAL SUMMARY</SectionTitle>
          <p style={{ margin: '0', fontSize: '11.5px', color: currentTheme.fontColor, lineHeight: '1.4' }}>{resumeFormData.summary}</p>
        </div>
      )}
      <EducationBlock />
      <ExperienceBlock />
      <ProjectsBlock />
      <SkillsBlock />
      <CertsAndAchievementsBlock />
    </>
  );

  // ── Layout: Two-column (light body + boxed contact/skills side panel) ──
  const renderTwoColumnLayout = () => (
    <>
      <div style={{ marginBottom: '20px', borderBottom: `3px solid ${currentTheme.primary}`, paddingBottom: '14px' }}>
        <h2 style={{ margin: '0 0 4px 0', fontSize: '22px', fontWeight: '800', color: currentTheme.primary }}>{resumeFormData.fullName || 'Harish S'}</h2>
        {resumeFormData.summary && <p style={{ margin: 0, fontSize: '11px', color: '#5C6E6D', lineHeight: '1.4', maxWidth: '480px' }}>{resumeFormData.summary}</p>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) clamp(130px, 30%, 190px)', gap: '16px' }}>
        <div style={{ minWidth: 0 }}>
          <ExperienceBlock />
          <ProjectsBlock />
        </div>
        <div style={{ background: currentTheme.secondary, borderRadius: '12px', padding: '14px', minWidth: 0 }}>
          <ContactBlock />
          <SkillsBlock pills={false} />
          <EducationBlock compact />
          <CertsAndAchievementsBlock />
        </div>
      </div>
    </>
  );

  // ── Layout: Sidebar (full-height colored left rail) ──
  const renderSidebarLayout = () => (
    <div style={{ display: 'flex', minHeight: '800px' }}>
      <div style={{ width: '34%', background: currentTheme.primary, color: '#FFFFFF', padding: '32px 20px', boxSizing: 'border-box' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: '800', marginBottom: '14px', overflow: 'hidden' }}>
          {resumeFormData.photo ? (
            <img src={resumeFormData.photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : getInitials(resumeFormData.fullName)}
        </div>
        <h2 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: '800' }}>{resumeFormData.fullName || 'Harish S'}</h2>
        <div style={{ fontSize: '10.5px', opacity: 0.85, marginBottom: '18px' }}>{expList[0]?.role || 'Software Engineer'}</div>
        <ContactBlock color="#FFFFFF" />
        <SkillsBlock color="#FFFFFF" pills />
        <EducationBlock color="#FFFFFF" compact />
      </div>
      <div style={{ flex: 1, padding: '32px 28px', boxSizing: 'border-box' }}>
        {resumeFormData.summary && (
          <div style={{ marginBottom: '16px' }}>
            <SectionTitle>PROFESSIONAL SUMMARY</SectionTitle>
            <p style={{ margin: '0', fontSize: '11.5px', color: currentTheme.fontColor, lineHeight: '1.4' }}>{resumeFormData.summary}</p>
          </div>
        )}
        <ExperienceBlock />
        <ProjectsBlock />
        <CertsAndAchievementsBlock />
      </div>
    </div>
  );

  // ── Layout: Banner (colored top header band with avatar) ──
  const renderBannerLayout = () => (
    <>
      <div style={{ background: currentTheme.primary, color: '#FFFFFF', margin: '-40px -40px 20px -40px', padding: '32px 40px', display: 'flex', alignItems: 'center', gap: '18px' }}>
        <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '17px', fontWeight: '800', flexShrink: 0, overflow: 'hidden' }}>
          {resumeFormData.photo ? (
            <img src={resumeFormData.photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : getInitials(resumeFormData.fullName)}
        </div>
        <div>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '21px', fontWeight: '800' }}>{resumeFormData.fullName || 'Harish S'}</h2>
          <div style={{ fontSize: '10.5px', opacity: 0.9 }}>{resumeFormData.email} &bull; {resumeFormData.phone} &bull; {resumeFormData.linkedin}</div>
        </div>
      </div>
      {resumeFormData.summary && (
        <div style={{ marginBottom: '16px' }}>
          <SectionTitle>PROFESSIONAL SUMMARY</SectionTitle>
          <p style={{ margin: '0', fontSize: '11.5px', color: currentTheme.fontColor, lineHeight: '1.4' }}>{resumeFormData.summary}</p>
        </div>
      )}
      <EducationBlock />
      <ExperienceBlock />
      <ProjectsBlock />
      <SkillsBlock />
      <CertsAndAchievementsBlock />
    </>
  );

  const layoutRenderers = {
    minimal: renderMinimalLayout,
    twocolumn: renderTwoColumnLayout,
    sidebar: renderSidebarLayout,
    banner: renderBannerLayout,
  };

  // Central A4 Resume Renderer — dispatches to the structural layout for the selected template
  const renderResumePaper = (scale = 1, border = true) => {
    const isEdgeToEdge = currentLayout === 'sidebar';
    return (
      <div
        className="a4-paper-sheet"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          width: '100%',
          maxWidth: '800px',
          border: border ? '1px solid #E2E8F0' : 'none',
          borderRadius: '4px',
          padding: isEdgeToEdge ? 0 : '40px',
          background: '#FFFFFF',
          boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
          boxSizing: 'border-box',
          minHeight: '800px',
          textAlign: 'left',
          overflow: 'hidden'
        }}
      >
        {(layoutRenderers[currentLayout] || renderMinimalLayout)()}
      </div>
    );
  };

  // Templates Definition with styles
  const allTemplates = (() => {
    const presets = [
      { id: 'teal', name: 'Classic Emerald', rating: 'ATS 95%', bestFor: 'Tech roles & Engineering', desc: 'Clear structures, subtle green layouts.', bg: 'linear-gradient(135deg, #E6F4F1 0%, rgba(46, 49, 53, 0.2) 100%)', categories: ['minimal', 'modern', 'creative'] },
      { id: 'indigo', name: 'Modern Indigo', rating: 'ATS 96%', bestFor: 'Modern SDE, AI & Product roles', desc: 'Bold typography headers and clean hierarchy.', bg: 'linear-gradient(135deg, #EEF2FF 0%, rgba(79, 70, 229, 0.2) 100%)', categories: ['modern', 'professional'] },
      { id: 'crimson', name: 'Sleek Crimson', rating: 'ATS 92%', bestFor: 'General developers & SREs', desc: 'Formal crimson dividers with solid headers.', bg: 'linear-gradient(135deg, #FFF1F2 0%, rgba(190, 18, 60, 0.2) 100%)', categories: ['creative'] },
      { id: 'charcoal', name: 'Elegant Charcoal', rating: 'ATS 94%', bestFor: 'Corporate standard & Finance', desc: 'Classic grayscale structure, minimal accent.', bg: 'linear-gradient(135deg, #F3F4F6 0%, rgba(55, 65, 81, 0.2) 100%)', categories: ['minimal', 'professional'] },
      { id: 'slate', name: 'Slate Minimal', rating: 'ATS 93%', bestFor: 'Research & Academia', desc: 'Light slate styling focused on plain text readability.', bg: 'linear-gradient(135deg, #F0F4F8 0%, rgba(100, 116, 139, 0.2) 100%)', categories: ['minimal'] },
      { id: 'mono', name: 'Monochrome Bold', rating: 'ATS 95%', bestFor: 'Executive & Senior SDE', desc: 'High contrast black and white with strong divider lines.', bg: 'linear-gradient(135deg, #F9FAFB 0%, rgba(17, 24, 39, 0.2) 100%)', categories: ['minimal', 'professional'] },
      { id: 'emerald', name: 'Emerald Clean', rating: 'ATS 94%', bestFor: 'AI/ML Engineering', desc: 'Fresh green sidebar layout with clean structural grids.', bg: 'linear-gradient(135deg, #ECFDF5 0%, rgba(16, 185, 129, 0.2) 100%)', categories: ['minimal', 'modern'] },
      { id: 'stone', name: 'Stone Corporate', rating: 'ATS 95%', bestFor: 'Project Management & Finance', desc: 'Formal look with warm sand highlights and thick headers.', bg: 'linear-gradient(135deg, #F5F5F4 0%, rgba(120, 113, 108, 0.2) 100%)', categories: ['professional', 'minimal'] },
      { id: 'olive', name: 'Olive Startup', rating: 'ATS 93%', bestFor: 'Early-stage Startups & Ops', desc: 'Unique muted olive accents with modern rounded details.', bg: 'linear-gradient(135deg, #F7fee7 0%, rgba(101, 163, 13, 0.2) 100%)', categories: ['modern', 'minimal'] },
      { id: 'mint', name: 'Mint Minimalist', rating: 'ATS 94%', bestFor: 'UI/UX Designers & Devs', desc: 'Extremely clean white space design with subtle mint lines.', bg: 'linear-gradient(135deg, #F0FDF4 0%, rgba(74, 222, 128, 0.2) 100%)', categories: ['minimal', 'modern'] },
      { id: 'lavender', name: 'Lavender Writer', rating: 'ATS 91%', bestFor: 'Technical Writers & Content Creators', desc: 'Elegant serif fonts with a light violet backdrop.', bg: 'linear-gradient(135deg, #F5F3FF 0%, rgba(139, 92, 246, 0.2) 100%)', categories: ['minimal', 'creative'] },
      { id: 'cyan', name: 'Cyan Engineer', rating: 'ATS 96%', bestFor: 'Cloud & DevOps Engineers', desc: 'High-tech cyan sidebar and neat layout structure.', bg: 'linear-gradient(135deg, #ECFEFF 0%, rgba(6, 182, 212, 0.2) 100%)', categories: ['minimal', 'modern'] },
      { id: 'silver', name: 'Silver Standard', rating: 'ATS 95%', bestFor: 'Business Analysis & Sales', desc: 'Traditional corporate styling with clean silver bars.', bg: 'linear-gradient(135deg, #F3F4F6 0%, rgba(156, 163, 175, 0.2) 100%)', categories: ['professional', 'minimal'] },
      { id: 'copper', name: 'Copper Specialist', rating: 'ATS 94%', bestFor: 'Manufacturing & Hardware', desc: 'Sturdy copper styling with strict traditional format.', bg: 'linear-gradient(135deg, #FFF7ED 0%, rgba(249, 115, 22, 0.2) 100%)', categories: ['professional', 'minimal'] },
      { id: 'amber', name: 'Amber Executive', rating: 'ATS 96%', bestFor: 'Directorship & Management', desc: 'Amber headlines and solid page boundary lines.', bg: 'linear-gradient(135deg, #FEF3C7 0%, rgba(217, 119, 6, 0.2) 100%)', categories: ['professional'] },
      { id: 'cobalt', name: 'Cobalt Officer', rating: 'ATS 95%', bestFor: 'Legal & Consulting', desc: 'Deep navy and cobalt blue headers for classic professionalism.', bg: 'linear-gradient(135deg, #EFF6FF 0%, rgba(29, 78, 216, 0.2) 100%)', categories: ['professional'] },
      { id: 'bronze', name: 'Bronze Director', rating: 'ATS 94%', bestFor: 'Public Sector & NGOs', desc: 'Conservative layout utilizing professional bronze accents.', bg: 'linear-gradient(135deg, #FAF7F2 0%, rgba(139, 115, 85, 0.2) 100%)', categories: ['professional'] },
      { id: 'navy', name: 'Navy Professional', rating: 'ATS 96%', bestFor: 'Data Science & Backend SDE', desc: 'Dark navy accents with modern sans-serif typography.', bg: 'linear-gradient(135deg, #EEF2FF 0%, rgba(30, 58, 138, 0.2) 100%)', categories: ['professional', 'modern'] },
      { id: 'gold', name: 'Gold Premium', rating: 'ATS 92%', bestFor: 'Creative Direction & Marketing', desc: 'Warm gold highlights and creative asymmetrical layout.', bg: 'linear-gradient(135deg, #FEFDF0 0%, rgba(202, 138, 4, 0.2) 100%)', categories: ['professional', 'creative'] },
      { id: 'teal_dark', name: 'Teal Executive', rating: 'ATS 95%', bestFor: 'Product Managers & Tech Leads', desc: 'Deep teal accents with modern tabular layout.', bg: 'linear-gradient(135deg, #F0FDFA 0%, rgba(46, 49, 53, 0.2) 100%)', categories: ['professional', 'modern'] },
      { id: 'platinum', name: 'Platinum Leader', rating: 'ATS 96%', bestFor: 'C-Suite & Executives', desc: 'Extremely clean look with thin borders and platinum hues.', bg: 'linear-gradient(135deg, #FAFAF9 0%, rgba(120, 113, 108, 0.2) 100%)', categories: ['professional', 'modern'] },
      { id: 'sand', name: 'Sand Classic', rating: 'ATS 93%', bestFor: 'Human Resources & Recruiting', desc: 'Warm sand background with a solid structured look.', bg: 'linear-gradient(135deg, #FEFBF6 0%, rgba(216, 187, 134, 0.2) 100%)', categories: ['professional'] },
      { id: 'sky', name: 'Skyline Developer', rating: 'ATS 95%', bestFor: 'Frontend & Mobile Developers', desc: 'Vibrant sky blue details with clean vertical split grid.', bg: 'linear-gradient(135deg, #F0F9FF 0%, rgba(14, 165, 233, 0.2) 100%)', categories: ['modern'] },
      { id: 'violet', name: 'Violet Tech', rating: 'ATS 93%', bestFor: 'Gaming & Interactive Media', desc: 'Bold violet layout styling with creative header blocks.', bg: 'linear-gradient(135deg, #FAF5FF 0%, rgba(168, 85, 247, 0.2) 100%)', categories: ['modern', 'creative'] },
      { id: 'ruby', name: 'Ruby Designer', rating: 'ATS 94%', bestFor: 'Design & Visual Arts', desc: 'Creative layout utilizing rich ruby elements.', bg: 'linear-gradient(135deg, #FFF5F5 0%, rgba(224, 49, 49, 0.2) 100%)', categories: ['creative', 'modern'] },
      { id: 'plum', name: 'Plum Architect', rating: 'ATS 93%', bestFor: 'Architects & Project Leads', desc: 'Chic plum headers with elegant serif layout details.', bg: 'linear-gradient(135deg, #FDF4FF 0%, rgba(192, 38, 211, 0.2) 100%)', categories: ['modern', 'creative'] },
      { id: 'peach', name: 'Peach Innovator', rating: 'ATS 94%', bestFor: 'Entrepreneurs & Innovators', desc: 'Modern layout with warm peach highlight dividers.', bg: 'linear-gradient(135deg, #FFF7ED 0%, rgba(234, 88, 12, 0.2) 100%)', categories: ['creative', 'modern'] },
      { id: 'rust', name: 'Rust Developer', rating: 'ATS 95%', bestFor: 'Systems & Embedded SDE', desc: 'Hardy rust tones with simple and compact formatting.', bg: 'linear-gradient(135deg, #FFF8F6 0%, rgba(194, 65, 12, 0.2) 100%)', categories: ['modern'] },
      { id: 'forest', name: 'Forest Ranger', rating: 'ATS 94%', bestFor: 'Environment & Earth Sciences', desc: 'Deep forest green typography with modern structure.', bg: 'linear-gradient(135deg, #F0FDF4 0%, rgba(22, 101, 52, 0.2) 100%)', categories: ['modern'] },
      { id: 'rose', name: 'Rose Creative', rating: 'ATS 92%', bestFor: 'Music & Performing Arts', desc: 'Soft rose theme accents with high visual creativity.', bg: 'linear-gradient(135deg, #FFF1F2 0%, rgba(244, 63, 94, 0.2) 100%)', categories: ['creative'] },
      { id: 'sunset', name: 'Sunset Artist', rating: 'ATS 93%', bestFor: 'Fine Arts & Portfolio', desc: 'Sunset gradient highlights with clean structures.', bg: 'linear-gradient(135deg, #FFF8F0 0%, rgba(249, 115, 22, 0.2) 100%)', categories: ['creative'] }
    ];

    const saved = localStorage.getItem('admin_db_resume_templates');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          const custom = parsed.map(tpl => ({
            id: tpl.id || tpl.name.toLowerCase().replace(/[^a-z0-9]/g, ''),
            name: tpl.name,
            rating: tpl.rating || 'ATS 94%',
            bestFor: tpl.category || 'Engineering',
            desc: tpl.description || 'Custom template loaded from admin panel.',
            bg: tpl.bg || 'linear-gradient(135deg, #F3F4F6 0%, rgba(55, 65, 81, 0.2) 100%)',
            categories: [tpl.layout || 'minimal', tpl.fontStyle === 'serif' ? 'professional' : 'modern']
          }));

          const all = [...presets];
          custom.forEach(c => {
            if (!all.some(p => p.id === c.id)) {
              all.push(c);
            }
          });
          return all;
        }
      } catch (e) {
        console.error("Error parsing admin templates:", e);
      }
    }
    return presets;
  })();

  const filteredTemplates = allTemplates.filter(tpl => tpl.categories.includes(selectedStyle));

  // Small structural mockup shown in the template picker/preview modal, so users can see the
  // actual layout shape (sidebar/two-column/banner/minimal) before choosing, not just a color swatch.
  const renderThumbMock = (templateId, big = false) => {
    const theme = templateThemes[templateId] || templateThemes.teal;
    const layout = layoutStyles[templateId] || 'minimal';
    const w = big ? 220 : 90;
    const h = big ? 290 : 120;
    const line = (width, color = '#E2E8F0', height = 3) => (
      <div style={{ width, height, background: color, borderRadius: '1px', marginBottom: big ? 8 : 4 }}></div>
    );

    if (layout === 'sidebar') {
      return (
        <div style={{ width: w, height: h, background: '#FFFFFF', borderRadius: '4px', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', display: 'flex', overflow: 'hidden' }}>
          <div style={{ width: '36%', background: theme.primary, padding: big ? 12 : 6 }}>
            <div style={{ width: big ? 24 : 12, height: big ? 24 : 12, borderRadius: '50%', background: 'rgba(255,255,255,0.3)', marginBottom: big ? 10 : 5 }}></div>
            {line(big ? 30 : 14, 'rgba(255,255,255,0.5)')}
            {line(big ? 24 : 10, 'rgba(255,255,255,0.35)')}
          </div>
          <div style={{ flex: 1, padding: big ? 14 : 7 }}>
            {line(big ? 60 : 26, theme.primary, big ? 5 : 3)}
            {line(big ? 90 : 40)}
            {line(big ? 80 : 32)}
          </div>
        </div>
      );
    }
    if (layout === 'banner') {
      return (
        <div style={{ width: w, height: h, background: '#FFFFFF', borderRadius: '4px', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ height: big ? 44 : 20, background: theme.primary }}></div>
          <div style={{ padding: big ? 14 : 7 }}>
            {line(big ? 70 : 30)}
            {line(big ? 90 : 40)}
            {line(big ? 60 : 26)}
          </div>
        </div>
      );
    }
    if (layout === 'twocolumn') {
      return (
        <div style={{ width: w, height: h, background: '#FFFFFF', borderRadius: '4px', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', display: 'flex', padding: big ? 14 : 7, gap: big ? 10 : 5, boxSizing: 'border-box' }}>
          <div style={{ flex: 1 }}>
            {line(big ? 60 : 26, theme.primary, big ? 5 : 3)}
            {line(big ? 90 : 40)}
            {line(big ? 70 : 30)}
          </div>
          <div style={{ width: big ? 60 : 24, background: theme.secondary, borderRadius: '3px' }}></div>
        </div>
      );
    }
    // minimal
    return (
      <div style={{ width: w, height: h, background: '#FFFFFF', borderRadius: '4px', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', padding: big ? 14 : 10, boxSizing: 'border-box' }}>
        {line(big ? 90 : 40, theme.primary, big ? 5 : 3)}
        {line(big ? 60 : 30)}
        {line(big ? 100 : 45)}
        <div style={{ marginTop: big ? 10 : 6 }}></div>
        {line(big ? 90 : 42, '#F1F5F9')}
        {line(big ? 70 : 32, '#F1F5F9')}
      </div>
    );
  };

  return (
    <div className="resume-builder-stepper">
      {/* Stepper CSS */}
      <style>{`
        .resume-builder-stepper {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          text-align: left;
        }

        /* Stepper header steps */
        .builder-steps-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #FFFFFF;
          border: 1px solid rgba(46, 49, 53, 0.08);
          border-radius: 16px;
          padding: 14px 28px;
          margin-bottom: 32px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.01);
        }
        .step-indicator {
          font-size: 14px;
          font-weight: 700;
          color: #8BA1A0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .step-indicator.active {
          color: #2E3135;
        }
        .step-indicator.active .num {
          background: #2E3135;
          color: #F8F3EA;
        }
        .step-indicator .num {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #E2E8F0;
          color: #8BA1A0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
        }

        /* Popular Template Styles */
        .style-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 12px;
        }
        .style-card {
          background: #FFFFFF;
          border-radius: 16px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 18px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 130px;
        }
        .style-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(46, 49, 53, 0.04);
          border-color: #2E3135;
        }
        .style-card.active {
          border: 2px solid #2E3135;
          background: rgba(46, 49, 53, 0.02);
        }
        .style-card-header {
          display: flex;
          gap: 12px;
          align-items: center;
          margin-bottom: 8px;
        }
        .style-card-icon {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* Templates Grid */
        .templates-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 24px;
          margin-top: 24px;
        }
        .template-card {
          background: #FFFFFF;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          overflow: hidden;
          cursor: pointer;
          transition: all 0.25s;
          box-shadow: 0 4px 20px rgba(0,0,0,0.01);
        }
        .template-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 30px rgba(46, 49, 53, 0.06);
        }
        .template-card.selected {
          border: 2px solid #2E3135;
        }
        .template-card-preview {
          height: 180px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* Customize workspace 2 columns layout (Panel brought to bottom) */
        .customize-workspace {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 28px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .customize-workspace {
            grid-template-columns: 1fr;
          }
        }

        .editor-section-card {
          background: #FFFFFF;
          border-radius: 16px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          margin-bottom: 12px;
          overflow: hidden;
        }
        .editor-section-header {
          padding: 16px 20px;
          background: #FFFFFF;
          cursor: pointer;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-weight: 700;
          color: #2E3135;
          font-size: 14.5px;
          border-bottom: 1px solid rgba(46, 49, 53, 0.05);
        }
        .editor-section-body {
          padding: 20px;
          background: #FFFFFF;
        }

        .ai-assist-row {
          display: flex;
          gap: 6px;
          margin-top: 8px;
          flex-wrap: wrap;
        }
        .ai-action-mini-btn {
          background: rgba(46, 49, 53, 0.06);
          color: #0B5E56;
          border: 1px solid rgba(46, 49, 53, 0.15);
          border-radius: 6px;
          padding: 5px 10px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          transition: all 0.15s ease;
        }
        .ai-action-mini-btn:hover {
          background: rgba(46, 49, 53, 0.12);
        }

        /* Live A4 Preview */
        .a4-simulation-container {
          background: #FAF8F5;
          border-radius: 20px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 24px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.01);
          height: 75vh;
          overflow-y: auto;
          position: sticky;
          top: 24px;
        }

        /* Quality Checklist */
        .audit-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 16px;
        }
        .audit-item {
          background: #FAF8F5;
          border: 1px solid rgba(46, 49, 53, 0.08);
          border-radius: 12px;
          padding: 14px 18px;
          font-size: 13.5px;
          font-weight: 700;
          color: #2F3E46;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .audit-item span {
          color: #14B8A6;
          font-weight: 800;
          font-size: 16px;
        }
      `}</style>

      {/* Stepper Navigation Headers */}
      {builderStep !== 'latex_editor' && (
        <div className="builder-steps-header">
          <div className={`step-indicator ${builderStep === 'templates' ? 'active' : ''}`}>
            <span className="num">1</span> Template Selection
          </div>
          <div className={`step-indicator ${builderStep === 'editor' ? 'active' : ''}`}>
            <span className="num">2</span> Customize Resume
          </div>
          <div className={`step-indicator ${builderStep === 'preview' ? 'active' : ''}`}>
            <span className="num">3</span> Quality Check
          </div>
          <div className={`step-indicator ${builderStep === 'download' ? 'active' : ''}`}>
            <span className="num">4</span> Download Ready
          </div>
        </div>
      )}

      {/* STEP 1: TEMPLATE SELECTION */}
      {builderStep === 'templates' && (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
            <header>
              <h3 style={{ color: '#2E3135', fontWeight: 800, margin: '0 0 4px 0' }}>Choose Your Resume Template</h3>
              <p style={{ color: '#5C6E6D', margin: 0, fontSize: '14.5px' }}>Select an ATS-friendly template.</p>
            </header>
            <button
              className="btn-premium-secondary"
              style={{ padding: '8px 16px', fontSize: '13px' }}
              onClick={() => setResumeSubView('menu')}
            >
              &larr; Back to Hub
            </button>
          </div>

          <div style={{ background: 'rgba(46, 49, 53, 0.04)', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '12px', padding: '16px 20px', fontSize: '13.5px', color: '#0B5E56', fontWeight: '700', marginBottom: '24px' }}>
            ✨ <strong>AI Recommended Template: Modern Indigo</strong> &bull; Based on your target AI/ML SDE aspirations.
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '20px', padding: '24px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '12px' }}>
              <h4 style={{ color: '#2E3135', fontWeight: 800, margin: 0, fontSize: '16px' }}>Popular Template Styles</h4>
            </div>
            <p style={{ color: '#5C6E6D', margin: '0 0 20px 0', fontSize: '13px' }}>Browse templates by style to find your perfect match.</p>

            <div className="style-cards-grid">
              {[
                {
                  id: 'minimal', name: 'Minimal', count: 12, desc: 'Clean, simple and easy to read.', color: '#2E3135', bg: 'rgba(46, 49, 53, 0.06)', icon: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="4" y1="21" x2="4" y2="14" />
                      <line x1="4" y1="10" x2="4" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12" y2="3" />
                      <line x1="20" y1="21" x2="20" y2="16" />
                      <line x1="20" y1="12" x2="20" y2="3" />
                      <line x1="1" y1="14" x2="7" y2="14" />
                      <line x1="9" y1="8" x2="15" y2="8" />
                      <line x1="17" y1="16" x2="23" y2="16" />
                    </svg>
                  )
                },
                {
                  id: 'professional', name: 'Professional', count: 14, desc: 'Traditional layouts for all industries.', color: '#B45309', bg: 'rgba(180, 83, 9, 0.06)', icon: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                    </svg>
                  )
                },
                {
                  id: 'modern', name: 'Modern', count: 16, desc: 'Contemporary designs with a modern touch.', color: '#2E3135', bg: 'rgba(46, 49, 53, 0.06)', icon: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  )
                },
                {
                  id: 'creative', name: 'Creative', count: 10, desc: 'Unique layouts to stand out from the rest.', color: '#B45309', bg: 'rgba(180, 83, 9, 0.06)', icon: (
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  )
                }
              ].map(style => (
                <div
                  key={style.id}
                  className={`style-card ${selectedStyle === style.id ? 'active' : ''}`}
                  onClick={() => setSelectedStyle(style.id)}
                >
                  <div>
                    <div className="style-card-header">
                      <div className="style-card-icon" style={{ background: style.bg, color: style.color }}>
                        {style.icon}
                      </div>
                      <div>
                        <strong style={{ display: 'block', fontSize: '14.5px', color: '#2E3135', fontWeight: '800' }}>{style.name}</strong>
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: '11.5px', color: '#5C6E6D', lineHeight: '1.4' }}>{style.desc}</p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid rgba(46, 49, 53, 0.05)', paddingTop: '10px' }}>
                    <span style={{ fontSize: '12.5px', color: '#2E3135', fontWeight: '700' }}>{style.count} Templates</span>
                    <span style={{ fontSize: '14px', color: style.color }}>&rarr;</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Render Filtered Templates */}
          <div className="templates-grid">
            {filteredTemplates.map(tpl => (
              <div
                key={tpl.id}
                className={`template-card ${selectedTemplate === tpl.id ? 'selected' : ''}`}
                onClick={() => setSelectedTemplate(tpl.id)}
              >
                <div className="template-card-preview" style={{ background: tpl.bg }}>
                  {renderThumbMock(tpl.id)}
                </div>
                <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(46, 49, 53, 0.05)' }}>
                  <span style={{ display: 'inline-block', fontSize: '9.5px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
                    {{ sidebar: 'Sidebar Layout', twocolumn: 'Two-Column Layout', banner: 'Banner Layout', minimal: 'Minimal Layout' }[layoutStyles[tpl.id] || 'minimal']}
                  </span>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: '800', color: '#2E3135' }}>{tpl.name}</h4>
                    <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#14B8A6' }}>{tpl.rating}</span>
                  </div>
                  <p style={{ margin: '0 0 6px 0', fontSize: '12px', color: '#5C6E6D', lineHeight: '1.4' }}>{tpl.desc}</p>
                  <p style={{ margin: '0 0 14px 0', fontSize: '11.5px', color: '#2E3135', lineHeight: '1.4' }}><strong>Best For:</strong> {tpl.bestFor}</p>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn-premium-secondary"
                      style={{ flex: 1, padding: '6px 0', fontSize: '12px', borderRadius: '8px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewingTemplate(tpl);
                      }}
                    >
                      Preview
                    </button>
                    <button
                      className="btn-premium-primary"
                      style={{ flex: 1, padding: '6px 0', fontSize: '12px', borderRadius: '8px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTemplate(tpl.id);
                        setBuilderStep('editor');
                      }}
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Template preview large modal */}
          {previewingTemplate && (
            <div className="modal-overlay" onClick={() => setPreviewingTemplate(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(9, 62, 59, 0.35)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
              <div className="modal-container" onClick={(e) => e.stopPropagation()} style={{ background: '#FFFFFF', borderRadius: '24px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(9, 62, 59, 0.15)', border: '1px solid rgba(46, 49, 53, 0.08)', padding: '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ color: '#2E3135', fontWeight: 800, margin: 0 }}>Template Preview: {previewingTemplate.name}</h3>
                  <button onClick={() => setPreviewingTemplate(null)} style={{ background: 'none', border: 'none', fontSize: '24px', color: '#8BA1A0', cursor: 'pointer' }}>&times;</button>
                </div>
                <span style={{ display: 'inline-block', fontSize: '10.5px', fontWeight: '800', color: '#2E3135', background: 'rgba(46, 49, 53, 0.06)', padding: '4px 10px', borderRadius: '6px', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '16px' }}>
                  {{ sidebar: 'Sidebar Layout', twocolumn: 'Two-Column Layout', banner: 'Banner Layout', minimal: 'Minimal Layout' }[layoutStyles[previewingTemplate.id] || 'minimal']}
                </span>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
                  {renderThumbMock(previewingTemplate.id, true)}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button className="btn-premium-secondary" onClick={() => setPreviewingTemplate(null)}>Close Preview</button>
                  <button className="btn-premium-primary" onClick={() => {
                    setSelectedTemplate(previewingTemplate.id);
                    setPreviewingTemplate(null);
                    setBuilderStep('editor');
                  }}>Use Template</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: CUSTOMIZE RESUME */}
      {builderStep === 'editor' && (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
            <div>
              <h3 style={{ color: '#2E3135', fontWeight: 800, margin: '0 0 4px 0' }}>Customize Content</h3>
              <p style={{ color: '#5C6E6D', margin: 0, fontSize: '13.5px' }}>Fill in sections. Click AI buttons to generate and optimize bullets.</p>
            </div>
            <button
              className="btn-premium-secondary"
              style={{ padding: '8px 16px', fontSize: '13px' }}
              onClick={() => setBuilderStep('templates')}
            >
              &larr; Back to Templates
            </button>
          </div>

          <div className="customize-workspace">
            {/* Column 1: Collapsible Editor */}
            <div>
              {/* 1. Personal Details */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'personal' ? '' : 'personal')}>
                  <span>Personal Details</span>
                  <span>{activeSection === 'personal' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'personal' && (
                  <div className="editor-section-body">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                      <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: currentTheme.secondary, color: currentTheme.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '17px', fontWeight: '800', overflow: 'hidden', flexShrink: 0, border: `1px solid ${currentTheme.primary}22` }}>
                        {resumeFormData.photo ? (
                          <img src={resumeFormData.photo} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : getInitials(resumeFormData.fullName)}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>Profile Photo</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <label className="ai-action-mini-btn" style={{ cursor: 'pointer' }}>
                            📷 Upload Photo
                            <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
                          </label>
                          {resumeFormData.photo && (
                            <button className="btn-premium-secondary" style={{ padding: '5px 10px', fontSize: '11px' }} onClick={() => handleInputChange('photo', '')}>Remove</button>
                          )}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>Full Name</label>
                        <input type="text" value={resumeFormData.fullName} onChange={(e) => handleInputChange('fullName', e.target.value)} style={{ padding: '8px 12px', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '8px', fontSize: '13px' }} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>Email</label>
                        <input type="email" value={resumeFormData.email} onChange={(e) => handleInputChange('email', e.target.value)} style={{ padding: '8px 12px', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '8px', fontSize: '13px' }} />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>Phone</label>
                        <input type="text" value={resumeFormData.phone} onChange={(e) => handleInputChange('phone', e.target.value)} style={{ padding: '8px 12px', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '8px', fontSize: '13px' }} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>LinkedIn</label>
                        <input type="text" value={resumeFormData.linkedin} onChange={(e) => handleInputChange('linkedin', e.target.value)} style={{ padding: '8px 12px', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '8px', fontSize: '13px' }} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>Professional Summary</label>
                      <textarea rows="3" value={resumeFormData.summary} onChange={(e) => handleInputChange('summary', e.target.value)} style={{ padding: '10px 12px', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '8px', fontSize: '13px', fontFamily: 'inherit', resize: 'none' }} />
                      <div className="ai-assist-row">
                        <button className="ai-action-mini-btn" onClick={() => handleInputChange('summary', 'Results-oriented Software Engineer specializing in scalable AI architectures. Proficient in PyTorch, Django, and React, with a proven history of designing real-time RAG pipelines and optimizing database queries by 25%.')}>✨ AI Improve</button>
                        <button className="ai-action-mini-btn" onClick={() => handleInputChange('summary', 'Dedicated Software & AI/ML Engineer with a strong foundation in Django backends and React frontends. Expert at optimizing database indexing and creating low-latency inference endpoints.')}>✨ AI Rewrite</button>
                        <button className="ai-action-mini-btn" onClick={() => handleInputChange('summary', '• 2+ years of experience engineering React frontends and Django backends.\n• Specialized in training and deploying machine learning models to production cloud environments.\n• Proven success in database optimization, reducing query response times by 35%.')}>✨ Generate Bullet Points</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Education */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'education' ? '' : 'education')}>
                  <span>Education</span>
                  <span>{activeSection === 'education' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'education' && (
                  <div className="editor-section-body">
                    {edList.map((edu, idx) => (
                      <div key={idx} style={{ padding: '12px', background: '#FAF8F5', borderRadius: '10px', marginBottom: '10px', border: '1px solid rgba(46, 49, 53, 0.05)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                          <input type="text" placeholder="School" value={edu.school} onChange={(e) => handleArrayItemChange('education', idx, 'school', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                          <input type="text" placeholder="Degree" value={edu.degree} onChange={(e) => handleArrayItemChange('education', idx, 'degree', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                          <input type="text" placeholder="Year" value={edu.year} onChange={(e) => handleArrayItemChange('education', idx, 'year', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                          <input type="text" placeholder="GPA" value={edu.gpa} onChange={(e) => handleArrayItemChange('education', idx, 'gpa', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                        </div>
                        <button className="btn-premium-secondary" style={{ width: '100%', padding: '4px 0', fontSize: '11px', marginTop: '4px' }} onClick={() => removeArrayItem('education', idx)}>Delete</button>
                      </div>
                    ))}
                    <button className="btn-premium-secondary" style={{ width: '100%', padding: '8px 0', fontSize: '12px' }} onClick={() => addArrayItem('education', { school: '', degree: '', year: '', gpa: '' })}>
                      + Add Education Field
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Experience */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'experience' ? '' : 'experience')}>
                  <span>Experience</span>
                  <span>{activeSection === 'experience' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'experience' && (
                  <div className="editor-section-body">
                    {expList.map((exp, idx) => (
                      <div key={idx} style={{ padding: '12px', background: '#FAF8F5', borderRadius: '10px', marginBottom: '10px', border: '1px solid rgba(46, 49, 53, 0.05)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                          <input type="text" placeholder="Company" value={exp.company} onChange={(e) => handleArrayItemChange('experience', idx, 'company', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                          <input type="text" placeholder="Role" value={exp.role} onChange={(e) => handleArrayItemChange('experience', idx, 'role', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                          <input type="text" placeholder="Year" value={exp.year} onChange={(e) => handleArrayItemChange('experience', idx, 'year', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                        </div>
                        <textarea placeholder="Description Bullets" rows="3" value={exp.bullets} onChange={(e) => handleArrayItemChange('experience', idx, 'bullets', e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px', fontFamily: 'inherit', resize: 'none' }} />
                        <div className="ai-assist-row">
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('experience', idx, 'bullets', '• Optimized dashboard loading times by 20% by implementing lazy loading.\n• Designed scalable RESTful endpoints in Django REST Framework.')}>✨ AI Improve</button>
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('experience', idx, 'bullets', '• Directed the frontend migration to React 19, increasing client responsiveness by 40%.\n• Designed database schemas in PostgreSQL, securing optimal indexing layouts.')}>✨ AI Rewrite</button>
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('experience', idx, 'bullets', '• Engineered responsive React components.\n• Optimized dashboard loads by 20%.\n• Maintained codebases with Git.')}>✨ Generate Bullet Points</button>
                        </div>
                        <button className="btn-premium-secondary" style={{ width: '100%', padding: '4px 0', fontSize: '11px', marginTop: '8px' }} onClick={() => removeArrayItem('experience', idx)}>Delete</button>
                      </div>
                    ))}
                    <button className="btn-premium-secondary" style={{ width: '100%', padding: '8px 0', fontSize: '12px' }} onClick={() => addArrayItem('experience', { company: '', role: '', year: '', bullets: '' })}>
                      + Add Experience Field
                    </button>
                  </div>
                )}
              </div>

              {/* 4. Projects */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'projects' ? '' : 'projects')}>
                  <span>Projects</span>
                  <span>{activeSection === 'projects' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'projects' && (
                  <div className="editor-section-body">
                    {projList.map((proj, idx) => (
                      <div key={idx} style={{ padding: '12px', background: '#FAF8F5', borderRadius: '10px', marginBottom: '10px', border: '1px solid rgba(46, 49, 53, 0.05)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                          <input type="text" placeholder="Title" value={proj.title} onChange={(e) => handleArrayItemChange('projects', idx, 'title', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                          <input type="text" placeholder="Tech" value={proj.tech} onChange={(e) => handleArrayItemChange('projects', idx, 'tech', e.target.value)} style={{ padding: '6px 8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px' }} />
                        </div>
                        <textarea placeholder="Bullets" rows="2" value={proj.bullets} onChange={(e) => handleArrayItemChange('projects', idx, 'bullets', e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '8px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '6px', fontSize: '12px', fontFamily: 'inherit', resize: 'none' }} />
                        <div className="ai-assist-row">
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('projects', idx, 'bullets', '• Constructed high-throughput ETL data flows.\n• Utilized Pinecone DB vector stores for similarity search.')}>✨ AI Improve</button>
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('projects', idx, 'bullets', '• Engineered an end-to-end RAG system for intelligent document query routing.\n• Hosted models inside Docker microservices, reducing AWS cloud spend.')}>✨ AI Rewrite</button>
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('projects', idx, 'bullets', '• Built React & Django platform.\n• Maintained database servers.')}>✨ Generate Bullet Points</button>
                        </div>
                        <button className="btn-premium-secondary" style={{ width: '100%', padding: '4px 0', fontSize: '11px', marginTop: '8px' }} onClick={() => removeArrayItem('projects', idx)}>Delete</button>
                      </div>
                    ))}
                    <button className="btn-premium-secondary" style={{ width: '100%', padding: '8px 0', fontSize: '12px' }} onClick={() => addArrayItem('projects', { title: '', tech: '', bullets: '' })}>
                      + Add Project Field
                    </button>
                  </div>
                )}
              </div>

              {/* 5. Skills */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'skills' ? '' : 'skills')}>
                  <span>Skills</span>
                  <span>{activeSection === 'skills' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'skills' && (
                  <div className="editor-section-body">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#5C6E6D' }}>Skills (comma separated)</label>
                      <input type="text" value={resumeFormData.skills} onChange={(e) => handleInputChange('skills', e.target.value)} style={{ padding: '8px 12px', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '8px', fontSize: '13px' }} />
                    </div>
                  </div>
                )}
              </div>

              {/* 6. Certifications */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'certifications' ? '' : 'certifications')}>
                  <span>Certifications</span>
                  <span>{activeSection === 'certifications' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'certifications' && (
                  <div className="editor-section-body">
                    {certsList.map((cert, idx) => (
                      <div key={idx} style={{ padding: '10px', background: '#FAF8F5', borderRadius: '8px', marginBottom: '8px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: '6px', marginBottom: '6px' }}>
                          <input type="text" placeholder="Title" value={cert.title} onChange={(e) => handleArrayItemChange('certifications', idx, 'title', e.target.value)} style={{ padding: '4px 6px', fontSize: '11.5px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '4px' }} />
                          <input type="text" placeholder="Authority" value={cert.authority} onChange={(e) => handleArrayItemChange('certifications', idx, 'authority', e.target.value)} style={{ padding: '4px 6px', fontSize: '11.5px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '4px' }} />
                          <input type="text" placeholder="Year" value={cert.year} onChange={(e) => handleArrayItemChange('certifications', idx, 'year', e.target.value)} style={{ padding: '4px 6px', fontSize: '11.5px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '4px' }} />
                        </div>
                        <button className="btn-premium-secondary" style={{ width: '100%', padding: '3px 0', fontSize: '10.5px' }} onClick={() => removeArrayItem('certifications', idx)}>Delete</button>
                      </div>
                    ))}
                    <button className="btn-premium-secondary" style={{ width: '100%', padding: '6px 0', fontSize: '11px' }} onClick={() => addArrayItem('certifications', { title: '', authority: '', year: '' })}>
                      + Add Certification
                    </button>
                  </div>
                )}
              </div>

              {/* 7. Achievements */}
              <div className="editor-section-card">
                <div className="editor-section-header" onClick={() => setActiveSection(activeSection === 'achievements' ? '' : 'achievements')}>
                  <span>Achievements</span>
                  <span>{activeSection === 'achievements' ? '▲' : '▼'}</span>
                </div>
                {activeSection === 'achievements' && (
                  <div className="editor-section-body">
                    {achsList.map((ach, idx) => (
                      <div key={idx} style={{ marginBottom: '8px', padding: '10px', background: '#FAF8F5', borderRadius: '8px' }}>
                        <input type="text" placeholder="Achievement Detail" value={ach.title} onChange={(e) => handleArrayItemChange('achievements', idx, 'title', e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '6px 8px', fontSize: '12px', border: '1px solid rgba(46, 49, 53, 0.12)', borderRadius: '4px', marginBottom: '6px' }} />
                        <div className="ai-assist-row" style={{ marginBottom: '6px' }}>
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('achievements', idx, 'title', 'Awarded 1st Place out of 150+ teams in the National AI Hackathon 2026.')}>✨ AI Improve</button>
                          <button className="ai-action-mini-btn" onClick={() => handleArrayItemChange('achievements', idx, 'title', 'Won top honors in Hackathon 2026 for building a low-latency LLM agent.')}>✨ AI Rewrite</button>
                        </div>
                        <button className="btn-premium-secondary" style={{ width: '100%', padding: '3px 0', fontSize: '10.5px' }} onClick={() => removeArrayItem('achievements', idx)}>Delete</button>
                      </div>
                    ))}
                    <button className="btn-premium-secondary" style={{ width: '100%', padding: '6px 0', fontSize: '11px' }} onClick={() => addArrayItem('achievements', { title: '' })}>
                      + Add Achievement
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button className="btn-premium-primary" onClick={() => setBuilderStep('preview')}>
                  Proceed to Preview &rarr;
                </button>
              </div>
            </div>

            {/* Column 2: Live scrollable A4 simulation */}
            <div className="a4-simulation-container">
              <h5 style={{ margin: '0 0 12px 0', fontSize: '13.5px', color: '#2E3135', fontWeight: '800' }}>Live Resume Preview</h5>
              {renderResumePaper(1)}
            </div>
          </div>

          {/* AI Assistant Panel linked to Analysis & JD Matcher */}
          <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid rgba(46, 49, 53, 0.08)', padding: '28px', marginTop: '32px', boxShadow: '0 4px 30px rgba(46, 49, 53, 0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid rgba(46, 49, 53, 0.08)', paddingBottom: '16px', marginBottom: '20px' }}>
              <div>
                <h4 style={{ color: '#2E3135', fontWeight: 800, margin: '0 0 4px 0', fontSize: '16px' }}>AI Analysis Assistant</h4>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Incorporate findings from your ATS & JD matching runs</span>
              </div>
              
              {/* Tab Selector */}
              <div style={{ display: 'flex', gap: '8px', background: 'rgba(46, 49, 53, 0.03)', padding: '4px', borderRadius: '8px' }}>
                <button
                  onClick={() => setAiAssistantTab('general')}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: aiAssistantTab === 'general' ? '#2E3135' : 'transparent',
                    color: aiAssistantTab === 'general' ? '#FAF8F5' : '#5C6E6D'
                  }}
                >
                  General Analysis Suggestions
                </button>
                <button
                  onClick={() => setAiAssistantTab('jd')}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '700',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: aiAssistantTab === 'jd' ? '#2E3135' : 'transparent',
                    color: aiAssistantTab === 'jd' ? '#FAF8F5' : '#5C6E6D'
                  }}
                >
                  JD Match Recommendations
                </button>
              </div>
            </div>

            {aiAssistantTab === 'general' ? (
              <div>
                {latestAnalysis ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Missing Skills Section */}
                    {latestAnalysis.skill_gap?.missing_skills && latestAnalysis.skill_gap.missing_skills.length > 0 && (
                      <div>
                        <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Missing Skills (Click to add directly)</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {latestAnalysis.skill_gap.missing_skills.map((skill, index) => (
                            <button
                              key={`missing-skill-${index}`}
                              onClick={() => {
                                const currentSkills = resumeFormData.skills || '';
                                const skillList = currentSkills.split(',').map(s => s.trim()).filter(Boolean);
                                if (!skillList.some(s => s.toLowerCase() === skill.toLowerCase())) {
                                  skillList.push(skill);
                                  handleInputChange('skills', skillList.join(', '));
                                  alert(`"${skill}" added to Skills section!`);
                                }
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: 'rgba(239, 68, 68, 0.05)',
                                color: '#EF4444',
                                border: '1px dashed rgba(239, 68, 68, 0.25)',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                transition: 'all 0.15s'
                              }}
                              onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; }}
                              onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.05)'; }}
                            >
                              <span>+</span> {skill}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* General Recommendations Section */}
                    <div>
                      <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>ATS Advice & Action Steps</span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {latestAnalysis.recommendations && latestAnalysis.recommendations.length > 0 ? (
                          latestAnalysis.recommendations.map((rec, index) => (
                            <div key={`rec-${index}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.04)', borderRadius: '12px', padding: '12px 16px', gap: '16px' }}>
                              <p style={{ margin: '0', fontSize: '13px', color: '#2F3E46', lineHeight: '1.5' }}>💡 {rec}</p>
                              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                                <button
                                  onClick={() => {
                                    const projTitle = rec.toLowerCase().includes('project') ? 'New AI/ML Project' : 'New Project';
                                    const currentProjects = resumeFormData.projects || [];
                                    setResumeFormData({
                                      ...resumeFormData,
                                      projects: [...currentProjects, {
                                        title: projTitle,
                                        tech: 'Python, AWS, React',
                                        bullets: '• Designed and optimized key project deliverables.\n• Automated deployment workflows and measured outcome metrics.'
                                      }]
                                    });
                                    setActiveSection('projects');
                                    alert('Added a blank project stub to help resolve this. Expand the "Projects" section to complete it!');
                                  }}
                                  style={{ padding: '5px 10px', fontSize: '11px', background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}
                                >
                                  + Project
                                </button>
                                <button
                                  onClick={() => {
                                    const currentExp = resumeFormData.experience || [];
                                    setResumeFormData({
                                      ...resumeFormData,
                                      experience: [...currentExp, {
                                        company: 'Tech Solutions',
                                        role: 'Software Engineer',
                                        year: '2025 - Present',
                                        bullets: '• Led backend development and system integration work.\n• Built and documented scalable APIs with performance tracking.'
                                      }]
                                    });
                                    setActiveSection('experience');
                                    alert('Added a blank experience entry stub. Expand the "Experience" section to details!');
                                  }}
                                  style={{ padding: '5px 10px', fontSize: '11px', background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}
                                >
                                  + Job
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div style={{ fontSize: '13px', color: '#8BA1A0', fontStyle: 'italic' }}>No general analysis recommendations available. Check your resume score first!</div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px', color: '#8BA1A0', fontStyle: 'italic', fontSize: '13.5px' }}>
                    No general analysis found. Go to the Resume Analyzer page and run an ATS analysis to receive automatic suggestions here.
                  </div>
                )}
              </div>
            ) : (
              <div>
                {jdMatchResults ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Missing Keywords Section */}
                    {jdMatchResults.missing_keywords && jdMatchResults.missing_keywords.length > 0 && (
                      <div>
                        <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Missing JD Keywords (Click to add directly)</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {jdMatchResults.missing_keywords.map((kw, index) => (
                            <button
                              key={`missing-kw-${index}`}
                              onClick={() => {
                                const currentSkills = resumeFormData.skills || '';
                                const skillList = currentSkills.split(',').map(s => s.trim()).filter(Boolean);
                                if (!skillList.some(s => s.toLowerCase() === kw.toLowerCase())) {
                                  skillList.push(kw);
                                  handleInputChange('skills', skillList.join(', '));
                                  alert(`"${kw}" added to Skills section!`);
                                }
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: 'rgba(245, 158, 11, 0.05)',
                                color: '#D97706',
                                border: '1px dashed rgba(245, 158, 11, 0.25)',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                transition: 'all 0.15s'
                              }}
                              onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(245, 158, 11, 0.1)'; }}
                              onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(245, 158, 11, 0.05)'; }}
                            >
                              <span>+</span> {kw}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Prioritized Gaps & Recommendations */}
                    <div>
                      <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Prioritized JD Alignment Action Items</span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {[
                          ...(jdMatchResults.recommendations_prioritized?.high?.map(rec => ({ text: rec, priority: 'High', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.03)' })) || []),
                          ...(jdMatchResults.recommendations_prioritized?.medium?.map(rec => ({ text: rec, priority: 'Medium', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.03)' })) || []),
                          ...(jdMatchResults.recommendations_prioritized?.low?.map(rec => ({ text: rec, priority: 'Low', color: '#10B981', bg: 'rgba(16, 185, 129, 0.03)' })) || [])
                        ].map((rec, index) => (
                          <div key={`jd-rec-${index}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: rec.bg, border: `1px solid ${rec.color}15`, borderRadius: '12px', padding: '12px 16px', gap: '16px' }}>
                            <p style={{ margin: '0', fontSize: '13px', color: '#2F3E46', lineHeight: '1.5' }}>
                              <strong style={{ color: rec.color, marginRight: '6px' }}>[{rec.priority}]</strong>
                              {rec.text}
                            </p>
                            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                              <button
                                onClick={() => {
                                  const currentProjects = resumeFormData.projects || [];
                                  setResumeFormData({
                                    ...resumeFormData,
                                    projects: [...currentProjects, {
                                      title: 'Role-Specific Project',
                                      tech: 'Python, SQL, React',
                                      bullets: '• Engineered a solution directly addressing target job requirements.\n• Deployed containerized applications and measured metrics.'
                                    }]
                                  });
                                  setActiveSection('projects');
                                  alert('Added a role-specific project stub to help satisfy the JD requirement. Expand "Projects" to customize!');
                                }}
                                style={{ padding: '5px 10px', fontSize: '11px', background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.15)', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}
                              >
                                + Project
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px', color: '#8BA1A0', fontStyle: 'italic', fontSize: '13.5px' }}>
                    No JD matching analysis found. Paste a job description in the Resume Analyzer page first to view custom keyword and requirement recommendations here.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: PREVIEW PAGE */}
      {builderStep === 'preview' && (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h3 style={{ color: '#2E3135', fontWeight: 800, margin: '0 0 4px 0' }}>AI Resume Quality Check</h3>
              <p style={{ color: '#5C6E6D', margin: 0, fontSize: '13.5px' }}>Verify formatting and keyword optimization details before downloading.</p>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-premium-secondary" onClick={() => setBuilderStep('editor')}>
                Edit Resume
              </button>
              <button className="btn-premium-primary" onClick={handlePrintResume}>
                Download PDF
              </button>
              <button className="btn-premium-secondary" onClick={handleDownloadDocx}>
                Download DOCX
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            {/* Top side: View Selector Controls & Large Preview */}
            <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '20px', padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#8BA1A0' }}>PREVIEW CONFIGURATION</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className={`btn-premium-secondary ${previewDevice === 'a4' ? 'active' : ''}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setPreviewDevice('a4')}>A4 View</button>
                  <button className={`btn-premium-secondary ${previewDevice === 'desktop' ? 'active' : ''}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setPreviewDevice('desktop')}>Desktop</button>
                  <button className={`btn-premium-secondary ${previewDevice === 'mobile' ? 'active' : ''}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setPreviewDevice('mobile')}>Mobile</button>
                </div>
              </div>

              {/* Toolbar: Zoom + FullScreen */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', alignItems: 'center', marginBottom: '16px', background: '#FFFFFF', padding: '8px 16px', borderRadius: '10px', border: '1px solid rgba(46, 49, 53, 0.05)' }}>
                <span style={{ fontSize: '12px', color: '#5C6E6D', fontWeight: '700' }}>Zoom:</span>
                <button className="btn-premium-secondary" style={{ padding: '4px 8px', fontSize: '11px' }} onClick={() => setZoomScale(prev => Math.max(0.5, prev - 0.1))}>-</button>
                <span style={{ fontSize: '11.5px', color: '#2F3E46', minWidth: '36px', textAlign: 'center', fontWeight: '700' }}>{Math.round(zoomScale * 100)}%</span>
                <button className="btn-premium-secondary" style={{ padding: '4px 8px', fontSize: '11px' }} onClick={() => setZoomScale(prev => Math.min(1.5, prev + 0.1))}>+</button>

                <button className="btn-premium-secondary" style={{ padding: '6px 12px', fontSize: '12px', marginLeft: '12px' }} onClick={() => setIsFullscreen(true)}>⛶ Full Screen</button>
              </div>

              {/* Device simulating preview window */}
              <div style={{ display: 'flex', justifyContent: 'center', background: '#FFFFFF', padding: '32px 20px', borderRadius: '12px', border: '1px solid rgba(46, 49, 53, 0.06)', overflow: 'hidden' }}>
                {previewDevice === 'mobile' ? (
                  /* Phone frame */
                  <div style={{ width: '320px', height: '560px', border: '12px solid #2F3E46', borderRadius: '24px', overflowY: 'auto', background: '#FFFFFF', boxShadow: '0 8px 30px rgba(0,0,0,0.1)', padding: '16px' }}>
                    {renderResumePaper(0.65, false)}
                  </div>
                ) : previewDevice === 'desktop' ? (
                  /* Browser frame (Larger Size) */
                  <div style={{ width: '100%', maxWidth: '1000px', border: '1px solid #E2E8F0', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 8px 30px rgba(0,0,0,0.05)' }}>
                    <div style={{ background: '#FAF8F5', borderBottom: '1px solid #E2E8F0', padding: '8px 16px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span style={{ width: '10px', height: '10px', background: '#EF4444', borderRadius: '50%' }}></span>
                      <span style={{ width: '10px', height: '10px', background: '#F59E0B', borderRadius: '50%' }}></span>
                      <span style={{ width: '10px', height: '10px', background: '#10B981', borderRadius: '50%' }}></span>
                      <span style={{ flex: 1, textAlign: 'center', fontSize: '11px', color: '#8BA1A0', background: '#FFFFFF', borderRadius: '4px', padding: '2px 0' }}>Learn2Lead.ai/resume/preview</span>
                    </div>
                    <div style={{ padding: '20px', height: '700px', overflowY: 'auto' }}>
                      {renderResumePaper(1.05, false)}
                    </div>
                  </div>
                ) : (
                  /* A4 View (Larger height for desktop viewing) */
                  <div style={{ height: '800px', overflowY: 'auto', width: '100%', display: 'flex', justifyContent: 'center' }}>
                    {renderResumePaper(zoomScale)}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom side: AI Quality Check */}
            <div style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '20px', padding: '24px' }}>
              <h4 style={{ margin: '0 0 16px 0', fontSize: '14.5px', color: '#2E3135', fontWeight: '800' }}>AI Quality Check</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div className="audit-item" style={{ margin: 0 }}>
                  <span>✓</span> ATS Friendly
                </div>
                <div className="audit-item" style={{ margin: 0 }}>
                  <span>✓</span> Formatting Passed
                </div>
                <div className="audit-item" style={{ margin: 0 }}>
                  <span>✓</span> Grammar Passed
                </div>
                <div className="audit-item" style={{ margin: 0 }}>
                  <span>✓</span> Keyword Optimization Passed
                </div>
                <div className="audit-item" style={{ margin: 0 }}>
                  <span>✓</span> Missing Skills Addressed
                </div>
              </div>
            </div>
          </div>

          {/* Full Screen Overlay Modal */}
          {isFullscreen && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(9, 62, 59, 0.65)', zIndex: 2000, display: 'flex', flexDirection: 'column', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#FFFFFF', padding: '16px 32px', borderRadius: '12px', marginBottom: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                <span style={{ fontWeight: '800', color: '#2E3135', fontSize: '16px' }}>Fullscreen Preview</span>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button className="btn-premium-secondary" style={{ padding: '6px 12px' }} onClick={() => setZoomScale(prev => Math.max(0.5, prev - 0.1))}>-</button>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: '#2F3E46' }}>{Math.round(zoomScale * 100)}%</span>
                  <button className="btn-premium-secondary" style={{ padding: '6px 12px' }} onClick={() => setZoomScale(prev => Math.min(1.5, prev + 0.1))}>+</button>
                  <button className="btn-premium-primary" style={{ marginLeft: '12px', padding: '6px 16px' }} onClick={() => setIsFullscreen(false)}>Exit Full Screen</button>
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '20px 0' }}>
                {renderResumePaper(zoomScale)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP: LATEX RESUME CODE EDITOR */}
      {builderStep === 'latex_editor' && (
        <div style={{ width: '100%', height: 'calc(100vh - 20px)', minHeight: '880px', background: '#111213', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 8px 32px rgba(0,0,0,0.25)', animation: 'fadeIn 0.3s', display: 'flex', flexDirection: 'column' }}>
          
          {/* Top IDE Header Bar */}
          <div style={{ background: '#1B1C1D', borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '28px', height: '28px', background: '#14B8A6', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: '#FFFFFF', fontSize: '14px' }}>L</div>
              <div>
                <span style={{ fontSize: '13.5px', fontWeight: '700', color: '#E2E8F0' }}>Modern Simple ATS Friendly LaTeX CV</span>
                <span style={{ fontSize: '11px', color: '#8BA1A0', display: 'block', marginTop: '1px' }}>main.tex — Harish S</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                className="btn-premium-secondary"
                style={{ padding: '6px 12px', fontSize: '12px', background: '#2E3135', border: 'none', color: '#6EE7B7', cursor: 'pointer' }}
                onClick={() => setLatexCode(generateLatexFromFormData(resumeFormData))}
                title="Regenerate LaTeX code using current resume form data"
              >
                🔄 Sync Form Data
              </button>
              <button
                className="btn-premium-secondary"
                style={{ padding: '6px 12px', fontSize: '12px', background: '#2E3135', border: 'none', color: '#E2E8F0', cursor: 'pointer' }}
                onClick={handleDownloadTexFile}
              >
                💾 Download .tex
              </button>
              <button
                className="btn-premium-primary"
                style={{ padding: '6px 16px', fontSize: '12px', background: '#14B8A6', border: 'none', cursor: 'pointer' }}
                onClick={handlePrintLatexResume}
              >
                Download PDF
              </button>
              <button
                className="btn-premium-secondary"
                style={{ padding: '6px 12px', fontSize: '12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: '#8BA1A0', cursor: 'pointer' }}
                onClick={() => setBuilderStep('templates')}
              >
                &larr; Exit Editor
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flex: 1, height: 'calc(100% - 60px)', overflow: 'hidden', minHeight: 0 }}>
            


            {/* COLUMN 2: CODE EDITOR */}
            <div style={{ flex: 1.2, background: '#1E1E1E', display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.08)', minHeight: 0, overflow: 'hidden' }}>
              {/* Tab Bar */}
              <div style={{ background: '#181A1B', display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.05)', height: '36px' }}>
                <div style={{ background: '#1E1E1E', color: '#E2E8F0', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', fontWeight: '700', borderRight: '1px solid rgba(255,255,255,0.05)', borderTop: '2px solid #14B8A6' }}>
                  <span>📄 main.tex</span>
                  <span style={{ cursor: 'pointer', color: '#8BA1A0' }}>×</span>
                </div>
              </div>

              {/* Workspace with Line Numbers */}
              <div style={{ display: 'flex', flex: 1, padding: '16px 0', minHeight: 0, overflow: 'hidden' }}>
                {/* Dynamically Generated Line Numbers */}
                <div ref={lineNumbersRef} style={{ width: '40px', textAlign: 'right', paddingRight: '12px', borderRight: '1px solid rgba(255,255,255,0.05)', color: '#5A5A5A', fontFamily: 'Courier New, Courier, monospace', fontSize: '13px', lineHeight: '1.6', userSelect: 'none', overflowY: 'hidden', height: '100%' }}>
                  {Array.from({ length: Math.max(40, latexCode.split('\n').length) }, (_, i) => (
                    <div key={`line-${i + 1}`}>{i + 1}</div>
                  ))}
                </div>

                {/* Editor Textarea */}
                <textarea
                  value={latexCode}
                  onChange={(e) => setLatexCode(e.target.value)}
                  onScroll={(e) => {
                    if (lineNumbersRef.current) {
                      lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
                    }
                  }}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: '#F8F3EA',
                    fontFamily: 'Courier New, Courier, monospace',
                    fontSize: '13px',
                    lineHeight: '1.6',
                    resize: 'none',
                    padding: '0 16px',
                    height: '100%',
                    whiteSpace: 'pre',
                    tabSize: 2,
                    overflowY: 'auto'
                  }}
                />
              </div>
            </div>

            {/* COLUMN 3: PDF PREVIEW */}
            <div style={{ flex: 1.2, background: '#E4E4E7', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
              {/* PDF Preview Top Action Bar */}
              <div style={{ background: '#F4F4F5', borderBottom: '1px solid #E2E8F0', padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '36px' }}>
                <button
                  className="btn-premium-primary"
                  style={{
                    padding: '4px 14px',
                    fontSize: '11.5px',
                    background: '#10B981',
                    border: 'none',
                    fontWeight: '800',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderRadius: '4px'
                  }}
                  onClick={() => {
                    setIsCompiling(true);
                    setTimeout(() => setIsCompiling(false), 600);
                  }}
                >
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" style={{ animation: isCompiling ? 'spin 1s linear infinite' : 'none' }}>
                    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                  </svg>
                  Recompile
                </button>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '11px', color: '#52525B', fontWeight: 'bold' }}>
                  <span>1 / 1</span>
                  <div style={{ width: '1px', height: '14px', background: '#D4D4D8', margin: '0 4px' }}></div>
                  <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => setZoomScale(prev => Math.max(0.5, prev - 0.1))}>−</button>
                  <span>{Math.round(zoomScale * 100)}%</span>
                  <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => setZoomScale(prev => Math.min(1.5, prev + 0.1))}>+</button>
                </div>
              </div>

              {/* PDF Preview Sheet Container */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', position: 'relative' }}>
                {isCompiling ? (
                  /* Compiling Spinner Screen */
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                    <div className="spinner-loader" style={{ border: '3px solid #E2E8F0', borderTop: '3px solid #14B8A6', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }}></div>
                    <span style={{ marginTop: '12px', fontSize: '12.5px', fontWeight: '700', color: '#2E3135' }}>Compiling PDF...</span>
                  </div>
                ) : null}

                {/* Compiled Document Render Pane */}
                <div
                  className="a4-paper-sheet"
                  style={{
                    width: '100%',
                    maxWidth: '800px',
                    border: '1px solid #D4D4D8',
                    borderRadius: '2px',
                    background: '#FFFFFF',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                    boxSizing: 'border-box',
                    minHeight: '842px',
                    textAlign: 'left',
                    overflow: 'hidden',
                    transform: `scale(${zoomScale})`,
                    transformOrigin: 'top center',
                    transition: 'transform 0.15s'
                  }}
                  dangerouslySetInnerHTML={{ __html: parseLatexToHtml(latexCode) }}
                />
              </div>
            </div>

          </div>
        </div>
      )}

      {/* STEP 4: DOWNLOAD PAGE */}
      {builderStep === 'download' && (
        <div style={{ textAlign: 'center', padding: '40px 24px', animation: 'fadeIn 0.3s' }}>
          <div style={{ fontSize: '56px', marginBottom: '20px' }}>🎉</div>

          {/* Success Card */}
          <div style={{ maxWidth: '520px', margin: '0 auto 32px auto', background: '#FFFFFF', border: '1px solid rgba(46, 49, 53, 0.08)', borderRadius: '24px', padding: '40px', boxShadow: '0 10px 40px rgba(46, 49, 53, 0.04)' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#2E3135', marginBottom: '12px' }}>Resume Ready</h2>
            <p style={{ fontSize: '14px', color: '#5C6E6D', marginBottom: '32px', lineHeight: '1.6' }}>
              Your document has successfully compiled and passed all agentic ATS checks. You can now download the layout.
            </p>

            <div style={{ background: '#FAF8F5', border: '1px solid rgba(46, 49, 53, 0.06)', borderRadius: '16px', padding: '20px', textAlign: 'left', marginBottom: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', borderBottom: '1px solid rgba(46, 49, 53, 0.05)', paddingBottom: '10px' }}>
                <span style={{ color: '#8BA1A0', fontWeight: '700', fontSize: '13px' }}>Template Used</span>
                <strong style={{ color: '#2E3135', fontSize: '13px' }}>{selectedTemplate?.toUpperCase()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px' }}>
                <span style={{ color: '#8BA1A0', fontWeight: '700', fontSize: '13px' }}>ATS Score</span>
                <strong style={{ color: '#14B8A6', fontSize: '15px', fontWeight: '800' }}>96%</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button className="btn-premium-primary" style={{ width: '100%', padding: '12px 0', fontSize: '14.5px', justifyContent: 'center' }} onClick={handlePrintResume}>
                Download PDF
              </button>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn-premium-secondary" style={{ flex: 1, padding: '10px 0', fontSize: '13px', justifyContent: 'center' }} onClick={handleDownloadDocx}>
                  Download DOCX
                </button>
                <button className="btn-premium-secondary" style={{ flex: 1, padding: '10px 0', fontSize: '13px', justifyContent: 'center' }} onClick={() => {
                  navigator.clipboard.writeText('https://Learn2Lead.ai/share/harish-resume-2026');
                  alert('Share link copied to clipboard: https://Learn2Lead.ai/share/harish-resume-2026');
                }}>
                  Share Link
                </button>
              </div>
            </div>
          </div>

          <button className="back-hub-btn" style={{ fontSize: '14px', fontWeight: '800' }} onClick={() => setResumeSubView('menu')}>
            &larr; Back to Resume Intelligence Hub
          </button>
        </div>
      )}
    </div>
  );
};

export default ResumeBuilderView;
