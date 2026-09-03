import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { FileText, ClipboardList, Target, Eye, Star, Briefcase, Folder, Search, AlignLeft, Type, LayoutGrid, CheckSquare, Palette, X } from 'lucide-react';

const StatusDot = ({ score }) => {
  let color = 'bg-[#34C759]'; // Excellent
  if (score < 60) color = 'bg-[#FF5C5C]'; // Poor
  else if (score < 80) color = 'bg-[#F5A623]'; // Average
  return <div className={`w-2.5 h-2.5 rounded-full ${color}`} />;
};

const StatusBadge = ({ score }) => {
  let text = 'Excellent';
  let colorClass = 'text-[#34C759] bg-[#34C759]/10';
  
  if (score < 60) {
    text = 'Needs Work';
    colorClass = 'text-[#FF5C5C] bg-[#FF5C5C]/10';
  } else if (score < 80) {
    text = 'Good';
    colorClass = 'text-[#D6B98A] bg-[#D6B98A]/15'; // Using Accent color #D6B98A as requested for average
  }

  return (
    <div className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${colorClass}`}>
      {text}
    </div>
  );
};

// Tree nodes
const RootNode = ({ score }) => (
  <div className="relative z-10 w-[200px] bg-[#2E2E2E] rounded-2xl p-5 shadow-[0_12px_24px_rgba(46,46,46,0.2)] text-white border border-[#444] flex flex-col justify-between h-[140px]">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center bg-white/5">
        <FileText className="w-5 h-5 text-[#D6B98A]" />
      </div>
      <div className="text-sm font-semibold text-[#ECE5DD]">Resume Score</div>
    </div>
    <div className="flex items-end justify-between">
      <div className="flex items-baseline">
        <span className="text-4xl font-bold">{score}</span>
        <span className="text-sm text-white/50 ml-1">/100</span>
      </div>
      <StatusBadge score={score} />
    </div>
    {/* Connection dot */}
    <div className="absolute top-1/2 -right-1.5 w-3 h-3 bg-[#F7F3EC] border-[3px] border-[#2E2E2E] rounded-full transform -translate-y-1/2 z-20"></div>
  </div>
);

const CategoryNode = ({ title, score, icon: Icon }) => (
  <div className="relative z-10 w-[220px] bg-white rounded-2xl p-4 shadow-sm border border-[#ECE5DD] flex gap-4 items-center h-[100px]">
    {/* Left connection dot */}
    <div className="absolute top-1/2 -left-1.5 w-3 h-3 bg-white border-[3px] border-[#E0D9CC] rounded-full transform -translate-y-1/2 z-20"></div>
    {/* Right connection dot */}
    <div className="absolute top-1/2 -right-1.5 w-3 h-3 bg-white border-[3px] border-[#E0D9CC] rounded-full transform -translate-y-1/2 z-20"></div>
    
    <div className="w-10 h-10 rounded-xl bg-[#F7F3EC] flex items-center justify-center shrink-0">
      <Icon className="w-5 h-5 text-[#8A7963]" />
    </div>
    <div className="flex flex-col w-full">
      <div className="text-[13px] font-bold text-[#2E2E2E] mb-1">{title}</div>
      <div className="flex items-center justify-between w-full">
        <div className="flex items-baseline">
          <span className="text-xl font-bold text-[#2E2E2E]">{score}</span>
          <span className="text-[10px] text-[#6B6B6B] ml-0.5">/100</span>
        </div>
        <StatusBadge score={score} />
      </div>
    </div>
  </div>
);

const LeafNode = ({ title, score, icon: Icon }) => (
  <div className="relative z-10 w-[200px] bg-white rounded-xl p-3 shadow-sm border border-[#ECE5DD] flex items-center justify-between h-[52px]">
    {/* Left connection dot */}
    <div className="absolute top-1/2 -left-1.5 w-3 h-3 bg-white border-[3px] border-[#E0D9CC] rounded-full transform -translate-y-1/2 z-20"></div>
    
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-[#F7F3EC] flex items-center justify-center shrink-0 border border-[#ECE5DD]/50">
        <Icon className="w-4 h-4 text-[#8A7963]" />
      </div>
      <div className="text-[13px] font-semibold text-[#2E2E2E]">{title}</div>
    </div>
    <div className="flex items-center gap-2">
      <div className="flex items-baseline">
        <span className="text-[15px] font-bold text-[#34C759]">{score}</span>
        <span className="text-[9px] text-[#6B6B6B]">/100</span>
      </div>
      <StatusDot score={score} />
    </div>
  </div>
);

// Progress bar component
const ProgressBar = ({ label, score }) => (
  <div className="mb-4 last:mb-0">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded bg-[#F7F3EC] flex items-center justify-center">
          <ClipboardList className="w-3.5 h-3.5 text-[#8A7963]" />
        </div>
        <span className="text-[13px] font-bold text-[#2E2E2E]">{label}</span>
      </div>
      <div className="flex items-baseline">
        <span className="text-[13px] font-bold text-[#34C759]">{score}</span>
        <span className="text-[9px] text-[#6B6B6B]">/100</span>
      </div>
    </div>
    <div className="h-[6px] w-full bg-[#EAE4D9] rounded-full overflow-hidden">
      <div 
        className="h-full bg-[#2E2E2E] rounded-full" 
        style={{ width: `${score}%` }}
      />
    </div>
  </div>
);

// Main Component
const ResumeTreeAnalytics = ({ latestAnalysis, onClose }) => {
  // Using actual scores or calculating heuristics if unavailable
  const ats = latestAnalysis?.ats_score ?? 82;
  const fmt = latestAnalysis?.resume_score ?? 88;
  const jd = (latestAnalysis?.jd_match_score > 0) ? latestAnalysis.jd_match_score : 81;
  
  const overall = Math.round((ats + fmt + jd) / 3);

  // Heuristic mock scores for leaf nodes to populate the tree
  const contentScore = fmt;
  const skillsScore = Math.min(100, contentScore + 4);
  const expScore = Math.max(0, contentScore - 2);
  const projScore = Math.max(0, contentScore - 3);

  const atsScore = ats;
  const keywordScore = Math.max(0, atsScore - 4);
  const formatScore = Math.min(100, atsScore + 3);
  const readScore = Math.min(100, atsScore + 1);

  const presentationScore = jd; // Using jd as a proxy for presentation if it exists
  const layoutScore = Math.min(100, presentationScore + 3);
  const consistencyScore = Math.max(0, presentationScore - 1);
  const designScore = Math.max(0, presentationScore - 2);

  return createPortal(
    <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 sm:p-8 bg-[#2E2E2E]/60 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-[#F7F3EC] w-full max-w-[1200px] h-[90vh] max-h-[750px] rounded-[32px] shadow-2xl flex flex-col overflow-hidden relative border border-[#E0D9CC]"
      >
        {/* Header */}
        <div className="px-8 py-5 border-b border-[#E0D9CC] flex items-center justify-between bg-[#F7F3EC] shrink-0 z-20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg border border-[#ECE5DD] shadow-sm">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2E2E2E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
              </svg>
            </div>
            <h2 className="text-xl font-bold text-[#2E2E2E]">Score Progression</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-[#6B6B6B] hover:bg-white hover:text-[#2E2E2E] rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-x-auto overflow-y-auto p-4 sm:p-8 relative">
          <div className="min-w-[950px] h-full flex gap-6 lg:gap-8 justify-center">
            
            {/* Tree Container (Scaled Down) */}
            <div className="relative shrink-0 w-[646px] h-[480px] mt-4">
              <div className="absolute inset-0 transform scale-[0.85] origin-top-left">
                {/* SVG Connectors */}
                <svg className="absolute inset-0 w-full h-[600px] pointer-events-none" style={{ zIndex: 0 }}>
                  {/* 1st Level Links */}
                  <path d="M 200 290 C 240 290, 240 110, 280 110" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 200 290 L 280 290" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 200 290 C 240 290, 240 470, 280 470" fill="none" stroke="#D1C8BA" strokeWidth="2" />

                  {/* 2nd Level Links - Content */}
                  <path d="M 500 110 C 530 110, 530 50, 560 50" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 500 110 L 560 110" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 500 110 C 530 110, 530 170, 560 170" fill="none" stroke="#D1C8BA" strokeWidth="2" />

                  {/* 2nd Level Links - ATS */}
                  <path d="M 500 290 C 530 290, 530 230, 560 230" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 500 290 L 560 290" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 500 290 C 530 290, 530 350, 560 350" fill="none" stroke="#D1C8BA" strokeWidth="2" />

                  {/* 2nd Level Links - Presentation */}
                  <path d="M 500 470 C 530 470, 530 410, 560 410" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 500 470 L 560 470" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                  <path d="M 500 470 C 530 470, 530 530, 560 530" fill="none" stroke="#D1C8BA" strokeWidth="2" />
                </svg>

                {/* Col 1: Root */}
                <div className="absolute top-[220px] left-0">
                  <RootNode score={overall} />
                </div>

                {/* Col 2: Categories */}
                <div className="absolute top-[60px] left-[280px]">
                  <CategoryNode title="Content Quality" score={contentScore} icon={ClipboardList} />
                </div>
                <div className="absolute top-[240px] left-[280px]">
                  <CategoryNode title="ATS Optimization" score={atsScore} icon={Target} />
                </div>
                <div className="absolute top-[420px] left-[280px]">
                  <CategoryNode title="Presentation" score={presentationScore} icon={Eye} />
                </div>

                {/* Col 3: Leaves */}
                {/* Content Leaves */}
                <div className="absolute top-[24px] left-[560px]">
                  <LeafNode title="Skills" score={skillsScore} icon={Star} />
                </div>
                <div className="absolute top-[84px] left-[560px]">
                  <LeafNode title="Experience" score={expScore} icon={Briefcase} />
                </div>
                <div className="absolute top-[144px] left-[560px]">
                  <LeafNode title="Projects" score={projScore} icon={Folder} />
                </div>
                
                {/* ATS Leaves */}
                <div className="absolute top-[204px] left-[560px]">
                  <LeafNode title="Keywords" score={keywordScore} icon={Search} />
                </div>
                <div className="absolute top-[264px] left-[560px]">
                  <LeafNode title="Formatting" score={formatScore} icon={AlignLeft} />
                </div>
                <div className="absolute top-[324px] left-[560px]">
                  <LeafNode title="Readability" score={readScore} icon={Type} />
                </div>

                {/* Presentation Leaves */}
                <div className="absolute top-[384px] left-[560px]">
                  <LeafNode title="Layout" score={layoutScore} icon={LayoutGrid} />
                </div>
                <div className="absolute top-[444px] left-[560px]">
                  <LeafNode title="Consistency" score={consistencyScore} icon={CheckSquare} />
                </div>
                <div className="absolute top-[504px] left-[560px]">
                  <LeafNode title="Design" score={designScore} icon={Palette} />
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="w-[320px] shrink-0 bg-white rounded-3xl border border-[#ECE5DD] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] flex flex-col h-full relative z-10">
              
              <h3 className="text-[15px] font-bold text-[#2E2E2E] text-center mb-6">Overall Resume Score</h3>
              
              {/* Circular Gauge */}
              <div className="flex flex-col items-center mb-8 relative">
                <svg width="180" height="180" viewBox="0 0 100 100" className="transform -rotate-90">
                  {/* Background Track */}
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#EAE4D9" strokeWidth="8" strokeDasharray="188.5 62.8" strokeDashoffset="-31.4" />
                  {/* Progress Arc */}
                  <circle 
                    cx="50" cy="50" r="40" fill="none" stroke="#2E2E2E" strokeWidth="8" 
                    strokeLinecap="round" 
                    style={{ strokeDasharray: '188.5 62.8', strokeDashoffset: -31.4 - (188.5 * (1 - overall/100)) }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center mt-2">
                  <span className="text-[42px] font-bold text-[#2E2E2E] leading-none">{overall}</span>
                  <span className="text-[13px] font-medium text-[#6B6B6B]">/100</span>
                </div>
                <div className="mt-[-20px] z-10">
                  <StatusBadge score={overall} />
                </div>
              </div>

              <p className="text-[13px] text-[#6B6B6B] text-center leading-relaxed mb-8 px-2">
                Your resume is well-structured. Focus on improving keywords to boost your ATS score.
              </p>

              <div className="mt-auto">
                <h4 className="text-[14px] font-bold text-[#2E2E2E] mb-4">Section Breakdown</h4>
                <ProgressBar label="Content Quality" score={contentScore} />
                <ProgressBar label="ATS Optimization" score={atsScore} />
                <ProgressBar label="Presentation" score={presentationScore} />
              </div>

            </div>

          </div>
        </div>

        {/* Footer Legend */}
        <div className="px-8 py-4 bg-[#F7F3EC] border-t border-[#E0D9CC] flex items-center justify-end gap-6 shrink-0 z-20">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#34C759]" />
            <span className="text-[12px] font-medium text-[#6B6B6B]">Excellent (80-100)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#F5A623]" />
            <span className="text-[12px] font-medium text-[#6B6B6B]">Needs Improvement (60-79)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#FF5C5C]" />
            <span className="text-[12px] font-medium text-[#6B6B6B]">Poor (0-59)</span>
          </div>
        </div>

      </motion.div>
    </div>,
    document.body
  );
};

export default ResumeTreeAnalytics;
