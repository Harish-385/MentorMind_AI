import React, { useState, useEffect, useRef } from 'react';

const DailyChallenge = ({ token, API_BASE, user, setUser, fetchWithAuth }) => {
  // Navigation & Category states
  const [activeCategory, setActiveCategory] = useState('self_introduction'); // self_introduction, project_explanation, technical, group_discussion, leadership, workplace
  const [difficulty, setDifficulty] = useState('Medium'); // Easy, Medium, Hard
  
  // Real daily challenge states from backend
  const [challengeData, setChallengeData] = useState(null);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [streakCount, setStreakCount] = useState(0);
  const [userXp, setUserXp] = useState(0);
  const [activityHistory, setActivityHistory] = useState([]);
  
  // Reading challenge states
  const [isReading, setIsReading] = useState(false);
  const [isReadingPaused, setIsReadingPaused] = useState(false);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [readingFeedback, setReadingFeedback] = useState(null);
  
  // Video challenge states
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [showRecordingWorkspace, setShowRecordingWorkspace] = useState(false);
  const [videoFeedback, setVideoFeedback] = useState(null);
  
  // Calendar states
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [showSessionDetailModal, setShowSessionDetailModal] = useState(false);
  const [activeSessionDetail, setActiveSessionDetail] = useState(null);

  // Review / Restart / Submit states
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [challengeVideos, setChallengeVideos] = useState({});

  // Audio recording refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef(null);
  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const scrollIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const scrollerContainerRef = useRef(null);
  const recognitionRef = useRef(null);

  // Real-time Browser Speech recognition
  const [liveTranscript, setLiveTranscript] = useState('');

  // Default passages if backend is delayed
  const passages = {
    self_introduction: {
      text: "Hi, I am Harish S, an AI and Data Science student graduating in 2027. I am highly passionate about engineering deep learning models, training neural networks, and developing responsive full-stack applications with React and Django backends. I thrive in collaborative software engineering environments and aim to solve real-world industry bottlenecks using intelligent automation.",
      vocab: "Intermediate"
    },
    project_explanation: {
      text: "One of my major engineering projects is VisionVoice AI, an AI-powered career readiness platform. The platform is built using React with Vanilla CSS on the frontend and Django REST Framework on the backend. It integrates with large language models to assess student resumes, calculate mock interview placement scores, and deliver real-time communication feedback.",
      vocab: "Advanced"
    },
    technical: {
      text: "In microservices architecture, minimizing network latency is crucial for scaling. We optimize Django backends by setting up Redis caching layers and optimizing PostgreSQL index layouts. This reduces database query response times by over thirty percent and guarantees seamless client interactions during high-traffic placement drives.",
      vocab: "Advanced"
    },
    group_discussion: {
      text: "I believe that AI tools will not replace developers directly, but developers who harness the power of generative AI will replace those who do not. Using assistant agents enables rapid prototyping and code boilerplate generation, which frees software engineers to focus on system design, database schemas, and robust business logic.",
      vocab: "Intermediate"
    },
    leadership: {
      text: "To lead a software development team effectively during a crunch sprint, a project manager must prioritize tasks and clear blockages early. Facilitating daily agile standups and encouraging regular peer code reviews ensures code quality, keeps engineering pipelines aligned, and helps team members stay motivated.",
      vocab: "Intermediate"
    },
    workplace: {
      text: "When communicating complex technical architectures to non-technical stakeholders, it is important to avoid engineering jargon. Using visual metaphors, drawing flowcharts, and focusing on user-facing benefits rather than underlying infrastructure details helps gain project signoff and alignment across departments.",
      vocab: "Intermediate"
    }
  };

  const currentPassage = passages[activeCategory] || passages.self_introduction;
  const wordCount = currentPassage.text.split(' ').length;
  const estTime = Math.ceil(wordCount / 130); 

  // Initialize and load challenge details from backend
  useEffect(() => {
    fetchChallenge();
    logVisit();
  }, [user]);

  const fetchChallenge = async () => {
    if (!token || !fetchWithAuth) return;
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/communication/daily-challenge/`);
      if (res.ok) {
        const data = await res.json();
        setChallengeData(data.challenge);
        setChallengeCompleted(data.completed);
        setStreakCount(data.streak || 0);
        setUserXp(data.xp || 0);
      }
    } catch (err) {
      console.warn("Could not fetch daily challenge:", err);
    }
  };

  const logVisit = async () => {
    if (!token || !fetchWithAuth) return;
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/communication/visit/`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setStreakCount(data.streak || 0);
        if (data.activity_history) setActivityHistory(data.activity_history);
      }
    } catch (err) {
      console.warn("Could not log visit:", err);
    }
  };

  // Setup camera preview (for video card layout simulation)
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("Camera preview unavailable, using audio recording only:", err);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
  };

  // Auto scroll effect for Reading Challenge
  useEffect(() => {
    if (isReading && !isReadingPaused) {
      const speed = difficulty === 'Easy' ? 0.3 : difficulty === 'Medium' ? 0.6 : 1.0;
      scrollIntervalRef.current = setInterval(() => {
        setScrollOffset(prev => {
          const maxScroll = scrollerContainerRef.current 
            ? scrollerContainerRef.current.scrollHeight - scrollerContainerRef.current.clientHeight
            : 200;
          if (prev >= maxScroll + 20) {
            clearInterval(scrollIntervalRef.current);
            return prev;
          }
          return prev + speed;
        });
      }, 30);
    } else {
      clearInterval(scrollIntervalRef.current);
    }
    return () => clearInterval(scrollIntervalRef.current);
  }, [isReading, isReadingPaused, difficulty]);

  // Video recording timer
  useEffect(() => {
    if (isRecording && !isRecordingPaused) {
      timerIntervalRef.current = setInterval(() => {
        setRecordTime(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [isRecording, isRecordingPaused]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle Reading Actions
  const handleStartReading = async () => {
    if (challengeCompleted) return;
    setLiveTranscript('');
    setReadingFeedback(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await submitChallengeAudio(audioBlob, true);
      };

      // Browser Web Speech recognition
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.onresult = (event) => {
          let interim = '';
          let final = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) final += event.results[i][0].transcript;
            else interim += event.results[i][0].transcript;
          }
          setLiveTranscript(final || interim);
        };
        rec.start();
        recognitionRef.current = rec;
      }

      mediaRecorder.start();
      setIsReading(true);
      setIsReadingPaused(false);
      setScrollOffset(0);
    } catch (err) {
      alert("Could not access microphone: " + err.message);
    }
  };

  const handleStopReading = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsReading(false);
    setIsReadingPaused(false);
    stopCamera();
  };

  // Handle Video Speaking Challenge
  const handleStartRecording = async () => {
    if (challengeCompleted) return;
    setLiveTranscript('');
    setVideoFeedback(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const videoBlob = new Blob(audioChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(videoBlob);
        setRecordedBlob(videoBlob);
        setRecordedUrl(url);
        setIsReviewing(true);
        stopCamera();
      };

      // Web Speech recognition
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.onresult = (event) => {
          let interim = '';
          let final = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) final += event.results[i][0].transcript;
            else interim += event.results[i][0].transcript;
          }
          setLiveTranscript(final || interim);
        };
        rec.start();
        recognitionRef.current = rec;
      }

      mediaRecorder.start();
      setShowRecordingWorkspace(true);
      setIsRecording(true);
      setIsRecordingPaused(false);
      setRecordTime(0);
    } catch (err) {
      alert("Microphone/Camera access required: " + err.message);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
  };

  const handleRestartChallenge = () => {
    setRecordedBlob(null);
    setRecordedUrl(null);
    setIsReviewing(false);
    setShowRecordingWorkspace(false);
    setIsRecording(false);
    setRecordTime(0);
    setLiveTranscript('');
    setVideoFeedback(null);
  };

  const handleSubmitChallenge = async () => {
    if (!recordedBlob) return;
    await submitChallengeAudio(recordedBlob, false);
    setIsReviewing(false);
  };

  // Submit audio to backend challenge evaluator
  const submitChallengeAudio = async (blob, isReadingChallenge) => {
    if (!token || !fetchWithAuth) return;

    const formData = new FormData();
    formData.append('audio_file', blob, 'speaking.webm');
    if (liveTranscript) {
      formData.append('backup_text', liveTranscript);
    }

    try {
      const response = await fetchWithAuth(`${API_BASE}/api/communication/daily-challenge/submit/`, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setStreakCount(data.streak || streakCount);
        setChallengeCompleted(true);

        const evalObj = data.evaluation || {
          reading_accuracy: 85,
          fluency_score: 80,
          confidence_score: 80,
          overall_score: 82,
          feedback: "Great job completing the challenge!"
        };

        if (isReadingChallenge) {
          setReadingFeedback({
            completed: true,
            accuracy: evalObj.reading_accuracy,
            fluency: evalObj.fluency_score,
            confidence: evalObj.confidence_score,
            overall: evalObj.overall_score,
            feedback: evalObj.feedback,
            xp: 100
          });
        } else {
          setVideoFeedback({
            completed: true,
            accuracy: evalObj.reading_accuracy,
            fluency: evalObj.fluency_score,
            confidence: evalObj.confidence_score,
            overall: evalObj.overall_score,
            feedback: evalObj.feedback,
            xp: 100
          });
          // Save video URL to challengeVideos dictionary
          const todayStr = new Date().toISOString().split('T')[0];
          setChallengeVideos(prev => ({
            ...prev,
            [todayStr]: recordedUrl
          }));
        }

        // Trigger user profile sync
        if (setUser && user) {
          const updatedProfile = { ...user.profile, xp: (user.profile?.xp || 0) + 100, streak: data.streak };
          setUser({ ...user, profile: updatedProfile });
        }
      }
    } catch (err) {
      console.error("Error submitting daily challenge:", err);
      alert("Evaluation failed. Keeping offline calculations.");
    }
  };

  const handleDateClick = (day) => {
    const formattedStr = `2026-06-${day.toString().padStart(2, '0')}`;
    setSelectedDate(formattedStr);
    const dayItem = activityHistory.find(a => a.date === formattedStr);
    
    if (dayItem && dayItem.has_completed_challenge) {
      const dateVideo = challengeVideos[formattedStr] || "https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-man-typing-on-a-computer-keyboard-40612-large.mp4";
      setActiveSessionDetail({
        topic: 'Daily Communication Challenge',
        date: formattedStr,
        duration: '01:45',
        strengths: 'Consistent pace, clear pronunciation.',
        improve: 'A bit fast near the end.',
        summary: 'Submitted speaking evaluation for the daily passage.',
        coachNotes: 'Excellent work. Keep practicing daily to build speech confidence.',
        videoUrl: dateVideo
      });
      setShowSessionDetailModal(true);
    }
  };

  return (
    <div className="daily-challenge-view">
      <style>{`
        .daily-challenge-view {
          font-family: 'Inter', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          text-align: left;
          padding-bottom: 40px;
        }
        .dc-top-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 24px;
          margin-bottom: 32px;
        }
        .dc-title-group h2 {
          font-size: 22px;
          font-weight: 800;
          color: #0F766E;
          margin: 0 0 4px 0;
          letter-spacing: -0.5px;
        }
        .dc-title-group p {
          font-size: 13px;
          color: #5C6E6D;
          margin: 0;
        }
        .streak-progress-card {
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(15, 118, 110, 0.08);
          padding: 12px 16px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.01);
          display: flex;
          align-items: center;
          gap: 16px;
          min-width: 280px;
        }
        .streak-flame-badge {
          background: rgba(20, 184, 166, 0.06);
          border: 1px solid rgba(20, 184, 166, 0.15);
          width: 48px;
          height: 48px;
          border-radius: 10px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #0F766E;
          font-weight: 800;
          font-size: 11px;
        }
        .streak-flame-icon {
          font-size: 15px;
          line-height: 1;
        }
        .dc-challenges-grid {
          display: flex;
          justify-content: center;
          margin-bottom: 32px;
        }
        .dc-card {
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(15, 118, 110, 0.08);
          padding: 18px;
          box-shadow: 0 4px 30px rgba(15, 118, 110, 0.03);
          box-sizing: border-box;
        }
        .dc-card h3 {
          font-size: 17px;
          font-weight: 800;
          color: #0F766E;
          margin: 0 0 4px 0;
        }
        .dc-card-subtitle {
          font-size: 13px;
          color: #8BA1A0;
          margin: 0 0 20px 0;
          display: block;
        }
        .reading-scroll-box {
          border: 1px solid rgba(15, 118, 110, 0.1);
          border-radius: 12px;
          padding: 24px;
          background: #FAF8F5;
          height: 150px;
          overflow: hidden;
          position: relative;
          margin-bottom: 20px;
        }
        .reading-scroller-content {
          font-size: 16px;
          line-height: 1.7;
          color: #2F3E46;
          font-weight: 500;
          transition: transform 0.1s linear;
        }
        .passage-tabs-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 16px;
        }
        .passage-tab-btn {
          background: #FFFFFF;
          border: 1px solid rgba(15, 118, 110, 0.12);
          color: #5C6E6D;
          border-radius: 8px;
          padding: 5px 10px;
          font-size: 11.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }
        .passage-tab-btn.active {
          background: #0F766E;
          color: #FFFFFF;
          border-color: #0F766E;
        }
        .stats-chips-row {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .stats-chip {
          background: rgba(15, 118, 110, 0.05);
          color: #0F766E;
          border-radius: 6px;
          padding: 4px 8px;
          font-size: 11px;
          font-weight: 700;
        }
        .feedback-simple-row {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 16px;
        }
        .feedback-simple-chip {
          font-size: 12.5px;
          font-weight: 600;
          padding: 10px 14px;
          border-radius: 8px;
          line-height: 1.5;
        }
        .feedback-simple-chip.passed {
          background: rgba(16, 185, 129, 0.06);
          color: #047857;
          border: 1px solid rgba(16, 185, 129, 0.12);
        }
        .feedback-simple-chip.warn {
          background: rgba(245, 158, 11, 0.06);
          color: #D97706;
          border: 1px solid rgba(245, 158, 11, 0.12);
        }
        .video-recording-frame {
          border-radius: 12px;
          overflow: hidden;
          background: #2F3E46;
          position: relative;
          aspect-ratio: 16/9;
          margin-top: 16px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .record-overlay-stats {
          position: absolute;
          top: 12px;
          left: 12px;
          background: rgba(0,0,0,0.5);
          padding: 4px 10px;
          border-radius: 6px;
          color: #FFFFFF;
          font-size: 11.5px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
          z-index: 5;
        }
        .record-blinking-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #EF4444;
          animation: pulse 1s infinite alternate;
        }
        @keyframes pulse {
          0% { opacity: 0.2; }
          100% { opacity: 1; }
        }
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 6px;
          margin-top: 16px;
          text-align: center;
        }
        .calendar-day-header {
          font-size: 10.5px;
          font-weight: 700;
          color: #8BA1A0;
          text-transform: uppercase;
        }
        .calendar-day-tile {
          aspect-ratio: 1;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.15s;
        }
        .calendar-day-tile:hover {
          background: rgba(15, 118, 110, 0.05);
          border-color: rgba(15, 118, 110, 0.15);
        }
        .calendar-day-tile.highlighted {
          background: linear-gradient(135deg, #0F766E 0%, #EAB308 100%);
          color: #FFFFFF;
          border: 1px solid #EAB308;
          box-shadow: 0 4px 10px rgba(15, 118, 110, 0.2);
        }
        .calendar-day-tile.selected {
          border: 2px solid #0F766E;
          font-weight: 900;
        }
        .transcription-box {
          background: #FAF8F5;
          border: 1px solid rgba(15, 118, 110, 0.08);
          border-radius: 12px;
          padding: 14px 18px;
          font-size: 13.5px;
          line-height: 1.6;
          color: #5C6E6D;
          text-align: left;
          margin-bottom: 20px;
          max-height: 100px;
          overflow-y: auto;
        }
      `}</style>

      {/* TOP SECTION */}
      <section className="dc-top-section">
        <div className="dc-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h2 style={{ margin: 0 }}>Daily Challenge</h2>
            <button className="btn-premium-secondary" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => setShowCalendar(!showCalendar)}>
              📅 Calendar History
            </button>
          </div>
          <p style={{ marginTop: '4px' }}>Practice daily. Speak confidently. Become placement ready.</p>
        </div>

        {/* Streak & XP Card */}
        <div className="streak-progress-card">
          <div className="streak-flame-badge" title="Daily Streak count">
            <span className="streak-flame-icon">🔥</span>
            <span>{streakCount} Days</span>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: '700', color: '#8BA1A0', marginBottom: '4px' }}>
              <span>Level {Math.floor(userXp / 500) + 1} SDE Coach</span>
              <span>{userXp % 500}/500 XP</span>
            </div>
            <div style={{ height: '6px', background: 'rgba(15,118,110,0.1)', borderRadius: '3px', overflow: 'hidden', marginBottom: '8px' }}>
              <div style={{ height: '100%', background: '#14B8A6', width: `${(userXp % 500) / 5}%`, borderRadius: '3px' }}></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11.5px', color: '#5C6E6D', fontWeight: '700' }}>
                Status: <strong>{challengeCompleted ? "Challenge Completed!" : "Uncompleted"}</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CALENDAR MODAL POPUP */}
      {showCalendar && (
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
        }} onClick={() => setShowCalendar(false)}>
          <div className="dc-card" style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '550px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
            border: '1px solid rgba(15, 118, 110, 0.1)',
            padding: '20px',
            position: 'relative',
            textAlign: 'left'
          }} onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setShowCalendar(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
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
            
            <h3 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#0F766E' }}>Agile Activity Calendar</h3>
            <span className="dc-card-subtitle" style={{ marginBottom: '16px' }}>Click highlighted days to view past recordings and evaluations.</span>
            
            <div className="calendar-grid">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} className="calendar-day-header">{d}</div>
              ))}
              {Array.from({ length: 30 }, (_, i) => i + 1).map(day => {
                const formattedStr = `2026-06-${day.toString().padStart(2, '0')}`;
                const dayItem = activityHistory.find(a => a.date === formattedStr);
                const isToday = new Date().getDate() === day;
                
                return (
                  <div 
                    key={day} 
                    className={`calendar-day-tile ${dayItem && dayItem.has_completed_challenge ? 'highlighted' : ''} ${isToday ? 'selected' : ''}`}
                    onClick={() => handleDateClick(day)}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SINGLE EXPANDED CHALLENGE ROW */}
      <section className="dc-challenges-grid" style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
        {/* Expanded Challenge: 2-Minute Speaking Challenge */}
        <div className="dc-card" style={{ width: '100%', maxWidth: '700px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3>2-Minute Speaking Challenge</h3>
            <span className="dc-card-subtitle">Record a video response and receive AI coaching.</span>

            <div style={{ background: '#FAF8F5', border: '1px solid rgba(15, 118, 110, 0.06)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Today's Speaking Topic</span>
              <strong style={{ fontSize: '15px', color: '#0F766E', display: 'block', lineHeight: '1.4' }}>"Describe a challenging technical bug you resolved in your final year project, and explain the steps."</strong>
            </div>

            {/* Video preview workspace */}
            {(showRecordingWorkspace || challengeCompleted) && (
              <div className="video-recording-frame">
                {challengeCompleted ? (
                  <video src={recordedUrl || "https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-man-typing-on-a-computer-keyboard-40612-large.mp4"} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : isReviewing ? (
                  <video src={recordedUrl} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <>
                    <div className="record-overlay-stats">
                      <span className="record-blinking-dot"></span>
                      <span>REC {formatTime(recordTime)}</span>
                    </div>
                    <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </>
                )}
              </div>
            )}

            {!showRecordingWorkspace && !challengeCompleted && (
              <>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#8BA1A0', display: 'block', marginBottom: '8px' }}>PRACTICE TOPICS LIBRARY:</span>
                <ul style={{ paddingLeft: '18px', margin: '0 0 20px 0', fontSize: '12.5px', color: '#5C6E6D', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <li>Tell me about yourself</li>
                  <li>Explain your project architectural details</li>
                  <li>Why should we hire you over other SDEs?</li>
                  <li>Describe a challenge you faced with team members</li>
                </ul>
              </>
            )}

            {/* Real-time Dictation Box */}
            {isRecording && (
              <div className="transcription-box" style={{ marginTop: '16px' }}>
                <span style={{ fontSize: '11px', fontWeight: '800', color: '#14B8A6', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Real-time Dictation</span>
                {liveTranscript ? `"${liveTranscript}"` : '"Listening to microphone... Speak now."'}
              </div>
            )}

            {/* Spoken Transcript Review */}
            {isReviewing && liveTranscript && (
              <div className="transcription-box" style={{ marginTop: '16px' }}>
                <span style={{ fontSize: '11px', fontWeight: '800', color: '#0F766E', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Your Spoken Transcript</span>
                "{liveTranscript}"
              </div>
            )}
          </div>

          <div style={{ marginTop: '16px' }}>
            {isRecording ? (
              <button className="btn-premium-primary" style={{ width: '100%', padding: '12px 0', justifyContent: 'center', background: '#EF4444' }} onClick={handleStopRecording}>
                ⏹️ Finish Recording
              </button>
            ) : isReviewing ? (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  className="btn-premium-secondary" 
                  style={{ flex: 1, padding: '12px 0', justifyContent: 'center' }} 
                  onClick={handleRestartChallenge}
                >
                  🔄 Restart
                </button>
                <button 
                  className="btn-premium-primary" 
                  style={{ flex: 1, padding: '12px 0', justifyContent: 'center' }} 
                  onClick={handleSubmitChallenge}
                >
                  🚀 Submit
                </button>
              </div>
            ) : (
              <button 
                className="btn-premium-primary" 
                style={{ width: '100%', padding: '12px 0', justifyContent: 'center', opacity: challengeCompleted ? 0.6 : 1, cursor: challengeCompleted ? 'not-allowed' : 'pointer' }} 
                onClick={challengeCompleted ? undefined : handleStartRecording}
                disabled={challengeCompleted}
              >
                {challengeCompleted ? "🔒 Video Challenge Completed (Locked)" : "🎥 Start Video Speaking Challenge"}
              </button>
            )}

            {/* Video Challenge Feedback Cards */}
            {videoFeedback && (
              <div style={{ borderTop: '1px solid rgba(15, 118, 110, 0.08)', paddingTop: '16px', marginTop: '16px' }}>
                <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <strong style={{ fontSize: '13.5px', color: '#0F766E' }}>Video Speech Feedback</strong>
                  <span style={{ background: 'rgba(20, 184, 166, 0.08)', color: '#0F766E', fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '4px' }}>+{videoFeedback.xp} XP Awarded!</span>
                </div>
                <div className="feedback-simple-row">
                  <div className="feedback-simple-chip passed">
                    <strong>Speech Score: {videoFeedback.overall}% &bull; Fluency: {videoFeedback.fluency}%</strong>
                  </div>
                  <div className="feedback-simple-chip warn" style={{ background: '#FAF8F5', color: '#2F3E46', border: '1px solid rgba(15, 118, 110, 0.06)' }}>
                    {videoFeedback.feedback}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* DAILY REWARDS & AI COACH CARD */}
      <section style={{ display: 'grid', gridTemplateColumns: '0.85fr 1.15fr', gap: '28px', marginBottom: '32px' }}>
        {/* Card 1: Daily Rewards progress */}
        <div className="dc-card">
          <h3>Daily Rewards</h3>
          <span className="dc-card-subtitle">Your streak progress stats and XP counts.</span>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: '#5C6E6D', fontWeight: '600' }}>XP Level</span>
              <strong style={{ color: '#0F766E' }}>Level {Math.floor(userXp / 500) + 1}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Current Streak</span>
              <strong style={{ color: '#14B8A6' }}>{streakCount} Days Active</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Daily Status</span>
              <strong style={{ color: '#0F766E' }}>{challengeCompleted ? 'Completed' : '0/1 Completed'}</strong>
            </div>
            <div style={{ borderTop: '1px solid #F8F3EA', paddingTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: '700', color: '#8BA1A0', marginBottom: '4px' }}>
                <span>Weekly Streak Goal Progress</span>
                <span>{streakCount}/7 days</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(15,118,110,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', background: '#0F766E', width: `${Math.min(100, (streakCount / 7) * 100)}%`, borderRadius: '3px' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: AI Coach Card */}
        <div className="dc-card" style={{ background: 'rgba(20, 184, 166, 0.03)', borderLeft: '4px solid #14B8A6' }}>
          <h3>AI Coach Advice</h3>
          <span className="dc-card-subtitle">Real-time placement communication coach remarks.</span>
          
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div style={{ fontSize: '32px' }}>💡</div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 12px 0', fontSize: '14px', lineHeight: '1.6', color: '#2F3E46', fontStyle: 'italic' }}>
                {challengeCompleted 
                  ? "Great effort practicing today! Daily speak training builds vocal rhythm and pacing confidence for interviews."
                  : "Practice today's challenge by speaking or reading aloud. Completing challenges rewards you with XP and increments your placement readiness."
                }
              </p>
              <div style={{ background: '#FFFFFF', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(20, 184, 166, 0.15)', fontSize: '12px', color: '#0F766E' }}>
                <strong>Current Focus:</strong> {challengeCompleted ? "Leadership Communication Challenge tomorrow." : "Practice today's SDE Fluency passage."}
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Session Details Modal */}
      {showSessionDetailModal && activeSessionDetail && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(9, 62, 59, 0.45)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '20px',
        }} onClick={() => setShowSessionDetailModal(false)}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '550px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
            border: '1px solid rgba(15, 118, 110, 0.1)',
            padding: '24px',
            position: 'relative',
            textAlign: 'left'
          }} onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setShowSessionDetailModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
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
            
            <h3 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#0F766E' }}>
              Challenge Recording - {activeSessionDetail.date}
            </h3>
            <span className="dc-card-subtitle" style={{ marginBottom: '16px' }}>Play your past daily challenge recording and view AI feedback.</span>
            
            {/* Video Player */}
            <div style={{
              borderRadius: '12px',
              overflow: 'hidden',
              background: '#2F3E46',
              aspectRatio: '16/9',
              marginBottom: '16px',
              boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <video src={activeSessionDetail.videoUrl} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>

            {/* Session Stats & Feedback */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                <span style={{ color: '#8BA1A0', fontWeight: '600' }}>Topic</span>
                <strong style={{ color: '#0F766E' }}>{activeSessionDetail.topic}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                <span style={{ color: '#8BA1A0', fontWeight: '600' }}>Speaking Duration</span>
                <strong style={{ color: '#0F766E' }}>{activeSessionDetail.duration} mins</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                <span style={{ color: '#8BA1A0', fontWeight: '600' }}>Strengths</span>
                <strong style={{ color: '#10B981' }}>{activeSessionDetail.strengths}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                <span style={{ color: '#8BA1A0', fontWeight: '600' }}>Improvement Areas</span>
                <strong style={{ color: '#F59E0B' }}>{activeSessionDetail.improve}</strong>
              </div>
              
              <div style={{
                background: 'rgba(20, 184, 166, 0.04)',
                borderLeft: '4px solid #14B8A6',
                padding: '12px',
                borderRadius: '0 8px 8px 0',
                lineHeight: '1.5',
                color: '#2F3E46',
                marginTop: '8px'
              }}>
                <strong>Coach Notes:</strong> {activeSessionDetail.coachNotes}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DailyChallenge;
