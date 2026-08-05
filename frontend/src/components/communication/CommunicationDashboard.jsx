import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Download, Calendar, Mic, MessageSquare, Video, 
  BarChart3, Zap, Flame, Trophy, Activity 
} from 'lucide-react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer, Tooltip 
} from 'recharts';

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
  const pronunciation = grammar !== null ? Math.round((fluency + confidence) / 2) : null;

  const streak = user?.profile?.streak || 0;
  const xp = user?.profile?.xp || 0;
  const level = Math.floor(xp / 100) + 1;

  const getLabel = (s) => {
    if (s === null) return 'Not Assessed';
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Average';
    return 'Needs Work';
  };

  const radarData = [
    { subject: 'Fluency', A: fluency || 0, fullMark: 100 },
    { subject: 'Grammar', A: grammar || 0, fullMark: 100 },
    { subject: 'Overall', A: overall || 0, fullMark: 100 },
    { subject: 'Vocab', A: vocab || 0, fullMark: 100 },
    { subject: 'Pronunciation', A: pronunciation || 0, fullMark: 100 },
    { subject: 'Confidence', A: confidence || 0, fullMark: 100 },
  ];

  const handleDownloadReport = () => {
    const win = window.open('', '_blank');
    if (!win) { alert('Please allow pop-ups to download the report.'); return; }
    
    // Simplistic text fallback for print report for brevity in this redesign
    win.document.write(`<html><body><h2>Communication Report</h2><p>Print via browser</p><script>window.print();</script></body></html>`);
    win.document.close();
  };

  const MetricBar = ({ label, score }) => (
    <div className="mb-4">
      <div className="flex justify-between items-end mb-2">
        <span className="text-sm font-semibold text-premium-primary">{label}</span>
        <span className="text-sm font-bold text-premium-sidebar">{score !== null ? `${score}%` : 'N/A'}</span>
      </div>
      <div className="h-2 w-full bg-premium-border/40 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score || 0}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full bg-premium-sidebar rounded-full"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-full p-6 lg:p-10 bg-premium-bg font-sans">
      
      {/* Hero Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 bg-premium-sidebar rounded-3xl p-8 shadow-sm"
      >
        <div>
          <div className="text-xs font-bold tracking-widest text-white/50 uppercase mb-2">Communication Hub</div>
          <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Your Communication Dashboard</h2>
          <p className="text-white/70 text-sm font-medium">Track your speaking skills, daily streaks, and AI-powered feedback</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowPreviewModal(true)}
          className="flex items-center gap-2 bg-white/10 border border-white/20 text-white px-5 py-3 rounded-xl font-semibold text-sm shadow-sm transition-colors hover:bg-white/20"
        >
          <Download className="w-4 h-4" />
          View Full Report
        </motion.button>
      </motion.div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Overall Score', value: overall !== null ? `${overall}%` : 'N/A', sub: getLabel(overall), icon: <BarChart3 className="w-5 h-5 text-premium-accent" /> },
          { label: 'Day Streak', value: `${streak}d`, sub: streak > 0 ? 'Keep it up!' : 'Start today!', icon: <Flame className="w-5 h-5 text-orange-500" /> },
          { label: 'Current Level', value: `Lv ${level}`, sub: `${xp} XP total`, icon: <Zap className="w-5 h-5 text-yellow-600" /> },
          { label: 'XP Earned', value: xp, sub: `${100 - (xp % 100)} XP to Lv ${level + 1}`, icon: <Trophy className="w-5 h-5 text-premium-sidebar" /> },
        ].map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="bg-premium-card border border-premium-border rounded-2xl p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="bg-premium-bg p-2 rounded-xl border border-premium-border/50">
                {stat.icon}
              </div>
            </div>
            <div className="text-2xl font-bold text-premium-primary mb-1">{stat.value}</div>
            <div className="text-xs font-semibold text-premium-primary">{stat.label}</div>
            <div className="text-[10px] font-medium text-premium-secondary mt-1">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {[
          { icon: <Calendar className="w-6 h-6 text-premium-sidebar" />, label: 'Daily Challenge', desc: "Complete today's challenge", tab: 'daily_challenge' },
          { icon: <Activity className="w-6 h-6 text-premium-accent" />, label: 'Speak Analysis', desc: 'Analyze your speaking', tab: 'coaching' },
          { icon: <MessageSquare className="w-6 h-6 text-purple-700" />, label: 'AI Conversation', desc: 'Practice conversational skills', tab: 'conversation_partner' },
          { icon: <Video className="w-6 h-6 text-orange-700" />, label: 'Mock Interviews', desc: 'Simulate technical interviews', tab: 'interviews' },
        ].map((item, idx) => (
          <motion.button
            key={idx}
            whileHover={{ y: -4, boxShadow: "0 12px 30px rgba(0,0,0,0.06)" }}
            onClick={() => setActiveTab(item.tab)}
            className="flex flex-col items-start bg-premium-card border border-premium-border rounded-2xl p-6 text-left transition-all"
          >
            <div className="mb-4 bg-premium-bg p-3 rounded-2xl border border-premium-border/50">
              {item.icon}
            </div>
            <h3 className="font-bold text-premium-primary text-sm mb-1">{item.label}</h3>
            <p className="text-xs text-premium-secondary font-medium">{item.desc}</p>
          </motion.button>
        ))}
      </div>

      {/* Main Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        
        {/* Score Breakdown */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-premium-card border border-premium-border rounded-3xl p-6 lg:p-8 shadow-sm flex flex-col"
        >
          <h3 className="text-base font-bold text-premium-primary mb-6 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-premium-accent" />
            Score Breakdown
          </h3>
          
          {latest ? (
            <div className="flex-1 flex flex-col justify-center">
              <MetricBar label="Grammar & Accuracy" score={grammar} />
              <MetricBar label="Fluency & Pace" score={fluency} />
              <MetricBar label="Confidence & Delivery" score={confidence} />
              <MetricBar label="Vocabulary Range" score={vocab} />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <div className="w-16 h-16 bg-premium-bg border border-premium-border/50 rounded-full flex items-center justify-center mb-4">
                <Mic className="w-8 h-8 text-premium-secondary" />
              </div>
              <p className="text-sm font-medium text-premium-secondary mb-4">Complete a speaking session to see your breakdown</p>
              <button
                onClick={() => setActiveTab('coaching')}
                className="bg-premium-sidebar text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-premium-sidebar/90 transition-colors"
              >
                Start Speaking
              </button>
            </div>
          )}
        </motion.div>

        {/* AI Feedback & Competency Radar */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col gap-6"
        >
          {/* Feedback Card */}
          <div className="bg-premium-card border border-premium-border rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-premium-primary mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-premium-accent" />
              AI Coach Feedback
            </h3>
            {latest?.feedback || latest?.overall_feedback ? (
              <div className="bg-premium-bg border border-premium-border/50 rounded-2xl p-5 text-sm font-medium text-premium-primary leading-relaxed">
                {latest.feedback || latest.overall_feedback}
              </div>
            ) : (
              <div className="bg-premium-bg border border-premium-border/50 rounded-2xl p-6 text-center text-sm font-medium text-premium-secondary">
                AI feedback will appear here after your first assessment.
              </div>
            )}
          </div>

          {/* Competency Radar */}
          <div className="bg-premium-card border border-premium-border rounded-3xl p-6 shadow-sm flex-1 flex flex-col items-center justify-center min-h-[250px]">
            <h3 className="text-sm font-bold text-premium-primary uppercase tracking-wider mb-2 self-start">Competency Mapping</h3>
            <div className="w-full h-full max-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="#ECE5DD" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#747474', fontSize: 10, fontWeight: 600 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Student" dataKey="A" stroke="#2E3135" fill="#2E3135" fillOpacity={0.15} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #ECE5DD' }} itemStyle={{ color: '#2E3135', fontWeight: 600 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </motion.div>
      </div>

      {/* Recent Sessions */}
      {recentSessions.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-premium-card border border-premium-border rounded-3xl p-6 lg:p-8 shadow-sm"
        >
          <h3 className="text-base font-bold text-premium-primary mb-6">Recent Sessions</h3>
          <div className="flex flex-col gap-3">
            {recentSessions.slice(0, 5).map((s, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-premium-bg border border-premium-border/50 rounded-2xl">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-premium-border/50 flex items-center justify-center text-lg shadow-sm">
                    {s.has_completed_challenge ? '✅' : '📅'}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-premium-primary">{s.topic || s.challenge_type || 'Daily Challenge'}</div>
                    <div className="text-xs font-medium text-premium-secondary">
                      {s.date || (s.created_at ? new Date(s.created_at).toLocaleDateString() : 'N/A')}
                    </div>
                  </div>
                </div>
                {(s.score || s.overall_score) && (
                  <div className="text-lg font-black text-premium-sidebar bg-premium-sidebar/5 px-3 py-1 rounded-lg">
                    {s.score || s.overall_score}%
                  </div>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Preview Modal Placeholder */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-premium-sidebar/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowPreviewModal(false)}>
          <div className="bg-premium-card w-full max-w-2xl rounded-3xl p-8 shadow-2xl flex flex-col items-center justify-center gap-4 border border-premium-border" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-premium-primary">Report Preview</h3>
            <p className="text-sm text-premium-secondary text-center">
              The full PDF report generation is currently being rebuilt for the new interface.
            </p>
            <button 
              onClick={() => setShowPreviewModal(false)}
              className="mt-4 bg-premium-sidebar text-white px-6 py-2 rounded-xl font-semibold shadow-sm hover:bg-premium-sidebar/90"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default CommunicationDashboard;