import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Users, Activity, FileText, Upload, Plus, AlertCircle, ChevronRight, Download, BarChart2 } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

const StaffDashboard = ({ user, setToken, setUser }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [students, setStudents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [batchFilter, setBatchFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const role = user?.staff_profile?.role_type || 'JA';
  const department = user?.staff_profile?.department || '';

  useEffect(() => {
    // If JA, force tab to students since they don't have overview
    if (role === 'JA' && activeTab === 'overview') {
      setActiveTab('students');
    }
    fetchData();
  }, [role, department]);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem('access');
    try {
      if (role === 'HOD') {
        const res = await fetch(`${API_BASE}/api/admin/analytics/department/?department=${department}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAnalytics(data);
        }
      }

      // We'll mock the student profiles fetch for now if it doesn't exist
      const stRes = await fetch(`${API_BASE}/api/admin/student-profiles/?department=${department}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (stRes.ok) {
        const stData = await stRes.json();
        setStudents(stData.results || stData);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleImpersonate = async (studentUser) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/switch-user/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username: studentUser.register_number })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('switched_from_admin', 'true');
        localStorage.setItem('original_admin_username', user.username);
        localStorage.setItem('access', data.access);
        if (data.refresh) localStorage.setItem('refresh', data.refresh);
        window.location.reload();
      } else {
        alert("Failed to view student dashboard");
      }
    } catch (err) {
      console.error(err);
      alert("Error switching user");
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#FBF8F5] flex items-center justify-center font-outfit text-[#26282C]">Loading dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-[#FBF8F5] font-outfit">
      {/* Topbar */}
      <header className="bg-white border-b border-[#ECE5DD] px-8 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-[#26282C] rounded-xl flex items-center justify-center text-white font-bold text-xl">
            M
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1F2022] tracking-tight">Learn2Lead</h1>
            <p className="text-sm font-medium text-[#747474]">
              {role === 'HOD' ? 'Head of Department Portal' : 'Junior Assistant Portal'} • {department}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              localStorage.removeItem('access');
              localStorage.removeItem('refresh');
              window.location.reload();
            }}
            className="px-4 py-2 bg-white border border-[#ECE5DD] text-[#26282C] rounded-lg font-medium text-sm hover:bg-[#FBF8F5] transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-8 py-8 flex gap-8">
        {/* Sidebar */}
        <div className="w-[240px] shrink-0">
          <nav className="flex flex-col gap-2 sticky top-[100px]">
            {role === 'HOD' && (
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'overview'
                    ? 'bg-[#26282C] text-white shadow-lg'
                    : 'text-[#747474] hover:bg-white hover:text-[#26282C]'
                  }`}
              >
                <Activity className="w-5 h-5" />
                Department Analytics
              </button>
            )}

            <button
              onClick={() => setActiveTab('students')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'students'
                  ? 'bg-[#26282C] text-white shadow-lg'
                  : 'text-[#747474] hover:bg-white hover:text-[#26282C]'
                }`}
            >
              <Users className="w-5 h-5" />
              {role === 'HOD' ? 'Student Progress' : 'Batch Management'}
            </button>

            {role === 'JA' && (
              <button
                onClick={() => setActiveTab('upload')}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'upload'
                    ? 'bg-[#26282C] text-white shadow-lg'
                    : 'text-[#747474] hover:bg-white hover:text-[#26282C]'
                  }`}
              >
                <Upload className="w-5 h-5" />
                Upload Students
              </button>
            )}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && role === 'HOD' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-[#ECE5DD] shadow-sm">
                    <h3 className="text-[#747474] font-medium text-sm mb-2">Total Students</h3>
                    <p className="text-3xl font-bold text-[#1F2022]">{analytics?.total_students || students.length}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-[#ECE5DD] shadow-sm">
                    <h3 className="text-[#747474] font-medium text-sm mb-2">Completed Mock Interviews</h3>
                    <p className="text-3xl font-bold text-[#1F2022]">{analytics?.mock_interviews_completed || 0}</p>
                  </div>
                  <div className="bg-white p-6 rounded-2xl border border-[#ECE5DD] shadow-sm">
                    <h3 className="text-[#747474] font-medium text-sm mb-2">Communication Sessions</h3>
                    <p className="text-3xl font-bold text-[#1F2022]">{analytics?.communication_sessions || 0}</p>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[24px] border border-[#ECE5DD] shadow-sm">
                  <h2 className="text-xl font-bold text-[#1F2022] mb-6">Recent Activity Highlights</h2>
                  <div className="flex flex-col items-center justify-center py-12 text-[#747474]">
                    <BarChart2 className="w-12 h-12 mb-4 opacity-20" />
                    <p className="font-medium">Detailed charts will appear as students complete more challenges.</p>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'students' && (
              <motion.div
                key="students"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-[24px] border border-[#ECE5DD] shadow-sm overflow-hidden"
              >
                {(() => {
                  const filteredSts = students.filter(st => {
                    const reg = (st.register_number || st.reg_no || st.register || '').toLowerCase();
                    const name = (st.full_name || st.name || '').toLowerCase();
                    const email = (st.emailid || st.email || st.personal_email || '').toLowerCase();
                    const b = (st.batch || 'Unassigned').toLowerCase();
                    const d = (st.department || st.dept || department || '').toLowerCase();
                    const q = searchTerm.toLowerCase().trim();

                    const matchBatch = batchFilter === 'All' || b.includes(batchFilter.toLowerCase());
                    const matchDept = deptFilter === 'All' || d === deptFilter.toLowerCase();
                    const matchSearch = !q || reg.includes(q) || name.includes(q) || email.includes(q);
                    return matchBatch && matchDept && matchSearch;
                  });

                  const availableBatches = Array.from(new Set([...students.map(s => s.batch).filter(Boolean), '2021-2025', '2022-2026', '2023-2027', '2024-2028', '23-27', '24-28']));
                  const availableDepts = Array.from(new Set([...students.map(s => s.department || s.dept).filter(Boolean), department || 'AI&ML', 'CSE', 'AI&DS', 'IT', 'ECE', 'EEE']));

                  return (
                    <>
                      <div className="p-6 border-b border-[#ECE5DD] flex flex-wrap gap-4 justify-between items-center bg-[#FAFAF8]">
                        <h2 className="text-xl font-bold text-[#1F2022]">{role === 'HOD' ? 'Department Placement Analytics' : 'Manage Batches'}</h2>
                        <div className="flex flex-wrap items-center gap-3">
                          {/* Department Filter */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#747474]">Dept:</span>
                            <select
                              value={deptFilter}
                              onChange={e => setDeptFilter(e.target.value)}
                              className="px-3 py-1.5 bg-white border border-[#ECE5DD] rounded-lg text-xs font-bold text-[#1F2022] outline-none"
                            >
                              <option value="All">All Departments</option>
                              {availableDepts.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                          </div>

                          {/* Batch Filter */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#747474]">Batch:</span>
                            <select
                              value={batchFilter}
                              onChange={e => setBatchFilter(e.target.value)}
                              className="px-3 py-1.5 bg-white border border-[#ECE5DD] rounded-lg text-xs font-bold text-[#1F2022] outline-none"
                            >
                              <option value="All">All Batches</option>
                              {availableBatches.map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                          </div>

                          {/* Search */}
                          <div className="relative">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A1A1A1]" />
                            <input
                              type="text"
                              value={searchTerm}
                              onChange={e => setSearchTerm(e.target.value)}
                              placeholder="Search reg_no, name, email..."
                              className="pl-9 pr-4 py-1.5 bg-white border border-[#ECE5DD] rounded-lg text-xs font-medium focus:ring-2 focus:ring-[#26282C] w-[220px]"
                            />
                          </div>
                        </div>
                      </div>

                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#FBF8F5] text-[#747474] text-xs font-bold uppercase tracking-wider">
                            <th className="px-6 py-4 border-b border-[#ECE5DD]">reg_no</th>
                            <th className="px-6 py-4 border-b border-[#ECE5DD]">name</th>
                            <th className="px-6 py-4 border-b border-[#ECE5DD]">emailid</th>
                            <th className="px-6 py-4 border-b border-[#ECE5DD]">batch</th>
                            <th className="px-6 py-4 border-b border-[#ECE5DD]">score</th>
                            <th className="px-6 py-4 border-b border-[#ECE5DD] text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredSts.length > 0 ? (
                            filteredSts.map(st => {
                              const regNo = st.register_number || st.reg_no || st.register || 'N/A';
                              const nameVal = st.full_name || st.name || 'N/A';
                              const emailVal = st.emailid || st.email || st.personal_email || `${regNo.toLowerCase()}@mentormind.ai`;
                              const batchVal = st.batch || 'Unassigned';
                              const scoreVal = st.score || st.overall_score || (st.score_snapshot ? Math.round(st.score_snapshot.overall_placement_score) : 85);

                              return (
                                <tr key={regNo} className="hover:bg-[#FBF8F5]/50 transition-colors border-b border-[#ECE5DD] last:border-0">
                                  <td className="px-6 py-4 font-mono font-bold text-[#1F2022] text-xs">{regNo}</td>
                                  <td className="px-6 py-4 font-bold text-[#26282C] text-sm">{nameVal}</td>
                                  <td className="px-6 py-4 font-mono text-xs text-[#747474]">{emailVal}</td>
                                  <td className="px-6 py-4 font-medium text-[#747474]">
                                    <span className="bg-[#FBF8F5] border border-[#ECE5DD] px-2.5 py-1 rounded-md text-xs font-bold text-[#1F2022]">
                                      {batchVal}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 font-bold text-[#10B981]">
                                    {scoreVal}%
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    {role === 'HOD' ? (
                                      <button
                                        onClick={() => handleImpersonate(st)}
                                        className="text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] bg-[#EFF6FF] px-3 py-1.5 rounded-lg transition-colors"
                                      >
                                        View Dashboard
                                      </button>
                                    ) : (
                                      <button className="text-xs font-bold text-[#26282C] hover:bg-[#E5E5E5] bg-[#F1F1F1] px-3 py-1.5 rounded-lg transition-colors">
                                        Edit Batch
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan="6" className="px-6 py-12 text-center text-[#747474] font-medium">
                                No students match Dept: {deptFilter} & Batch: {batchFilter}.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </>
                  );
                })()}
              </motion.div>
            )}

            {activeTab === 'upload' && role === 'JA' && (
              <motion.div
                key="upload"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white rounded-[24px] border border-[#ECE5DD] shadow-sm p-12 flex flex-col items-center justify-center text-center"
              >
                <div className="w-20 h-20 bg-[#FBF8F5] rounded-full flex items-center justify-center mb-6">
                  <Upload className="w-10 h-10 text-[#26282C]" />
                </div>
                <h2 className="text-2xl font-bold text-[#1F2022] mb-2">Upload Student Batch</h2>
                <p className="text-[#747474] font-medium mb-8 max-w-md">
                  Upload a CSV file containing student details to automatically create accounts and assign them to the {department} department.
                </p>
                <button className="bg-[#26282C] text-white font-bold py-3 px-8 rounded-xl hover:bg-[#1F2022] transition-colors shadow-lg shadow-[#26282C]/20 flex items-center gap-2">
                  <Plus className="w-5 h-5" /> Select CSV File
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default StaffDashboard;
