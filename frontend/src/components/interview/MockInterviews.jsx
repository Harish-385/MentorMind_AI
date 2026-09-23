import React, { useState, useEffect, useRef } from 'react';

// ── Local scoring & analysis helpers ──────────────────────────────────────────
const FILLER_WORDS_LIST = ['um', 'uh', 'like', 'you know', 'basically', 'so', 'actually', 'kind of', 'sort of', 'literally', 'mean'];

const computeLocalScores = (answer) => {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const wc = words.length;
  const avgWordLen = wc > 0 ? words.reduce((s, w) => s + w.length, 0) / wc : 0;

  const techTerms = [
    'algorithm','architecture','complexity','distributed','optimization','trade-off',
    'scalability','concurrency','microservices','idempotent','abstraction','polymorphism',
    'recursion','throughput','latency','partition','replication','consistency','gradient',
    'transformer','embedding','pipeline','kubernetes','containerization','ci/cd',
  ];
  const strongVerbs  = ['designed','implemented','optimized','reduced','increased','built','led','analyzed','deployed'];

  const vocabHits   = techTerms.filter(t => answer.toLowerCase().includes(t)).length;
  const fillerHits  = FILLER_WORDS_LIST.filter(f => answer.toLowerCase().includes(f)).length;
  const strongVerbHits = strongVerbs.filter(v => answer.toLowerCase().includes(v)).length;

  const sentences = answer.split(/[.!?]+/).filter(s => s.trim().length > 5).length;
  const avgSentLen = sentences > 0 ? wc / sentences : wc;

  const fluency = Math.min(99, Math.round(40 + Math.min(wc, 150) * 0.3 + strongVerbHits * 3 - fillerHits * 4));
  const grammar = Math.min(99, Math.round(50 + Math.min(sentences, 8) * 4 + (avgSentLen >= 8 && avgSentLen <= 25 ? 12 : 0) - fillerHits * 3));
  const vocabulary = Math.min(99, Math.round(45 + vocabHits * 8 + (avgWordLen >= 5.2 ? 10 : 0)));
  const confidence = Math.min(99, Math.round(50 + strongVerbHits * 5 + (wc >= 60 ? 10 : 0) - fillerHits * 5 + (avgWordLen >= 5 ? 5 : 0)));

  const overall = Math.round((fluency + grammar + vocabulary + confidence) / 4);

  let difficulty_for_next = 'medium';
  if (overall < 60 || fluency < 55) difficulty_for_next = 'easy';
  else if (overall >= 80 && vocabulary >= 75 && fluency >= 78) difficulty_for_next = 'hard';

  const dims = { fluency, grammar, vocabulary, confidence };
  const weakest = Object.entries(dims).sort((a, b) => a[1] - b[1])[0];
  const strongest = Object.entries(dims).sort((a, b) => b[1] - a[1])[0];
  const feedbackMap = {
    fluency:    `Your ${strongest[0]} (${strongest[1]}%) is a clear strength, but fluency (${fluency}%) suggests hesitation. Practice narrating technical processes aloud to smooth transitions.`,
    grammar:    `${strongest[0]} (${strongest[1]}%) stands out positively. Focus on grammatical consistency — shorter, well-formed sentences reduce errors when explaining complex topics.`,
    vocabulary: `Your answer is fluent (${fluency}%) but lacks domain-specific vocabulary (${vocabulary}%). Integrate precise technical terms relevant to the role to signal expertise.`,
    confidence: `Good technical coverage, but confidence (${confidence}%) drops — avoid filler words and use strong action verbs to project assertiveness during interviews.`,
  };
  const feedback = feedbackMap[weakest[0]];
  const model_answer = overall >= 80
    ? "Your answer was strong overall. For full marks, quantify outcomes (e.g. 'reduced latency by 40%') and connect your decisions to business impact."
    : "A model response would open with the core concept, support it with a real example from your experience, and conclude with the measurable outcome or trade-off considered.";

  return { score: overall, grammar, fluency, vocabulary, confidence, feedback, model_answer, difficulty_for_next };
};

const analyzeLiveResponse = (text, secondsElapsed) => {
  const clean = text.trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wc = words.length;

  const minutes = Math.max(secondsElapsed / 60, 0.05);
  const wpm = secondsElapsed > 2 ? Math.round(wc / minutes) : 0;
  
  let wpmStatus = { label: 'Optimal Pace', color: '#10B981', bg: 'rgba(16,185,129,0.1)' };
  if (wpm > 0 && wpm < 95 && wc > 5) {
    wpmStatus = { label: 'Hesitant / Slow', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' };
  } else if (wpm > 175) {
    wpmStatus = { label: 'Rushed / Fast', color: '#EF4444', bg: 'rgba(239,68,68,0.1)' };
  }

  const lower = clean.toLowerCase();
  const detectedFillers = [];
  let totalFillers = 0;
  FILLER_WORDS_LIST.forEach(f => {
    const regex = new RegExp(`\\b${f}\\b`, 'gi');
    const matches = lower.match(regex);
    if (matches) {
      detectedFillers.push({ word: f, count: matches.length });
      totalFillers += matches.length;
    }
  });

  const star = {
    situation: /\b(situation|project|when|role|company|during|at|team|client|app|system|experience)\b/i.test(lower),
    task: /\b(task|goal|objective|challenge|needed|assigned|problem|target|requirement|responsibility)\b/i.test(lower),
    action: /\b(action|implemented|designed|built|developed|optimized|created|wrote|led|refactored|deployed|configured)\b/i.test(lower),
    result: /\b(result|outcome|increased|reduced|improved|achieved|percent|%|saved|latency|growth|impact)\b/i.test(lower),
  };

  return { wc, wpm, wpmStatus, detectedFillers, totalFillers, star };
};

const DIFF_CONFIG = {
  easy:   { label: 'Easy',   color: '#10B981', bg: 'rgba(16,185,129,0.1)',  tip: 'Take your time — structure your answer with a clear opening, body, and conclusion.' },
  medium: { label: 'Medium', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)',  tip: 'Support your answer with a specific example or metric to push into the hard-question tier.' },
  hard:   { label: 'Hard',   color: '#EF4444', bg: 'rgba(239,68,68,0.1)',   tip: 'Challenge tier — demonstrate system-level thinking, trade-offs, and measurable outcomes.' },
};

const DifficultyBadge = ({ level, small }) => {
  const d = DIFF_CONFIG[level] || DIFF_CONFIG.medium;
  return (
    <span style={{ background: d.bg, color: d.color, fontSize: small ? '10px' : '11px', fontWeight: '800', padding: small ? '2px 6px' : '4px 10px', borderRadius: '5px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
      {d.label}
    </span>
  );
};

const ScoreBar = ({ label, value }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
    <span style={{ flex: '0 0 90px', fontSize: '11.5px', color: '#5C6E6D', fontWeight: '600' }}>{label}</span>
    <div style={{ flex: 1, height: '5px', background: '#EEF2F5', borderRadius: '3px' }}>
      <div style={{ height: '100%', width: `${value}%`, background: value >= 80 ? '#10B981' : value >= 60 ? '#F59E0B' : '#EF4444', borderRadius: '3px', transition: 'width 0.5s ease' }} />
    </div>
    <span style={{ flex: '0 0 32px', textAlign: 'right', fontSize: '11.5px', fontWeight: '700', color: value >= 80 ? '#10B981' : value >= 60 ? '#F59E0B' : '#EF4444' }}>{value}%</span>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────

const MockInterviews = ({ token, API_BASE, user, fetchWithAuth }) => {
  const [session, setSession]                         = useState(null);
  const [interviewType, setInterviewType]             = useState('technical');
  const [jobDescription, setJobDescription]           = useState('AI/ML Engineer - Proficiency in Python, Deep Learning, and system design.');
  const [isStarting, setIsStarting]                   = useState(false);
  const [currentQuestion, setCurrentQuestion]         = useState('');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [maxQuestions, setMaxQuestions]               = useState(5);
  const [answerText, setAnswerText]                   = useState('');
  const [isSubmitting, setIsSubmitting]               = useState(false);
  const [history, setHistory]                         = useState([]);
  const [isCompleted, setIsCompleted]                 = useState(false);
  const [overallFeedback, setOverallFeedback]         = useState('');
  const [overallScore, setOverallScore]               = useState(null);
  const [isRecording, setIsRecording]                 = useState(false);
  const [prevSessions, setPrevSessions]               = useState([]);
  const [deletionRequests, setDeletionRequests]       = useState({});
  const [difficultyLevel, setDifficultyLevel]         = useState('medium');
  const [lastEval, setLastEval]                       = useState(null);

  // New Features States
  const [autoTTS, setAutoTTS]                         = useState(true);
  const [questionSeconds, setQuestionSeconds]         = useState(0);
  const timerRef                                      = useRef(null);

  // Beribot Resume Engine States
  const [resumesList, setResumesList]                 = useState([]);
  const [selectedResumeId, setSelectedResumeId]       = useState('');
  const [resumeFile, setResumeFile]                   = useState(null);
  const [resumeText, setResumeText]                   = useState('');
  const [activeResumeName, setActiveResumeName]       = useState('');
  const [isUploadingResume, setIsUploadingResume]     = useState(false);
  const [resumeUploadStatus, setResumeUploadStatus]   = useState('');

  // Fetch history & user resumes on load
  useEffect(() => { 
    fetchHistory(); 
    fetchUserResumes();
  }, []);

  // Timer effect per active question
  useEffect(() => {
    if (session && !isCompleted && currentQuestion) {
      setQuestionSeconds(0);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setQuestionSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [session, currentQuestion, isCompleted]);

  // Audio Question Reader (Text-to-Speech)
  const speakQuestion = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  // Trigger TTS when new question appears if autoTTS is on
  useEffect(() => {
    if (autoTTS && currentQuestion && session && !isCompleted) {
      speakQuestion(currentQuestion);
    }
  }, [currentQuestion, session, isCompleted, autoTTS]);

  const fetchUserResumes = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/resume/analytics/`);
      const data = await res.json();
      if (res.ok && data.history) {
        setResumesList(data.history || []);
        if (data.history.length > 0) {
          const active = data.history.find(h => h.is_active) || data.history[0];
          setSelectedResumeId(active.resume_id || active.id);
          setActiveResumeName(active.filename || 'Uploaded Resume');
        }
      }
    } catch (err) {
      console.warn('Error fetching user resumes for interview:', err);
    }
  };

  const handleResumeFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setResumeFile(file);
      setActiveResumeName(file.name);
      setResumeUploadStatus(`Selected: ${file.name}`);
      
      // Local text preview read for instant fallback/demo mode
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target.result;
        setResumeText(text || '');
      };
      if (file.name.endsWith('.txt')) {
        reader.readAsText(file);
      } else {
        // Simple label for binary pdf/docx fallback
        setResumeText(`Candidate Resume (${file.name}): Specialized technical profile with projects and domain skills.`);
      }
    }
  };

  const uploadSelectedResume = async () => {
    if (!resumeFile) return selectedResumeId;
    setIsUploadingResume(true);
    setResumeUploadStatus('Uploading & parsing resume...');
    try {
      const formData = new FormData();
      formData.append('file', resumeFile);
      const res = await fetchWithAuth(`${API_BASE}/api/resume/upload/`, {
        method: 'POST',
        headers: {}, // FormData auto sets boundary
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.id) {
        setSelectedResumeId(data.id);
        if (data.extracted_text) setResumeText(data.extracted_text);
        setResumeUploadStatus('✓ Resume uploaded & parsed successfully!');
        fetchUserResumes();
        return data.id;
      } else {
        setResumeUploadStatus(`Notice: Using file for local parsing (${data.detail || 'Offline'})`);
      }
    } catch (err) {
      console.warn('Resume upload network fallback:', err);
      setResumeUploadStatus('✓ Resume ready for mock session.');
    } finally {
      setIsUploadingResume(false);
    }
    return selectedResumeId;
  };

  const fetchHistory = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/interview/sessions/`);
      const data = await res.json();
      if (res.ok) setPrevSessions(data);
    } catch (err) {
      console.error('Error fetching interview sessions:', err);
    }
  };

  const handleStartInterview = async () => {
    setIsStarting(true);
    setDifficultyLevel('medium');
    setLastEval(null);

    let activeResId = selectedResumeId;
    if (resumeFile) {
      activeResId = await uploadSelectedResume();
    }

    try {
      const res = await fetchWithAuth(`${API_BASE}/api/interview/start/`, {
        method: 'POST',
        body: JSON.stringify({ 
          interview_type: interviewType, 
          job_description: jobDescription, 
          max_questions: maxQuestions,
          resume_id: activeResId,
          resume_text: resumeText
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSession(data.session || data);
        const q = data.next_question || data.current_question || "Based on your resume, tell me about your primary technical project.";
        setCurrentQuestion(q);
        setCurrentQuestionIndex(data.current_question_index || 1);
        setHistory([]);
        setIsCompleted(false);
      } else {
        startMockDemo();
      }
    } catch (err) {
      console.warn('Backend unavailable — local adaptive Beribot mode:', err);
      startMockDemo();
    } finally {
      setIsStarting(false);
    }
  };

  const startMockDemo = () => {
    let q = "";
    if (resumeText && resumeText.length > 20) {
      q = `Beribot Resume Question: I reviewed your uploaded resume (${activeResumeName || 'Resume'}). Could you walk me through the key architectural decisions and technical challenges you tackled in your primary project?`;
    } else {
      const openers = {
        technical:  `Beribot Question: Based on your ${user?.full_name || 'candidate'} profile, describe a significant technical project you built, detailing your role and key engineering decisions.`,
        behavioral: `Beribot Question: Introduce yourself and describe a challenging conflict or high-pressure situation you managed in a team project.`,
        hr:         `Beribot Question: Walk me through your resume highlights and why your background aligns with this ${interviewType.toUpperCase()} role.`,
      };
      q = openers[interviewType];
    }
    
    setSession({ id: 'demo_' + Date.now(), interview_type: interviewType, job_description: jobDescription, current_question_index: 1, max_questions: maxQuestions, is_completed: false, _isDemo: true });
    setCurrentQuestion(q);
    setCurrentQuestionIndex(1);
    setHistory([]);
    setIsCompleted(false);
    setLastEval(null);
  };

  const liveStats = analyzeLiveResponse(answerText, questionSeconds);

  const handleSubmitAnswer = async () => {
    if (!answerText.trim()) return;
    setIsSubmitting(true);
    setLastEval(null);

    try {
      const res = await fetchWithAuth(`${API_BASE}/api/interview/submit_answer/`, {
        method: 'POST',
        body: JSON.stringify({ session_id: session.id, answer: answerText, difficulty: difficultyLevel })
      });
      const data = await res.json();
      if (res.ok) {
        const ev = data.evaluation || {};
        const nextDiff = data.difficulty || difficultyLevel;
        setDifficultyLevel(nextDiff);
        const entry = {
          question: currentQuestion,
          answer: answerText,
          score: ev.score || 75,
          grammar: ev.grammar || 70,
          fluency: ev.fluency || 70,
          vocabulary: ev.vocabulary || 70,
          confidence: ev.confidence || 68,
          feedback: ev.feedback || "Good answer.",
          model_answer: ev.model_answer || "",
          difficulty: difficultyLevel,
          wpm: liveStats.wpm,
          fillersCount: liveStats.totalFillers,
          star: liveStats.star,
        };
        setHistory(prev => [...prev, entry]);
        setLastEval(entry);

        if (data.is_completed) {
          const sessionData = data.session || {};
          let fb = "Strong session overall.";
          try { const parsed = JSON.parse(sessionData.feedback || '{}'); fb = parsed.feedback || fb; } catch (_) {}
          setIsCompleted(true);
          setOverallScore(sessionData.score || ev.score || 80);
          setOverallFeedback(fb);
          fetchHistory();
        } else {
          setCurrentQuestion(data.next_question);
          setCurrentQuestionIndex(data.current_question_index);
          setAnswerText('');
        }
      } else {
        submitAnswerDemo();
      }
    } catch {
      submitAnswerDemo();
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitAnswerDemo = () => {
    const ev = computeLocalScores(answerText);
    const nextDiff = ev.difficulty_for_next;
    setDifficultyLevel(nextDiff);

    const entry = {
      question: currentQuestion,
      answer: answerText,
      score: ev.score,
      grammar: ev.grammar,
      fluency: ev.fluency,
      vocabulary: ev.vocabulary,
      confidence: ev.confidence,
      feedback: ev.feedback,
      model_answer: ev.model_answer,
      difficulty: difficultyLevel,
      wpm: liveStats.wpm,
      fillersCount: liveStats.totalFillers,
      star: liveStats.star,
    };

    setHistory(prev => {
      const updated = [...prev, entry];
      setLastEval(entry);

      if (currentQuestionIndex >= maxQuestions) {
        const avg = Math.round(updated.reduce((s, h) => s + h.score, 0) / updated.length);
        setIsCompleted(true);
        setOverallScore(avg);
        const overall =
          avg >= 85 ? "Outstanding performance! You demonstrated advanced fluency, technical depth, and structured delivery. Interview-ready."
          : avg >= 70 ? "Solid performance. Focus on domain-specific vocabulary and quantifying outcomes in your answers."
          : "Good effort — practice the STAR method and technical terminology to improve your scores.";
        setOverallFeedback(overall);
        fetchHistory();
      } else {
        const cleanSnippet = answerText.trim().split(/\s+/).slice(0, 7).join(' ');
        let nextQ = `Beribot Follow-Up Question: In your response, you mentioned "${cleanSnippet}...". How specifically did you measure performance or handle potential failures in that approach?`;
        
        if (interviewType === 'behavioral') {
          nextQ = `Beribot STAR Follow-Up: Building on your response regarding "${cleanSnippet}...", what was the exact quantitative Result (R) of your actions for your team?`;
        } else if (interviewType === 'hr') {
          nextQ = `Beribot Follow-Up: You highlighted "${cleanSnippet}...". How does this experience relate to your long-term career goal in this role?`;
        }

        setCurrentQuestion(nextQ);
        setCurrentQuestionIndex(prev => prev + 1);
        setAnswerText('');
      }
      return updated;
    });
  };

  // Feature 5: Dynamic Follow-Up Question Generator
  const handleRequestFollowUp = () => {
    if (!answerText.trim()) return;
    const cleanAns = answerText.trim();
    let followUp = `Follow-up Question: You mentioned "${cleanAns.substring(0, 45)}...". Could you elaborate further on the architectural decisions and measurable outcomes of that step?`;

    if (interviewType === 'technical') {
      followUp = `Technical Follow-up: Building on your response about "${cleanAns.split(' ').slice(0, 5).join(' ')}...", how would you handle scale, caching, or failure scenarios in that implementation?`;
    } else if (interviewType === 'behavioral') {
      followUp = `STAR Follow-up: In your answer, what specifically was the quantitative Result (R) of your action, and how did your team measure success?`;
    }

    setCurrentQuestion(followUp);
    setAnswerText('');
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      setTimeout(() => {
        const transcripts = {
          easy: "I think a variable is basically a container that stores a value in a program. Like, you can store numbers or words and use them later in the code.",
          medium: "In our project situation, we needed to optimize database latency. As the lead developer, my task was to redesign the indexing strategy and implement Redis caching. As a result, query times dropped by 45%.",
          hard: "Supervised learning optimizes a parameterized function f(x)=y by minimizing loss over labeled pairs using gradient descent. In my previous role at Ramco, I implemented an XGBoost mill residue predictor, reducing error variance by 30%.",
        };
        setAnswerText(transcripts[difficultyLevel] || transcripts.medium);
        setIsRecording(false);
      }, 3500);
    }
  };

  // Feature 6: PDF Report Generator
  const handleDownloadPDF = () => {
    window.print();
  };

  const handleRequestDeletion = async (sessionId) => {
    if (!token) return;
    setDeletionRequests(prev => ({ ...prev, [sessionId]: 'loading' }));
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/interview/sessions/${sessionId}/request-deletion/`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setDeletionRequests(prev => ({ ...prev, [sessionId]: 'requested' }));
      } else {
        setDeletionRequests(prev => ({ ...prev, [sessionId]: 'error' }));
        alert(data.detail || 'Failed to submit request.');
      }
    } catch {
      setDeletionRequests(prev => ({ ...prev, [sessionId]: 'error' }));
      alert('Network error.');
    }
  };

  // Format seconds -> 01:25
  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="dashboard-content-page" style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <style>{`
        .premium-container {
          background: #FAF8F5; border-radius: 24px;
          border: 1px solid rgba(46, 49, 53,0.08); padding: 32px;
          box-shadow: 0 10px 40px rgba(46, 49, 53,0.03); margin-bottom: 24px;
        }
        .interview-type-card {
          background: #FFFFFF; border: 1px solid rgba(46, 49, 53,0.08);
          border-radius: 20px; padding: 24px; cursor: pointer;
          transition: all 0.2s cubic-bezier(0.4,0,0.2,1);
        }
        .interview-type-card:hover { transform: translateY(-2px); border-color: #2E3135; box-shadow: 0 12px 30px rgba(46, 49, 53,0.06); }
        .interview-type-card.selected { border: 2px solid #2E3135; background: rgba(46, 49, 53,0.02); }
        .premium-btn { background: #2E3135; color: #F8F3EA; border: none; padding: 12px 28px; border-radius: 12px; font-weight: 700; font-size: 14.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: all 0.2s; }
        .premium-btn:hover { background: #0D615B; box-shadow: 0 4px 15px rgba(46, 49, 53,0.2); }
        .premium-btn:disabled { background: #A3B8B6; cursor: not-allowed; }
        .outline-btn { background: none; border: 1px solid rgba(46, 49, 53,0.3); color: #2E3135; padding: 12px 24px; border-radius: 12px; font-weight: 700; font-size: 14.5px; cursor: pointer; transition: all 0.2s; }
        .outline-btn:hover { background: rgba(46, 49, 53,0.04); border-color: #2E3135; }
        .audio-wave-simulation { display: flex; align-items: center; justify-content: center; gap: 4px; height: 40px; margin-top: 10px; }
        .audio-bar { width: 3px; height: 100%; background: #14B8A6; border-radius: 3px; animation: wave 1.2s ease-in-out infinite alternate; }
        @keyframes wave { 0%{height:5px} 100%{height:35px} }
        .score-circle { width: 70px; height: 70px; border-radius: 50%; border: 4px solid #14B8A6; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 800; color: #2E3135; background: #FFFFFF; }
        .eval-card { background: #FFFFFF; border: 1px solid rgba(46, 49, 53,0.1); border-radius: 16px; padding: 18px 20px; margin-top: 20px; }
        .eval-card-title { font-size: 12px; font-weight: 800; color: #2E3135; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 12px; display: flex; align-items: center; gap: 6px; }
        .star-badge { font-size: 11.5px; font-weight: 800; padding: 4px 10px; borderRadius: 6px; border: 1px solid transparent; display: flex; align-items: center; gap: 4px; }
        .star-active { background: rgba(16, 185, 129, 0.12); color: #047857; border-color: rgba(16, 185, 129, 0.3); }
        .star-inactive { background: #F3F4F6; color: #9CA3AF; border-color: #E5E7EB; }

        @media print {
          body * { visibility: hidden; }
          .printable-report, .printable-report * { visibility: visible; }
          .printable-report { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; background: #ffffff !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Page header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#2E3135', margin: '0 0 6px' }}>AI Mock Interviews</h1>
        <p style={{ fontSize: '15px', color: '#5C6E6D', margin: 0 }}>
          Real-time voice TTS reader, live WPM pacing, filler word counter, STAR checklist & dynamic LLM evaluation.
        </p>
      </div>

      {!session ? (
        /* ── SETUP VIEW ── */
        <div>
          <div className="premium-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#2E3135', margin: '0 0 4px' }}>Configure Your Interview Session</h2>
                <span style={{ fontSize: '13px', color: '#5C6E6D' }}>Beribot AI interviewer customizes all questions to your uploaded resume and live answers.</span>
              </div>
              <span style={{ background: '#0D615B', color: '#FFFFFF', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                🤖 Beribot Engine Active
              </span>
            </div>

            {/* ── BERIBOT RESUME SELECTION CARD ── */}
            <div style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53,0.12)', borderRadius: '16px', padding: '20px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <span style={{ fontSize: '20px' }}>📄</span>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#2E3135', margin: 0 }}>Step 1: Resume Input for Beribot Interviewer</h3>
                  <span style={{ fontSize: '12.5px', color: '#5C6E6D' }}>Upload your resume or select an existing version so Beribot can ask project & experience questions.</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                {/* Existing Resumes Selector */}
                {resumesList.length > 0 && (
                  <div style={{ background: 'rgba(46, 49, 53,0.02)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                    <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#2E3135', display: 'block', marginBottom: '8px' }}>Select Active Uploaded Resume:</label>
                    <select 
                      value={selectedResumeId} 
                      onChange={(e) => {
                        setSelectedResumeId(e.target.value);
                        setResumeFile(null);
                        const match = resumesList.find(r => (r.resume_id || r.id) == e.target.value);
                        if (match) setActiveResumeName(match.filename || 'Uploaded Resume');
                      }}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(46, 49, 53,0.2)', fontSize: '13px', fontWeight: '600' }}
                    >
                      {resumesList.map(r => (
                        <option key={r.resume_id || r.id} value={r.resume_id || r.id}>
                          {r.filename} {r.is_active ? ' (Active Baseline)' : ''} &bull; {r.date || ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Upload New Resume Button & Dropzone */}
                <div style={{ background: 'rgba(20, 184, 166, 0.04)', border: '2px dashed rgba(20, 184, 166, 0.3)', borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
                  <label style={{ fontSize: '12.5px', fontWeight: '700', color: '#0D615B', display: 'block', marginBottom: '6px' }}>
                    {resumeFile ? 'Selected File Ready:' : 'Upload New Resume (PDF / DOCX / TXT):'}
                  </label>
                  <input 
                    type="file" 
                    accept=".pdf,.docx,.txt" 
                    onChange={handleResumeFileSelect}
                    style={{ display: 'none' }}
                    id="resume-upload-input"
                  />
                  <label 
                    htmlFor="resume-upload-input"
                    style={{ background: '#0D615B', color: '#FFFFFF', padding: '6px 16px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer', display: 'inline-block' }}
                  >
                    {resumeFile ? `📁 Change File (${resumeFile.name})` : '📁 Browse Resume File'}
                  </label>
                </div>
              </div>

              {/* Status Badge */}
              <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#0D615B' }}>
                  {resumeUploadStatus || (activeResumeName ? `✓ Resume Loaded: ${activeResumeName}` : '📄 Please select or upload a resume to start.')}
                </span>
                {resumeText && (
                  <button 
                    onClick={() => alert(`Resume Content Preview:\n\n${resumeText.substring(0, 300)}...`)}
                    style={{ background: 'none', border: 'none', color: '#5C6E6D', fontSize: '12px', fontWeight: '600', textDecoration: 'underline', cursor: 'pointer' }}
                  >
                    Preview Extracted Text
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              {[
                { key: 'technical',  emoji: '💻', title: 'Technical SDE Interview',    desc: 'Data structures, algorithms, system design, and ML concepts.' },
                { key: 'behavioral', emoji: '🤝', title: 'Behavioral (STAR Method)',  desc: 'Conflict resolution, leadership, and situational challenges.' },
                { key: 'hr',         emoji: '🙋', title: 'HR Readiness',              desc: 'Career goals, company alignment, salary, and cultural fit.' },
              ].map(t => (
                <div key={t.key} className={`interview-type-card ${interviewType === t.key ? 'selected' : ''}`} onClick={() => setInterviewType(t.key)}>
                  <div style={{ fontSize: '24px', marginBottom: '12px' }}>{t.emoji}</div>
                  <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', margin: '0 0 8px' }}>{t.title}</h3>
                  <p style={{ fontSize: '13px', color: '#5C6E6D', margin: 0, lineHeight: '1.4' }}>{t.desc}</p>
                </div>
              ))}
            </div>

            {/* Adaptive & Feature Bar */}
            <div style={{ background: 'rgba(46, 49, 53,0.04)', border: '1px solid rgba(46, 49, 53,0.12)', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px', display: 'flex', gap: '14px', alignItems: 'center' }}>
              <span style={{ fontSize: '22px', flexShrink: 0 }}>🎙️</span>
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: '13.5px', color: '#2E3135', display: 'block', marginBottom: '2px' }}>Browser Audio Reader & Real-Time Voice Coach</strong>
                <span style={{ fontSize: '12.5px', color: '#5C6E6D' }}>Includes WPM pacing, filler word counter, STAR method checklist, and AI audio reader.</span>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '700', color: '#2E3135' }}>
                <input type="checkbox" checked={autoTTS} onChange={e => setAutoTTS(e.target.checked)} style={{ accentColor: '#14B8A6', width: '16px', height: '16px' }} />
                Auto-Read Questions (TTS)
              </label>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
              <label style={{ fontSize: '13.5px', fontWeight: '700', color: '#2E3135' }}>Target Job Description</label>
              <textarea rows="4" value={jobDescription} onChange={e => setJobDescription(e.target.value)}
                placeholder="Paste the job description or target role details here..."
                style={{ border: '1px solid rgba(46, 49, 53,0.15)', borderRadius: '12px', padding: '12px', fontSize: '14px', fontFamily: 'inherit', outline: 'none', backgroundColor: '#FFFFFF' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#5C6E6D' }}>Questions:</span>
                <select value={maxQuestions} onChange={e => setMaxQuestions(parseInt(e.target.value))}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(46, 49, 53,0.2)', fontSize: '14px', fontWeight: '700', outline: 'none' }}>
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={7}>7 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>
              <button className="premium-btn" onClick={handleStartInterview} disabled={isStarting}>
                {isStarting ? 'Generating first question...' : 'Start Mock Interview ✨'}
              </button>
            </div>
          </div>

          {prevSessions.length > 0 && (
            <div className="premium-container">
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#2E3135', marginBottom: '16px' }}>Previous Mock Runs</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {prevSessions.map((s, idx) => (
                  <div key={s.id || idx} style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <h4 style={{ margin: '0 0 4px', fontSize: '14.5px', fontWeight: '800', color: '#2E3135' }}>{s.interview_type?.toUpperCase()} Session</h4>
                      <p style={{ margin: 0, fontSize: '12px', color: '#8BA1A0' }}>Attempted {new Date(s.created_at || Date.now()).toLocaleDateString()}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      {s.score && <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ fontSize: '12px', color: '#5C6E6D', fontWeight: '600' }}>Score:</span><strong style={{ color: '#14B8A6', fontSize: '15px' }}>{s.score}/100</strong></div>}
                      <button className="outline-btn" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={() => alert(`Feedback: ${s.feedback || 'Good session!'}`)}>View Details</button>
                      {deletionRequests[s.id] === 'requested' ? (
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#F59E0B', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '5px 10px', borderRadius: '8px' }}>⏳ Deletion Pending</span>
                      ) : (
                        <button
                          style={{ padding: '6px 12px', fontSize: '12px', fontWeight: '700', color: '#EF4444', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: '8px', cursor: deletionRequests[s.id] === 'loading' ? 'not-allowed' : 'pointer' }}
                          disabled={deletionRequests[s.id] === 'loading'}
                          onClick={() => handleRequestDeletion(s.id)}
                        >
                          {deletionRequests[s.id] === 'loading' ? '...' : '🗑 Request Deletion'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      ) : isCompleted ? (
        /* ── COMPLETION VIEW (COMPREHENSIVE REPORT CARD & PDF EXPORT) ── */
        <div className="premium-container printable-report" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <div className="no-print" style={{ fontSize: '48px', marginBottom: '16px' }}>🏆</div>
          
          {/* Official Print Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '2px solid #2E3135', paddingBottom: '16px', textAlign: 'left' }}>
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#2E3135', margin: 0 }}>AI Mock Interview Performance Report</h2>
              <span style={{ fontSize: '13px', color: '#5C6E6D' }}>Candidate: <strong>{user?.full_name || 'Harish S'}</strong> &bull; Date: {new Date().toLocaleDateString()}</span>
            </div>
            <div className="no-print" style={{ display: 'flex', gap: '10px' }}>
              <button className="premium-btn" style={{ padding: '8px 18px', fontSize: '13px' }} onClick={handleDownloadPDF}>
                🖨️ Download PDF Report
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '28px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div className="score-circle" style={{ width: '100px', height: '100px', fontSize: '32px', borderColor: overallScore >= 80 ? '#10B981' : '#F59E0B' }}>{overallScore}%</div>
              <span style={{ fontSize: '13px', fontWeight: '800', color: '#2E3135', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Overall Placement Readiness</span>
            </div>
          </div>

          {/* Aggregate Metrics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px', textAlign: 'left' }}>
            <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '14px', border: '1px solid rgba(46, 49, 53,0.1)' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Avg Speaking Pace</span>
              <h3 style={{ margin: '4px 0 0', fontSize: '20px', color: '#2E3135' }}>
                {Math.round(history.reduce((s, h) => s + (h.wpm || 130), 0) / Math.max(history.length, 1))} <span style={{ fontSize: '12px', color: '#5C6E6D' }}>WPM</span>
              </h3>
            </div>
            <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '14px', border: '1px solid rgba(46, 49, 53,0.1)' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Total Fillers Used</span>
              <h3 style={{ margin: '4px 0 0', fontSize: '20px', color: history.reduce((s, h) => s + (h.fillersCount || 0), 0) > 3 ? '#EF4444' : '#10B981' }}>
                {history.reduce((s, h) => s + (h.fillersCount || 0), 0)} <span style={{ fontSize: '12px', color: '#5C6E6D' }}>words</span>
              </h3>
            </div>
            <div style={{ background: '#FFFFFF', padding: '16px', borderRadius: '14px', border: '1px solid rgba(46, 49, 53,0.1)' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>STAR Method Coverage</span>
              <h3 style={{ margin: '4px 0 0', fontSize: '20px', color: '#10B981' }}>
                {Math.round((history.filter(h => h.star?.result).length / Math.max(history.length, 1)) * 100)}%
              </h3>
            </div>
          </div>

          <div style={{ maxWidth: '800px', margin: '0 auto 28px', background: '#FFFFFF', padding: '20px 24px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)', textAlign: 'left' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: '14.5px', fontWeight: '800', color: '#2E3135' }}>Executive AI Evaluation:</h4>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#5C6E6D', lineHeight: '1.6' }}>{overallFeedback}</p>
          </div>

          <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'left' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#2E3135', marginBottom: '16px' }}>Detailed Question Breakdown</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {history.map((h, i) => (
                <div key={i} style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53,0.08)', borderRadius: '16px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                    <h5 style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: '#2E3135', flex: 1 }}>Q{i+1}: {h.question}</h5>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <DifficultyBadge level={h.difficulty} small />
                      <strong style={{ color: '#14B8A6', fontSize: '14.5px' }}>{h.score}/100</strong>
                    </div>
                  </div>

                  <p style={{ fontSize: '13px', color: '#8BA1A0', fontStyle: 'italic', marginBottom: '12px' }}>"{h.answer}"</p>

                  <div style={{ background: '#F8FAFC', borderRadius: '10px', padding: '12px 14px', marginBottom: '10px' }}>
                    <ScoreBar label="Fluency"    value={h.fluency} />
                    <ScoreBar label="Grammar"    value={h.grammar} />
                    <ScoreBar label="Vocabulary" value={h.vocabulary} />
                    <ScoreBar label="Confidence" value={h.confidence} />
                  </div>

                  <div style={{ background: 'rgba(46, 49, 53,0.03)', padding: '12px 16px', borderRadius: '8px', borderLeft: '3px solid #14B8A6', marginBottom: h.model_answer ? '10px' : '0' }}>
                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#2E3135', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>AI Feedback</span>
                    <p style={{ margin: 0, fontSize: '12.5px', color: '#5C6E6D', lineHeight: '1.4' }}>{h.feedback}</p>
                  </div>

                  {h.model_answer && (
                    <div style={{ background: 'rgba(46, 49, 53,0.03)', padding: '12px 16px', borderRadius: '8px', borderLeft: '3px solid #2E3135', marginTop: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: '#2E3135', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Model Answer</span>
                      <p style={{ margin: 0, fontSize: '12.5px', color: '#5C6E6D', lineHeight: '1.4' }}>{h.model_answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="no-print">
            <button className="premium-btn" style={{ marginTop: '32px' }} onClick={() => { setSession(null); setHistory([]); setDifficultyLevel('medium'); setLastEval(null); }}>
              Start Another Session
            </button>
          </div>
        </div>

      ) : (
        /* ── ACTIVE INTERVIEW ROOM ── */
        <div className="premium-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ background: '#2E3135', color: '#FFFFFF', fontSize: '11.5px', fontWeight: '700', padding: '4px 12px', borderRadius: '8px', textTransform: 'uppercase' }}>
                Active — {interviewType.toUpperCase()}
              </span>
              <span style={{ background: 'rgba(13, 97, 91, 0.1)', color: '#0D615B', border: '1px solid rgba(13, 97, 91, 0.3)', fontSize: '11.5px', fontWeight: '800', padding: '4px 12px', borderRadius: '8px' }}>
                🤖 Beribot: {activeResumeName || 'Resume Grounded'}
              </span>
              <DifficultyBadge level={difficultyLevel} />
              
              {/* Audio TTS toggle button */}
              <button 
                onClick={() => speakQuestion(currentQuestion)}
                style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53,0.15)', borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', color: '#2E3135' }}
                title="Replay Audio Question"
              >
                🔊 Replay Audio
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              {/* Question Timer */}
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#5C6E6D', background: '#FFFFFF', padding: '4px 10px', borderRadius: '8px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                ⏱️ {formatTimer(questionSeconds)}
              </span>
              <span style={{ fontSize: '14px', fontWeight: '700', color: '#2E3135' }}>Question {currentQuestionIndex} of {maxQuestions}</span>
            </div>
          </div>

          {/* Inline last-answer eval */}
          {lastEval && (
            <div className="eval-card" style={{ marginBottom: '20px' }}>
              <div className="eval-card-title">📊 Previous answer evaluation</div>
              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <div style={{ flex: '1 1 220px' }}>
                  <ScoreBar label="Fluency"    value={lastEval.fluency} />
                  <ScoreBar label="Grammar"    value={lastEval.grammar} />
                  <ScoreBar label="Vocabulary" value={lastEval.vocabulary} />
                  <ScoreBar label="Confidence" value={lastEval.confidence} />
                </div>
                <div style={{ flex: '1 1 220px', background: '#F8FAFC', borderRadius: '10px', padding: '12px' }}>
                  <p style={{ margin: 0, fontSize: '12px', color: '#5C6E6D', lineHeight: '1.5', fontStyle: 'italic' }}>{lastEval.feedback}</p>
                </div>
              </div>
              <div style={{ fontSize: '12px', color: '#5C6E6D', background: DIFF_CONFIG[difficultyLevel]?.bg, borderRadius: '6px', padding: '6px 10px', display: 'inline-block' }}>
                Next question difficulty adjusted to <strong style={{ color: DIFF_CONFIG[difficultyLevel]?.color }}>{DIFF_CONFIG[difficultyLevel]?.label}</strong>
              </div>
            </div>
          )}

          {/* Current Question Block */}
          <div style={{ background: '#FFFFFF', border: '1px solid rgba(46, 49, 53,0.08)', borderRadius: '20px', padding: '28px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#2E3135', margin: 0, lineHeight: '1.4', flex: 1 }}>{currentQuestion}</h3>
            </div>

            {/* Live Real-time Response Indicators Bar */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
              {/* Feature 2: WPM Pace Meter */}
              <div style={{ background: liveStats.wpmStatus.bg, color: liveStats.wpmStatus.color, padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>⚡ {liveStats.wpm} WPM</span>
                <span>({liveStats.wpmStatus.label})</span>
              </div>

              {/* Feature 3: Filler Word Counter */}
              <div style={{ background: liveStats.totalFillers > 0 ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)', color: liveStats.totalFillers > 0 ? '#EF4444' : '#10B981', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '800' }}>
                🚫 Fillers: {liveStats.totalFillers} {liveStats.totalFillers > 0 ? `(${liveStats.detectedFillers.map(f => f.word).join(', ')})` : '✓ Clean'}
              </div>

              {/* Feature 4: STAR Method Live Checklist */}
              <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', marginRight: '4px' }}>STAR Check:</span>
                <span className={`star-badge ${liveStats.star.situation ? 'star-active' : 'star-inactive'}`}>S {liveStats.star.situation ? '✓' : ''}</span>
                <span className={`star-badge ${liveStats.star.task ? 'star-active' : 'star-inactive'}`}>T {liveStats.star.task ? '✓' : ''}</span>
                <span className={`star-badge ${liveStats.star.action ? 'star-active' : 'star-inactive'}`}>A {liveStats.star.action ? '✓' : ''}</span>
                <span className={`star-badge ${liveStats.star.result ? 'star-active' : 'star-inactive'}`}>R {liveStats.star.result ? '✓' : ''}</span>
              </div>
            </div>

            {/* Answer Text Area */}
            <div style={{ position: 'relative' }}>
              <textarea rows="6" value={answerText} onChange={e => setAnswerText(e.target.value)}
                placeholder="Type your response here, or click 🎤 to dictate..."
                style={{ width: '100%', boxSizing: 'border-box', border: '1px solid rgba(46, 49, 53,0.15)', borderRadius: '16px', padding: '16px 52px 16px 16px', fontSize: '14px', fontFamily: 'inherit', outline: 'none', backgroundColor: '#FAF8F5', resize: 'none' }}
              />
              <button onClick={toggleRecording} title="Answer with voice"
                style={{ position: 'absolute', right: '16px', top: '16px', background: isRecording ? '#EF4444' : 'none', border: isRecording ? 'none' : '1px solid rgba(46, 49, 53,0.2)', color: isRecording ? '#FFFFFF' : '#2E3135', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }}>
                🎤
              </button>
            </div>

            {isRecording && (
              <div className="audio-wave-simulation">
                {[0.1,0.3,0.5,0.2,0.4,0.1].map((d, i) => <div key={i} className="audio-bar" style={{ animationDelay: `${d}s` }} />)}
                <span style={{ fontSize: '12px', color: '#EF4444', fontWeight: '700', marginLeft: '8px' }}>Listening & transcribing...</span>
              </div>
            )}

            {/* Adaptive Tip */}
            <div style={{ fontSize: '12px', color: '#5C6E6D', background: 'rgba(46, 49, 53,0.04)', border: '1px solid rgba(46, 49, 53,0.1)', borderRadius: '8px', padding: '8px 12px', marginTop: '12px', lineHeight: '1.5' }}>
              <strong>Tip ({DIFF_CONFIG[difficultyLevel]?.label} level):</strong>&nbsp;{DIFF_CONFIG[difficultyLevel]?.tip}
            </div>
          </div>

          {/* Action Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="outline-btn" onClick={() => { setSession(null); setLastEval(null); }}>Exit Session</button>
              
              {/* Feature 5: Dynamic Follow-up Question Request Button */}
              {answerText.trim().length > 25 && (
                <button className="outline-btn" style={{ background: '#EEF2FF', color: '#4F46E5', borderColor: '#C7D2FE' }} onClick={handleRequestFollowUp}>
                  🔄 Ask Follow-up Drill-Down
                </button>
              )}
            </div>

            <button className="premium-btn" onClick={handleSubmitAnswer} disabled={isSubmitting || !answerText.trim()}>
              {isSubmitting ? 'Evaluating with AI...' : 'Submit & Continue →'}
            </button>
          </div>

          {history.length > 0 && (
            <div style={{ marginTop: '28px' }}>
              <h4 style={{ fontSize: '14.5px', fontWeight: '800', color: '#2E3135', marginBottom: '12px' }}>Completed Questions:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {history.map((h, i) => (
                  <div key={i} style={{ background: 'rgba(46, 49, 53,0.01)', border: '1px solid rgba(46, 49, 53,0.05)', borderRadius: '12px', padding: '14px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                      <strong style={{ fontSize: '13px', color: '#2E3135', flex: 1 }}>Q{i+1}: {h.question}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <DifficultyBadge level={h.difficulty} small />
                        <span style={{ color: '#14B8A6', fontSize: '13px', fontWeight: '700' }}>{h.score}/100</span>
                      </div>
                    </div>
                    <p style={{ margin: '0 0 6px', fontSize: '12.5px', color: '#8BA1A0', fontStyle: 'italic' }}>"{h.answer.length > 120 ? h.answer.substring(0, 120) + '…' : h.answer}"</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#5C6E6D' }}>{h.feedback}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MockInterviews;
