import React, { useState, useEffect, useRef } from 'react';

const ConversationPartner = ({ token, API_BASE, fetchWithAuth, user, setUser }) => {
  // Navigation states
  const [activeMode, setActiveMode] = useState(null); // null (home), or mode object
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [exchangeIndex, setExchangeIndex] = useState(0);
  
  // Stats (synced with user profile if available)
  const [level, setLevel] = useState(user?.profile?.level || 4);
  const [streak, setStreak] = useState(user?.profile?.streak || 8);
  const [xpGoal, setXpGoal] = useState(() => {
    const xp = user?.profile?.xp || 0;
    return `${xp}/${xp + 50} XP`;
  });
  const [durationTarget, setDurationTarget] = useState('15/20 min');

  // Conversational states
  const [transcript, setTranscript] = useState([]);
  const [badges, setBadges] = useState({
    confidence: 'Good (80%)',
    fluency: 'Average (74%)',
    vocabulary: 'Average (76%)',
    grammar: 'Good (82%)'
  });
  const [vocabList, setVocabList] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [typedMessage, setTypedMessage] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isWaitingForAI, setIsWaitingForAI] = useState(false);
  
  // History state
  const [history, setHistory] = useState([
    { id: 1, date: '2026-06-20', topic: 'Professional Communication', duration: '12 mins 40 secs' },
    { id: 2, date: '2026-06-18', topic: 'Technology Discussion', duration: '18 mins 15 secs' },
    { id: 3, date: '2026-06-15', topic: 'Friendly Conversation', duration: '10 mins 05 secs' }
  ]);
  const [convDeletionRequests, setConvDeletionRequests] = useState({});

  const handleConvRequestDeletion = async (sessionId) => {
    if (!token) return;
    setConvDeletionRequests(prev => ({ ...prev, [sessionId]: 'loading' }));
    try {
      const res = await fetch(`${API_BASE}/api/interview/conversation-sessions/${sessionId}/request-deletion/`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.ok) {
        setConvDeletionRequests(prev => ({ ...prev, [sessionId]: 'requested' }));
      } else {
        setConvDeletionRequests(prev => ({ ...prev, [sessionId]: 'error' }));
        alert(data.detail || 'Failed to submit request.');
      }
    } catch {
      setConvDeletionRequests(prev => ({ ...prev, [sessionId]: 'error' }));
      alert('Network error.');
    }
  };

  const timerIntervalRef = useRef(null);
  const transcriptEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Sync profile values if user changes
  useEffect(() => {
    if (user?.profile) {
      setLevel(user.profile.level || 4);
      setStreak(user.profile.streak || 8);
      const xp = user.profile.xp || 0;
      setXpGoal(`${xp}/${xp + 50} XP`);
    }
  }, [user]);

  // Clean up timer/recognition on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  // Auto-scroll transcript to bottom
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const formatTimer = (secs) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Available speaking modes
  const modes = [
    {
      id: 'friendly',
      title: 'Friendly Conversation',
      icon: '💬',
      desc: 'Practice casual, everyday conversational English. Perfect for building small-talk confidence.',
      scenario: 'Friendly Conversation small talk'
    },
    {
      id: 'professional',
      title: 'Professional Communication',
      icon: '👔',
      desc: 'Speak formally, use professional vocabulary, and practice structured explanations fit for workplace alignment.',
      scenario: 'Professional Workplace Communication'
    },
    {
      id: 'technology',
      title: 'Technology Discussion',
      icon: '💻',
      desc: 'Dive into tech trends, system design trade-offs, programming paradigms, and software scalability.',
      scenario: 'Technology Discussion SDE monolithic vs microservices'
    },
    {
      id: 'workplace',
      title: 'Workplace Communication',
      icon: '🏢',
      desc: 'Simulate high-stakes discussions with coworkers, alignment meetings, and peer-to-peer technical reviews.',
      scenario: 'Workplace peer feedback and deadlines'
    },
    {
      id: 'leadership',
      title: 'Leadership Discussion',
      icon: '📣',
      desc: 'Practice inspiring teams, delivering constructive reviews, defining project goals, and managing project milestones.',
      scenario: 'Engineering Leadership and developer morale'
    },
    {
      id: 'career',
      title: 'Career Growth',
      icon: '🚀',
      desc: 'Simulate career growth planning discussions, placement expectations, and articulating engineering goals.',
      scenario: 'Career Growth and Placement Goals'
    }
  ];

  const handleStartRoom = (mode) => {
    setActiveMode(mode);
    setExchangeIndex(0);
    setTimerSeconds(0);
    setIsRecording(false);
    setIsPaused(false);
    setVocabList([]);
    setCorrections([]);
    setLiveTranscript("");
    setIsWaitingForAI(false);
    setBadges({
      confidence: 'Average (72%)',
      fluency: 'Average (70%)',
      vocabulary: 'Average (71%)',
      grammar: 'Good (78%)'
    });

    const initialGreeting = `Hi there! I'm your AI speaking companion. Let's practice some ${mode.title} today. What are you focusing on, and how can we kick off this session?`;
    setTranscript([
      { sender: 'AI', text: initialGreeting }
    ]);
  };

  const handleMicClick = () => {
    if (isRecording) {
      const messageToSend = liveTranscript;
      stopListening();
      if (messageToSend.trim()) {
        sendMessageToAI(messageToSend);
      }
    } else {
      setLiveTranscript("");
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        recognition.onresult = (event) => {
          let interimTranscript = '';
          let finalTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          setLiveTranscript(finalTranscript || interimTranscript);
        };
        recognition.onerror = (err) => {
          console.warn("Speech recognition error:", err);
        };
        recognition.onend = () => {
          setIsRecording(false);
        };
        recognition.start();
        recognitionRef.current = recognition;
        setIsRecording(true);
        setIsPaused(false);
        setTimerSeconds(0);
        timerIntervalRef.current = setInterval(() => {
          setTimerSeconds(prev => prev + 1);
        }, 1000);
      } else {
        alert("Speech Recognition is not supported in this browser. Please type your message instead.");
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
  };

  const handleStopSpeech = () => {
    if (isRecording) {
      const messageToSend = liveTranscript;
      stopListening();
      if (messageToSend.trim()) {
        sendMessageToAI(messageToSend);
      }
    }
  };

  const handleSendTextMessage = () => {
    if (typedMessage.trim() && !isWaitingForAI) {
      sendMessageToAI(typedMessage);
    }
  };

  const sendMessageToAI = async (messageText) => {
    if (!messageText.trim() || !activeMode) return;
    setIsWaitingForAI(true);

    setTranscript(prev => [
      ...prev,
      { sender: 'Student', text: messageText }
    ]);
    setTypedMessage("");

    const formattedHistory = transcript.map(t => ({
      sender: t.sender,
      text: t.text
    }));

    try {
      const response = await fetchWithAuth(`${API_BASE}/api/communication/language-practice/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          language: 'English',
          level: 'Advanced',
          scenario: activeMode.scenario,
          message: messageText,
          chat_history: formattedHistory
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        setTranscript(prev => [
          ...prev,
          { sender: 'AI', text: data.response }
        ]);

        if (data.corrections && data.corrections.length > 0) {
          const newCorrections = data.corrections.map(c => {
            if (typeof c === 'string') {
              const match = c.match(/You said\s+['"](.+?)['"].+?Suggested:\s+['"](.+?)['"]/i);
              if (match) {
                return { original: match[1], suggested: match[2], explanation: c };
              }
              return { original: messageText, suggested: "Rephrase suggested", explanation: c };
            }
            return c;
          });
          setCorrections(prev => [...newCorrections, ...prev]);
        }

        if (data.vocab && data.vocab.word) {
          setVocabList(prev => [data.vocab, ...prev]);
        }

        const errorCount = data.corrections?.length || 0;
        const newFluency = Math.max(60, Math.min(98, 95 - errorCount * 8));
        const newGrammar = Math.max(60, Math.min(98, 92 - errorCount * 10));
        const newVocabulary = Math.max(60, Math.min(98, 88 + (data.vocab ? 6 : 0)));
        const newConfidence = Math.max(60, Math.min(98, 84 + (messageText.length > 30 ? 8 : 0)));

        setBadges({
          confidence: `Good (${newConfidence}%)`,
          fluency: `${newFluency >= 85 ? 'Excellent' : 'Good'} (${newFluency}%)`,
          vocabulary: `${newVocabulary >= 80 ? 'Good' : 'Average'} (${newVocabulary}%)`,
          grammar: `${newGrammar >= 80 ? 'Good' : 'Average'} (${newGrammar}%)`
        });

        if (data.language_progress && setUser) {
          setUser(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              profile: {
                ...prev.profile,
                xp: prev.profile.xp + 10
              }
            };
          });
        }
      }
    } catch (err) {
      console.error("Error communicating with AI partner:", err);
    } finally {
      setIsWaitingForAI(false);
    }
  };

  const handleEndSession = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setIsRecording(false);
    setIsPaused(false);

    if (timerSeconds > 2) {
      const minutes = Math.floor(timerSeconds / 60);
      const seconds = timerSeconds % 60;
      const durationStr = `${minutes} min${minutes !== 1 ? 's' : ''} ${seconds} sec${seconds !== 1 ? 's' : ''}`;
      
      const newHistoryItem = {
        id: Date.now(),
        date: new Date().toISOString().split('T')[0],
        topic: activeMode.title,
        duration: durationStr
      };
      setHistory(prev => [newHistoryItem, ...prev]);
    }

    setActiveMode(null);
  };

  return (
    <div className="cp-page-container">
      
      {/* ── TOP SECTION ── */}
      <div className="cp-header-section">
        <div className="cp-title-group">
          <h1>Conversation Partner</h1>
          <p>Practice real conversations and improve communication confidence.</p>
        </div>

        {/* Stats Summary Panel */}
        <div className="cp-stats-summary-card">
          <div className="cp-stat-item">
            <span className="cp-stat-label">Current Level</span>
            <span className="cp-stat-value">Level {level}</span>
          </div>
          <div className="cp-stat-divider"></div>
          <div className="cp-stat-item">
            <span className="cp-stat-label">Streak</span>
            <span className="cp-stat-value">🔥 {streak} Days</span>
          </div>
          <div className="cp-stat-divider"></div>
          <div className="cp-stat-item">
            <span className="cp-stat-label">Today's Goal</span>
            <span className="cp-stat-value">{xpGoal}</span>
          </div>
          <div className="cp-stat-divider"></div>
          <div className="cp-stat-item">
            <span className="cp-stat-label">Duration Target</span>
            <span className="cp-stat-value">⏱️ {durationTarget}</span>
          </div>
        </div>
      </div>

      {/* ── RENDER MODE SELECTION (HOME) ── */}
      {!activeMode ? (
        <>
          <div className="cp-modes-section">
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0F766E', marginBottom: '20px' }}>Select Conversation Mode</h2>
            <div className="cp-modes-grid">
              {modes.map(mode => (
                <div key={mode.id} className="cp-mode-card">
                  <div className="cp-mode-card-header">
                    <div className="cp-mode-icon-wrapper">
                      {mode.icon}
                    </div>
                    <h3>{mode.title}</h3>
                  </div>
                  <p>{mode.desc}</p>
                  <button 
                    type="button" 
                    className="cp-start-btn"
                    onClick={() => handleStartRoom(mode)}
                  >
                    Start Conversation &rarr;
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Section: Conversation History */}
          <div className="cp-history-card">
            <h3>Conversation History</h3>
            <div className="cp-history-table-wrapper">
              <table className="cp-history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Topic</th>
                    <th>Duration</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map(item => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: '600' }}>{item.date}</td>
                      <td>{item.topic}</td>
                      <td>{item.duration}</td>
                      <td style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button type="button" className="cp-view-btn">View Session</button>
                        {convDeletionRequests[item.id] === 'requested' ? (
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#F59E0B', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '4px 8px', borderRadius: '6px', whiteSpace: 'nowrap' }}>⏳ Pending</span>
                        ) : (
                          <button
                            type="button"
                            style={{ fontSize: '11px', fontWeight: '700', color: '#EF4444', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', padding: '4px 10px', borderRadius: '6px', cursor: convDeletionRequests[item.id] === 'loading' ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' }}
                            disabled={convDeletionRequests[item.id] === 'loading'}
                            onClick={() => handleConvRequestDeletion(item.id)}
                          >
                            {convDeletionRequests[item.id] === 'loading' ? '...' : '🗑 Request Deletion'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* ── RENDER ACTIVE SPEAKING ROOM ── */
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '15px', fontWeight: '700', color: '#0F766E', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🎯 Active Speaking Room: <strong style={{ color: '#14B8A6' }}>{activeMode.title}</strong>
            </span>
            <button 
              type="button" 
              className="btn-premium-secondary"
              onClick={handleEndSession}
            >
              Exit Speaking Room
            </button>
          </div>

          {/* Three Column Speaking Room Grid */}
          <div className="cp-speaking-room-grid">
            
            {/* LEFT COLUMN: AI Mentor Profile */}
            <div className="cp-room-card cp-left-room-card">
              <div className="cp-coach-profile">
                <div className="cp-coach-avatar-wrapper">
                  <div className="cp-coach-avatar">🤖</div>
                  {isRecording && <div className="cp-coach-pulse-ring"></div>}
                  <div className="cp-coach-status-dot"></div>
                </div>
                <div>
                  <h4 className="cp-coach-name">MentorMind Coach</h4>
                  <span className="cp-coach-tag">AI Speaking Coach</span>
                </div>
              </div>

              <div className="cp-session-details">
                <div className="cp-detail-group">
                  <span className="cp-detail-label">Current Topic</span>
                  <span className="cp-detail-val" style={{ color: '#0F766E' }}>{activeMode.title}</span>
                </div>
                <div className="cp-detail-group">
                  <span className="cp-detail-label">Conversation Goal</span>
                  <span className="cp-detail-val">Practice flow, respond to AI prompts, and integrate suggested vocabulary seamlessly.</span>
                </div>
              </div>
            </div>

            {/* CENTER COLUMN: Voice Interaction Area */}
            <div className="cp-room-card cp-center-room-card">
              
              {/* Dynamic Waveform Panel */}
              <div className="cp-wave-panel">
                <div className="cp-wave-container">
                  {[...Array(12)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`cp-wave-bar ${isRecording ? 'pulsing' : ''}`}
                      style={{ 
                        height: isRecording ? undefined : '12px',
                        backgroundColor: isRecording ? '#EF4444' : '#14B8A6'
                      }}
                    />
                  ))}
                </div>
                <span className="cp-room-timer">
                  {isRecording ? 'Listening...' : isPaused ? 'Recording Paused' : 'Ready to Speak'} ({formatTimer(timerSeconds)})
                </span>
              </div>

              {/* Live Transcript Panel */}
              <div className="cp-transcript-box">
                {transcript.map((msg, i) => (
                  <div key={i} className={`cp-transcript-message ${msg.sender.toLowerCase()}`}>
                    <span className="cp-message-sender">
                      {msg.sender === 'AI' ? '🤖 Coach' : '👤 You'}
                    </span>
                    <span className="cp-message-text">{msg.text}</span>
                  </div>
                ))}
                {(isRecording || liveTranscript) && (
                  <div className="cp-transcript-message student temporary" style={{ opacity: 0.75 }}>
                    <span className="cp-message-sender">👤 You (Speaking...)</span>
                    <span className="cp-message-text">"{liveTranscript || 'Listening...'}"</span>
                  </div>
                )}
                {isWaitingForAI && (
                  <div className="cp-transcript-message ai temporary" style={{ opacity: 0.8 }}>
                    <span className="cp-message-sender">🤖 Coach</span>
                    <span className="cp-message-text">Thinking...</span>
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>

              {/* Type Message Row */}
              <div style={{ display: 'flex', gap: '8px', padding: '10px 14px', background: '#FAF8F5', borderRadius: '12px', border: '1px solid rgba(15, 118, 110, 0.1)', marginBottom: '16px', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder={isRecording ? "Stop recording to send, or type a message here..." : "Type your response here..."}
                  value={typedMessage}
                  onChange={(e) => setTypedMessage(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendTextMessage(); }}
                  style={{ flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: '13.5px', color: '#1F2937' }}
                  disabled={isWaitingForAI || isRecording}
                />
                <button
                  type="button"
                  onClick={handleSendTextMessage}
                  disabled={isWaitingForAI || isRecording || !typedMessage.trim()}
                  className="btn-premium-primary"
                  style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '6px', cursor: (isWaitingForAI || isRecording || !typedMessage.trim()) ? 'not-allowed' : 'pointer' }}
                >
                  Send
                </button>
              </div>

              {/* Microphone Controls */}
              <div className="cp-mic-wrapper">
                {/* Secondary pause/stop button */}
                {(isRecording || isPaused) && (
                  <button 
                    type="button" 
                    className="cp-sec-btn" 
                    title="Stop Speech & Process"
                    onClick={handleStopSpeech}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                      <rect x="6" y="6" width="12" height="12" rx="1.5" />
                    </svg>
                  </button>
                )}

                {/* Primary Mic Toggle */}
                <button 
                  type="button" 
                  className={`cp-mic-btn ${isRecording ? 'recording' : ''}`}
                  onClick={handleMicClick}
                  title={isRecording ? 'Pause Recording' : 'Start Speaking'}
                >
                  {isRecording ? (
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
                      <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" fill="currentColor" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                      <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                  )}
                </button>

                {/* Secondary Exit button */}
                <button 
                  type="button" 
                  className="cp-sec-btn" 
                  title="Finish Conversation Session"
                  onClick={handleEndSession}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: Live Speech Feedback */}
            <div className="cp-room-card cp-feedback-panel">
              <h3>Live Audio Analytics</h3>
              
              <div className="cp-badge-card">
                <div className="cp-badge-card-info">
                  <span className="cp-badge-card-label">Confidence</span>
                  <span className="cp-badge-card-val">{badges.confidence.split(' ')[0]}</span>
                </div>
                <span className={`cp-badge-tag ${badges.confidence.includes('Excellent') ? 'excellent' : badges.confidence.includes('Good') ? 'good' : 'average'}`}>
                  {badges.confidence.includes('(') ? badges.confidence.split('(')[1].replace(')', '') : 'N/A'}
                </span>
              </div>

              <div className="cp-badge-card">
                <div className="cp-badge-card-info">
                  <span className="cp-badge-card-label">Fluency</span>
                  <span className="cp-badge-card-val">{badges.fluency.split(' ')[0]}</span>
                </div>
                <span className={`cp-badge-tag ${badges.fluency.includes('Excellent') ? 'excellent' : badges.fluency.includes('Good') ? 'good' : 'average'}`}>
                  {badges.fluency.includes('(') ? badges.fluency.split('(')[1].replace(')', '') : 'N/A'}
                </span>
              </div>

              <div className="cp-badge-card">
                <div className="cp-badge-card-info">
                  <span className="cp-badge-card-label">Vocabulary</span>
                  <span className="cp-badge-card-val">{badges.vocabulary.split(' ')[0]}</span>
                </div>
                <span className={`cp-badge-tag ${badges.vocabulary.includes('Excellent') ? 'excellent' : badges.vocabulary.includes('Good') ? 'good' : 'average'}`}>
                  {badges.vocabulary.includes('(') ? badges.vocabulary.split('(')[1].replace(')', '') : 'N/A'}
                </span>
              </div>

              <div className="cp-badge-card">
                <div className="cp-badge-card-info">
                  <span className="cp-badge-card-label">Grammar Accuracy</span>
                  <span className="cp-badge-card-val">{badges.grammar.split(' ')[0]}</span>
                </div>
                <span className={`cp-badge-tag ${badges.grammar.includes('Excellent') ? 'excellent' : badges.grammar.includes('Good') ? 'good' : 'average'}`}>
                  {badges.grammar.includes('(') ? badges.grammar.split('(')[1].replace(')', '') : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Evaluation Blocks: Vocabulary Learned & Corrections */}
          <div className="cp-eval-grid">
            
            {/* Vocabulary Learned */}
            <div className="cp-eval-card">
              <h3>📚 Vocabulary Learned</h3>
              {vocabList.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#8BA1A0', padding: '24px 0', fontSize: '14px' }}>
                  No vocabulary registered yet. Speak into the microphone to start practicing.
                </div>
              ) : (
                <div className="cp-vocab-list">
                  {vocabList.map((item, idx) => (
                    <div key={idx} className="cp-vocab-item">
                      <div className="cp-vocab-word-group">
                        <span className="cp-vocab-word">{item.word}</span>
                        <span className="cp-vocab-badge">Active</span>
                      </div>
                      <p className="cp-vocab-meaning">{item.meaning}</p>
                      <p className="cp-vocab-example"><strong>Example:</strong> "{item.example}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Corrections */}
            <div className="cp-eval-card">
              <h3>💡 AI Coach Corrections</h3>
              {corrections.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#8BA1A0', padding: '24px 0', fontSize: '14px' }}>
                  No grammatical corrections registered yet. Everything sounds perfect!
                </div>
              ) : (
                <div className="cp-corrections-list">
                  {corrections.map((item, idx) => {
                    const isObj = typeof item === 'object' && item !== null && 'original' in item;
                    return (
                      <div key={idx} className="cp-correction-card" style={{ marginBottom: '12px' }}>
                        {isObj ? (
                          <>
                            <div className="cp-correction-row">
                              <span className="cp-correction-label">You Said</span>
                              <span className="cp-correction-text said">"{item.original}"</span>
                            </div>
                            <div className="cp-correction-row">
                              <span className="cp-correction-label" style={{ color: '#10B981' }}>Suggested</span>
                              <span className="cp-correction-text suggested">"{item.suggested}"</span>
                            </div>
                            <div className="cp-correction-explanation">
                              <strong>Coach Note:</strong> {item.explanation}
                            </div>
                          </>
                        ) : (
                          <div className="cp-correction-explanation" style={{ marginTop: 0 }}>
                            <strong>Coach Tip:</strong> {String(item)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </>
      )}

    </div>
  );
};

export default ConversationPartner;
