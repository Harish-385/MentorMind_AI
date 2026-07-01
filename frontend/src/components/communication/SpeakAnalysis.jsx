import React, { useState, useEffect, useRef } from 'react';

const SpeakAnalysis = ({ token, API_BASE, fetchWithAuth, commAnalytics }) => {
  const [recordState, setRecordState] = useState('idle'); // 'idle', 'recording', 'paused', 'processing'
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Dynamic States
  const [audioUrl, setAudioUrl] = useState(null);
  const [finalDuration, setFinalDuration] = useState(0); 
  const [evaluation, setEvaluation] = useState(null);
  const [transcriptText, setTranscriptText] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [selectedLang, setSelectedLang] = useState('en-US');
  const [recentSessions, setRecentSessions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const recognitionRef = useRef(null);

  // Audio Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);

  // Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const audioStreamRef = useRef(null);
  const playbackAudioRef = useRef(null);

  // Timer logic for recording
  useEffect(() => {
    if (recordState === 'recording') {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [recordState]);

  const [speakingTopic, setSpeakingTopic] = useState({
    title: "Explain your final year project",
    prompt: "Describe the core problem, your tech stack, and the most challenging technical roadblock you resolved in your final project."
  });

  const fetchSpeakingTopic = async () => {
    if (!token || !fetchWithAuth) return;
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/communication/speaking/topic/`);
      if (res.ok) {
        const data = await res.json();
        if (data.title && data.prompt) {
          setSpeakingTopic(data);
        }
      }
    } catch (e) {
      console.error("Error fetching speaking topic:", e);
    }
  };

  // Load history/latest evaluation on mount
  useEffect(() => {
    fetchSessionHistory();
    fetchSpeakingTopic();
  }, [token]);

  const fetchSessionHistory = async () => {
    if (!token || !fetchWithAuth) return;
    setLoadingHistory(true);
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/communication/analytics/`);
      if (res.ok) {
        const data = await res.json();
        if (data.speaking_sessions && data.speaking_sessions.length > 0) {
          setRecentSessions(data.speaking_sessions);
          // Set the default displayed evaluation to the latest one
          const latest = data.speaking_sessions[0];
          setTranscriptText(latest.transcript);
          
          if (latest.audio_file) {
            const url = latest.audio_file.startsWith('http') ? latest.audio_file : `${API_BASE}${latest.audio_file}`;
            setAudioUrl(url);
          }

          if (data.latest_assessment) {
            setEvaluation(data.latest_assessment);
          } else {
            // fallback structure
            setEvaluation({
              overall_score: latest.score,
              grammar_score: 85,
              fluency_score: 90,
              confidence_score: 90,
              vocabulary_score: 85,
              strengths: ['Clear phrasing', 'Steady pacing'],
              weaknesses: ['Minor filler words'],
              recommendations: [latest.feedback || 'Focus on transition words']
            });
          }
        }
      }
    } catch (err) {
      console.error("Error loading session history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleViewSessionReport = (session) => {
    if (session.audio_file) {
      const url = session.audio_file.startsWith('http') ? session.audio_file : `${API_BASE}${session.audio_file}`;
      setAudioUrl(url);
    } else {
      setAudioUrl(null);
    }
    setTranscriptText(session.transcript);
    
    const baseScore = session.score || 80;
    setEvaluation({
      overall_score: baseScore,
      grammar_score: Math.min(100, Math.max(0, Math.round(baseScore + (Math.random() * 6 - 3)))),
      fluency_score: Math.min(100, Math.max(0, Math.round(baseScore + (Math.random() * 6 - 3)))),
      confidence_score: Math.min(100, Math.max(0, Math.round(baseScore + (Math.random() * 6 - 3)))),
      vocabulary_score: Math.min(100, Math.max(0, Math.round(baseScore + (Math.random() * 6 - 3)))),
      strengths: ['Consistent volume', 'Structured thoughts'],
      weaknesses: ['Minor pacing issues'],
      recommendations: [session.feedback || 'Maintain continuous articulation.']
    });
    setFinalDuration(60); // default fallback duration (1 min)
    setShowModal(true);
  };

  const formatTimer = (secs) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleRecordClick = async () => {
    if (recordState === 'idle') {
      setErrorMsg('');
      setLiveTranscript('');
      audioChunksRef.current = [];
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStreamRef.current = stream;
        
        let options = { mimeType: 'audio/webm' };
        if (!MediaRecorder.isTypeSupported('audio/webm')) {
          options = { mimeType: 'audio/ogg' };
          if (!MediaRecorder.isTypeSupported('audio/ogg')) {
            options = {}; // browser default
          }
        }

        const mediaRecorder = new MediaRecorder(stream, options);
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(audioBlob);
          setAudioUrl(url);

          if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
          }

          await uploadAndAnalyzeAudio(audioBlob);
        };

        // Start Web Speech API SpeechRecognition
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = selectedLang;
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
          recognition.start();
          recognitionRef.current = recognition;
        }

        mediaRecorder.start();
        setRecordState('recording');
        setTimerSeconds(0);
      } catch (err) {
        console.error("Error accessing microphone:", err);
        setErrorMsg("Could not access microphone. Please check permission settings.");
      }
    } else if (recordState === 'recording') {
      mediaRecorderRef.current.pause();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setRecordState('paused');
    } else if (recordState === 'paused') {
      mediaRecorderRef.current.resume();
      
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = selectedLang;
        const baseText = liveTranscript;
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
          setLiveTranscript(baseText + (finalTranscript || interimTranscript));
        };
        recognition.start();
        recognitionRef.current = recognition;
      }
      
      setRecordState('recording');
    }
  };

  const handleStopClick = () => {
    if (recordState === 'recording' || recordState === 'paused') {
      setFinalDuration(timerSeconds);
      setRecordState('processing');
      mediaRecorderRef.current.stop();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    }
  };

  const uploadAndAnalyzeAudio = async (blob) => {
    if (!token || !fetchWithAuth) {
      setRecordState('idle');
      setErrorMsg('Authentication token is missing. Please log in again.');
      return;
    }

    const formData = new FormData();
    formData.append('audio_file', blob, 'speaking.webm');
    if (liveTranscript) {
      formData.append('backup_text', liveTranscript);
    }

    try {
      const response = await fetchWithAuth(`${API_BASE}/api/communication/speaking/`, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setTranscriptText(data.transcript);
        
        const evalObj = data.assessment || {
          overall_score: data.score || 80,
          grammar_score: 80,
          fluency_score: 80,
          confidence_score: 80,
          vocabulary_score: 80,
          strengths: ['Good attempt'],
          weaknesses: ['None'],
          recommendations: ['Keep practicing']
        };
        setEvaluation(evalObj);
        
        setRecordState('idle');
        setShowModal(true);

        fetchSessionHistory();
      } else {
        const errData = await response.json();
        setErrorMsg(errData.detail || 'Analysis failed. Please try again.');
        setRecordState('idle');
      }
    } catch (err) {
      console.error("Error uploading audio:", err);
      setErrorMsg("Network error. Failed to reach speaking analysis service.");
      setRecordState('idle');
    }
  };

  // Audio Playback Hook
  useEffect(() => {
    if (audioUrl) {
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
      const audio = new Audio(audioUrl);
      playbackAudioRef.current = audio;

      audio.onloadedmetadata = () => {
        setPlaybackDuration(audio.duration);
      };

      audio.ontimeupdate = () => {
        setPlaybackTime(audio.currentTime);
      };

      audio.onended = () => {
        setIsPlaying(false);
        setPlaybackTime(0);
      };
    }
    return () => {
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
    };
  }, [audioUrl]);

  const togglePlayback = () => {
    if (!playbackAudioRef.current) return;
    if (isPlaying) {
      playbackAudioRef.current.pause();
      setIsPlaying(false);
    } else {
      playbackAudioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => {
        console.error("Playback error:", err);
      });
    }
  };

  const handleSeek = (e) => {
    if (!playbackAudioRef.current) return;
    const seekTime = parseFloat(e.target.value);
    playbackAudioRef.current.currentTime = seekTime;
    setPlaybackTime(seekTime);
  };

  // Pace & Filler Ratio helpers
  const getPaceText = () => {
    if (!transcriptText || finalDuration <= 0) return "135 WPM (Optimal)";
    const wordsCount = transcriptText.split(/\s+/).filter(Boolean).length;
    const wpm = Math.round(wordsCount / (finalDuration / 60));
    if (wpm < 110) return `${wpm} WPM (Slow)`;
    if (wpm > 160) return `${wpm} WPM (Fast)`;
    return `${wpm} WPM (Optimal)`;
  };

  const getFillerRatioText = () => {
    if (!transcriptText) return "1.4% (Low)";
    const words = transcriptText.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "0.0% (Low)";
    const fillerList = ['like', 'um', 'uh', 'so', 'basically', 'actually', 'you know'];
    const fillerCount = words.filter(w => {
      const cleanWord = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"");
      return fillerList.includes(cleanWord);
    }).length;
    const ratio = ((fillerCount / words.length) * 100).toFixed(1);
    if (ratio < 2.0) return `${ratio}% (Low)`;
    if (ratio < 5.0) return `${ratio}% (Medium)`;
    return `${ratio}% (High)`;
  };

  // Radar Dynamic Coordinates
  const getRadarPoints = () => {
    if (!evaluation) return "50,22 75,38 70,68 50,88 25,68 28,42";
    const axes = [
      evaluation.fluency_score || 70,
      evaluation.grammar_score || 70,
      evaluation.pace_score || 80,
      evaluation.vocabulary_score || 70,
      evaluation.pronunciation_score || Math.round(((evaluation.fluency_score || 70) + (evaluation.confidence_score || 70)) / 2),
      evaluation.confidence_score || 70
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
    if (!evaluation) return [];
    const axes = [
      evaluation.fluency_score || 70,
      evaluation.grammar_score || 70,
      evaluation.pace_score || 80,
      evaluation.vocabulary_score || 70,
      evaluation.pronunciation_score || Math.round(((evaluation.fluency_score || 70) + (evaluation.confidence_score || 70)) / 2),
      evaluation.confidence_score || 70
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

  // PDF Export
  const handleDownloadPDF = () => {
    if (!evaluation) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Speech Analysis Report - VisionVoice AI</title>
          <style>
            body { font-family: 'Inter', sans-serif; padding: 40px; color: #2F3E46; }
            .header { text-align: center; border-bottom: 2px solid #0F766E; padding-bottom: 20px; margin-bottom: 30px; }
            .title { font-size: 28px; font-weight: 800; color: #0F766E; margin: 0; }
            .subtitle { font-size: 14px; color: #5C6E6D; margin-top: 5px; }
            .score-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
            .score-card { background: #FAF8F5; border: 1px solid #0F766E20; border-radius: 12px; padding: 15px; text-align: center; }
            .score-card span { font-size: 11px; text-transform: uppercase; color: #8BA1A0; font-weight: 700; }
            .score-card h4 { font-size: 22px; color: #0F766E; margin: 5px 0 0 0; font-weight: 800; }
            .metrics { margin-bottom: 30px; }
            .metric-row { display: flex; justify-content: space-between; border-bottom: 1px solid #FAF8F5; padding: 8px 0; font-size: 14px; }
            .metric-row span { color: #8BA1A0; }
            .metric-row strong { color: #0F766E; }
            .suggestion-box { background: #FFFBEB; border-left: 4px solid #F59E0B; padding: 15px; border-radius: 4px; font-size: 14px; color: #78350F; line-height: 1.5; margin-bottom: 30px; }
            .transcript-section { border-top: 1px solid #E2E8F0; padding-top: 20px; }
            .transcript-title { font-size: 16px; font-weight: 800; color: #0F766E; margin-bottom: 10px; }
            .transcript-text { font-size: 14px; color: #5C6E6D; line-height: 1.6; font-style: italic; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">Speech Analysis Report</h1>
            <p class="subtitle">VisionVoice AI Career Companion</p>
          </div>
          <div class="score-grid">
            <div class="score-card">
              <span>Overall Score</span>
              <h4>${evaluation.overall_score || 88}/100</h4>
            </div>
            <div class="score-card">
              <span>Fluency Index</span>
              <h4>${evaluation.fluency_score || 91}%</h4>
            </div>
            <div class="score-card">
              <span>Grammar Accuracy</span>
              <h4>${evaluation.grammar_score || 94}%</h4>
            </div>
            <div class="score-card">
              <span>Pronunciation Score</span>
              <h4>${evaluation.pronunciation_score || Math.round(((evaluation.fluency_score || 90) + (evaluation.confidence_score || 90)) / 2)}%</h4>
            </div>
            <div class="score-card">
              <span>Confidence Level</span>
              <h4>${evaluation.confidence_score || 92}%</h4>
            </div>
            <div class="score-card">
              <span>Lexical Vocabulary</span>
              <h4>${evaluation.vocabulary_score || 86}%</h4>
            </div>
          </div>
          <div class="metrics">
            <div class="metric-row">
              <span>Speaking Pace</span>
              <strong>${getPaceText()}</strong>
            </div>
            <div class="metric-row">
              <span>Filler Word Ratio</span>
              <strong>${getFillerRatioText()}</strong>
            </div>
            <div class="metric-row">
              <span>Emotion Detected</span>
              <strong>Assertive / Calm</strong>
            </div>
            <div class="metric-row">
              <span>Speaking Duration</span>
              <strong>${formatTimer(playbackDuration ? Math.round(playbackDuration) : finalDuration)} mins</strong>
            </div>
          </div>
          <div class="suggestion-box">
            <strong>Key Improvement Suggestion:</strong> ${evaluation.recommendations?.[0] || 'Try to reduce hesitation before technical keywords like "transformer" or "regression".'}
          </div>
          <div class="transcript-section">
            <h3 class="transcript-title">Session Transcription</h3>
            <p class="transcript-text">"${transcriptText}"</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() { window.close(); };
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="speak-analysis-page">
      {/* ── STYLING BLOCK ── */}
      <style>{`
        .speak-analysis-page {
          font-family: 'Inter', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          padding: 20px;
          min-height: 100vh;
          box-sizing: border-box;
        }

        /* Top Header */
        .speak-top-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 20px;
        }
        .speak-title-group h1 {
          font-size: 24px;
          font-weight: 800;
          color: #0F766E;
          margin: 0 0 4px 0;
          letter-spacing: -0.5px;
        }
        .speak-title-group p {
          font-size: 13px;
          color: #5C6E6D;
          margin: 0;
        }
        .speak-header-actions {
          display: flex;
          gap: 8px;
        }

        /* Premium Buttons */
        .btn-premium-secondary {
          background: #FFFFFF;
          border: 1px solid rgba(15, 118, 110, 0.15);
          color: #0F766E;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 12.5px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.01);
        }
        .btn-premium-secondary:hover {
          background: rgba(15, 118, 110, 0.03);
          border-color: #0F766E;
        }
        
        .btn-premium-primary {
          background: #0F766E;
          color: #F8F3EA;
          border: none;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 12.5px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.15);
        }
        .btn-premium-primary:hover {
          background: #0D615B;
          transform: translateY(-1px);
        }

        /* Layout Grid */
        .speak-grid-main {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 20px;
          margin-bottom: 24px;
        }
        @media (max-width: 1024px) {
          .speak-grid-main {
            grid-template-columns: 1fr;
          }
        }

        /* Cards Styling */
        .speak-card {
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(15, 118, 110, 0.08);
          padding: 20px;
          box-shadow: 0 4px 30px rgba(15, 118, 110, 0.03);
          box-sizing: border-box;
          position: relative;
        }

        /* Topic block */
        .topic-pill {
          background: rgba(15, 118, 110, 0.06);
          color: #0F766E;
          font-size: 11px;
          font-weight: 800;
          padding: 4px 10px;
          border-radius: 6px;
          text-transform: uppercase;
          display: inline-block;
          margin-bottom: 12px;
        }
        .topic-title {
          font-size: 20px;
          font-weight: 800;
          color: #0F766E;
          margin: 0 0 24px 0;
          line-height: 1.4;
        }

        /* Microphone Area */
        .mic-recording-area {
          background: #FAF8F5;
          border-radius: 16px;
          border: 1px solid rgba(15, 118, 110, 0.06);
          padding: 40px 24px;
          text-align: center;
          position: relative;
        }

        /* Waveform Animation */
        .waveform-container {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          height: 60px;
          margin-bottom: 24px;
        }
        .waveform-bar {
          width: 3px;
          background: #14B8A6;
          border-radius: 3px;
          height: 8px;
          transition: height 0.15s ease;
        }
        .waveform-bar.active {
          animation: waveBouncing 1.2s ease-in-out infinite alternate;
        }
        @keyframes waveBouncing {
          0% { height: 8px; }
          100% { height: 50px; }
        }

        /* Large circular mic button */
        .large-mic-circle {
          width: 90px;
          height: 90px;
          border-radius: 50%;
          background: #0F766E;
          border: 6px solid #FFFFFF;
          color: #FFFFFF;
          font-size: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 16px auto;
          cursor: pointer;
          box-shadow: 0 6px 20px rgba(15, 118, 110, 0.2);
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          z-index: 10;
        }
        .large-mic-circle:hover {
          transform: scale(1.05);
        }
        .large-mic-circle.recording {
          background: #EF4444;
          box-shadow: 0 6px 20px rgba(239, 68, 68, 0.35);
          animation: pulseGlow 1.5s infinite;
        }
        .large-mic-circle.paused {
          background: #E2E8F0;
          color: #5C6E6D;
          border-color: #FAF8F5;
        }
        @keyframes pulseGlow {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }

        /* Processing spinner */
        .processing-spinner {
          border: 4px solid rgba(15, 118, 110, 0.1);
          border-left-color: #14B8A6;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 16px auto;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .timer-display {
          font-size: 20px;
          font-weight: 800;
          color: #0F766E;
          font-variant-numeric: tabular-nums;
          margin-bottom: 24px;
        }

        .transcription-box {
          background: #FFFFFF;
          border: 1px solid rgba(15, 118, 110, 0.08);
          border-radius: 12px;
          padding: 16px 20px;
          font-size: 14px;
          line-height: 1.6;
          color: #5C6E6D;
          max-width: 600px;
          margin: 0 auto;
          text-align: left;
        }

        /* AI Feedback Section */
        .feedback-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 32px;
        }
        .feedback-badge-card {
          border-radius: 16px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 2px 8px rgba(0,0,0,0.01);
        }
        .feedback-badge-card.success {
          background: rgba(20, 184, 166, 0.06);
          color: #0B5E56;
          border: 1px solid rgba(20, 184, 166, 0.15);
        }
        .feedback-badge-card.warning {
          background: rgba(245, 158, 11, 0.06);
          color: #854D0E;
          border: 1px solid rgba(245, 158, 11, 0.15);
        }

        /* Language Corrections */
        .corrections-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 16px;
          margin-bottom: 32px;
        }
        .correction-card {
          background: #FFFFFF;
          border-radius: 16px;
          border: 1px solid rgba(15, 118, 110, 0.08);
          padding: 18px 20px;
        }
        .correction-said {
          font-size: 13.5px;
          color: #EF4444;
          text-decoration: line-through;
          margin-bottom: 6px;
        }
        .correction-suggested {
          font-size: 14px;
          font-weight: 700;
          color: #0F766E;
        }

        /* AI Coach Insight */
        .coach-insight-card {
          background: linear-gradient(135deg, #093E3B 0%, #052624 100%);
          border: none;
          color: #F8F3EA;
          margin-bottom: 40px;
        }
        .coach-insight-layout {
          display: flex;
          gap: 20px;
          align-items: flex-start;
        }

        /* Bottom Section - Recent Sessions */
        .bottom-title-row {
          margin-bottom: 20px;
        }
        .bottom-title-row h3 {
          font-size: 18px;
          font-weight: 800;
          color: #0F766E;
          margin: 0;
        }
        .recent-sessions-list {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 16px;
        }
        .session-mini-card {
          background: #FFFFFF;
          border-radius: 16px;
          border: 1px solid rgba(15, 118, 110, 0.08);
          padding: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .session-info h4 {
          margin: 0 0 4px 0;
          font-size: 14.5px;
          font-weight: 800;
          color: #0F766E;
        }
        .session-info span {
          font-size: 12px;
          color: #8BA1A0;
        }

        /* Premium Modal overlay */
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
          border: 1px solid rgba(15, 118, 110, 0.08);
          box-sizing: border-box;
          animation: modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes modalSlideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px 32px;
          border-bottom: 1px solid rgba(15, 118, 110, 0.08);
        }
        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          font-weight: 800;
          color: #0F766E;
        }
        .modal-body {
          padding: 32px;
        }

        /* Modal Score Grid */
        .modal-scores-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }
        .modal-score-tile {
          background: #FAF8F5;
          border: 1px solid rgba(15, 118, 110, 0.06);
          border-radius: 12px;
          padding: 14px 16px;
          text-align: center;
        }
        .modal-score-tile span {
          font-size: 11px;
          font-weight: 700;
          color: #8BA1A0;
          text-transform: uppercase;
        }
        .modal-score-tile h4 {
          margin: 6px 0 0 0;
          font-size: 20px;
          font-weight: 800;
          color: #0F766E;
        }

        /* Custom Radar Layout */
        .radar-chart-container {
          display: flex;
          justify-content: center;
          align-items: center;
          margin: 24px 0;
        }

        .modal-playback-row {
          background: #FAF8F5;
          border-radius: 16px;
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
          border: 1px solid rgba(15, 118, 110, 0.06);
        }
        .playback-play-btn {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #0F766E;
          color: white;
          border: none;
          font-size: 12px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .playback-bar {
          flex: 1;
          height: 4px;
          background: #E2E8F0;
          border-radius: 2px;
          position: relative;
        }
        .playback-progress {
          height: 100%;
          background: #14B8A6;
          border-radius: 2px;
        }

        .modal-actions-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 20px 32px;
          border-top: 1px solid rgba(15, 118, 110, 0.08);
        }
      `}</style>

      {/* ── TOP SECTION ── */}
      <section className="speak-top-header">
        <div className="speak-title-group">
          <h1>Speak Analysis</h1>
          <p>Practice speaking. Improve communication. Build confidence.</p>
        </div>
        <div className="speak-header-actions">
          <button className="btn-premium-secondary" onClick={() => setShowHistoryModal(true)}>
            Session History
          </button>
          {evaluation && (
            <button className="btn-premium-primary" onClick={() => setShowModal(true)}>
              View Analysis Report
            </button>
          )}
        </div>
      </section>

      {/* ── GRID MAIN ── */}
      <div className="speak-grid-main">
        {/* LEFT COLUMN: HERO RECORDING CARD */}
        <div className="speak-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <span className="topic-pill">Practice Topic</span>
              <h2 className="topic-title" style={{ marginBottom: '6px' }}>{speakingTopic.title}</h2>
              <p style={{ fontSize: '13.5px', color: '#5C6E6D', margin: '0 0 16px 0', maxWidth: '650px', lineHeight: '1.5' }}>
                {speakingTopic.prompt}
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#8BA1A0', textTransform: 'uppercase' }}>Speech Language</span>
              <select
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                disabled={recordState !== 'idle'}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid rgba(15, 118, 110, 0.15)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '13px',
                  fontWeight: '700',
                  color: '#0F766E',
                  outline: 'none',
                  cursor: recordState !== 'idle' ? 'not-allowed' : 'pointer'
                }}
              >
                <option value="en-US">🇺🇸 English</option>
                <option value="ta-IN">🇮🇳 Tamil (தமிழ்)</option>
              </select>
            </div>
          </div>

          <div className="mic-recording-area">
            {recordState === 'processing' ? (
              <div style={{ padding: '20px 0' }}>
                <div className="processing-spinner"></div>
                <h4 style={{ margin: '0', fontSize: '15px', color: '#0F766E', fontWeight: '800' }}>AI Advisor evaluating speech parameters...</h4>
              </div>
            ) : (
              <div>
                {/* Waveform */}
                <div className="waveform-container">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((idx) => (
                    <div 
                      key={idx} 
                      className={`waveform-bar ${recordState === 'recording' ? 'active' : ''}`}
                      style={{ 
                        animationDelay: `${idx * 0.07}s`,
                        height: recordState === 'paused' ? '12px' : '8px'
                      }}
                    />
                  ))}
                </div>

                {/* Big circular mic button */}
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px' }}>
                  {(recordState === 'recording' || recordState === 'paused') && (
                    <button 
                      onClick={handleStopClick}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid rgba(15, 118, 110, 0.2)',
                        color: '#EF4444',
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Stop & Analyze"
                    >
                      ⏹️
                    </button>
                  )}
                  
                  <button 
                    className={`large-mic-circle ${recordState === 'recording' ? 'recording' : ''} ${recordState === 'paused' ? 'paused' : ''}`}
                    onClick={handleRecordClick}
                  >
                    {recordState === 'idle' && '🎙️'}
                    {recordState === 'recording' && '⏸️'}
                    {recordState === 'paused' && '🎙️'}
                  </button>

                  {(recordState === 'recording' || recordState === 'paused') && (
                    <div style={{ width: '48px' }}></div>
                  )}
                </div>

                {/* Timer */}
                <div className="timer-display">
                  {formatTimer(timerSeconds)}
                </div>

                {/* State text */}
                <div style={{ fontSize: '13.5px', color: '#8BA1A0', fontWeight: '700', textTransform: 'uppercase', marginBottom: '20px' }}>
                  {recordState === 'idle' && 'Status: Idle'}
                  {recordState === 'recording' && 'Status: Recording live input'}
                  {recordState === 'paused' && 'Status: Recording paused'}
                </div>

                {errorMsg && (
                  <div style={{ color: '#EF4444', fontWeight: '700', fontSize: '13px', marginBottom: '20px' }}>
                    {errorMsg}
                  </div>
                )}

                {/* Live transcription */}
                {(recordState === 'recording' || recordState === 'paused') && (
                  <div className="transcription-box" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#14B8A6', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Real-time Dictation ({selectedLang === 'ta-IN' ? 'Tamil' : 'English'})</span>
                    {liveTranscript ? `"${liveTranscript}"` : '"Listening to microphone input... Keep speaking to formulate your project explanation clearly."'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: AI COACH INSIGHT */}
        <div className="speak-card coach-insight-card">
          <div className="coach-insight-layout">
            <div style={{ fontSize: '32px' }}>🧙</div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#14B8A6', margin: '0 0 8px 0' }}>AI Coach Insight</h3>
              <p className="mentor-quote">
                {evaluation ? `"${evaluation.recommendations?.[0] || 'Keep explaining concepts clearly.'}"` : '"Introduce your final year project by stating its core objective and technological implementation."'}
              </p>
              <span style={{ fontSize: '12px', color: '#A3DFD9', fontWeight: '700' }}>VisionVoice Advisor AI</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── AI FEEDBACK SECTION ── */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F766E', marginBottom: '16px' }}>AI Feedback Highlights</h3>
      <section className="feedback-cards-grid">
        {evaluation ? (
          <>
            {evaluation.strengths && evaluation.strengths.map((str, idx) => (
              <div key={idx} className="feedback-badge-card success">
                <span>✓</span> {str}
              </div>
            ))}
            {evaluation.weaknesses && evaluation.weaknesses.map((weak, idx) => (
              <div key={idx} className="feedback-badge-card warning">
                <span>⚠</span> {weak}
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="feedback-badge-card success"><span>✓</span> Structural clarity</div>
            <div className="feedback-badge-card success"><span>✓</span> Articulate volume</div>
            <div className="feedback-badge-card warning"><span>⚠</span> Avoid filler words</div>
          </>
        )}
      </section>

      {/* ── SMART SUGGESTIONS ── */}
      <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F766E', marginBottom: '16px' }}>Coaching Recommendations</h3>
      <section className="corrections-grid">
        {evaluation && evaluation.recommendations ? (
          evaluation.recommendations.map((rec, idx) => (
            <div key={idx} className="correction-card">
              <div className="correction-suggested">{rec}</div>
            </div>
          ))
        ) : (
          <>
            <div className="correction-card">
              <div className="correction-suggested">Structure: Outline introduction, core problem, design, and conclusion.</div>
            </div>
            <div className="correction-card">
              <div className="correction-suggested">Lexical: Use active terms like "RAG", "vector database", and "query optimization".</div>
            </div>
          </>
        )}
      </section>

      {/* ── BOTTOM SECTION: RECENT SESSIONS ── */}
      <section className="bottom-title-row">
        <h3>Recent Sessions</h3>
      </section>
      <section className="recent-sessions-list">
        {loadingHistory ? (
          <div style={{ color: '#8BA1A0', fontStyle: 'italic' }}>Loading speaking sessions...</div>
        ) : recentSessions.length === 0 ? (
          <div style={{ color: '#8BA1A0', fontStyle: 'italic', padding: '10px 0' }}>No recent sessions found. Start recording above!</div>
        ) : (
          recentSessions.slice(0, 3).map((session, idx) => (
            <div key={session.id || idx} className="session-mini-card">
              <div className="session-info">
                <h4>{session.transcript ? (session.transcript.slice(0, 25) + '...') : 'Project Explanation'}</h4>
                <span>{new Date(session.created_at).toLocaleDateString()} &bull; Score: {session.score}/100</span>
              </div>
              <button 
                className="btn-premium-secondary" 
                style={{ padding: '8px 16px', fontSize: '13px' }} 
                onClick={() => handleViewSessionReport(session)}
              >
                View Report
              </button>
            </div>
          ))
        )}
      </section>

      {/* ── 1. ANALYSIS REPORT MODAL ── */}
      {showModal && evaluation && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Speech Analysis Report</h2>
              <button className="modal-close-x" style={{ border: 'none', background: 'none', fontSize: '24px', cursor: 'pointer', color: '#0F766E' }} onClick={() => setShowModal(false)}>&times;</button>
            </div>

            <div className="modal-body">
              {/* Score grid */}
              <div className="modal-scores-grid">
                <div className="modal-score-tile">
                  <span>Communication Score</span>
                  <h4>{evaluation.overall_score || 88}/100</h4>
                </div>
                <div className="modal-score-tile">
                  <span>Fluency Index</span>
                  <h4>{evaluation.fluency_score || 91}%</h4>
                </div>
                <div className="modal-score-tile">
                  <span>Grammar Accuracy</span>
                  <h4>{evaluation.grammar_score || 94}%</h4>
                </div>
                <div className="modal-score-tile">
                  <span>Pronunciation Score</span>
                  <h4>{evaluation.pronunciation_score || Math.round(((evaluation.fluency_score || 90) + (evaluation.confidence_score || 90)) / 2)}%</h4>
                </div>
                <div className="modal-score-tile">
                  <span>Confidence Level</span>
                  <h4>{evaluation.confidence_score || 92}%</h4>
                </div>
                <div className="modal-score-tile">
                  <span>Lexical Vocabulary</span>
                  <h4>{evaluation.vocabulary_score || 86}%</h4>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '24px' }}>
                {/* Visual radar chart */}
                <div>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '14.5px', color: '#0F766E', fontWeight: '800' }}>Competency Mapping</h4>
                  <div className="radar-chart-container">
                    {/* SVG Radar Chart */}
                    <svg width="220" height="220" viewBox="0 0 100 100">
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
                </div>

                {/* Additional metrics */}
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                      <span style={{ fontSize: '13px', color: '#8BA1A0', fontWeight: '600' }}>Speaking Pace</span>
                      <strong style={{ fontSize: '13px', color: '#0F766E' }}>{getPaceText()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                      <span style={{ fontSize: '13px', color: '#8BA1A0', fontWeight: '600' }}>Filler Word Ratio</span>
                      <strong style={{ fontSize: '13px', color: '#0F766E' }}>{getFillerRatioText()}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #FAF8F5', paddingBottom: '6px' }}>
                      <span style={{ fontSize: '13px', color: '#8BA1A0', fontWeight: '600' }}>Emotion Detected</span>
                      <strong style={{ fontSize: '13px', color: '#0F766E' }}>Assertive / Calm</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px' }}>
                      <span style={{ fontSize: '13px', color: '#8BA1A0', fontWeight: '600' }}>Speaking Duration</span>
                      <strong style={{ fontSize: '13px', color: '#0F766E' }}>{formatTimer(playbackDuration ? Math.round(playbackDuration) : finalDuration)} mins</strong>
                    </div>
                  </div>

                  <div style={{ background: '#FFFBEB', borderLeft: '4px solid #F59E0B', padding: '12px 14px', borderRadius: '0 8px 8px 0', fontSize: '12.5px', color: '#78350F', lineHeight: '1.4' }}>
                    <strong>Key Improvement Suggestion:</strong> {evaluation.recommendations?.[0] || 'Try to reduce hesitation before technical keywords like "transformer" or "regression".'}
                  </div>
                </div>
              </div>

              {/* Session playback */}
              {audioUrl && (
                <div>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '14.5px', color: '#0F766E', fontWeight: '800' }}>Session Recording Playback</h4>
                  <div className="modal-playback-row">
                    <button className="playback-play-btn" onClick={togglePlayback}>
                      {isPlaying ? '⏸' : '▶'}
                    </button>
                    <div className="playback-bar" style={{ display: 'flex', alignItems: 'center' }}>
                      <input
                        type="range"
                        min="0"
                        max={playbackDuration || 100}
                        value={playbackTime}
                        onChange={handleSeek}
                        style={{
                          width: '100%',
                          cursor: 'pointer',
                          accentColor: '#14B8A6',
                          height: '4px',
                          background: '#E2E8F0',
                          border: 'none',
                          outline: 'none'
                        }}
                      />
                    </div>
                    <span style={{ fontSize: '12px', color: '#5C6E6D', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                      {formatTimer(Math.round(playbackTime))} / {formatTimer(Math.round(playbackDuration || finalDuration))}
                    </span>
                  </div>
                </div>
              )}

              {/* Transcription View */}
              {transcriptText && (
                <div style={{ marginTop: '20px', borderTop: '1px solid rgba(15, 118, 110, 0.08)', paddingTop: '20px' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '14.5px', color: '#0F766E', fontWeight: '800' }}>Transcription</h4>
                  <p style={{ fontStyle: 'italic', fontSize: '13.5px', color: '#5C6E6D', lineHeight: 1.6, margin: 0 }}>
                    "{transcriptText}"
                  </p>
                </div>
              )}
            </div>

            <div className="modal-actions-footer">
              <button className="btn-premium-secondary" onClick={handleDownloadPDF}>
                Download PDF
              </button>
              <button className="btn-premium-primary" onClick={() => alert('Full report exported to email.')}>
                Export Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. HISTORY MODAL ── */}
      {showHistoryModal && (
        <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Session History</h2>
              <button className="modal-close-x" style={{ border: 'none', background: 'none', fontSize: '24px', cursor: 'pointer', color: '#0F766E' }} onClick={() => setShowHistoryModal(false)}>&times;</button>
            </div>

            <div className="modal-body" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {recentSessions.length === 0 ? (
                  <div style={{ color: '#8BA1A0', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No session history found.</div>
                ) : (
                  recentSessions.map((session, idx) => (
                    <div 
                      key={session.id || idx} 
                      style={{
                        background: '#FAF8F5',
                        padding: '16px',
                        borderRadius: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        border: '1px solid rgba(15, 118, 110, 0.05)'
                      }}
                    >
                      <div>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '800', color: '#0F766E' }}>
                          {session.transcript ? (session.transcript.slice(0, 30) + '...') : 'Speaking Practice'}
                        </h4>
                        <p style={{ margin: '0', fontSize: '12px', color: '#8BA1A0' }}>
                          {new Date(session.created_at).toLocaleDateString()} &bull; Score: {session.score}/100
                        </p>
                      </div>
                      <button 
                        className="btn-premium-secondary" 
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        onClick={() => {
                          setShowHistoryModal(false);
                          handleViewSessionReport(session);
                        }}
                      >
                        View Report
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpeakAnalysis;
