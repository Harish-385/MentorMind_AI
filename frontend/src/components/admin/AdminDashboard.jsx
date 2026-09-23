import React, { useState, useEffect, useRef } from 'react';

// ── Inline SVG icon set (Feather-style, matches sidebar) ──────────────────
const Icon = ({ name, size = 16, color = 'currentColor', strokeWidth = 2 }) => {
  const paths = {
    bar2: <><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></>,
    eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
    pencil: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></>,
    key: <><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></>,
    pause: <><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></>,
    play: <><polygon points="5 3 19 12 5 21 5 3" /></>,
    trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>,
    trendUp: <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></>,
    alertTri: <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>,
    target: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>,
    mic: <><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></>,
    volume: <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></>,
    chart: <><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></>,
    users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
    cpu: <><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /><line x1="9" y1="1" x2="9" y2="4" /><line x1="15" y1="1" x2="15" y2="4" /><line x1="9" y1="20" x2="9" y2="23" /><line x1="15" y1="20" x2="15" y2="23" /><line x1="20" y1="9" x2="23" y2="9" /><line x1="20" y1="14" x2="23" y2="14" /><line x1="1" y1="9" x2="4" y2="9" /><line x1="1" y1="14" x2="4" y2="14" /></>,
    map: <><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></>,
    layers: <><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></>,
    msgCircle: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></>,
    award: <><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      {paths[name]}
    </svg>
  );
};

const API_BASE = (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_BASE)
  || (import.meta && import.meta.env && import.meta.env.VITE_API_BASE)
  || 'http://localhost:8000';

const DeletionRequestsPanel = ({ fetchWithAuth }) => {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionNote, setActionNote] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/admin/deletion-requests/?status=${statusFilter}`);
      const data = await res.json();
      setRequests(Array.isArray(data) ? data : (data.requests || []));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchRequests(); }, [statusFilter]);

  const toggleAll = (checked) => setSelected(checked ? requests.map(r => r.id) : []);
  const toggleOne = (id, checked) =>
    setSelected(prev => checked ? [...prev, id] : prev.filter(x => x !== id));

  const doAction = async (action, ids) => {
    if (!ids.length) return;
    try {
      if (ids.length === 1) {
        await fetchWithAuth(`${API_BASE}/api/admin/deletion-requests/${ids[0]}/${action}/`, {
          method: 'POST',
          body: JSON.stringify({ admin_note: actionNote }),
        });
      } else {
        await fetchWithAuth(`${API_BASE}/api/admin/deletion-requests/bulk-action/`, {
          method: 'POST',
          body: JSON.stringify({ ids, action, admin_note: actionNote }),
        });
      }
      setSelected([]);
      setActionNote('');
      fetchRequests();
    } catch (e) {
      console.error(e);
    }
  };

  const statusBadge = (s) => {
    const styles = {
      pending: { background: 'rgba(245,158,11,0.1)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)' },
      approved: { background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)' },
      rejected: { background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)' },
    };
    return (
      <span style={{ ...styles[s], padding: '2px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', textTransform: 'capitalize' }}>
        {s}
      </span>
    );
  };

  return (
    <div>
      <div className="admin-title-row">
        <h1>Deletion Requests</h1>
        <p>Review and act on user-submitted requests to delete interview or conversation sessions.</p>
      </div>

      {/* Filters & bulk actions */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '16px' }}>
        {['pending', 'approved', 'rejected'].map(s => (
          <button
            key={s}
            type="button"
            onClick={() => { setStatusFilter(s); setSelected([]); }}
            style={{
              padding: '6px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
              background: statusFilter === s ? 'var(--mm-brand)' : 'var(--mm-surface-strong)',
              color: statusFilter === s ? '#fff' : 'var(--mm-muted)',
              border: statusFilter === s ? '1px solid var(--mm-brand)' : '1px solid var(--mm-line-strong)',
            }}
          >{s.charAt(0).toUpperCase() + s.slice(1)}</button>
        ))}
        {selected.length > 0 && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Optional admin note…"
              value={actionNote}
              onChange={e => setActionNote(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--mm-line-strong)',
                background: 'var(--mm-surface-strong)',
                color: 'var(--mm-ink)',
                fontSize: '12px',
                width: '200px'
              }}
            />
            <button type="button" onClick={() => doAction('approve', selected)} style={{ padding: '6px 14px', borderRadius: '8px', background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>
              ✓ Approve ({selected.length})
            </button>
            <button type="button" onClick={() => doAction('reject', selected)} style={{ padding: '6px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>
              ✕ Reject ({selected.length})
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="admin-table-wrap" style={{ overflowX: 'auto' }}>
        <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr>
              <th style={{ width: '36px', padding: '10px 12px' }}>
                <input
                  type="checkbox"
                  checked={requests.length > 0 && selected.length === requests.length}
                  onChange={e => toggleAll(e.target.checked)}
                  style={{ cursor: 'pointer' }}
                />
              </th>
              <th style={{ padding: '10px 12px', textAlign: 'left' }}>ID</th>
              <th style={{ padding: '10px 12px', textAlign: 'left' }}>User</th>
              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Type</th>
              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Session Info</th>
              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Requested At</th>
              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Status</th>
              {statusFilter === 'pending' && <th style={{ padding: '10px 12px', textAlign: 'left' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px', opacity: 0.5 }}>Loading…</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px', opacity: 0.5 }}>No {statusFilter} requests.</td></tr>
            ) : requests.map(r => (
              <tr key={r.id} style={{ borderTop: '1px solid var(--mm-line)' }}>
                <td style={{ padding: '10px 12px' }}>
                  <input
                    type="checkbox"
                    checked={selected.includes(r.id)}
                    onChange={e => toggleOne(r.id, e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                </td>
                <td style={{ padding: '10px 12px', opacity: 0.6 }}>#{r.id}</td>
                <td style={{ padding: '10px 12px' }}>{r.user_email || r.user}</td>
                <td style={{ padding: '10px 12px', textTransform: 'capitalize' }}>{r.session_type?.replace('_', ' ')}</td>
                <td style={{ padding: '10px 12px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.session_info || `Session #${r.session_id}`}</td>
                <td style={{ padding: '10px 12px', opacity: 0.6, whiteSpace: 'nowrap' }}>{r.requested_at ? new Date(r.requested_at).toLocaleDateString() : '—'}</td>
                <td style={{ padding: '10px 12px' }}>{statusBadge(r.status)}</td>
                {statusFilter === 'pending' && (
                  <td style={{ padding: '10px 12px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button type="button" onClick={() => doAction('approve', [r.id])} style={{ padding: '4px 10px', borderRadius: '6px', background: 'rgba(16,185,129,0.12)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Approve</button>
                      <button type="button" onClick={() => doAction('reject', [r.id])} style={{ padding: '4px 10px', borderRadius: '6px', background: 'rgba(239,68,68,0.08)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Reject</button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const DEPT_COLORS = {
  'AD': { bg: 'rgba(124,58,237,0.1)', color: '#7C3AED', border: 'rgba(124,58,237,0.25)' },
  'CSE': { bg: 'rgba(14,165,233,0.1)', color: '#0369A1', border: 'rgba(14,165,233,0.25)' },
  'IT': { bg: 'rgba(16,185,129,0.1)', color: '#059669', border: 'rgba(16,185,129,0.25)' },
  'ECE': { bg: 'rgba(245,158,11,0.1)', color: '#D97706', border: 'rgba(245,158,11,0.25)' },
  'EEE': { bg: 'rgba(239,68,68,0.1)', color: '#DC2626', border: 'rgba(239,68,68,0.25)' },
  'CSBS': { bg: 'rgba(20,184,166,0.1)', color: '#0D9488', border: 'rgba(20,184,166,0.25)' },
  'AI&ML': { bg: 'rgba(99,102,241,0.1)', color: '#4F46E5', border: 'rgba(99,102,241,0.25)' },
  'MECH': { bg: 'rgba(234,88,12,0.1)', color: '#C2410C', border: 'rgba(234,88,12,0.25)' },
  'CIVIL': { bg: 'rgba(75,85,99,0.1)', color: '#374151', border: 'rgba(75,85,99,0.25)' },
  'GENERAL': { bg: 'rgba(100,116,139,0.1)', color: '#475569', border: 'rgba(100,116,139,0.25)' },
  'General': { bg: 'rgba(100,116,139,0.1)', color: '#475569', border: 'rgba(100,116,139,0.25)' },
  'Unknown': { bg: 'rgba(107,114,128,0.1)', color: '#6B7280', border: 'rgba(107,114,128,0.25)' },
};
const deptStyle = (d) => DEPT_COLORS[d] || DEPT_COLORS['Unknown'];

const BulkStudentUploadPanel = ({ onUploadSuccess, fetchWithAuth, onSwitchUser }) => {
  const [uploadType, setUploadType] = useState('student'); // 'student' or 'staff'
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [result, setResult] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importStatusText, setImportStatusText] = useState('');
  const [error, setError] = useState('');
  const [forceUpdate, setForceUpdate] = useState(false);

  // Preview modal state
  const [preview, setPreview] = useState(null);   // { total, dept_counts, rows, errors }
  const [showPreview, setShowPreview] = useState(false);
  const [previewSearch, setPreviewSearch] = useState('');

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState(null);

  const handleFile = (f) => {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setError('Only .xlsx, .xls, or .csv files are accepted.');
      return;
    }
    setFile(f);
    setError('');
    setResult(null);
    setPreview(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  // ── Step 1: Preview ──────────────────────────────────────────────────────
  const handlePreview = async () => {
    if (!file) { setError('Please select a file first.'); return; }
    setPreviewing(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('excel_file', file);
      const url = uploadType === 'student'
        ? `${API_BASE}/api/admin/students/bulk-upload-preview/`
        : `${API_BASE}/api/admin/staff/bulk-upload-preview/`;
      const res = await fetchWithAuth(url, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) { setError(data.detail || 'Preview failed.'); return; }
      setPreview(data);
      setPreviewSearch('');
      setShowPreview(true);
    } catch (e) {
      setError('Network error during preview.');
    } finally {
      setPreviewing(false);
    }
  };

  // ── Step 2: Confirm & Upload ─────────────────────────────────────────────
  const handleUpload = () => {
    if (!file) { setError('Please select a file first.'); return; }
    setShowPreview(false);
    setUploading(true);
    setUploadProgress(0);
    setImportStatusText('Uploading spreadsheet file...');
    setError('');
    setResult(null);

    const uploadId = 'up_' + Date.now();
    const formData = new FormData();
    formData.append('excel_file', file);
    formData.append('upload_id', uploadId);
    if (forceUpdate) formData.append('force_update', 'true');

    const currentToken = localStorage.getItem('access') || localStorage.getItem('access_token');
    const xhr = new XMLHttpRequest();

    const targetUrl = uploadType === 'student'
      ? `${API_BASE}/api/admin/students/bulk-upload/`
      : `${API_BASE}/api/admin/staff/bulk-upload/`;

    xhr.open('POST', targetUrl);
    xhr.setRequestHeader('Authorization', `Bearer ${currentToken}`);

    let pollInterval = null;
    const startPolling = () => {
      if (pollInterval) return;
      pollInterval = setInterval(async () => {
        try {
          const progressUrl = uploadType === 'student'
            ? `${API_BASE}/api/admin/students/bulk-upload-progress/?upload_id=${uploadId}`
            : `${API_BASE}/api/admin/students/bulk-upload-progress/?upload_id=${uploadId}`; // sharing progress is ok
          const res = await fetchWithAuth(progressUrl);
          if (res.ok) {
            const pd = await res.json();
            if (pd.total > 0) {
              const pct = Math.round((pd.current / pd.total) * 100);
              setUploadProgress(pct);
              setImportStatusText(`Importing: ${pd.current} of ${pd.total} records...`);
            }
          }
        } catch { }
      }, 1000);
    };

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const pct = Math.round((ev.loaded / ev.total) * 100);
        if (pct < 100) {
          setUploadProgress(Math.round(pct * 0.2));
          setImportStatusText(`Uploading file: ${pct}%...`);
        } else {
          setImportStatusText('Processing records on server...');
          startPolling();
        }
      }
    };

    xhr.onload = () => {
      if (pollInterval) clearInterval(pollInterval);
      setUploading(false);
      setUploadProgress(100);
      setImportStatusText('');
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          setResult(data);
          setFile(null);
          setPreview(null);
          if (onUploadSuccess) onUploadSuccess();
        } else {
          setError(data.detail || 'Upload failed.');
        }
      } catch { setError('Upload failed. Unexpected server response.'); }
    };

    xhr.onerror = () => {
      if (pollInterval) clearInterval(pollInterval);
      setUploading(false);
      setImportStatusText('');
      setError('Network error during upload.');
    };

    xhr.send(formData);
  };

  // ── Delete All Students ──────────────────────────────────────────────────
  const handleDeleteAll = async () => {
    setDeleting(true);
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/admin/students/delete-all/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keep_register: '953623243090', confirm: 'DELETE_ALL' }),
      });
      const data = await res.json();
      if (res.ok) {
        setDeleteResult(data);
        setDeleteConfirmText('');
      } else {
        setError(data.detail || 'Deletion failed.');
        setShowDeleteModal(false);
      }
    } catch { setError('Network error during deletion.'); setShowDeleteModal(false); }
    finally { setDeleting(false); }
  };

  const downloadTemplate = () => {
    let header, sample, filename;
    if (uploadType === 'student') {
      header = ['register_number', 'name', 'batch', 'section', 'title', 'personal_email', 'mobile_number', 'gender'];
      sample = ['953623243001', 'Arun Kumar', '23-27', 'A', 'Mr. Arun Kumar', 'arun@example.com', '9876543210', 'Male'];
      filename = 'student_upload_template.csv';
    } else {
      header = ['username', 'name', 'role', 'department'];
      sample = ['hod_cse', 'Dr. Ramesh Kumar', 'HOD', 'CSE'];
      filename = 'staff_upload_template.csv';
    }
    const csv = [header, sample].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const box = { background: 'var(--mm-surface)', border: '1px solid var(--mm-line)', borderRadius: 'var(--mm-radius-lg)', padding: '24px', boxShadow: 'var(--mm-shadow-md)' };

  // Filtered preview rows
  const filteredPreviewRows = preview?.rows?.filter(r => {
    const q = previewSearch.toLowerCase();
    return !q || r.regno.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.dept.toLowerCase().includes(q);
  }) || [];

  return (
    <div>
      {/* ── DELETE ALL MODAL ─────────────────────────────────────────── */}
      {showDeleteModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 9000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--mm-surface)', borderRadius: '18px', padding: '32px', width: '100%', maxWidth: '480px', boxShadow: '0 24px 64px rgba(0,0,0,0.25)' }}>
            {deleteResult ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '12px' }}>✅</div>
                  <h2 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '800', color: '#2E3135' }}>Deletion Complete</h2>
                  <p style={{ margin: 0, color: '#5C6E6D', fontSize: '14px' }}>{deleteResult.detail}</p>
                </div>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                  <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', padding: '16px 24px', textAlign: 'center' }}>
                    <div style={{ fontSize: '32px', fontWeight: '800', color: '#EF4444' }}>{deleteResult.deleted}</div>
                    <div style={{ fontSize: '12px', color: 'var(--mm-muted)' }}>Deleted</div>
                  </div>
                  <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '12px', padding: '16px 24px', textAlign: 'center' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#10B981', fontFamily: 'monospace' }}>{deleteResult.kept}</div>
                    <div style={{ fontSize: '12px', color: 'var(--mm-muted)', marginTop: '4px' }}>Preserved</div>
                  </div>
                </div>
                <button onClick={() => { setShowDeleteModal(false); setDeleteResult(null); if (onUploadSuccess) onUploadSuccess(); }} className="btn-premium-primary" style={{ width: '100%', marginTop: '20px', padding: '12px' }}>Close & Upload New Students</button>
              </>
            ) : (
              <>
                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                  <div style={{ fontSize: '40px', marginBottom: '8px' }}>⚠️</div>
                  <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '800', color: '#DC2626' }}>Delete All Students?</h2>
                  <p style={{ margin: 0, fontSize: '13px', color: '#5C6E6D', lineHeight: 1.6 }}>
                    This will permanently delete <strong>all student accounts</strong> except <code style={{ background: 'rgba(16,185,129,0.1)', color: '#059669', padding: '2px 6px', borderRadius: '4px' }}>953623243090</code>.<br />
                    Type <strong>DELETE ALL</strong> below to confirm.
                  </p>
                </div>
                <input
                  type="text"
                  className="admin-input"
                  placeholder='Type "DELETE ALL" to confirm'
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  style={{ width: '100%', marginBottom: '16px', textAlign: 'center', fontWeight: '700', fontSize: '14px', boxSizing: 'border-box' }}
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); }} className="btn-premium-secondary" style={{ flex: 1, padding: '10px' }}>Cancel</button>
                  <button
                    onClick={handleDeleteAll}
                    disabled={deleteConfirmText !== 'DELETE ALL' || deleting}
                    style={{ flex: 1, padding: '10px', borderRadius: 'var(--mm-radius-sm)', fontWeight: '700', fontSize: '14px', cursor: deleteConfirmText !== 'DELETE ALL' || deleting ? 'not-allowed' : 'pointer', background: deleteConfirmText === 'DELETE ALL' ? '#DC2626' : 'rgba(220,38,38,0.15)', color: deleteConfirmText === 'DELETE ALL' ? '#fff' : 'rgba(220,38,38,0.4)', border: 'none', transition: 'all 0.2s' }}
                  >{deleting ? 'Deleting…' : '🗑 Delete All'}</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── PREVIEW MODAL ────────────────────────────────────────────── */}
      {showPreview && preview && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '24px', overflowY: 'auto' }}>
          <div style={{ background: 'var(--mm-surface)', borderRadius: '20px', width: '100%', maxWidth: '980px', boxShadow: '0 32px 80px rgba(0,0,0,0.3)', overflow: 'hidden', marginBottom: '24px' }}>

            {/* Modal Header */}
            <div style={{ background: 'linear-gradient(135deg, #18312F 0%, #1F4E3D 100%)', padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#fff' }}>Upload Preview</h2>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'rgba(255,255,255,0.7)' }}>{file?.name} — Review before uploading</p>
              </div>
              <button onClick={() => setShowPreview(false)} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>

            <div style={{ padding: '24px 28px' }}>

              {/* Summary Cards */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
                <div style={{ flex: '0 0 auto', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '12px', padding: '16px 24px', textAlign: 'center', minWidth: '120px' }}>
                  <div style={{ fontSize: '36px', fontWeight: '800', color: '#10B981' }}>{preview.total}</div>
                  <div style={{ fontSize: '12px', color: 'var(--mm-muted)', fontWeight: '600', marginTop: '2px' }}>Total Students</div>
                </div>
                {preview.errors?.length > 0 && (
                  <div style={{ flex: '0 0 auto', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', padding: '16px 24px', textAlign: 'center', minWidth: '120px' }}>
                    <div style={{ fontSize: '36px', fontWeight: '800', color: '#EF4444' }}>{preview.errors.length}</div>
                    <div style={{ fontSize: '12px', color: 'var(--mm-muted)', fontWeight: '600', marginTop: '2px' }}>Parse Errors</div>
                  </div>
                )}
              </div>

              {/* Dept-wise Count */}
              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ margin: '0 0 12px', fontSize: '13px', fontWeight: '800', color: 'var(--mm-ink)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Department Breakdown</h4>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {Object.entries(preview.dept_counts).sort((a, b) => b[1] - a[1]).map(([dept, count]) => {
                    const ds = deptStyle(dept);
                    const pct = Math.round((count / preview.total) * 100);
                    return (
                      <div key={dept} style={{ background: ds.bg, border: `1px solid ${ds.border}`, borderRadius: '12px', padding: '12px 16px', minWidth: '100px', textAlign: 'center' }}>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: ds.color }}>{count}</div>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: ds.color, marginTop: '2px' }}>{dept}</div>
                        <div style={{ fontSize: '10px', color: 'var(--mm-muted)', marginTop: '2px' }}>{pct}%</div>
                        <div style={{ marginTop: '6px', height: '4px', borderRadius: '2px', background: 'rgba(0,0,0,0.08)' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: ds.color, borderRadius: '2px', transition: 'width 0.3s' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Search + Table */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '12px' }}>
                  <h4 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: 'var(--mm-ink)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    All Students ({filteredPreviewRows.length})
                  </h4>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="Search register / name / dept..."
                    value={previewSearch}
                    onChange={e => setPreviewSearch(e.target.value)}
                    style={{ minWidth: '240px', fontSize: '12px', padding: '7px 12px' }}
                  />
                </div>
                <div style={{ maxHeight: '360px', overflowY: 'auto', borderRadius: '10px', border: '1px solid var(--mm-line)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <thead style={{ position: 'sticky', top: 0, background: 'var(--mm-surface)', zIndex: 1 }}>
                      <tr>
                        {['#', 'Register No.', 'Name', 'Dept', 'Batch', 'Section', 'Gender', 'Mobile'].map(h => (
                          <th key={h} style={{ padding: '9px 12px', textAlign: 'left', fontWeight: '700', color: 'var(--mm-muted)', borderBottom: '2px solid var(--mm-line)', whiteSpace: 'nowrap', fontSize: '11px' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPreviewRows.slice(0, 500).map((r, idx) => {
                        const ds = deptStyle(r.dept);
                        return (
                          <tr key={r.row} style={{ borderBottom: '1px solid var(--mm-line)', transition: 'background 0.1s' }}>
                            <td style={{ padding: '7px 12px', color: 'var(--mm-muted)', fontSize: '11px' }}>{r.row}</td>
                            <td style={{ padding: '7px 12px', fontFamily: 'monospace', fontWeight: '600', fontSize: '11px', color: 'var(--mm-ink)' }}>{r.regno}</td>
                            <td style={{ padding: '7px 12px', fontWeight: '600', color: '#2E3135' }}>{r.name}</td>
                            <td style={{ padding: '7px 12px' }}>
                              <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '700', background: ds.bg, color: ds.color, border: `1px solid ${ds.border}` }}>{r.dept}</span>
                            </td>
                            <td style={{ padding: '7px 12px', color: 'var(--mm-muted)' }}>{r.batch || '—'}</td>
                            <td style={{ padding: '7px 12px', color: 'var(--mm-muted)' }}>{r.section || '—'}</td>
                            <td style={{ padding: '7px 12px', color: 'var(--mm-muted)' }}>{r.gender || '—'}</td>
                            <td style={{ padding: '7px 12px', color: 'var(--mm-muted)', fontFamily: 'monospace', fontSize: '11px' }}>{r.mobile_number || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filteredPreviewRows.length > 500 && (
                    <div style={{ padding: '10px', textAlign: 'center', color: 'var(--mm-muted)', fontSize: '12px', borderTop: '1px solid var(--mm-line)' }}>
                      Showing 500 of {filteredPreviewRows.length} rows
                    </div>
                  )}
                </div>
              </div>

              {/* Parse errors */}
              {preview.errors?.length > 0 && (
                <div style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '10px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <p style={{ margin: '0 0 6px', fontWeight: '700', color: '#DC2626', fontSize: '12px' }}>⚠ {preview.errors.length} rows will be skipped (missing data or duplicates in file):</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {preview.errors.slice(0, 20).map(e => (
                      <span key={e.row} style={{ fontSize: '10px', background: 'rgba(239,68,68,0.1)', color: '#DC2626', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace' }}>Row {e.row}: {e.reason}</span>
                    ))}
                    {preview.errors.length > 20 && <span style={{ fontSize: '10px', color: 'var(--mm-muted)' }}>+{preview.errors.length - 20} more</span>}
                  </div>
                </div>
              )}

              {/* Force Update toggle + Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid var(--mm-line)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--mm-ink)', fontWeight: '600', userSelect: 'none' }}>
                  <div onClick={() => setForceUpdate(f => !f)} style={{ width: '36px', height: '20px', borderRadius: '10px', background: forceUpdate ? 'var(--mm-brand)' : 'rgba(24, 49, 47, 0.15)', position: 'relative', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', top: '3px', left: forceUpdate ? '18px' : '3px', width: '14px', height: '14px', borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                  </div>
                  Force Update <span style={{ fontSize: '11px', color: 'var(--mm-muted)', fontWeight: '400' }}>(update existing records)</span>
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setShowPreview(false)} className="btn-premium-secondary" style={{ padding: '10px 20px', fontSize: '13px' }}>Cancel</button>
                  <button onClick={handleUpload} className="btn-premium-primary" style={{ padding: '10px 28px', fontSize: '14px', fontWeight: '800' }}>
                    ✓ Confirm & Upload {preview.total} {uploadType === 'student' ? 'Students' : 'Staff'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PAGE HEADER ─────────────────────────────────────────────── */}
      <div className="admin-title-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Bulk {uploadType === 'student' ? 'Student' : 'Staff'} Upload</h1>
          <p>Upload an Excel or CSV file to create multiple {uploadType === 'student' ? 'student' : 'staff'} accounts. Default password: <strong>123456</strong>.</p>
        </div>
        {uploadType === 'student' && (
          <button
            type="button"
            onClick={() => { setShowDeleteModal(true); setDeleteResult(null); setDeleteConfirmText(''); }}
            style={{ padding: '10px 18px', borderRadius: 'var(--mm-radius-sm)', background: 'rgba(220,38,38,0.08)', color: '#DC2626', border: '1px solid rgba(220,38,38,0.25)', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            🗑 Delete All Students
          </button>
        )}
      </div>

      {/* Quick Demo Login Switcher */}
      <div style={{ ...box, marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: 'var(--mm-ink)' }}>
          Quick Demo Login (Optional)
        </h3>
        <select
          className="admin-input"
          style={{ width: '100%', maxWidth: '320px', cursor: 'pointer' }}
          onChange={(e) => {
            const val = e.target.value;
            if (val && onSwitchUser) {
              onSwitchUser(val);
            }
          }}
          defaultValue=""
        >
          <option value="">-- Choose Demo Account --</option>
          <option value="953623243090">Demo Student (Reg: 953623243090)</option>
          <option value="1000">Demo Junior Assistant (Emp ID: 1000)</option>
          <option value="0000">System Administrator (Emp ID: 0000)</option>
        </select>
      </div>

      {/* Button toggle to switch between student and staff upload */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <button
          type="button"
          onClick={() => { setUploadType('student'); setFile(null); setPreview(null); setResult(null); }}
          style={{
            padding: '8px 20px', fontSize: '13px', borderRadius: '8px', border: 'none', cursor: 'pointer',
            fontWeight: '700',
            background: uploadType === 'student' ? 'var(--mm-brand)' : 'rgba(24, 49, 47, 0.08)',
            color: uploadType === 'student' ? '#fff' : 'var(--mm-ink)'
          }}
        >
          Student Upload Mode
        </button>
        <button
          type="button"
          onClick={() => { setUploadType('staff'); setFile(null); setPreview(null); setResult(null); }}
          style={{
            padding: '8px 20px', fontSize: '13px', borderRadius: '8px', border: 'none', cursor: 'pointer',
            fontWeight: '700',
            background: uploadType === 'staff' ? 'var(--mm-brand)' : 'rgba(24, 49, 47, 0.08)',
            color: uploadType === 'staff' ? '#fff' : 'var(--mm-ink)'
          }}
        >
          Staff Upload Mode
        </button>
      </div>

      {/* Format reference */}
      <div style={{ ...box, marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: 'var(--mm-ink)' }}>
            Required Excel/CSV Format for {uploadType === 'student' ? 'Students' : 'Staff'}
          </h3>
          <button type="button" onClick={downloadTemplate} className="btn-premium-secondary" style={{ padding: '6px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download Template
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              {uploadType === 'student' ? (
                <tr>
                  {['register_number*', 'name*', 'batch', 'section', 'title', 'personal_email', 'mobile_number', 'gender'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', background: 'rgba(16,185,129,0.1)', color: '#10B981', textAlign: 'left', border: '1px solid rgba(16,185,129,0.2)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              ) : (
                <tr>
                  {['username*', 'name*', 'role*', 'department*'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', background: 'rgba(124,58,237,0.1)', color: '#7C3AED', textAlign: 'left', border: '1px solid rgba(124,58,237,0.2)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody>
              {uploadType === 'student' ? (
                <>
                  <tr>{['953623243001', 'Arun Kumar', '23-27', 'A', 'Mr. Arun Kumar', 'arun@example.com', '9876543210', 'Male'].map((v, i) => (<td key={i} style={{ padding: '8px 12px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)', whiteSpace: 'nowrap' }}>{v}</td>))}</tr>
                  <tr>{['953623243002', 'Priya Sharma', '23-27', 'B', 'Ms. Priya Sharma', 'priya@example.com', '9876543211', 'Female'].map((v, i) => (<td key={i} style={{ padding: '8px 12px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)', whiteSpace: 'nowrap' }}>{v}</td>))}</tr>
                </>
              ) : (
                <>
                  <tr>{['hod_cse', 'Dr. Ramesh Kumar', 'HOD', 'CSE'].map((v, i) => (<td key={i} style={{ padding: '8px 12px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)', whiteSpace: 'nowrap' }}>{v}</td>))}</tr>
                  <tr>{['ja_ece', 'Mr. Vignesh', 'JA', 'ECE'].map((v, i) => (<td key={i} style={{ padding: '8px 12px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)', whiteSpace: 'nowrap' }}>{v}</td>))}</tr>
                </>
              )}
            </tbody>
          </table>
        </div>
        <p style={{ margin: '10px 0 0', fontSize: '11px', color: 'var(--mm-muted)' }}>
          * Required columns &nbsp;|&nbsp; {uploadType === 'student' ? 'Dept auto-detected from register number' : 'Roles: HOD or JA'} &nbsp;|&nbsp; Default password: <strong style={{ color: '#D97706' }}>123456</strong>
        </p>
      </div>

      {/* Drop zone */}
      <div style={{ ...box, marginBottom: '20px' }}>
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('bulk-file-input').click()}
          style={{ border: `2px dashed ${dragOver ? 'var(--mm-brand)' : file ? '#10B981' : 'var(--mm-line-strong)'}`, borderRadius: '10px', padding: '36px 24px', textAlign: 'center', cursor: 'pointer', background: dragOver ? 'var(--mm-brand-soft)' : file ? 'rgba(16,185,129,0.04)' : 'var(--mm-canvas-soft)', transition: 'all 0.2s' }}
        >
          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke={file ? '#10B981' : 'var(--mm-faint)'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '12px' }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <p style={{ margin: '0 0 6px', fontSize: '14px', fontWeight: '600', color: file ? '#10B981' : 'var(--mm-ink)' }}>
            {file ? `✓ ${file.name}` : 'Drag & drop your Excel or CSV file here'}
          </p>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--mm-muted)' }}>
            {file ? `${(file.size / 1024).toFixed(1)} KB · Click to change` : 'or click to browse — .xlsx / .xls / .csv'}
          </p>
          <input id="bulk-file-input" type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
        </div>

        {/* Upload progress bar */}
        {uploading && (
          <div style={{ marginTop: '16px', background: 'var(--mm-canvas-soft)', padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--mm-line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: 'var(--mm-ink)', fontWeight: '600', marginBottom: '6px' }}>
              <span>{importStatusText || 'Uploading and processing...'}</span>
              <strong>{uploadProgress}%</strong>
            </div>
            <div style={{ width: '100%', height: '8px', background: 'rgba(24, 49, 47, 0.08)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${uploadProgress}%`, background: 'var(--mm-brand)', transition: 'width 0.15s ease-out' }} />
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', color: '#DC2626', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
          <button
            type="button"
            onClick={handlePreview}
            disabled={uploading || !file || previewing}
            style={{ padding: '11px 32px', borderRadius: 'var(--mm-radius-sm)', fontSize: '14px', fontWeight: '700', cursor: uploading || !file || previewing ? 'not-allowed' : 'pointer', background: uploading || !file || previewing ? 'rgba(24, 49, 47, 0.06)' : 'var(--mm-brand)', color: uploading || !file || previewing ? 'rgba(24, 49, 47, 0.35)' : '#fff', border: '1px solid rgba(24, 49, 47, 0.08)', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            {previewing ? (
              <><span style={{ width: '14px', height: '14px', border: '2px solid rgba(24,49,47,0.3)', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />Parsing file...</>
            ) : (
              <>👁 Preview & Upload</>
            )}
          </button>
        </div>
      </div>

      {/* Upload result */}
      {result && (
        <div style={box}>
          <h3 style={{ margin: '0 0 16px', fontSize: '15px', fontWeight: '800', color: '#2E3135' }}>Upload Complete ✓</h3>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {result.created > 0 && (
              <div style={{ flex: 1, minWidth: '120px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#10B981' }}>{result.created}</div>
                <div style={{ fontSize: '12px', color: 'var(--mm-muted)', marginTop: '4px' }}>New Accounts</div>
              </div>
            )}
            {result.updated > 0 && (
              <div style={{ flex: 1, minWidth: '120px', background: 'rgba(14,165,233,0.08)', border: '1px solid rgba(14,165,233,0.2)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#0EA5E9' }}>{result.updated}</div>
                <div style={{ fontSize: '12px', color: 'var(--mm-muted)', marginTop: '4px' }}>Updated</div>
              </div>
            )}
            <div style={{ flex: 1, minWidth: '120px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: '800', color: '#D97706' }}>{result.skipped}</div>
              <div style={{ fontSize: '12px', color: 'var(--mm-muted)', marginTop: '4px' }}>Skipped</div>
            </div>
          </div>
          {result.created_records?.length > 0 && (
            <>
              <h4 style={{ margin: '0 0 10px', fontSize: '13px', color: '#10B981', fontWeight: '700' }}>✓ Created/Updated ({result.created + (result.updated || 0)})</h4>
              <div style={{ overflowX: 'auto', maxHeight: '320px', overflowY: 'auto', borderRadius: '8px', border: '1px solid var(--mm-line)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead style={{ position: 'sticky', top: 0, background: 'var(--mm-surface)' }}>
                    <tr>{['Row', 'Register No.', 'Name', 'Batch', 'Section', 'Dept', 'Year', 'Status'].map(h => (<th key={h} style={{ padding: '8px 10px', background: 'rgba(16,185,129,0.08)', color: '#065F46', textAlign: 'left', border: '1px solid var(--mm-line)', whiteSpace: 'nowrap' }}>{h}</th>))}</tr>
                  </thead>
                  <tbody>
                    {result.created_records.map(r => {
                      const ds = deptStyle(r.dept);
                      return (
                        <tr key={r.row}>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>#{r.row}</td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', fontFamily: 'monospace', fontSize: '11px' }}>{r.regno}</td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', fontWeight: '600' }}>{r.name}</td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.batch || '—'}</td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.section || '—'}</td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)' }}><span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '700', background: ds.bg, color: ds.color }}>{r.dept}</span></td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.year}</td>
                          <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)' }}>
                            <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '700', background: r.updated ? 'rgba(14,165,233,0.1)' : r.active ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.1)', color: r.updated ? '#0EA5E9' : r.active ? '#10B981' : '#EF4444' }}>
                              {r.updated ? 'Updated' : r.active ? 'Active' : 'Locked'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {result.skipped_records?.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <h4 style={{ margin: '0 0 10px', fontSize: '13px', color: '#D97706', fontWeight: '700' }}>⚠ Skipped ({result.skipped})</h4>
              <div style={{ maxHeight: '200px', overflowY: 'auto', borderRadius: '8px', border: '1px solid var(--mm-line)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead style={{ position: 'sticky', top: 0, background: 'var(--mm-surface)' }}>
                    <tr>{['Row', 'Register No.', 'Reason'].map(h => (<th key={h} style={{ padding: '8px 10px', background: 'rgba(245,158,11,0.08)', color: '#92400E', textAlign: 'left', border: '1px solid var(--mm-line)' }}>{h}</th>))}</tr>
                  </thead>
                  <tbody>
                    {result.skipped_records.map(r => (
                      <tr key={r.row}>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>#{r.row}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', fontFamily: 'monospace', fontSize: '11px' }}>{r.regno}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: '#DC2626' }}>{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
// ── Module Control Panel ──────────────────────────────────────────────────────
const MODULE_DEFS = [
  { key: 'resume_dashboard', label: 'Resume Dashboard', module: 'Resume Intelligence', icon: 'M3 11.5 12 4l9 7.5M5 10v10h14V10' },
  { key: 'resume_analysis', label: 'ATS Analysis', module: 'Resume Intelligence', icon: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z' },
  { key: 'resume_builder', label: 'Resume Builder', module: 'Resume Intelligence', icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15h6' },
  { key: 'communication_dashboard', label: 'Communication Dashboard', module: 'Communication Hub', icon: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' },
  { key: 'daily_challenge', label: 'Daily Challenge', module: 'Communication Hub', icon: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v1a7 7 0 0 1-14 0v-1M12 19v3' },
  { key: 'coaching', label: 'Speak Analysis', module: 'Communication Hub', icon: 'M23 6 13.5 15.5 8.5 10.5 1 18M17 6h6v6' },
  { key: 'conversation_partner', label: 'AI Conversation', module: 'Communication Hub', icon: 'M17 8h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2v4l-4-4H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h8Z' },
  { key: 'interviews', label: 'Mock Interviews', module: 'Communication Hub', icon: 'M2 6h14v12H2zM16 10l6-4v12l-6-4' },
];
const FLAG_CONFIG = {
  visible: { label: 'Visible', color: '#059669', bg: '#D1FAE5', border: '#6EE7B7' },
  maintenance: { label: 'Maintenance Page', color: '#D97706', bg: '#FEF3C7', border: '#FDE68A' },
  hidden: { label: 'Hidden', color: '#DC2626', bg: '#FEE2E2', border: '#FECACA' },
};

const ModuleControlPanel = ({ moduleFlags, setModuleFlags }) => {
  const setFlag = (key, value) => {
    const next = { ...moduleFlags, [key]: value };
    setModuleFlags(next);
    localStorage.setItem('admin_module_flags', JSON.stringify(next));
  };
  const groups = [...new Set(MODULE_DEFS.map(m => m.module))];
  return (
    <div style={{ padding: '24px 28px', fontFamily: 'inherit' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#2E3135', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Module Control</h2>
          <p style={{ fontSize: '13px', color: '#5C6E6D', margin: 0 }}>Control student access to each module. <strong>Admin view is never affected</strong> — only students see changes.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
          {Object.entries(FLAG_CONFIG).map(([val, cfg]) => (
            <div key={val} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 9px', borderRadius: '6px', background: cfg.bg, border: `1px solid ${cfg.border}` }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: cfg.color }} />
              <span style={{ fontSize: '11px', fontWeight: 700, color: cfg.color }}>{cfg.label}</span>
            </div>
          ))}
        </div>
      </div>
      {groups.map(group => (
        <div key={group} style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#26282C', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px', paddingBottom: '6px', borderBottom: '2px solid #F0EBE3' }}>
            {group}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '12px' }}>
            {MODULE_DEFS.filter(m => m.module === group).map(mod => {
              const current = moduleFlags[mod.key] || 'visible';
              const cfg = FLAG_CONFIG[current];
              return (
                <div key={mod.key} style={{ background: '#FFFFFF', border: `1.5px solid ${cfg.border}`, borderRadius: '14px', padding: '16px', boxShadow: '0 2px 8px rgba(38,40,44,0.04)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <div style={{ width: '36px', height: '36px', background: cfg.bg, borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke={cfg.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d={mod.icon} />
                      </svg>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#2E3135', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{mod.label}</div>
                      <div style={{ fontSize: '11px', color: '#9CA3AF', fontWeight: 600 }}>{mod.module}</div>
                    </div>
                    <div style={{ padding: '3px 8px', borderRadius: '6px', background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: cfg.color }}>{current.toUpperCase()}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {Object.entries(FLAG_CONFIG).map(([val, c]) => (
                      <button key={val}
                        onClick={() => setFlag(mod.key, val)}
                        style={{
                          flex: 1, padding: '7px 4px', borderRadius: '8px', fontSize: '11px', fontWeight: 700,
                          border: `1.5px solid ${current === val ? c.border : 'transparent'}`,
                          background: current === val ? c.bg : '#F9FAFB',
                          color: current === val ? c.color : '#6B7280',
                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
                        }}
                        onMouseEnter={e => { if (current !== val) e.currentTarget.style.background = c.bg; }}
                        onMouseLeave={e => { if (current !== val) e.currentTarget.style.background = '#F9FAFB'; }}
                        title={val === 'visible' ? 'Show normally in student sidebar' : val === 'maintenance' ? 'Show sidebar item but show maintenance page when clicked' : 'Completely hide from student sidebar'}
                      >
                        {val === 'visible' && <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>}
                        {val === 'maintenance' && <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>}
                        {val === 'hidden' && <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>}
                        {val === 'visible' ? 'Visible' : val === 'maintenance' ? 'Maint.' : 'Hidden'}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div style={{ marginTop: '8px', padding: '12px 16px', background: '#F8F9FA', borderRadius: '10px', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
        <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Changes are applied immediately and persist across sessions. Admins switching to Student view are <strong>not restricted</strong> — they always see all modules.</span>
      </div>
    </div>
  );
};


const AdminDashboard = ({ activeSection, onNavigate, onSwitchUser, fetchWithAuth }) => {
  const token = localStorage.getItem('access') || localStorage.getItem('access_token');
  const isFetchingRef = useRef(false);
  // Current active section (falls back to overview)
  const currentTab = activeSection || 'overview';

  // Module flags state — lifted here to follow Rules of Hooks
  const [moduleFlags, setModuleFlags] = useState(() => {
    try { return JSON.parse(localStorage.getItem('admin_module_flags') || '{}'); } catch { return {}; }
  });

  // Department Placement Analytics & Leaderboard Filter States
  const [deptPlacementFilter, setDeptPlacementFilter]   = useState('All');
  const [batchPlacementFilter, setBatchPlacementFilter] = useState('All');
  const [placementSearch, setPlacementSearch]           = useState('');
  const [leaderboardDeptFilter, setLeaderboardDeptFilter] = useState('All');

  // Helper to load/save state
  const getInitialData = (key, fallback) => {
    const saved = localStorage.getItem(`admin_db_${key}`);
    return saved ? JSON.parse(saved) : fallback;
  };

  // 1. Students State
  const [students, setStudents] = useState(() => getInitialData('students', [
    { id: 'stud-1', name: 'A ABDULLAH', register: '9536-23-321-001', dept: 'AI&ML', batch: '2023-2027', year: '3', section: 'A', status: 'Ready', resumeScore: 99, commScore: 97, interviewScore: 98, suspended: false, password: 'password123', cgpa: 9.8, xp: 20, badgesCount: 12 },
    { id: 'stud-2', name: 'A.Sujid', register: '9536-23-104-002', dept: 'CSE', batch: '2023-2027', year: '3', section: 'B', status: 'Ready', resumeScore: 96, commScore: 94, interviewScore: 95, suspended: false, password: 'password123', cgpa: 9.5, xp: 12, badgesCount: 8 },
    { id: 'stud-3', name: 'A.Vel Prasath', register: '9536-23-104-003', dept: 'CSE', batch: '2023-2027', year: '3', section: 'A', status: 'Ready', resumeScore: 93, commScore: 91, interviewScore: 92, suspended: false, password: 'password123', cgpa: 9.2, xp: 10, badgesCount: 6 },
    { id: 'stud-4', name: 'AAKASH G', register: '9536-23-243-004', dept: 'AI&DS', batch: '2023-2027', year: '3', section: 'A', status: 'Ready', resumeScore: 90, commScore: 88, interviewScore: 89, suspended: false, password: 'password123', cgpa: 8.9, xp: 18, badgesCount: 5 },
    { id: 'stud-5', name: 'Aancy M', register: '9536-23-205-005', dept: 'IT', batch: '2023-2027', year: '3', section: 'B', status: 'Ready', resumeScore: 88, commScore: 86, interviewScore: 87, suspended: false, password: 'password123', cgpa: 8.7, xp: 16, badgesCount: 4 },
    { id: 'stud-6', name: 'AAQILA BANU R', register: '9536-23-106-006', dept: 'ECE', batch: '2023-2027', year: '3', section: 'A', status: 'Ready', resumeScore: 86, commScore: 84, interviewScore: 85, suspended: false, password: 'password123', cgpa: 8.5, xp: 15, badgesCount: 4 },
    { id: 'stud-7', name: 'AARIFA HISANAH S', register: '9536-23-114-007', dept: 'EEE', batch: '2023-2027', year: '3', section: 'A', status: 'Near Ready', resumeScore: 85, commScore: 83, interviewScore: 84, suspended: false, password: 'password123', cgpa: 8.4, xp: 14, badgesCount: 3 },
    { id: 'stud-8', name: 'AARTHI M', register: '9536-23-104-008', dept: 'CSE', batch: '2023-2027', year: '3', section: 'B', status: 'Near Ready', resumeScore: 83, commScore: 81, interviewScore: 82, suspended: false, password: 'password123', cgpa: 8.2, xp: 12, badgesCount: 3 },
    { id: 'stud-9', name: 'AATHI KRISHNA P', register: '9536-23-321-009', dept: 'AI&ML', batch: '2023-2027', year: '3', section: 'A', status: 'Near Ready', resumeScore: 81, commScore: 79, interviewScore: 80, suspended: false, password: 'password123', cgpa: 8.0, xp: 10, badgesCount: 2 },
    { id: 'stud-10', name: 'ABARNA G', register: '9536-23-205-010', dept: 'IT', batch: '2023-2027', year: '3', section: 'B', status: 'Near Ready', resumeScore: 79, commScore: 77, interviewScore: 78, suspended: false, password: 'password123', cgpa: 7.8, xp: 8, badgesCount: 2 }
  ]));

  // 2. Resume templates
  const [resumeTemplates, setResumeTemplates] = useState(() => getInitialData('resume_templates', [
    { id: 'tpl-1', name: 'Modern SDE Template', category: 'Tech/Software', usedCount: 145, description: 'Single-column ATS-optimized for software engineering roles.', layout: 'single-column', fontStyle: 'sans-serif', colorScheme: '#2E3135', sections: ['Summary', 'Skills', 'Experience', 'Projects', 'Education'] },
    { id: 'tpl-2', name: 'Full-Stack Developer Pro', category: 'Tech/Software', usedCount: 98, description: 'Two-column layout highlighting both frontend and backend skill sets.', layout: 'two-column', fontStyle: 'sans-serif', colorScheme: '#1D4ED8', sections: ['Summary', 'Technical Skills', 'Experience', 'Projects', 'Education', 'Certifications'] },
    { id: 'tpl-3', name: 'Data Science & ML Resume', category: 'Tech/Software', usedCount: 76, description: 'Research-oriented with model metrics and publication sections.', layout: 'single-column', fontStyle: 'sans-serif', colorScheme: '#7C3AED', sections: ['Summary', 'Core Skills', 'Research', 'Experience', 'Projects', 'Education'] },
    { id: 'tpl-4', name: 'Cloud & DevOps Engineer', category: 'Tech/Software', usedCount: 52, description: 'Highlights cloud certifications, CI/CD pipelines, and infrastructure skills.', layout: 'single-column', fontStyle: 'sans-serif', colorScheme: '#0369A1', sections: ['Summary', 'Cloud Skills', 'Experience', 'Certifications', 'Projects', 'Education'] },
    { id: 'tpl-5', name: 'Classic Harvard Resume', category: 'Business/Consulting', usedCount: 88, description: 'Traditional serif format best suited for consulting and management roles.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#1E293B', sections: ['Education', 'Experience', 'Leadership', 'Skills'] },
    { id: 'tpl-6', name: 'MBA Executive Format', category: 'Business/Consulting', usedCount: 54, description: 'Structured for MBA graduates targeting leadership and strategy roles.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#B45309', sections: ['Profile', 'Education', 'Professional Experience', 'Leadership', 'Skills'] },
    { id: 'tpl-7', name: 'Management Consulting Layout', category: 'Business/Consulting', usedCount: 41, description: 'Impact-driven bullet format preferred by top consulting firms.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#0C4A6E', sections: ['Summary', 'Education', 'Experience', 'Skills', 'Achievements'] },
    { id: 'tpl-8', name: 'Minimalist Creative', category: 'Creative/Design', usedCount: 62, description: 'Clean white-space design for creative, UX, and product design roles.', layout: 'infographic', fontStyle: 'sans-serif', colorScheme: '#EC4899', sections: ['About', 'Skills', 'Work', 'Education', 'Portfolio'] },
    { id: 'tpl-9', name: 'Academic CV Format', category: 'Academic/Research', usedCount: 27, description: 'Comprehensive CV for research positions with publications section.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#065F46', sections: ['Education', 'Research', 'Publications', 'Teaching', 'Awards', 'Skills'] },
    { id: 'tpl-10', name: 'Research Scholar Template', category: 'Academic/Research', usedCount: 19, description: 'Highlights thesis work, research contributions, and academic awards.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#1E40AF', sections: ['Summary', 'Education', 'Research Experience', 'Publications', 'Skills', 'Awards'] }
  ]));

  // 3. ATS Rules
  const [atsRules, setAtsRules] = useState(() => getInitialData('ats_rules', [
    { id: 'rule-1', ruleName: 'Required Section Headers', description: 'Checks for presence of Education, Experience, and Skills sections.', severity: 'High', ruleType: 'section_check', weight: 10 },
    { id: 'rule-2', ruleName: 'Tables and Grid Elements Check', description: 'Flags complex grids or tables that confuse legacy ATS parsers.', severity: 'High', ruleType: 'format_check', weight: 9 },
    { id: 'rule-3', ruleName: 'Contact Information Completeness', description: 'Validates presence of phone number, email address, and LinkedIn URL.', severity: 'High', ruleType: 'contact_check', weight: 8 },
    { id: 'rule-4', ruleName: 'Keyword Density Analysis', description: 'Checks for role-specific keywords like Python, SQL, Git in tech resumes.', severity: 'Medium', ruleType: 'keyword_check', weight: 7 },
    { id: 'rule-5', ruleName: 'Resume Length Validation', description: 'Ensures resume is 1-2 pages appropriate for fresher/junior profiles.', severity: 'Medium', ruleType: 'length_check', weight: 6 },
    { id: 'rule-6', ruleName: 'Special Characters & Symbols', description: 'Detects bullet symbols and special characters incompatible with ATS parsers.', severity: 'Medium', ruleType: 'format_check', weight: 5 },
    { id: 'rule-7', ruleName: 'Date Format Consistency', description: 'Ensures consistent date formats (MM/YYYY) are used across all experience entries.', severity: 'Low', ruleType: 'format_check', weight: 4 },
    { id: 'rule-8', ruleName: 'Action Verb Usage', description: 'Verifies each experience bullet point begins with a strong action verb.', severity: 'Low', ruleType: 'keyword_check', weight: 3 }
  ]));

  // 4. AI Suggestions config
  const [aiSuggestions, setAiSuggestions] = useState(() => getInitialData('ai_suggestions', [
    { id: 'sug-1', context: 'Missing Skills Injection', promptTemplate: 'List relevant developer technologies missing from the resume based on target role.', enabled: true }
  ]));

  // 5. Daily Challenges
  const [dailyChallenges, setDailyChallenges] = useState(() => getInitialData('daily_challenges', [
    { id: 'dc-1', topic: 'Describe a challenging technical bug you resolved in your final year project.', date: '2026-06-28', difficulty: 'Medium' },
    { id: 'dc-2', topic: 'Explain the difference between SQL and NoSQL database modeling to a non-technical manager.', date: '2026-06-27', difficulty: 'Hard' }
  ]));

  // 6. Reading Passages
  const [readingPassages, setReadingPassages] = useState(() => getInitialData('reading_passages', [
    { id: 'pass-1', title: 'RAG Architecture Overview', words: 280, vocabularyLevel: 'Advanced', category: 'Technical Comm' }
  ]));

  // 7. Vocabulary Lists
  const [vocabWords, setVocabWords] = useState(() => getInitialData('vocab_words', [
    { id: 'voc-1', word: 'Scalability', definition: 'The capacity of a system, network, or process to handle a growing amount of work.', category: 'SDE Technical' }
  ]));

  // 8. Mock Interview Questions
  const [interviewQuestions, setInterviewQuestions] = useState(() => getInitialData('interview_questions', [
    { id: 'q-1', role: 'Backend Developer', category: 'Databases', question: 'How do index scans differ from sequential scans in PostgreSQL database querying?', difficulty: 'Hard', company: 'Amazon' },
    { id: 'q-2', role: 'Frontend Developer', category: 'React', question: 'Explain React fibers and the virtual DOM reconciliation loop algorithm.', difficulty: 'Hard', company: 'Meta' },
    { id: 'q-3', role: 'Data Engineer', category: 'Big Data', question: 'What is the purpose of partitioning vs bucketing in Apache Hive databases?', difficulty: 'Medium', company: 'Google' }
  ]));

  // 9. Career Roadmaps
  const [roadmaps, setRoadmaps] = useState(() => getInitialData('roadmaps', [
    { id: 'rd-1', roleName: 'AI/ML Engineer', pathNodes: 'Python ➔ PyTorch ➔ Math/Calculus ➔ Transformer Architectures ➔ MLOps Deployment', platformLink: 'Kaggle, Coursera' },
    { id: 'rd-2', roleName: 'Frontend Developer', pathNodes: 'JavaScript ➔ React.js ➔ CSS/Tailwind ➔ State Management (Redux) ➔ Performance Optimization', platformLink: 'LeetCode, Frontend Masters' }
  ]));

  // 10. AI Topics Management
  const [aiTopics, setAiTopics] = useState(() => getInitialData('ai_topics', [
    { id: 'top-1', category: 'Communication', title: 'Explaining vector indices to a product manager', promptOverride: 'Evaluate structural clarity and minimal jargon.' }
  ]));

  // 11. Resources
  const [resourcesList, setResourcesList] = useState(() => getInitialData('resources_list', [
    { id: 'res-1', type: 'YouTube', title: 'System Design Interview Prep course', link: 'https://youtube.com/system-design' },
    { id: 'res-2', type: 'Coding Platform', title: 'LeetCode Interview Crash Course', link: 'https://leetcode.com' }
  ]));

  // Local storage synchronization
  useEffect(() => { localStorage.setItem('admin_db_students', JSON.stringify(students)); }, [students]);
  useEffect(() => { localStorage.setItem('admin_db_resume_templates', JSON.stringify(resumeTemplates)); }, [resumeTemplates]);
  useEffect(() => { localStorage.setItem('admin_db_ats_rules', JSON.stringify(atsRules)); }, [atsRules]);
  useEffect(() => { localStorage.setItem('admin_db_ai_suggestions', JSON.stringify(aiSuggestions)); }, [aiSuggestions]);
  useEffect(() => { localStorage.setItem('admin_db_daily_challenges', JSON.stringify(dailyChallenges)); }, [dailyChallenges]);
  useEffect(() => { localStorage.setItem('admin_db_reading_passages', JSON.stringify(readingPassages)); }, [readingPassages]);
  useEffect(() => { localStorage.setItem('admin_db_vocab_words', JSON.stringify(vocabWords)); }, [vocabWords]);
  useEffect(() => { localStorage.setItem('admin_db_interview_questions', JSON.stringify(interviewQuestions)); }, [interviewQuestions]);
  useEffect(() => { localStorage.setItem('admin_db_roadmaps', JSON.stringify(roadmaps)); }, [roadmaps]);
  useEffect(() => { localStorage.setItem('admin_db_ai_topics', JSON.stringify(aiTopics)); }, [aiTopics]);
  useEffect(() => { localStorage.setItem('admin_db_resources_list', JSON.stringify(resourcesList)); }, [resourcesList]);

  // Fetch Students from backend (reads from accounts.StudentProfile — the authoritative
  // source populated by the bulk upload endpoint)
  const fetchStudents = async () => {
    try {
      const resStudents = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/`);
      if (resStudents.ok) {
        const data = await resStudents.json();
        const mappedStudents = data.map(s => ({
          id: s.id,
          name: s.full_name || s.username || 'Student',
          register: s.register_number || '',
          dept: s.department || '—',
          batch: s.batch || '—',
          section: s.section || '—',
          gender: s.gender || '—',
          mobile: s.mobile_number || '—',
          email: s.personal_email || '—',
          graduation_year: s.graduation_year || '—',
          cgpa: s.cgpa || 0,
          xp: s.xp || 0,
          streak: s.streak || 0,
          must_change_password: s.must_change_password,
          suspended: !s.is_active,
          created_at: s.created_at || '—',
          // Keep these so other parts of the dashboard still work
          year: s.graduation_year ? String(Math.max(1, Math.min(4, new Date().getFullYear() - (s.graduation_year - 4) + 1))) : '—',
          status: s.is_active ? 'Active' : 'Suspended',
          resumeScore: 0,
          commScore: 0,
          interviewScore: 0,
          password: '123',
        }));
        setStudents(mappedStudents);
      }
    } catch (e) {
      console.error('Failed to refresh students:', e);
    }
  };

  const fetchStaff = async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/`);
      if (res.ok) {
        const data = await res.json();
        setStaff(data.map(item => ({
          id: item.id,
          username: item.username,
          name: item.full_name,
          role: item.role_type,
          dept: item.department,
          suspended: !item.is_active,
        })));
      }
    } catch (e) {
      console.error('Failed to fetch staff:', e);
    }
  };

  // Called after a successful bulk upload — refresh student list and navigate to Students tab
  const onUploadSuccess = () => {
    fetchStudents();
    fetchStaff();
    if (onNavigate) onNavigate('students');
  };


  // Fetch real data from backend API endpoints (excluding students which has its own helper)
  useEffect(() => {
    const fetchData = async () => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      try {
        // 1. Fetch Students & Staff
        await fetchStudents();
        await fetchStaff();

        // 2. Fetch Interview Questions
        const resQuestions = await fetchWithAuth(`${API_BASE}/api/admin/interview-questions/`);
        if (resQuestions.ok) {
          const data = await resQuestions.json();
          const mappedQuestions = data.map(q => ({
            id: q.id,
            role: q.role_tag || 'Developer',
            category: q.category?.name || 'General',
            question: q.question_text,
            difficulty: q.difficulty || 'Medium',
            company: q.company_source || 'General'
          }));
          setInterviewQuestions(mappedQuestions);
        }

        // 3. Fetch Daily Challenges
        const resChallenges = await fetchWithAuth(`${API_BASE}/api/admin/daily-challenges/`);
        if (resChallenges.ok) {
          const data = await resChallenges.json();
          const mappedChallenges = data.map(c => ({
            id: c.id,
            topic: c.title || c.description,
            difficulty: c.difficulty || 'Medium',
            date: c.date || new Date().toISOString().split('T')[0]
          }));
          setDailyChallenges(mappedChallenges);
        }

        // 4. Fetch Reading Passages
        const resPassages = await fetchWithAuth(`${API_BASE}/api/admin/reading-passages/`);
        if (resPassages.ok) {
          const data = await resPassages.json();
          const mappedPassages = data.map(p => ({
            id: p.id,
            title: p.title,
            words: p.text ? p.text.split(' ').length : 120,
            vocabularyLevel: p.vocabulary_level || 'Medium'
          }));
          setReadingPassages(mappedPassages);
        }
      } catch (err) {
        console.warn('Error fetching backend data:', err);
      } finally {
        isFetchingRef.current = false;
      }
    };
    if (token) {
      fetchData();
    }
  }, [token]);

  // General Modal States
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // e.g. 'add_student', 'edit_student', 'view_profile', 'reset_pwd', 'add_template', etc.
  const [activeItem, setActiveItem] = useState(null);
  const [formData, setFormData] = useState({});

  // Filters for Student Management
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDept, setFilterDept] = useState('All');
  const [filterYear, setFilterYear] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterMinScore, setFilterMinScore] = useState(0);

  // Multi-select for Students tab
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState([]);
  const [staff, setStaff] = useState([]);
  const [studentOrStaffTab, setStudentOrStaffTab] = useState('students'); // 'students' or 'staff'


  // Pagination for Student Management
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(25);

  // Dropdown constants
  const DEPT_OPTIONS = ['AI&ML', 'CSE', 'IT', 'ECE', 'EEE', 'AD', 'CSBS', 'CIVIL', 'MECH', 'GENERAL'];
  const YEAR_OPTIONS = [{ value: '1', label: 'I Year' }, { value: '2', label: 'II Year' }, { value: '3', label: 'III Year' }, { value: '4', label: 'IV Year' }];
  const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];
  const TEMPLATE_CATEGORIES = ['Tech/Software', 'Business/Consulting', 'Creative/Design', 'Academic/Research'];

  // AI generation & report state
  const [aiGenerating, setAiGenerating] = useState(false);
  const [reportFilter, setReportFilter] = useState('all');
  const [downloadSelection, setDownloadSelection] = useState({ resume: true, comm: true });

  // AI question/challenge/roadmap generator
  const handleAiGenerate = (type) => {
    setAiGenerating(true);
    setTimeout(() => {
      const ts = Date.now();
      if (type === 'challenge') {
        const topics = [
          { topic: 'Explain how a load balancer distributes traffic to a non-technical interviewer.', difficulty: 'Medium' },
          { topic: 'Describe a situation where you had to resolve a conflict within your project team.', difficulty: 'Hard' },
          { topic: 'How would you explain REST APIs to a fresher student joining your team?', difficulty: 'Easy' },
          { topic: 'Walk me through your final year project in 2 minutes without using technical jargon.', difficulty: 'Hard' },
          { topic: 'Explain the concept of cloud computing using a real-world analogy.', difficulty: 'Medium' },
        ];
        const pick = topics[Math.floor(Math.random() * topics.length)];
        const today = new Date().toISOString().split('T')[0];
        setDailyChallenges(prev => [...prev, { id: `dc-${ts}`, ...pick, date: today }]);
      } else if (type === 'question') {
        const questions = [
          { role: 'Backend Developer', category: 'System Design', question: 'Design a URL shortening service like Bitly with high availability.', difficulty: 'Hard', company: 'Zoho' },
          { role: 'Frontend Developer', category: 'JavaScript', question: 'Explain event delegation and how it improves performance in DOM-heavy applications.', difficulty: 'Medium', company: 'Infosys' },
          { role: 'Full-Stack Developer', category: 'Databases', question: 'What is N+1 query problem in ORM frameworks and how do you solve it?', difficulty: 'Hard', company: 'TCS' },
          { role: 'Data Engineer', category: 'Python', question: 'How do you handle memory errors when processing large CSV files in Python?', difficulty: 'Medium', company: 'Amazon' },
          { role: 'DevOps Engineer', category: 'Cloud', question: 'Explain the difference between horizontal and vertical scaling with use cases.', difficulty: 'Medium', company: 'Google' },
        ];
        const pick = questions[Math.floor(Math.random() * questions.length)];
        setInterviewQuestions(prev => [...prev, { id: `q-${ts}`, ...pick }]);
      } else if (type === 'roadmap') {
        const maps = [
          { roleName: 'Cloud Engineer', pathNodes: 'Linux Basics ➔ AWS/GCP Fundamentals ➔ Docker ➔ Kubernetes ➔ CI/CD Pipelines ➔ IaC (Terraform)', platformLink: 'AWS Training, A Cloud Guru' },
          { roleName: 'Cybersecurity Analyst', pathNodes: 'Networking Basics ➔ Linux Security ➔ OWASP Top 10 ➔ Penetration Testing ➔ SIEM Tools', platformLink: 'TryHackMe, HackTheBox' },
          { roleName: 'Mobile App Developer', pathNodes: 'Dart/Flutter Basics ➔ State Management ➔ REST API Integration ➔ Firebase ➔ App Store Deployment', platformLink: 'Flutter.dev, Udemy' },
        ];
        const pick = maps[Math.floor(Math.random() * maps.length)];
        setRoadmaps(prev => [...prev, { id: `rd-${ts}`, ...pick }]);
      }
      setAiGenerating(false);
    }, 1200);
  };

  // Performers Filter state
  const [performerFilter, setPerformerFilter] = useState('Overall'); // Overall, Resume, Communication, Interviews

  // Student Analytics Selector
  const [selectedAnalyticsStudent, setSelectedAnalyticsStudent] = useState(students[0]?.id || '');

  // CRUD helpers
  const handleOpenAddModal = (type) => {
    setModalType(type);
    setFormData({});
    setShowModal(true);
  };

  const handleOpenEditModal = (type, item) => {
    setModalType(type);
    setActiveItem(item);
    setFormData({ ...item });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setActiveItem(null);
    setFormData({});
  };

  // Submit operations
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const uniqueId = activeItem ? activeItem.id : null;
    const newRecord = { ...formData };

    if (modalType.startsWith('add_') || modalType.startsWith('edit_')) {
      const mode = activeItem ? 'edit' : 'add';

      // Select appropriate state updater
      if (modalType.includes('student')) {
        try {
          const payload = {
            id: uniqueId,
            register_number: formData.register || formData.register_number,
            full_name: formData.name || formData.full_name,
            department: formData.dept || formData.department,
            batch: formData.batch || '',
            section: formData.section || '',
            personal_email: formData.personal_email || formData.email || '',
            mobile_number: formData.mobile_number || formData.mobile || '',
            gender: formData.gender || '',
          };
          const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            alert(mode === 'add' ? 'Student created successfully!' : 'Student updated successfully!');
            fetchStudents();
            handleCloseModal();
          } else {
            const data = await res.json();
            alert(data.detail || 'Failed to save student profile.');
          }
        } catch {
          alert('Network error.');
        }
        return;
      } else if (modalType.includes('staff')) {
        try {
          const payload = {
            id: uniqueId,
            username: formData.username,
            full_name: formData.name,
            role_type: formData.role || 'JA',
            department: formData.dept
          };
          const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            alert(mode === 'add' ? 'Staff created successfully!' : 'Staff updated successfully!');
            fetchStaff();
            handleCloseModal();
          } else {
            const data = await res.json();
            alert(data.detail || 'Failed to save staff profile.');
          }
        } catch {
          alert('Network error.');
        }
        return;
      } else if (modalType.includes('template')) {
        const templateRecord = {
          layout: 'single-column',
          fontStyle: 'sans-serif',
          colorScheme: '#2E3135',
          ...newRecord
        };
        if (mode === 'add') setResumeTemplates([...resumeTemplates, { ...templateRecord, usedCount: 0 }]);
        else setResumeTemplates(resumeTemplates.map(t => t.id === uniqueId ? templateRecord : t));
      } else if (modalType.includes('ats_rule')) {
        const ruleRecord = {
          ruleType: 'section_check',
          ...newRecord
        };
        if (mode === 'add') setAtsRules([...atsRules, ruleRecord]);
        else setAtsRules(atsRules.map(r => r.id === uniqueId ? ruleRecord : r));
      } else if (modalType.includes('challenge')) {
        if (mode === 'add') setDailyChallenges([...dailyChallenges, newRecord]);
        else setDailyChallenges(dailyChallenges.map(c => c.id === uniqueId ? newRecord : c));
      } else if (modalType.includes('passage')) {
        if (mode === 'add') setReadingPassages([...readingPassages, newRecord]);
        else setReadingPassages(readingPassages.map(p => p.id === uniqueId ? newRecord : p));
      } else if (modalType.includes('vocab')) {
        if (mode === 'add') setVocabWords([...vocabWords, newRecord]);
        else setVocabWords(vocabWords.map(v => v.id === uniqueId ? newRecord : v));
      } else if (modalType.includes('question')) {
        if (mode === 'add') setInterviewQuestions([...interviewQuestions, newRecord]);
        else setInterviewQuestions(interviewQuestions.map(q => q.id === uniqueId ? newRecord : q));
      } else if (modalType.includes('roadmap')) {
        if (mode === 'add') setRoadmaps([...roadmaps, newRecord]);
        else setRoadmaps(roadmaps.map(r => r.id === uniqueId ? newRecord : r));
      } else if (modalType.includes('ai_topic')) {
        if (mode === 'add') setAiTopics([...aiTopics, newRecord]);
        else setAiTopics(aiTopics.map(t => t.id === uniqueId ? newRecord : t));
      } else if (modalType.includes('resource')) {
        if (mode === 'add') setResourcesList([...resourcesList, newRecord]);
        else setResourcesList(resourcesList.map(r => r.id === uniqueId ? newRecord : r));
      }
    }
    handleCloseModal();
  };

  const handleDeleteRecord = async (listName, id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      if (listName === 'students') {
        const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: [id], action: 'delete' }),
        });
        if (res.ok) {
          setStudents(students.filter(s => s.id !== id));
          if (selectedStudents.includes(id)) {
            setSelectedStudents(selectedStudents.filter(x => x !== id));
          }
        } else {
          const data = await res.json();
          alert(data.detail || 'Delete failed.');
        }
      } else {
        // Fallback generic delete for other admin items
        let endpoint = '';
        if (listName === 'resume_templates') endpoint = `resume-templates/${id}/`;
        else if (listName === 'ats_rules') endpoint = `ats-rules/${id}/`;
        else if (listName === 'daily_challenges') endpoint = `daily-challenges/${id}/`;
        else if (listName === 'reading_passages') endpoint = `reading-passages/${id}/`;
        else if (listName === 'vocab_words') endpoint = `vocabulary-lists/${id}/`;
        else if (listName === 'interview_questions') endpoint = `interview-questions/${id}/`;
        else if (listName === 'roadmaps') endpoint = `roadmap-templates/${id}/`;
        else if (listName === 'ai_topics') endpoint = `ai-content-items/${id}/`;
        else if (listName === 'resources_list') endpoint = `resource-items/${id}/`;

        if (endpoint) {
          const res = await fetchWithAuth(`${API_BASE}/api/admin/${endpoint}`, { method: 'DELETE' });
          if (res.ok) {
            if (listName === 'resume_templates') setResumeTemplates(resumeTemplates.filter(t => t.id !== id));
            else if (listName === 'ats_rules') setAtsRules(atsRules.filter(r => r.id !== id));
            else if (listName === 'daily_challenges') setDailyChallenges(dailyChallenges.filter(c => c.id !== id));
            else if (listName === 'reading_passages') setReadingPassages(readingPassages.filter(p => p.id !== id));
            else if (listName === 'vocab_words') setVocabWords(vocabWords.filter(v => v.id !== id));
            else if (listName === 'interview_questions') setInterviewQuestions(interviewQuestions.filter(q => q.id !== id));
            else if (listName === 'roadmaps') setRoadmaps(roadmaps.filter(r => r.id !== id));
            else if (listName === 'ai_topics') setAiTopics(aiTopics.filter(t => t.id !== id));
            else if (listName === 'resources_list') setResourcesList(resourcesList.filter(r => r.id !== id));
          } else {
            alert('Delete failed.');
          }
        }
      }
    } catch {
      alert('Network error during deletion.');
    }
  };

  const handleToggleSuspend = async (id) => {
    const student = students.find(s => s.id === id);
    if (!student) return;
    const nextSuspended = !student.suspended;
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id], action: nextSuspended ? 'suspend' : 'reactivate' }),
      });
      if (res.ok) {
        setStudents(students.map(s => s.id === id ? { ...s, suspended: nextSuspended } : s));
      } else {
        const data = await res.json();
        alert(data.detail || 'Action failed.');
      }
    } catch {
      alert('Network error.');
    }
  };

  const handleResetPassword = async (id, newPass) => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id], action: 'reset_password', password: newPass }),
      });
      if (res.ok) {
        alert('Student password updated successfully!');
        handleCloseModal();
      } else {
        const data = await res.json();
        alert(data.detail || 'Password reset failed.');
      }
    } catch {
      alert('Network error.');
    }
  };

  return (
    <div className="admin-dashboard-root">
      <style>{`
        .admin-dashboard-root {
          font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
          background-color: #F8F3EA;
          color: #2F3E46;
          padding: 24px;
          min-height: 100%;
          text-align: left;
        }

        .admin-title-row {
          margin-bottom: 24px;
        }
        .admin-title-row h1 {
          font-size: 24px;
          color: #2E3135;
          margin: 0;
          font-weight: 800;
        }
        .admin-title-row p {
          font-size: 13.5px;
          color: #5C6E6D;
          margin: 4px 0 0;
        }

        /* KPI Cards Grid */
        .kpi-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        .kpi-card {
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 18px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.01);
          display: flex;
          align-items: center;
          gap: 16px;
          transition: transform 0.2s;
        }
        .kpi-card:hover {
          transform: translateY(-2px);
        }
        .kpi-icon {
          font-size: 28px;
          background: rgba(46, 49, 53, 0.05);
          width: 50px;
          height: 50px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .kpi-data h3 {
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          color: #2E3135;
        }
        .kpi-data span {
          font-size: 12px;
          color: #8BA1A0;
          font-weight: 600;
        }

        /* CRUD Control Rows */
        .admin-controls-card {
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 16px;
          margin-bottom: 20px;
        }
        .filters-flex-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }
        .admin-input {
          border: 1px solid rgba(46, 49, 53, 0.15);
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 13px;
          color: #2F3E46;
          background: #FFFFFF;
          outline: none;
        }
        .admin-input:focus {
          border-color: #2E3135;
        }

        /* Admin Table */
        .table-card {
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 20px;
          box-shadow: 0 4px 30px rgba(46, 49, 53, 0.02);
        }
        .table-header-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .table-header-title h2 {
          font-size: 16px;
          color: #2E3135;
          margin: 0;
          font-weight: 800;
        }
        .admin-table-wrapper {
          overflow-x: auto;
        }
        .admin-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .admin-table th {
          padding: 12px 16px;
          font-size: 12px;
          font-weight: 700;
          color: #5C6E6D;
          border-bottom: 2px solid rgba(46, 49, 53, 0.06);
          background: #FAF8F5;
        }
        .admin-table td {
          padding: 12px 16px;
          font-size: 13px;
          border-bottom: 1px solid rgba(46, 49, 53, 0.06);
          color: #2F3E46;
        }
        .admin-table tr:hover td {
          background-color: rgba(46, 49, 53, 0.01);
        }

        /* Action Buttons */
        .btn-action {
          border: none;
          background: none;
          cursor: pointer;
          font-size: 14px;
          padding: 4px;
          border-radius: 4px;
          transition: background 0.2s;
        }
        .btn-action:hover {
          background: rgba(46, 49, 53, 0.08);
        }

        /* Badges */
        .status-badge {
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
        }
        .status-badge.ready {
          background: rgba(16, 185, 129, 0.08);
          color: #10B981;
        }
        .status-badge.near {
          background: rgba(245, 158, 11, 0.08);
          color: #F59E0B;
        }
        .status-badge.focus {
          background: rgba(239, 68, 68, 0.08);
          color: #EF4444;
        }

        /* Modal Overlay */
        .admin-modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(9, 62, 59, 0.45);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          padding: 20px;
        }
        .admin-modal-card {
          background: #FFFFFF;
          border-radius: 16px;
          box-shadow: 0 24px 48px -12px rgba(0,0,0,0.15);
          width: 100%;
          max-width: 620px;
          padding: 24px;
          position: relative;
          overflow-y: auto;
          max-height: 90vh;
        }
        .modal-close-btn {
          position: absolute;
          top: 16px; right: 16px;
          background: none; border: none;
          font-size: 20px; color: #9CA3AF;
          cursor: pointer;
        }

        /* CSS-based Charts */
        .chart-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
          background: #FFFFFF;
          border-radius: 12px;
          border: 1px solid rgba(46, 49, 53, 0.08);
          padding: 20px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.01);
        }
        .chart-title {
          font-size: 15px;
          color: #2E3135;
          font-weight: 800;
          margin: 0 0 12px 0;
        }
        .bar-chart-row {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 12px;
        }
        .bar-label {
          width: 70px;
          font-weight: 600;
          color: #5C6E6D;
        }
        .bar-track {
          flex: 1;
          height: 14px;
          background: rgba(46, 49, 53, 0.05);
          border-radius: 7px;
          overflow: hidden;
          position: relative;
        }
        .bar-fill {
          height: 100%;
          background: #2E3135;
          border-radius: 7px;
        }
        .bar-value {
          width: 40px;
          text-align: right;
          font-weight: 700;
          color: #2E3135;
        }

        /* Consistency calendar heat grid */
        .calendar-heatmap {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 6px;
          max-width: 280px;
          margin: 0 auto;
        }
        .heatmap-tile {
          width: 32px;
          height: 32px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 700;
          color: #FFFFFF;
        }

        /* Styles for Admin Buttons */
        .btn-premium-primary {
          background: #2E3135;
          color: #F8F3EA;
          border: none;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .btn-premium-primary:hover {
          background: #0D615B;
        }
        .btn-premium-secondary {
          background: #FFFFFF;
          border: 1px solid rgba(46, 49, 53, 0.15);
          color: #2E3135;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
        }
        .btn-premium-secondary:hover {
          background: rgba(46, 49, 53, 0.03);
        }
      `}</style>

      {/* ── 1. DASHBOARD OVERVIEW ── */}
      {currentTab === 'overview' && (() => {
        const readyCount = students.filter(s => s.status === 'Ready').length;
        const readyPct = Math.round(readyCount / (students.length || 1) * 100);
        const activeToday = students.filter(s => s.streak > 0).length;
        const topPerformers = [...students].sort((a, b) =>
          ((b.resumeScore + b.commScore + b.interviewScore) - (a.resumeScore + a.commScore + a.interviewScore))
        ).slice(0, 5);

        const quickStats = [
          { key: 'resume', label: 'Resume', value: 42, sub: 'Avg ATS 81.4%', icon: 'file', color: '#0369A1' },
          { key: 'comm', label: 'Comm.', value: 35, sub: 'Avg fluency 82.6%', icon: 'msgCircle', color: '#7C3AED' },
          { key: 'interview', label: 'Interviews', value: 18, sub: `${interviewQuestions.length} in bank`, icon: 'mic', color: '#F59E0B' },
          { key: 'ai', label: 'AI Calls', value: 154, sub: 'Groq · avg 420ms', icon: 'cpu', color: '#EF4444' },
        ];

        return (
          <div>
            <div className="admin-title-row">
              <h1>Dashboard Overview</h1>
              <p>Real-time telemetry and placement readiness counts.</p>
            </div>

            {/* Hero + Quick Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 1.1fr) 2fr', gap: '16px', marginBottom: '20px' }}>
              {/* Gradient hero card */}
              <div style={{
                background: 'linear-gradient(135deg, #2E3135 0%, #0B5D57 55%, #083F3B 100%)',
                borderRadius: '16px',
                padding: '22px',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 10px 30px rgba(46, 49, 53,0.25)',
                position: 'relative',
                overflow: 'hidden',
              }}>
                <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '140px', height: '140px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
                <div style={{ position: 'absolute', bottom: '-60px', right: '30px', width: '160px', height: '160px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
                <div style={{ position: 'relative' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px', opacity: 0.75 }}>Total Students</div>
                  <div style={{ fontSize: '42px', fontWeight: '800', lineHeight: 1.1, margin: '6px 0' }}>{students.length}</div>
                  <div style={{ fontSize: '12px', opacity: 0.8 }}>{activeToday} active today · {readyCount} placement ready</div>
                </div>
                <div style={{ position: 'relative', marginTop: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', opacity: 0.85, marginBottom: '6px' }}>
                    <span>Cohort readiness</span>
                    <span style={{ fontWeight: '700' }}>{readyPct}%</span>
                  </div>
                  <div style={{ height: '6px', background: 'rgba(255,255,255,0.18)', borderRadius: '4px' }}>
                    <div style={{ height: '100%', width: `${readyPct}%`, background: '#fff', borderRadius: '4px', transition: 'width 0.6s ease' }} />
                  </div>
                </div>
                <div style={{ position: 'relative', display: 'flex', gap: '10px', marginTop: '18px' }}>
                  <button type="button" onClick={() => onNavigate && onNavigate('students')} style={{ flex: 1, background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '9px', color: '#fff', padding: '8px 0', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <Icon name="users" size={13} /> Students
                  </button>
                  <button type="button" onClick={() => onNavigate && onNavigate('analytics')} style={{ flex: 1, background: '#fff', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '9px', color: '#2E3135', padding: '8px 0', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <Icon name="download" size={13} /> Reports
                  </button>
                </div>
              </div>

              {/* Quick stat tiles */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                {quickStats.map(m => (
                  <div key={m.key} style={{ background: '#fff', borderRadius: '14px', padding: '16px', border: '1px solid rgba(46, 49, 53,0.07)', boxShadow: '0 4px 16px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: `${m.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name={m.icon} size={16} color={m.color} />
                      </div>
                      <Icon name="trendUp" size={13} color="#10B981" />
                    </div>
                    <div>
                      <div style={{ fontSize: '20px', fontWeight: '800', color: '#1F2937', lineHeight: 1 }}>{m.value}</div>
                      <div style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', marginTop: '4px' }}>{m.label}</div>
                      <div style={{ fontSize: '10.5px', color: '#5C6E6D', marginTop: '2px' }}>{m.sub}</div>
                    </div>
                  </div>
                ))}
                <div style={{ background: '#fff', borderRadius: '14px', padding: '16px', border: '1px solid rgba(46, 49, 53,0.07)', boxShadow: '0 4px 16px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(46, 49, 53,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="map" size={16} color="#2E3135" />
                  </div>
                  <div>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: '#1F2937', lineHeight: 1 }}>{roadmaps.length}</div>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', marginTop: '4px' }}>Roadmaps</div>
                    <div style={{ fontSize: '10.5px', color: '#5C6E6D', marginTop: '2px' }}>Career paths configured</div>
                  </div>
                </div>
                <div style={{ background: '#fff', borderRadius: '14px', padding: '16px', border: '1px solid rgba(46, 49, 53,0.07)', boxShadow: '0 4px 16px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(3,105,161,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="layers" size={16} color="#0369A1" />
                  </div>
                  <div>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: '#1F2937', lineHeight: 1 }}>{resumeTemplates.length}</div>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', marginTop: '4px' }}>Templates</div>
                    <div style={{ fontSize: '10.5px', color: '#5C6E6D', marginTop: '2px' }}>{atsRules.length} ATS rules active</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main content: performers list + charts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '20px' }}>
              <div className="chart-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 className="chart-title" style={{ margin: 0 }}>Top Performers</h4>
                  <span style={{ fontSize: '11px', color: '#8BA1A0', fontWeight: '600' }}>See All</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '10px' }}>
                  {topPerformers.map(s => {
                    const avg = Math.round((s.resumeScore + s.commScore + s.interviewScore) / 3);
                    return (
                      <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 4px', borderBottom: '1px solid rgba(46, 49, 53,0.06)' }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(46, 49, 53,0.1)', color: '#2E3135', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '13px', flexShrink: 0 }}>
                          {s.name.charAt(0)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: '700', color: '#1F2937', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                          <div style={{ fontSize: '11px', color: '#8BA1A0' }}>{s.dept} · Y{s.year}{s.section}</div>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: '800', color: '#10B981', flexShrink: 0 }}>{avg}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateRows: 'auto auto', gap: '20px' }}>
                <div className="chart-container">
                  <h4 className="chart-title">Placement Readiness by Department</h4>
                  {['AI&ML', 'CSE', 'AI&DS', 'IT', 'ECE', 'EEE'].map(d => {
                    const count = students.filter(s => s.dept === d && s.status === 'Ready').length;
                    const total = students.filter(s => s.dept === d).length || 1;
                    const percentage = Math.round((count / total) * 100);
                    return (
                      <div className="bar-chart-row" key={d}>
                        <span className="bar-label">{d}</span>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${percentage}%` }}></div>
                        </div>
                        <span className="bar-value">{percentage}%</span>
                      </div>
                    );
                  })}
                </div>
                <div style={{
                  background: 'linear-gradient(160deg, #14231F 0%, #0B1613 100%)',
                  borderRadius: '16px',
                  padding: '18px 20px 16px',
                  color: '#fff',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '800' }}>Platform Consistency</div>
                      <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginTop: '2px' }}>Daily submissions & roadmap activity</div>
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#FBBF24', background: 'rgba(251,191,36,0.12)', padding: '4px 10px', borderRadius: '20px' }}>June ▾</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '6px' }}>
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                      <div key={i} style={{ textAlign: 'center', fontSize: '10.5px', fontWeight: '700', color: 'rgba(255,255,255,0.4)' }}>{d}</div>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                    {Array.from({ length: 28 }, (_, i) => {
                      const day = i + 1;
                      const isToday = day === 4;
                      const level = i % 4; // mock activity level
                      const isDone = level === 3 || level === 2;
                      const isScheduled = level === 1;
                      return (
                        <div key={i} style={{ aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <div style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: isToday ? '800' : '600',
                            background: isToday ? '#FBBF24' : isDone ? 'rgba(255,255,255,0.14)' : 'transparent',
                            border: isScheduled ? '1.5px solid rgba(255,255,255,0.3)' : 'none',
                            color: isToday ? '#14231F' : isDone ? '#fff' : 'rgba(255,255,255,0.35)',
                          }}>
                            {day}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', gap: '18px', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
                      <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#FBBF24', display: 'inline-block' }} /> Current day
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
                      <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: 'rgba(255,255,255,0.4)', display: 'inline-block' }} /> Done
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
                      <span style={{ width: '9px', height: '9px', borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.4)', display: 'inline-block' }} /> Scheduled
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── 2. STUDENT MANAGEMENT ── */}
      {currentTab === 'students' && (() => {
        if (studentOrStaffTab === 'students') {
          const filteredStudents = students.filter(s => {
            const name = (s.name || '').toLowerCase();
            const register = (s.register || '').toLowerCase();
            const mobile = (s.mobile || '').toLowerCase();
            const q = searchQuery.toLowerCase();
            const matchesSearch = !q || name.includes(q) || register.includes(q) || mobile.includes(q);
            const matchesDept = filterDept === 'All' ? true : s.dept === filterDept;
            const matchesStatus = filterStatus === 'All' ? true : (filterStatus === 'Active' ? !s.suspended : s.suspended);
            return matchesSearch && matchesDept && matchesStatus;
          });
          const totalPages = Math.ceil(filteredStudents.length / entriesPerPage) || 1;
          const validCurrentPage = Math.min(currentPage, totalPages);
          const startIndex = (validCurrentPage - 1) * entriesPerPage;
          const paginatedStudents = filteredStudents.slice(startIndex, startIndex + entriesPerPage);

          const pageIds = paginatedStudents.map(s => s.id);
          const allPageSelected = pageIds.length > 0 && pageIds.every(id => selectedStudents.includes(id));
          const someSelected = selectedStudents.length > 0;

          const toggleOne = (id, checked) =>
            setSelectedStudents(prev => checked ? [...prev, id] : prev.filter(x => x !== id));

          const togglePage = (checked) =>
            setSelectedStudents(prev => checked
              ? [...new Set([...prev, ...pageIds])]
              : prev.filter(id => !pageIds.includes(id)));

          const clearSelection = () => setSelectedStudents([]);

          const bulkSuspend = async () => {
            const anyActive = selectedStudents.some(id => !students.find(s => s.id === id)?.suspended);
            const act = anyActive ? 'suspend' : 'reactivate';
            try {
              const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: selectedStudents, action: act }),
              });
              if (res.ok) {
                setStudents(prev => prev.map(s =>
                  selectedStudents.includes(s.id) ? { ...s, suspended: anyActive } : s
                ));
                clearSelection();
              } else {
                const data = await res.json();
                alert(data.detail || 'Bulk suspension failed.');
              }
            } catch {
              alert('Network error.');
            }
          };

          const bulkResetPwd = async () => {
            const names = students.filter(s => selectedStudents.includes(s.id)).map(s => s.name).join(', ');
            if (window.confirm(`Reset password to "123456" for ${selectedStudents.length} student(s)?\n${names}`)) {
              try {
                const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ids: selectedStudents, action: 'reset_password', password: '123456' }),
                });
                if (res.ok) {
                  alert('Passwords reset successfully!');
                  clearSelection();
                } else {
                  const data = await res.json();
                  alert(data.detail || 'Password reset failed.');
                }
              } catch {
                alert('Network error.');
              }
            }
          };

          const bulkRecoveryCode = async () => {
            const names = students.filter(s => selectedStudents.includes(s.id)).map(s => s.name).join(', ');
            if (window.confirm(`Generate Recovery Codes for ${selectedStudents.length} student(s)?\n${names}`)) {
              try {
                const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ids: selectedStudents, action: 'recovery_code' }),
                });
                if (res.ok) {
                  const data = await res.json();
                  const codesText = data.recovery_codes.map(c => `${c.register_number} (${c.name}): ${c.recovery_code}`).join('\n');
                  alert(`Recovery Codes generated successfully! Please copy and save them securely:\n\n${codesText}`);
                  clearSelection();
                } else {
                  const data = await res.json();
                  alert(data.detail || 'Recovery code generation failed.');
                }
              } catch {
                alert('Network error.');
              }
            }
          };

          const bulkDelete = async () => {
            const names = students.filter(s => selectedStudents.includes(s.id)).map(s => s.name).join(', ');
            if (window.confirm(`Permanently delete ${selectedStudents.length} student(s)?\n${names}`)) {
              try {
                const res = await fetchWithAuth(`${API_BASE}/api/admin/student-profiles/bulk-action/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ids: selectedStudents, action: 'delete' }),
                });
                if (res.ok) {
                  setStudents(prev => prev.filter(s => !selectedStudents.includes(s.id)));
                  clearSelection();
                } else {
                  const data = await res.json();
                  alert(data.detail || 'Deletion failed.');
                }
              } catch {
                alert('Network error.');
              }
            }
          };

          const anyActive = selectedStudents.some(id => !students.find(s => s.id === id)?.suspended);

          return (
            <div>
              <div className="admin-title-row">
                <h1>Student & Staff Management</h1>
                <p>Administer enrolled students and faculty staff members, status flags, and configurations.</p>
              </div>

              {/* Sub-tabs header */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--mm-line)' }}>
                <button
                  onClick={() => { setStudentOrStaffTab('students'); clearSelection(); }}
                  style={{
                    padding: '10px 20px', border: 'none', background: 'none',
                    fontWeight: '800', fontSize: '14px', cursor: 'pointer',
                    borderBottom: studentOrStaffTab === 'students' ? '3px solid var(--mm-brand)' : 'none',
                    color: studentOrStaffTab === 'students' ? 'var(--mm-brand)' : 'var(--mm-muted)'
                  }}
                >
                  Students List
                </button>
                <button
                  onClick={() => { setStudentOrStaffTab('staff'); clearSelection(); }}
                  style={{
                    padding: '10px 20px', border: 'none', background: 'none',
                    fontWeight: '800', fontSize: '14px', cursor: 'pointer',
                    borderBottom: studentOrStaffTab === 'staff' ? '3px solid var(--mm-brand)' : 'none',
                    color: studentOrStaffTab === 'staff' ? 'var(--mm-brand)' : 'var(--mm-muted)'
                  }}
                >
                  Staff List (HOD & JA)
                </button>
              </div>

              {/* ─ Bulk Action Bar ─ */}
              {someSelected && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
                  padding: '10px 16px', marginBottom: '12px',
                  background: 'linear-gradient(135deg, #18312F 0%, #1F4E3D 100%)',
                  borderRadius: '12px', boxShadow: '0 4px 16px rgba(24,49,47,0.18)',
                }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#fff', marginRight: '4px' }}>
                    {selectedStudents.length} selected
                  </span>
                  <button
                    onClick={bulkSuspend}
                    style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.15)', color: '#FCD34D', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                    {anyActive ? 'Suspend Selected' : 'Activate Selected'}
                  </button>
                  <button
                    onClick={bulkResetPwd}
                    style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(99,102,241,0.4)', background: 'rgba(99,102,241,0.15)', color: '#A5B4FC', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    Reset Password
                  </button>
                  <button
                    onClick={bulkRecoveryCode}
                    style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.15)', color: '#6EE7B7', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></svg>
                    Recovery Codes
                  </button>
                  <button
                    onClick={bulkDelete}
                    style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.15)', color: '#FCA5A5', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>
                    Delete Selected
                  </button>
                  <div style={{ marginLeft: 'auto' }}>
                    <button onClick={clearSelection} style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: 'rgba(255,255,255,0.7)' }}>
                      ✕ Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="admin-controls-card">
                <div className="filters-flex-row">
                  <input
                    type="text"
                    placeholder="Search name, register no, mobile..."
                    className="admin-input"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ minWidth: '260px' }}
                  />

                  <select className="admin-input" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                    <option value="All">All Departments</option>
                    <option value="AI&ML">AI&ML</option>
                    <option value="AD">AD</option>
                    <option value="CSBS">CSBS</option>
                    <option value="CSE">CSE</option>
                    <option value="IT">IT</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                    <option value="CIVIL">CIVIL</option>
                    <option value="MECH">MECH</option>
                    <option value="GENERAL">GENERAL</option>
                  </select>

                  <select className="admin-input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>

                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '12px', color: '#5C6E6D', fontWeight: '600' }}>{filteredStudents.length} students</span>
                    <button className="btn-premium-primary" onClick={() => fetchStudents()} style={{ padding: '8px 16px', fontSize: '12px' }}>
                      ↻ Refresh
                    </button>
                    <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_student')}>
                      + Add Student
                    </button>
                  </div>
                </div>
              </div>

              {/* ── TABLE ── */}
              <div className="table-card">
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th style={{ width: '36px', padding: '10px 8px 10px 14px' }}>
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            ref={el => { if (el) el.indeterminate = someSelected && !allPageSelected; }}
                            onChange={e => togglePage(e.target.checked)}
                            style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: 'var(--mm-brand)' }}
                          />
                        </th>
                        <th>#</th>
                        <th>Register Number</th>
                        <th>Name</th>
                        <th>Batch</th>
                        <th>Section</th>
                        <th>Title</th>
                        <th>Personal Email</th>
                        <th>Mobile Number</th>
                        <th>Gender</th>
                        <th>Account Status</th>
                        <th>XP</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedStudents.length === 0 ? (
                        <tr>
                          <td colSpan="12" style={{ textAlign: 'center', padding: '48px 0', color: '#5C6E6D', fontSize: '14px' }}>
                            No students found.
                          </td>
                        </tr>
                      ) : paginatedStudents.map((s, idx) => {
                        const isSelected = selectedStudents.includes(s.id);
                        return (
                          <tr
                            key={s.id}
                            style={{
                              opacity: s.suspended ? 0.65 : 1,
                              background: isSelected ? 'rgba(16,185,129,0.05)' : undefined,
                              transition: 'background 0.15s',
                            }}
                          >
                            <td style={{ padding: '8px 8px 8px 14px' }}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={e => toggleOne(s.id, e.target.checked)}
                                style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: 'var(--mm-brand)' }}
                              />
                            </td>
                            <td style={{ color: 'var(--mm-muted)', fontSize: '12px' }}>{startIndex + idx + 1}</td>
                            <td style={{ fontFamily: 'monospace', fontWeight: '600', fontSize: '12px' }}>{s.register}</td>
                            <td style={{ fontWeight: '700', color: '#2E3135' }}>
                              {s.name}
                              {s.must_change_password && (
                                <span title="Must change password" style={{ marginLeft: '6px', fontSize: '10px', background: 'rgba(245,158,11,0.12)', color: '#D97706', padding: '1px 6px', borderRadius: '4px', fontWeight: '700', verticalAlign: 'middle' }}>⚠ First Login</span>
                              )}
                            </td>
                            <td style={{ fontSize: '12px', color: '#5C6E6D' }}>{s.batch}</td>
                            <td style={{ fontSize: '12px', color: '#5C6E6D' }}>{s.section}</td>
                            <td style={{ fontSize: '12px', color: '#5C6E6D' }}>{s.title || '—'}</td>
                            <td style={{ fontSize: '12px', color: '#5C6E6D', fontFamily: 'monospace' }}>{s.email}</td>
                            <td style={{ fontSize: '12px', color: '#5C6E6D', fontFamily: 'monospace' }}>{s.mobile}</td>
                            <td style={{ fontSize: '12px', color: '#5C6E6D' }}>{s.gender}</td>
                            <td>
                              <span style={{
                                fontSize: '11px', fontWeight: '700', padding: '2px 10px', borderRadius: '20px',
                                background: s.suspended ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                                color: s.suspended ? '#EF4444' : '#10B981',
                                border: `1px solid ${s.suspended ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.25)'}`,
                              }}>
                                {s.suspended ? 'Suspended' : 'Active'}
                              </span>
                            </td>
                            <td style={{ fontWeight: '700', fontSize: '12px' }}>{s.xp} XP</td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button className="btn-action" onClick={() => {
                                const formattedItem = {
                                  ...s,
                                  register: s.register,
                                  name: s.name,
                                  dept: s.dept,
                                };
                                handleOpenEditModal('edit_student', formattedItem);
                              }} title="Edit Details"><Icon name="pencil" size={14} color="#3B82F6" /></button>
                              <button className="btn-action" onClick={() => handleOpenEditModal('reset_pwd', s)} title="Reset Password"><Icon name="key" size={14} color="#D97706" /></button>
                              <button className="btn-action" onClick={() => onSwitchUser && onSwitchUser(s.register)} title="Log in as Student">
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#10B981" strokeWidth="2.5" style={{ display: 'inline-block', verticalAlign: 'middle' }}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></svg>
                              </button>
                              <button className="btn-action" onClick={() => handleToggleSuspend(s.id)} title={s.suspended ? 'Unsuspend' : 'Suspend'}>
                                <Icon name={s.suspended ? 'play' : 'pause'} size={14} color={s.suspended ? '#10B981' : '#F59E0B'} />
                              </button>
                              <button className="btn-action" onClick={() => handleDeleteRecord('students', s.id)} title="Delete">
                                <Icon name="trash" size={14} color="#EF4444" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
                  <div style={{ fontSize: '13px', color: '#5C6E6D', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Show
                    <select
                      value={entriesPerPage}
                      onChange={e => { setEntriesPerPage(Number(e.target.value)); setCurrentPage(1); }}
                      style={{ margin: '0 6px', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(46, 49, 53, 0.15)', outline: 'none', background: '#FFFFFF', color: '#2E3135', fontWeight: '600' }}
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    entries
                    {someSelected && (
                      <span style={{ marginLeft: '12px', fontWeight: '700', color: 'var(--mm-brand)' }}>
                        · {selectedStudents.length} selected
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={validCurrentPage === 1}
                      className="btn-premium-secondary"
                      style={{ padding: '6px 14px', fontSize: '12px', opacity: validCurrentPage === 1 ? 0.5 : 1 }}
                    >
                      Previous
                    </button>
                    <span style={{ fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', padding: '0 8px', color: '#2E3135' }}>
                      Page {validCurrentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={validCurrentPage === totalPages}
                      className="btn-premium-secondary"
                      style={{ padding: '6px 14px', fontSize: '12px', opacity: validCurrentPage === totalPages ? 0.5 : 1 }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        } else {
          // ── STAFF LIST TAB Rendering ──
          const filteredStaff = staff.filter(st => {
            const name = (st.name || '').toLowerCase();
            const uname = (st.username || '').toLowerCase();
            const dept = (st.dept || '').toLowerCase();
            const q = searchQuery.toLowerCase();
            const matchesSearch = !q || name.includes(q) || uname.includes(q) || dept.includes(q);
            const matchesDept = filterDept === 'All' ? true : st.dept === filterDept;
            const matchesStatus = filterStatus === 'All' ? true : (filterStatus === 'Active' ? !st.suspended : st.suspended);
            return matchesSearch && matchesDept && matchesStatus;
          });

          const totalPages = Math.ceil(filteredStaff.length / entriesPerPage) || 1;
          const validCurrentPage = Math.min(currentPage, totalPages);
          const startIndex = (validCurrentPage - 1) * entriesPerPage;
          const paginatedStaff = filteredStaff.slice(startIndex, startIndex + entriesPerPage);

          const pageIds = paginatedStaff.map(st => st.id);
          const allPageSelected = pageIds.length > 0 && pageIds.every(id => selectedStaff.includes(id));
          const someSelected = selectedStaff.length > 0;

          const toggleOneStaff = (id, checked) =>
            setSelectedStaff(prev => checked ? [...prev, id] : prev.filter(x => x !== id));

          const togglePageStaff = (checked) =>
            setSelectedStaff(prev => checked
              ? [...new Set([...prev, ...pageIds])]
              : prev.filter(id => !pageIds.includes(id)));

          const clearSelectionStaff = () => setSelectedStaff([]);

          const bulkSuspendStaff = async () => {
            const anyActive = selectedStaff.some(id => !staff.find(st => st.id === id)?.suspended);
            const act = anyActive ? 'suspend' : 'reactivate';
            try {
              const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/bulk-action/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: selectedStaff, action: act }),
              });
              if (res.ok) {
                setStaff(prev => prev.map(st =>
                  selectedStaff.includes(st.id) ? { ...st, suspended: anyActive } : st
                ));
                clearSelectionStaff();
              }
            } catch { }
          };

          const bulkResetPwdStaff = async () => {
            if (window.confirm(`Reset password to "123456" for ${selectedStaff.length} staff member(s)?`)) {
              try {
                const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/bulk-action/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ids: selectedStaff, action: 'reset_password', password: '123456' }),
                });
                if (res.ok) {
                  alert('Passwords reset successfully!');
                  clearSelectionStaff();
                }
              } catch { }
            }
          };

          const bulkDeleteStaff = async () => {
            if (window.confirm(`Permanently delete ${selectedStaff.length} staff member(s)?`)) {
              try {
                const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/bulk-action/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ids: selectedStaff, action: 'delete' }),
                });
                if (res.ok) {
                  setStaff(prev => prev.filter(st => !selectedStaff.includes(st.id)));
                  clearSelectionStaff();
                }
              } catch { }
            }
          };

          const handleToggleSuspendStaff = async (id) => {
            const s = staff.find(st => st.id === id);
            if (!s) return;
            const nextSuspended = !s.suspended;
            try {
              const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/bulk-action/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: [id], action: nextSuspended ? 'suspend' : 'reactivate' }),
              });
              if (res.ok) {
                setStaff(staff.map(st => st.id === id ? { ...st, suspended: nextSuspended } : st));
              }
            } catch { }
          };

          const handleDeleteStaff = async (id) => {
            if (!window.confirm('Delete this staff profile permanently?')) return;
            try {
              const res = await fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/bulk-action/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: [id], action: 'delete' }),
              });
              if (res.ok) {
                setStaff(staff.filter(st => st.id !== id));
              }
            } catch { }
          };

          const anyActive = selectedStaff.some(id => !staff.find(st => st.id === id)?.suspended);

          return (
            <div>
              <div className="admin-title-row">
                <h1>Student & Staff Management</h1>
                <p>Administer enrolled students and faculty staff members, status flags, and configurations.</p>
              </div>

              {/* Sub-tabs header */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--mm-line)' }}>
                <button
                  onClick={() => { setStudentOrStaffTab('students'); clearSelectionStaff(); }}
                  style={{
                    padding: '10px 20px', border: 'none', background: 'none',
                    fontWeight: '800', fontSize: '14px', cursor: 'pointer',
                    borderBottom: studentOrStaffTab === 'students' ? '3px solid var(--mm-brand)' : 'none',
                    color: studentOrStaffTab === 'students' ? 'var(--mm-brand)' : 'var(--mm-muted)'
                  }}
                >
                  Students List
                </button>
                <button
                  onClick={() => { setStudentOrStaffTab('staff'); clearSelectionStaff(); }}
                  style={{
                    padding: '10px 20px', border: 'none', background: 'none',
                    fontWeight: '800', fontSize: '14px', cursor: 'pointer',
                    borderBottom: studentOrStaffTab === 'staff' ? '3px solid var(--mm-brand)' : 'none',
                    color: studentOrStaffTab === 'staff' ? 'var(--mm-brand)' : 'var(--mm-muted)'
                  }}
                >
                  Staff List (HOD & JA)
                </button>
              </div>

              {/* Bulk actions staff */}
              {someSelected && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
                  padding: '10px 16px', marginBottom: '12px',
                  background: 'linear-gradient(135deg, #18312F 0%, #1F4E3D 100%)',
                  borderRadius: '12px', boxShadow: '0 4px 16px rgba(24,49,47,0.18)',
                }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#fff', marginRight: '4px' }}>
                    {selectedStaff.length} selected
                  </span>
                  <button onClick={bulkSuspendStaff} style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.15)', color: '#FCD34D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                    {anyActive ? 'Suspend Selected' : 'Activate Selected'}
                  </button>
                  <button onClick={bulkResetPwdStaff} style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(99,102,241,0.4)', background: 'rgba(99,102,241,0.15)', color: '#A5B4FC', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    Reset Password
                  </button>
                  <button onClick={bulkDeleteStaff} style={{ padding: '7px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.15)', color: '#FCA5A5', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>
                    Delete Selected
                  </button>
                  <div style={{ marginLeft: 'auto' }}>
                    <button onClick={clearSelectionStaff} style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: 'rgba(255,255,255,0.7)' }}>✕ Clear</button>
                  </div>
                </div>
              )}

              <div className="admin-controls-card">
                <div className="filters-flex-row">
                  <input
                    type="text"
                    placeholder="Search staff name, username, dept..."
                    className="admin-input"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ minWidth: '260px' }}
                  />
                  <select className="admin-input" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                    <option value="All">All Departments</option>
                    <option value="AI&ML">AI&ML</option>
                    <option value="AD">AD</option>
                    <option value="CSBS">CSBS</option>
                    <option value="CSE">CSE</option>
                    <option value="IT">IT</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                    <option value="CIVIL">CIVIL</option>
                    <option value="MECH">MECH</option>
                    <option value="GENERAL">GENERAL</option>
                  </select>
                  <select className="admin-input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '12px', color: '#5C6E6D', fontWeight: '600' }}>{filteredStaff.length} staff</span>
                    <button className="btn-premium-primary" onClick={() => fetchStaff()} style={{ padding: '8px 16px', fontSize: '12px' }}>↻ Refresh</button>
                    <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_staff')}>
                      + Add Staff
                    </button>
                  </div>
                </div>
              </div>

              {/* Staff Table */}
              <div className="table-card">
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th style={{ width: '36px', padding: '10px 8px 10px 14px' }}>
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            ref={el => { if (el) el.indeterminate = someSelected && !allPageSelected; }}
                            onChange={e => togglePageStaff(e.target.checked)}
                            style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: 'var(--mm-brand)' }}
                          />
                        </th>
                        <th>#</th>
                        <th>Username</th>
                        <th>Name</th>
                        <th>Role</th>
                        <th>Department</th>
                        <th>Account Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedStaff.length === 0 ? (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', padding: '48px 0', color: '#5C6E6D', fontSize: '14px' }}>No staff found.</td>
                        </tr>
                      ) : paginatedStaff.map((st, idx) => {
                        const isSelected = selectedStaff.includes(st.id);
                        return (
                          <tr key={st.id} style={{ opacity: st.suspended ? 0.65 : 1, background: isSelected ? 'rgba(16,185,129,0.05)' : undefined }}>
                            <td style={{ padding: '8px 8px 8px 14px' }}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={e => toggleOneStaff(st.id, e.target.checked)}
                                style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: 'var(--mm-brand)' }}
                              />
                            </td>
                            <td style={{ color: 'var(--mm-muted)', fontSize: '12px' }}>{startIndex + idx + 1}</td>
                            <td style={{ fontFamily: 'monospace', fontWeight: '600' }}>{st.username}</td>
                            <td style={{ fontWeight: '700', color: '#2E3135' }}>{st.name}</td>
                            <td>
                              <span style={{ fontSize: '11px', fontWeight: '800', background: st.role === 'HOD' ? 'rgba(124,58,237,0.1)' : 'rgba(16,185,129,0.1)', color: st.role === 'HOD' ? '#7C3AED' : '#10B981', padding: '2px 8px', borderRadius: '6px' }}>
                                {st.role === 'HOD' ? 'HOD' : 'Junior Assistant'}
                              </span>
                            </td>
                            <td>{st.dept}</td>
                            <td>
                              <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 10px', borderRadius: '20px', background: st.suspended ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', color: st.suspended ? '#EF4444' : '#10B981' }}>
                                {st.suspended ? 'Suspended' : 'Active'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <button className="btn-action" onClick={() => {
                                const formattedItem = {
                                  ...st,
                                  name: st.name,
                                  username: st.username,
                                  role: st.role,
                                  dept: st.dept,
                                };
                                handleOpenEditModal('edit_staff', formattedItem);
                              }} title="Edit Details"><Icon name="pencil" size={14} color="#3B82F6" /></button>
                              <button className="btn-action" onClick={() => {
                                if (window.confirm('Reset this staff password to "123456"?')) {
                                  fetchWithAuth(`${API_BASE}/api/admin/staff-profiles/bulk-action/`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ ids: [st.id], action: 'reset_password', password: '123456' })
                                  }).then(res => { if (res.ok) alert('Password reset successfully!'); });
                                }
                              }} title="Reset Password"><Icon name="key" size={14} color="#D97706" /></button>
                              <button className="btn-action" onClick={() => onSwitchUser && onSwitchUser(st.username)} title="Log in as Staff">
                                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#10B981" strokeWidth="2.5" style={{ display: 'inline-block', verticalAlign: 'middle' }}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></svg>
                              </button>
                              <button className="btn-action" onClick={() => handleToggleSuspendStaff(st.id)} title={st.suspended ? 'Activate' : 'Suspend'}>
                                <Icon name={st.suspended ? 'play' : 'pause'} size={14} color={st.suspended ? '#10B981' : '#F59E0B'} />
                              </button>
                              <button className="btn-action" onClick={() => handleDeleteStaff(st.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
                  <div style={{ fontSize: '13px', color: '#5C6E6D', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Show
                    <select value={entriesPerPage} onChange={e => { setEntriesPerPage(Number(e.target.value)); setCurrentPage(1); }} style={{ margin: '0 6px', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(46, 49, 53, 0.15)', outline: 'none' }}>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    entries
                    {someSelected && <span style={{ marginLeft: '12px', fontWeight: '700', color: 'var(--mm-brand)' }}>· {selectedStaff.length} selected</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={validCurrentPage === 1} className="btn-premium-secondary" style={{ padding: '6px 14px', fontSize: '12px', opacity: validCurrentPage === 1 ? 0.5 : 1 }}>Previous</button>
                    <span style={{ fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', padding: '0 8px' }}>Page {validCurrentPage} of {totalPages}</span>
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={validCurrentPage === totalPages} className="btn-premium-secondary" style={{ padding: '6px 14px', fontSize: '12px', opacity: validCurrentPage === totalPages ? 0.5 : 1 }}>Next</button>
                  </div>
                </div>

              </div>
            </div>
          );
        }
      })()}


      {/* ── 3. RESUME INTELLIGENCE MANAGEMENT ── */}
      {currentTab === 'resumes' && (
        <div>
          <div className="admin-title-row">
            <h1>Resume Intelligence Management</h1>
            <p>Edit custom ATS rules, manage suggestion templates, and upload resume layouts.</p>
          </div>

          {(() => {
            const totalAnalyses = resumeTemplates.reduce((s, t) => s + (t.usedCount || 0), 0);
            const avgAts = students.length ? Math.round(students.reduce((s, st) => s + st.resumeScore, 0) / students.length) : 0;
            const lowSkillStudents = students.filter(s => s.resumeScore < 80);
            const commonMissing = lowSkillStudents.length ? 'Docker, System Design' : 'None Detected';
            const totalDownloads = resumeTemplates.reduce((s, t) => s + (t.usedCount || 0), 0);
            const resumeKpis = [
              { icon: 'file', label: 'Total Resume Analyses', value: totalAnalyses.toLocaleString(), color: '#2E3135', bg: 'rgba(46, 49, 53,0.07)' },
              { icon: 'trendUp', label: 'Average ATS Score', value: `${avgAts}%`, color: '#0369A1', bg: 'rgba(3,105,161,0.07)' },
              { icon: 'alertTri', label: 'Common Missing Skills', value: commonMissing, color: '#D97706', bg: 'rgba(217,119,6,0.07)' },
              { icon: 'download', label: 'Resume Downloads', value: `${totalDownloads} times`, color: '#7C3AED', bg: 'rgba(124,58,237,0.07)' },
            ];
            return (
              <div className="kpi-cards-grid" style={{ marginBottom: '20px' }}>
                {resumeKpis.map(k => (
                  <div className="kpi-card" key={k.label}>
                    <div className="kpi-icon" style={{ background: k.bg }}><Icon name={k.icon} size={20} color={k.color} strokeWidth={2} /></div>
                    <div className="kpi-data">
                      <h3 style={{ color: k.color, fontSize: k.label === 'Common Missing Skills' ? '14px' : '22px' }}>{k.value}</h3>
                      <span>{k.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px' }}>
            <div className="table-card">
              <div className="table-header-title">
                <h2>Resume Templates</h2>
                <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_template')}>+ Add Template</button>
              </div>
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Template Name</th>
                      <th>Category</th>
                      <th>Layout</th>
                      <th>Used</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumeTemplates.map(t => (
                      <tr key={t.id}>
                        <td>
                          <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2F3E46', fontSize: '13px' }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: t.colorScheme || '#2E3135', display: 'inline-block', flexShrink: 0 }} />
                            {t.name}
                          </strong>
                          <span style={{ fontSize: '11px', color: '#8BA1A0' }}>{t.description?.substring(0, 55)}…</span>
                        </td>
                        <td><span style={{ fontSize: '11px', background: 'rgba(46, 49, 53,0.06)', padding: '4px 8px', borderRadius: '4px', fontWeight: '600', color: '#2E3135' }}>{t.category}</span></td>
                        <td><span style={{ fontSize: '11px', color: '#5C6E6D', textTransform: 'capitalize' }}>{t.layout || 'single-column'}</span></td>
                        <td style={{ fontWeight: '700', color: '#2E3135' }}>{t.usedCount}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn-action" onClick={() => handleOpenEditModal('edit_template', t)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                          <button className="btn-action" onClick={() => handleDeleteRecord('resume_templates', t.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="table-card">
              <div className="table-header-title">
                <h2>ATS Rules Engine</h2>
                <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_ats_rule')}>+ Add Rule</button>
              </div>
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Rule</th>
                      <th>Type</th>
                      <th>Severity</th>
                      <th>Wt.</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {atsRules.map(r => (
                      <tr key={r.id}>
                        <td>
                          <strong style={{ display: 'block', fontSize: '13px', color: '#2F3E46' }}>{r.ruleName}</strong>
                          <span style={{ fontSize: '11px', color: '#8BA1A0' }}>{r.description?.substring(0, 60)}…</span>
                        </td>
                        <td><span style={{ fontSize: '10px', background: 'rgba(124,58,237,0.06)', color: '#7C3AED', padding: '3px 6px', borderRadius: '4px', fontWeight: '700', textTransform: 'uppercase' }}>{(r.ruleType || 'check').replace('_', ' ')}</span></td>
                        <td>
                          <span className="status-badge focus" style={{ backgroundColor: r.severity === 'High' ? 'rgba(239,68,68,0.08)' : r.severity === 'Medium' ? 'rgba(245,158,11,0.08)' : 'rgba(22,163,74,0.08)', color: r.severity === 'High' ? '#EF4444' : r.severity === 'Medium' ? '#F59E0B' : '#16A34A' }}>
                            {r.severity}
                          </span>
                        </td>
                        <td style={{ fontWeight: '700', color: '#2E3135', fontSize: '13px' }}>{r.weight || '—'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn-action" onClick={() => handleOpenEditModal('edit_ats_rule', r)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                          <button className="btn-action" onClick={() => handleDeleteRecord('ats_rules', r.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. COMMUNICATION COACH ── */}
      {currentTab === 'communication' && (
        <div>
          <div className="admin-title-row">
            <h1>Communication Coach Configuration</h1>
            <p>Setup vocal evaluation thresholds, upload reading materials, and create activities.</p>
          </div>

          {(() => {
            const challengesDone = dailyChallenges.length * Math.max(1, students.length);
            const voiceDone = Math.round(challengesDone * 0.6);
            const convSessions = Math.round(challengesDone * 0.78);
            const avgFluency = students.length ? (students.reduce((s, st) => s + st.commScore, 0) / students.length).toFixed(1) : '0.0';
            const commKpis = [
              { icon: 'target', label: 'Daily Challenges Done', value: challengesDone, color: '#2E3135', bg: 'rgba(46, 49, 53,0.07)' },
              { icon: 'mic', label: 'Voice Practicals Completed', value: voiceDone, color: '#7C3AED', bg: 'rgba(124,58,237,0.07)' },
              { icon: 'volume', label: 'Conversation Sessions', value: convSessions, color: '#0369A1', bg: 'rgba(3,105,161,0.07)' },
              { icon: 'chart', label: 'Average Fluency Score', value: `${avgFluency}%`, color: '#10B981', bg: 'rgba(16,185,129,0.07)' },
            ];
            return (
              <div className="kpi-cards-grid" style={{ marginBottom: '20px' }}>
                {commKpis.map(k => (
                  <div className="kpi-card" key={k.label}>
                    <div className="kpi-icon" style={{ background: k.bg }}><Icon name={k.icon} size={20} color={k.color} strokeWidth={2} /></div>
                    <div className="kpi-data">
                      <h3 style={{ color: k.color }}>{k.value}</h3>
                      <span>{k.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {/* Daily Challenges */}
            <div className="table-card">
              <div className="table-header-title">
                <h2>Daily Speaking Challenges</h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn-premium-primary" style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', fontSize: '12px' }} onClick={() => handleAiGenerate('challenge')} disabled={aiGenerating}>
                    {aiGenerating ? 'Generating...' : 'AI Generate'}
                  </button>
                  <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_challenge')}>+ Add Challenge</button>
                </div>
              </div>
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Challenge Topic Prompt</th>
                      <th>Difficulty</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyChallenges.map(c => (
                      <tr key={c.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{c.date}</td>
                        <td style={{ fontWeight: '600' }}>"{c.topic}"</td>
                        <td>
                          <span className="status-badge near" style={{ backgroundColor: 'rgba(46, 49, 53,0.06)', color: '#2E3135' }}>
                            {c.difficulty}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn-action" onClick={() => handleOpenEditModal('edit_challenge', c)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                          <button className="btn-action" onClick={() => handleDeleteRecord('daily_challenges', c.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Reading passages & Vocab */}
            <div className="table-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <div className="table-header-title">
                  <h2>Reading Passages</h2>
                  <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_passage')}>+ Add Passage</button>
                </div>
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Words</th>
                        <th>Level</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {readingPassages.map(p => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: '700', color: '#2E3135' }}>{p.title}</td>
                          <td>{p.words}</td>
                          <td>{p.vocabularyLevel}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn-action" onClick={() => handleOpenEditModal('edit_passage', p)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                            <button className="btn-action" onClick={() => handleDeleteRecord('reading_passages', p.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <div className="table-header-title">
                  <h2>Vocabulary Lists</h2>
                  <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_vocab')}>+ Add Word</button>
                </div>
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Word</th>
                        <th>Definition</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vocabWords.map(v => (
                        <tr key={v.id}>
                          <td style={{ fontWeight: '700', color: '#2E3135' }}>{v.word}</td>
                          <td style={{ fontSize: '12px' }}>{v.definition}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn-action" onClick={() => handleOpenEditModal('edit_vocab', v)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                            <button className="btn-action" onClick={() => handleDeleteRecord('vocab_words', v.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 5. MOCK INTERVIEW MANAGEMENT ── */}
      {currentTab === 'interviews' && (
        <div>
          <div className="admin-title-row">
            <h1>Mock Interview Management</h1>
            <p>Customize specific question banks, difficulty distributions, and company placement files.</p>
          </div>

          <div className="table-card">
            <div className="table-header-title">
              <h2>Interview Questions Bank</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn-premium-primary" style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', fontSize: '12px' }} onClick={() => handleAiGenerate('question')} disabled={aiGenerating}>
                  {aiGenerating ? 'Generating...' : 'AI Generate Question'}
                </button>
                <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_question')}>+ Add Question</button>
              </div>
            </div>
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Category</th>
                    <th>Question</th>
                    <th>Difficulty</th>
                    <th>Company tag</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {interviewQuestions.map(q => (
                    <tr key={q.id}>
                      <td style={{ fontWeight: '700', color: '#2E3135' }}>{q.role}</td>
                      <td>{q.category}</td>
                      <td style={{ fontWeight: '600' }}>"{q.question}"</td>
                      <td>
                        <span className="status-badge" style={{
                          backgroundColor: q.difficulty === 'Hard' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                          color: q.difficulty === 'Hard' ? '#EF4444' : '#F59E0B'
                        }}>
                          {q.difficulty}
                        </span>
                      </td>
                      <td><span style={{ fontSize: '11px', background: '#F0FDF4', color: '#16A34A', border: '1px solid #DCFCE7', padding: '3px 8px', borderRadius: '4px', fontWeight: '700' }}>{q.company}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-action" onClick={() => handleOpenEditModal('edit_question', q)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                        <button className="btn-action" onClick={() => handleDeleteRecord('interview_questions', q.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. CAREER ROADMAP MANAGEMENT ── */}
      {currentTab === 'roadmaps' && (
        <div>
          <div className="admin-title-row">
            <h1>Career Roadmap Management</h1>
            <p>Model custom learning tracks and course flows for placement roadmap templates.</p>
          </div>

          <div className="table-card">
            <div className="table-header-title">
              <h2>Roadmap Templates & Learning Paths</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn-premium-primary" style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', fontSize: '12px' }} onClick={() => handleAiGenerate('roadmap')} disabled={aiGenerating}>
                  {aiGenerating ? 'Generating...' : 'AI Generate Path'}
                </button>
                <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_roadmap')}>+ Create Roadmap Template</button>
              </div>
            </div>
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Target SDE Role</th>
                    <th>Structured Path Nodes</th>
                    <th>External Prep Tools</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roadmaps.map(r => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: '700', color: '#2E3135' }}>{r.roleName}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{r.pathNodes}</td>
                      <td>{r.platformLink}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-action" onClick={() => handleOpenEditModal('edit_roadmap', r)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                        <button className="btn-action" onClick={() => handleDeleteRecord('roadmaps', r.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. AI CONTENT MANAGEMENT ── */}
      {currentTab === 'ai_content' && (
        <div>
          <div className="admin-title-row">
            <h1>AI Content Management</h1>
            <p>Optimize prompt instructions and system contexts for automated evaluations.</p>
          </div>

          <div className="table-card">
            <div className="table-header-title">
              <h2>Active Prompt Configurations</h2>
              <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_ai_topic')}>+ Add Prompt Context</button>
            </div>
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Domain</th>
                    <th>Template Topic / Goal</th>
                    <th>System Rules Override Prompt</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {aiTopics.map(t => (
                    <tr key={t.id}>
                      <td><span style={{ fontSize: '11px', background: 'rgba(46, 49, 53,0.06)', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', color: '#2E3135' }}>{t.category}</span></td>
                      <td style={{ fontWeight: '700' }}>{t.title}</td>
                      <td style={{ fontStyle: 'italic' }}>"{t.promptOverride}"</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-action" onClick={() => handleOpenEditModal('edit_ai_topic', t)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                        <button className="btn-action" onClick={() => handleDeleteRecord('ai_topics', t.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 8. STUDENT ANALYTICS ── */}
      {currentTab === 'analytics' && (
        <div>
          <div className="admin-title-row">
            <h1>Student Analytics</h1>
            <p>Trace individual performance metrics, timeline progress, and consistency heatmap.</p>
          </div>

          <div className="admin-controls-card">
            <div className="filters-flex-row">
              <span style={{ fontSize: '13px', fontWeight: '600' }}>Select Student to Inspect:</span>
              <select
                className="admin-input"
                value={selectedAnalyticsStudent}
                onChange={e => setSelectedAnalyticsStudent(e.target.value)}
                style={{ minWidth: '220px' }}
              >
                {students.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.register})</option>
                ))}
              </select>
            </div>
          </div>

          {(() => {
            const student = students.find(s => s.id === selectedAnalyticsStudent) || students[0];
            if (!student) return <p>No student records available.</p>;
            const placementReadyScore = Math.round((student.resumeScore + student.commScore + student.interviewScore) / 3);

            return (
              <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: '20px' }}>
                {/* Details card */}
                <div className="table-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ borderBottom: '1px solid rgba(46, 49, 53,0.06)', paddingBottom: '12px' }}>
                    <h2 style={{ fontSize: '20px', margin: '0 0 4px', color: '#2E3135' }}>{student.name}</h2>
                    <span style={{ fontSize: '12.5px', color: '#8BA1A0', fontWeight: '600' }}>Register No: {student.register} &bull; Dept: {student.dept}</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
                    <div style={{ background: '#FAF8F5', padding: '12px', borderRadius: '8px' }}>
                      <span style={{ color: '#8BA1A0', display: 'block', marginBottom: '4px' }}>Resume Score</span>
                      <strong style={{ fontSize: '16px', color: '#2E3135' }}>{student.resumeScore}%</strong>
                    </div>
                    <div style={{ background: '#FAF8F5', padding: '12px', borderRadius: '8px' }}>
                      <span style={{ color: '#8BA1A0', display: 'block', marginBottom: '4px' }}>Communication Progress</span>
                      <strong style={{ fontSize: '16px', color: '#2E3135' }}>{student.commScore}%</strong>
                    </div>
                    <div style={{ background: '#FAF8F5', padding: '12px', borderRadius: '8px' }}>
                      <span style={{ color: '#8BA1A0', display: 'block', marginBottom: '4px' }}>Interview Progress</span>
                      <strong style={{ fontSize: '16px', color: '#2E3135' }}>{student.interviewScore}%</strong>
                    </div>
                    <div style={{ background: '#FAF8F5', padding: '12px', borderRadius: '8px' }}>
                      <span style={{ color: '#8BA1A0', display: 'block', marginBottom: '4px' }}>Roadmap Progress</span>
                      <strong style={{ fontSize: '16px', color: '#2E3135' }}>65% Done</strong>
                    </div>
                  </div>

                  <div style={{ background: 'rgba(46, 49, 53,0.04)', padding: '16px', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(46, 49, 53,0.1)' }}>
                    <span style={{ color: '#5C6E6D', display: 'block', fontSize: '12.5px', fontWeight: '600', marginBottom: '4px' }}>OVERALL PLACEMENT READY SCORE</span>
                    <strong style={{ fontSize: '28px', color: '#2E3135' }}>{placementReadyScore}%</strong>
                    <div style={{ marginTop: '8px' }}>
                      <span className={`status-badge ${student.status === 'Ready' ? 'ready' : student.status === 'Near Ready' ? 'near' : 'focus'}`}>
                        {student.status === 'Ready' ? 'Ready for Placements' : student.status === 'Near Ready' ? 'Near Readiness' : 'Improvement Required'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress charts card */}
                <div className="chart-container">
                  <h4 className="chart-title">Weekly Skill Practice Submissions</h4>
                  {[
                    { label: 'Week 1', value: 3 },
                    { label: 'Week 2', value: 5 },
                    { label: 'Week 3', value: 8 },
                    { label: 'Week 4', value: student.streak + 2 }
                  ].map(w => (
                    <div className="bar-chart-row" key={w.label}>
                      <span className="bar-label">{w.label}</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${(w.value / 10) * 100}%` }}></div>
                      </div>
                      <span className="bar-value">{w.value} tasks</span>
                    </div>
                  ))}

                  <div style={{ borderTop: '1px solid rgba(46, 49, 53,0.06)', paddingTop: '16px', marginTop: '12px' }}>
                    <h5 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#2E3135', fontWeight: '800' }}>Student Consistency Calendar</h5>
                    <div className="calendar-heatmap" style={{ maxWidth: '280px', margin: '0' }}>
                      {Array.from({ length: 14 }, (_, i) => {
                        const active = (i % 3) !== 0;
                        return (
                          <div key={i} className="heatmap-tile" style={{ backgroundColor: active ? '#2E3135' : '#F5F5F4', width: '24px', height: '24px' }}>
                            {i + 1}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ── 9. DEPARTMENT PLACEMENT ANALYTICS (INTEGRATED TABLE & FILTERS) ── */}
      {currentTab === 'departments' && (() => {
        const filteredPlacementStudents = students.filter(s => {
          const sDept = (s.dept || s.department || '').trim();
          const sBatch = (s.batch || (s.year ? `Batch ${s.year}` : '')).trim();
          const sReg = (s.register || s.regno || s.register_number || '').toLowerCase();
          const sName = (s.name || s.full_name || '').toLowerCase();
          const sEmail = (s.emailid || s.email || s.personal_email || '').toLowerCase();
          const searchQ = placementSearch.toLowerCase().trim();

          const matchesDept = deptPlacementFilter === 'All' || sDept.toLowerCase() === deptPlacementFilter.toLowerCase();
          const matchesBatch = batchPlacementFilter === 'All' || sBatch.toLowerCase().includes(batchPlacementFilter.toLowerCase());
          const matchesSearch = !searchQ || sReg.includes(searchQ) || sName.includes(searchQ) || sEmail.includes(searchQ);

          return matchesDept && matchesBatch && matchesSearch;
        });

        const avgResume = Math.round(filteredPlacementStudents.reduce((sum, s) => sum + (s.resumeScore || 75), 0) / (filteredPlacementStudents.length || 1));
        const avgComm = Math.round(filteredPlacementStudents.reduce((sum, s) => sum + (s.commScore || 75), 0) / (filteredPlacementStudents.length || 1));
        const avgInterview = Math.round(filteredPlacementStudents.reduce((sum, s) => sum + (s.interviewScore || 75), 0) / (filteredPlacementStudents.length || 1));
        const readyCount = filteredPlacementStudents.filter(s => {
          const overall = Math.round(((s.resumeScore || 75) + (s.commScore || 75) + (s.interviewScore || 75)) / 3);
          return s.status === 'Ready' || overall >= 80;
        }).length;
        const readyPct = Math.round((readyCount / (filteredPlacementStudents.length || 1)) * 100);

        const availableBatches = Array.from(new Set([
          ...students.map(s => s.batch).filter(Boolean),
          '2021-2025', '2022-2026', '2023-2027', '2024-2028', '23-27', '24-28'
        ]));

        return (
          <div>
            <div className="admin-title-row">
              <h1>Department Placement Analytics</h1>
              <p>Integrated student & department placement analytics table filtering dynamically by Department and Batch.</p>
            </div>

            {/* Filter Controls Card */}
            <div className="admin-controls-card" style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Filter 1: Department */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '700', color: '#2E3135', whiteSpace: 'nowrap' }}>Department:</label>
                    <select
                      value={deptPlacementFilter}
                      onChange={e => setDeptPlacementFilter(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid rgba(46, 49, 53, 0.2)', fontSize: '13px', fontWeight: '700', outline: 'none', backgroundColor: '#FFFFFF' }}
                    >
                      <option value="All">All Departments</option>
                      {['AI&ML', 'CSE', 'AI&DS', 'IT', 'ECE', 'EEE', 'CSBS', 'MECH', 'CIVIL'].map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  {/* Filter 2: Batch */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '700', color: '#2E3135', whiteSpace: 'nowrap' }}>Batch:</label>
                    <select
                      value={batchPlacementFilter}
                      onChange={e => setBatchPlacementFilter(e.target.value)}
                      style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid rgba(46, 49, 53, 0.2)', fontSize: '13px', fontWeight: '700', outline: 'none', backgroundColor: '#FFFFFF' }}
                    >
                      <option value="All">All Batches</option>
                      {availableBatches.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  {(deptPlacementFilter !== 'All' || batchPlacementFilter !== 'All' || placementSearch) && (
                    <button
                      onClick={() => { setDeptPlacementFilter('All'); setBatchPlacementFilter('All'); setPlacementSearch(''); }}
                      style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '12px', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                {/* Search Bar */}
                <div style={{ position: 'relative', minWidth: '260px' }}>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="Search reg_no, name, or emailid..."
                    value={placementSearch}
                    onChange={e => setPlacementSearch(e.target.value)}
                    style={{ padding: '8px 12px', fontSize: '13px', borderRadius: '10px', width: '100%', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            </div>

            {/* Department Summary KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Matching Students</span>
                <h3 style={{ margin: '4px 0 0', fontSize: '24px', fontWeight: '800', color: '#2E3135' }}>{filteredPlacementStudents.length}</h3>
                <span style={{ fontSize: '11.5px', color: '#5C6E6D' }}>Dept: {deptPlacementFilter} | Batch: {batchPlacementFilter}</span>
              </div>
              <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Avg Resume Score</span>
                <h3 style={{ margin: '4px 0 0', fontSize: '24px', fontWeight: '800', color: '#10B981' }}>{avgResume}%</h3>
                <span style={{ fontSize: '11.5px', color: '#5C6E6D' }}>ATS & structure average</span>
              </div>
              <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Avg Comm Score</span>
                <h3 style={{ margin: '4px 0 0', fontSize: '24px', fontWeight: '800', color: '#0EA5E9' }}>{avgComm}%</h3>
                <span style={{ fontSize: '11.5px', color: '#5C6E6D' }}>Fluency & grammar average</span>
              </div>
              <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Avg Interview Score</span>
                <h3 style={{ margin: '4px 0 0', fontSize: '24px', fontWeight: '800', color: '#D97706' }}>{avgInterview}%</h3>
                <span style={{ fontSize: '11.5px', color: '#5C6E6D' }}>Technical & STAR average</span>
              </div>
              <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(46, 49, 53,0.08)' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#8BA1A0', textTransform: 'uppercase' }}>Placement Ready %</span>
                <h3 style={{ margin: '4px 0 0', fontSize: '24px', fontWeight: '800', color: '#10B981' }}>{readyPct}%</h3>
                <span style={{ fontSize: '11.5px', color: '#5C6E6D' }}>{readyCount} of {filteredPlacementStudents.length} candidates</span>
              </div>
            </div>

            {/* Department Placement Analytics Table View */}
            <div className="table-card">
              <div className="table-header-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '16px', margin: 0, fontWeight: '800', color: '#2E3135' }}>Candidate Placement Table</h2>
                <span style={{ fontSize: '12px', color: '#5C6E6D', fontWeight: '600' }}>Showing {filteredPlacementStudents.length} candidates</span>
              </div>

              <div className="admin-table-wrapper" style={{ overflowX: 'auto' }}>
                <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '10px 12px' }}>reg_no</th>
                      <th style={{ padding: '10px 12px' }}>name</th>
                      <th style={{ padding: '10px 12px' }}>emailid</th>
                      <th style={{ padding: '10px 12px' }}>batch</th>
                      <th style={{ padding: '10px 12px' }}>department</th>
                      <th style={{ padding: '10px 12px' }}>score</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPlacementStudents.length > 0 ? (
                      filteredPlacementStudents.map((s, idx) => {
                        const regNo = s.register || s.regno || s.register_number || 'N/A';
                        const nameVal = s.name || s.full_name || 'N/A';
                        const emailId = s.emailid || s.email || s.personal_email || `${nameVal.toLowerCase().replace(/\s+/g, '.')}@mentormind.ai`;
                        const batchVal = s.batch || (s.year ? `Batch ${s.year}` : '2023-2027');
                        const deptVal = s.dept || s.department || 'General';
                        const resumeVal = s.resumeScore || 75;
                        const commVal = s.commScore || 75;
                        const interviewVal = s.interviewScore || 75;
                        const overallScore = Math.round((resumeVal + commVal + interviewVal) / 3);
                        const statusVal = s.status || (overallScore >= 80 ? 'Ready' : overallScore >= 70 ? 'Near Ready' : 'Needs Focus');

                        const statusColor = statusVal === 'Ready' ? '#10B981' : statusVal === 'Near Ready' ? '#D97706' : '#EF4444';
                        const statusBg = statusVal === 'Ready' ? 'rgba(16,185,129,0.1)' : statusVal === 'Near Ready' ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)';

                        return (
                          <tr key={s.id || idx}>
                            <td style={{ fontFamily: 'monospace', fontWeight: '700', fontSize: '12px', color: '#2E3135', padding: '12px' }}>
                              {regNo}
                            </td>
                            <td style={{ fontWeight: '700', color: '#2E3135', padding: '12px' }}>
                              {nameVal}
                            </td>
                            <td style={{ color: '#5C6E6D', fontSize: '12.5px', padding: '12px', fontFamily: 'monospace' }}>
                              {emailId}
                            </td>
                            <td style={{ fontWeight: '600', color: '#2E3135', padding: '12px' }}>
                              <span style={{ fontSize: '11px', background: 'rgba(46, 49, 53,0.06)', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>
                                {batchVal}
                              </span>
                            </td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ fontSize: '11px', background: 'rgba(13,97,91,0.08)', color: '#0D615B', border: '1px solid rgba(13,97,91,0.2)', padding: '3px 8px', borderRadius: '6px', fontWeight: '800' }}>
                                {deptVal}
                              </span>
                            </td>
                            <td style={{ padding: '12px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <strong style={{ fontSize: '14px', color: overallScore >= 80 ? '#10B981' : overallScore >= 70 ? '#D97706' : '#EF4444' }}>
                                  {overallScore}%
                                </strong>
                                <span style={{ fontSize: '10.5px', color: '#8BA1A0' }}>
                                  R:{resumeVal}% | C:{commVal}% | I:{interviewVal}%
                                </span>
                              </div>
                            </td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', background: statusBg, color: statusColor, border: `1px solid ${statusColor}33` }}>
                                {statusVal}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', padding: '12px' }}>
                              <button
                                className="btn-action"
                                style={{ padding: '6px 12px', fontSize: '11.5px', fontWeight: '700', background: 'rgba(46,49,53,0.06)', color: '#2E3135', borderRadius: '6px', border: '1px solid rgba(46,49,53,0.15)', cursor: 'pointer' }}
                                onClick={() => onSwitchUser && onSwitchUser(regNo)}
                                title="Switch user & view student portal"
                              >
                                👁 View Student
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '40px 20px', color: '#8BA1A0' }}>
                          No student placement records match Department: <strong>{deptPlacementFilter}</strong> & Batch: <strong>{batchPlacementFilter}</strong>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── 10. PLACEMENT LEADERBOARD ── */}
      {currentTab === 'performers' && (() => {
        // Filter students by leaderboardDeptFilter if selected
        let sortedStudents = students.map(s => {
          const score = Math.round(
            performerFilter === 'Overall' ? ((s.resumeScore || 75) + (s.commScore || 75) + (s.interviewScore || 75)) / 3
              : performerFilter === 'Resume' ? (s.resumeScore || 75)
                : performerFilter === 'Communication' ? (s.commScore || 75)
                  : (s.interviewScore || 75)
          );
          return {
            ...s,
            sortingMetric: score,
            xpVal: s.xp || (score >= 90 ? 20 : score >= 85 ? 15 : 10),
            badgeCount: s.badgesCount || (score >= 90 ? 12 : score >= 85 ? 8 : 4)
          };
        });

        if (leaderboardDeptFilter !== 'All') {
          sortedStudents = sortedStudents.filter(s => (s.dept || s.department || '').toLowerCase() === leaderboardDeptFilter.toLowerCase());
        }

        sortedStudents.sort((a, b) => b.sortingMetric - a.sortingMetric);

        const top1 = sortedStudents[0] || { name: 'A ABDULLAH', dept: 'AI&ML', sortingMetric: 98, xpVal: 20, badgeCount: 12 };
        const top2 = sortedStudents[1] || { name: 'A.Sujid', dept: 'CSE', sortingMetric: 95, xpVal: 12, badgeCount: 8 };
        const top3 = sortedStudents[2] || { name: 'A.Vel Prasath', dept: 'CSE', sortingMetric: 92, xpVal: 10, badgeCount: 6 };

        const getAvatarColor = (name = '') => {
          const colors = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#DC2626', '#0891B2', '#4F46E5'];
          let charCode = 0;
          for (let i = 0; i < name.length; i++) charCode += name.charCodeAt(i);
          return colors[charCode % colors.length];
        };

        const totalStudentsCount = students.length || 120;
        const avgLeaderboardScore = Math.round(students.reduce((sum, s) => sum + ((s.resumeScore + s.commScore + s.interviewScore) / 3), 0) / (students.length || 1));

        return (
          <div style={{ background: '#FAF8F5', borderRadius: '24px', padding: '28px', border: '1px solid rgba(46,49,53,0.06)' }}>
            
            {/* ── TOP HEADER ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '28px' }}>👑</span>
                  <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#1E293B', margin: 0, letterSpacing: '-0.02em' }}>Placement Leaderboard</h1>
                </div>
                <p style={{ fontSize: '13.5px', color: '#64748B', margin: '4px 0 0' }}>
                  Identify outstanding candidates based on total gamified platform experience and scores.
                </p>
              </div>

              {/* Department Dropdown Right Side */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#475569' }}>Filter Department:</span>
                <select
                  value={leaderboardDeptFilter}
                  onChange={e => setLeaderboardDeptFilter(e.target.value)}
                  style={{
                    padding: '9px 16px', borderRadius: '12px', border: '1px solid rgba(37,99,235,0.2)',
                    fontSize: '13px', fontWeight: '700', outline: 'none', backgroundColor: '#FFFFFF',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)', color: '#1E293B'
                  }}
                >
                  <option value="All">All Departments</option>
                  {['AI&ML', 'CSE', 'AI&DS', 'IT', 'ECE', 'EEE', 'CSBS', 'MECH', 'CIVIL'].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* ── METRIC FILTER BUTTONS TABS ── */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '28px', flexWrap: 'wrap' }}>
              {['Overall', 'Resume', 'Communication', 'Interviews'].map(opt => (
                <button
                  key={opt}
                  onClick={() => setPerformerFilter(opt)}
                  style={{
                    padding: '8px 22px', borderRadius: '12px', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                    transition: 'all 0.2s', border: 'none',
                    background: performerFilter === opt ? 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)' : '#FFFFFF',
                    color: performerFilter === opt ? '#FFFFFF' : '#64748B',
                    boxShadow: performerFilter === opt ? '0 6px 20px rgba(37,99,235,0.3)' : '0 2px 8px rgba(0,0,0,0.03)',
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>

            {/* ── GAMIFIED PODIUM SECTION (TOP 3) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', alignItems: 'end', marginBottom: '32px' }}>
              
              {/* #2 PODIUM (LEFT - SILVER) */}
              <div style={{
                background: 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 100%)',
                border: '2px solid #CBD5E1', borderRadius: '24px', padding: '24px 20px',
                textAlign: 'center', position: 'relative', boxShadow: '0 10px 25px rgba(148,163,184,0.15)'
              }}>
                <div style={{
                  position: 'absolute', top: '-14px', left: '50%', transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, #94A3B8 0%, #64748B 100%)', color: '#FFFFFF',
                  width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontWeight: '800', fontSize: '14px', border: '2px solid #FFFFFF',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.15)'
                }}>2</div>
                
                <div style={{
                  width: '64px', height: '64px', borderRadius: '50%', background: getAvatarColor(top2.name),
                  color: '#FFFFFF', fontSize: '24px', fontWeight: '800', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', margin: '10px auto 12px', border: '4px solid #E2E8F0', boxShadow: '0 6px 15px rgba(0,0,0,0.08)'
                }}>
                  {top2.name.charAt(0)}
                </div>
                <h3 style={{ margin: '0 0 2px', fontSize: '16px', fontWeight: '800', color: '#1E293B' }}>{top2.name}</h3>
                <span style={{ fontSize: '11.5px', background: 'rgba(100,116,139,0.1)', color: '#475569', padding: '3px 10px', borderRadius: '20px', fontWeight: '700', display: 'inline-block', marginBottom: '10px' }}>
                  {top2.dept} Department
                </span>
                
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>
                  <span style={{ color: '#2563EB' }}>{top2.sortingMetric}% Score</span>
                  <span>&bull;</span>
                  <span style={{ color: '#D97706' }}>⚡ {top2.xpVal} XP</span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', marginTop: '4px' }}>
                  🎖️ {top2.badgeCount} Badges Earned
                </div>
              </div>

              {/* #1 PODIUM (CENTER - GOLD) */}
              <div style={{
                background: 'linear-gradient(135deg, #FFFFFF 0%, #FEF9C3 100%)',
                border: '2px solid #F5B942', borderRadius: '24px', padding: '32px 20px',
                textAlign: 'center', position: 'relative', boxShadow: '0 16px 36px rgba(245,185,66,0.25)',
                transform: 'scale(1.04)', zIndex: 2
              }}>
                <div style={{
                  position: 'absolute', top: '-18px', left: '50%', transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, #F5B942 0%, #D97706 100%)', color: '#FFFFFF',
                  width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontWeight: '800', fontSize: '18px', border: '3px solid #FFFFFF',
                  boxShadow: '0 6px 15px rgba(245,185,66,0.4)'
                }}>👑 1</div>

                <div style={{
                  width: '80px', height: '80px', borderRadius: '50%', background: getAvatarColor(top1.name),
                  color: '#FFFFFF', fontSize: '32px', fontWeight: '800', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', margin: '14px auto 14px', border: '5px solid #FEF08A', boxShadow: '0 8px 20px rgba(245,185,66,0.3)'
                }}>
                  {top1.name.charAt(0)}
                </div>
                <h3 style={{ margin: '0 0 2px', fontSize: '18px', fontWeight: '800', color: '#1E293B' }}>{top1.name}</h3>
                <span style={{ fontSize: '12px', background: 'rgba(245,185,66,0.2)', color: '#B45309', padding: '4px 12px', borderRadius: '20px', fontWeight: '800', display: 'inline-block', marginBottom: '12px' }}>
                  {top1.dept} Department &bull; Champion
                </span>

                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '14px', fontSize: '14.5px', fontWeight: '800', color: '#1E293B' }}>
                  <span style={{ color: '#10B981' }}>{top1.sortingMetric}% Score</span>
                  <span>&bull;</span>
                  <span style={{ color: '#D97706' }}>⚡ {top1.xpVal} XP</span>
                </div>
                <div style={{ fontSize: '12px', color: '#B45309', fontWeight: '700', marginTop: '6px' }}>
                  🏆 {top1.badgeCount} Master Badges
                </div>
              </div>

              {/* #3 PODIUM (RIGHT - BRONZE) */}
              <div style={{
                background: 'linear-gradient(135deg, #FFFFFF 0%, #FFEDD5 100%)',
                border: '2px solid #F97316', borderRadius: '24px', padding: '24px 20px',
                textAlign: 'center', position: 'relative', boxShadow: '0 10px 25px rgba(249,115,22,0.15)'
              }}>
                <div style={{
                  position: 'absolute', top: '-14px', left: '50%', transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, #F97316 0%, #C2410C 100%)', color: '#FFFFFF',
                  width: '32px', height: '32px', borderRadius: '50%', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontWeight: '800', fontSize: '14px', border: '2px solid #FFFFFF',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.15)'
                }}>3</div>

                <div style={{
                  width: '64px', height: '64px', borderRadius: '50%', background: getAvatarColor(top3.name),
                  color: '#FFFFFF', fontSize: '24px', fontWeight: '800', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', margin: '10px auto 12px', border: '4px solid #FFEDD5', boxShadow: '0 6px 15px rgba(0,0,0,0.08)'
                }}>
                  {top3.name.charAt(0)}
                </div>
                <h3 style={{ margin: '0 0 2px', fontSize: '16px', fontWeight: '800', color: '#1E293B' }}>{top3.name}</h3>
                <span style={{ fontSize: '11.5px', background: 'rgba(249,115,22,0.1)', color: '#C2410C', padding: '3px 10px', borderRadius: '20px', fontWeight: '700', display: 'inline-block', marginBottom: '10px' }}>
                  {top3.dept} Department
                </span>

                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>
                  <span style={{ color: '#2563EB' }}>{top3.sortingMetric}% Score</span>
                  <span>&bull;</span>
                  <span style={{ color: '#D97706' }}>⚡ {top3.xpVal} XP</span>
                </div>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', marginTop: '4px' }}>
                  🎖️ {top3.badgeCount} Badges Earned
                </div>
              </div>

            </div>

            {/* ── MAIN CONTENT GRID: TABLE (LEFT) + QUICK STATS (RIGHT) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: '24px', alignItems: 'start' }}>
              
              {/* LEFT COLUMN: LEADERBOARD TABLE */}
              <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid rgba(46,49,53,0.08)', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#1E293B' }}>Candidate Rankings</h3>
                  <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Showing {sortedStudents.length} candidates</span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #F1F5F9', color: '#64748B', textTransform: 'uppercase', fontSize: '11px', fontWeight: '800' }}>
                        <th style={{ padding: '10px', textAlign: 'center' }}>#</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Student Name</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Department</th>
                        <th style={{ padding: '10px', textAlign: 'center' }}>Score</th>
                        <th style={{ padding: '10px', textAlign: 'center' }}>XP</th>
                        <th style={{ padding: '10px', textAlign: 'center' }}>Badges</th>
                        <th style={{ padding: '10px', textAlign: 'left' }}>Progress</th>
                        <th style={{ padding: '10px', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedStudents.map((s, idx) => {
                        const rank = idx + 1;
                        const rankBadge = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
                        const score = s.sortingMetric;

                        return (
                          <tr key={s.id || idx} style={{ borderBottom: '1px solid #F8FAFC', transition: 'background 0.15s' }}>
                            <td style={{ padding: '12px', textAlign: 'center', fontWeight: '800', color: rank <= 3 ? '#D97706' : '#64748B', fontSize: '13px' }}>
                              {rankBadge}
                            </td>
                            <td style={{ padding: '12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                  width: '34px', height: '34px', borderRadius: '50%', background: getAvatarColor(s.name),
                                  color: '#FFFFFF', fontSize: '14px', fontWeight: '800', display: 'flex', alignItems: 'center',
                                  justifyContent: 'center', flexShrink: 0
                                }}>
                                  {s.name.charAt(0)}
                                </div>
                                <span style={{ fontWeight: '700', color: '#1E293B', fontSize: '13.5px' }}>{s.name}</span>
                              </div>
                            </td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ fontSize: '11px', background: 'rgba(37,99,235,0.08)', color: '#2563EB', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>
                                {s.dept || 'CSE'}
                              </span>
                            </td>
                            <td style={{ padding: '12px', textAlign: 'center' }}>
                              <span style={{
                                padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '800',
                                background: score >= 90 ? 'rgba(16,185,129,0.12)' : score >= 80 ? 'rgba(37,99,235,0.12)' : 'rgba(245,158,11,0.12)',
                                color: score >= 90 ? '#10B981' : score >= 80 ? '#2563EB' : '#D97706'
                              }}>
                                {score}%
                              </span>
                            </td>
                            <td style={{ padding: '12px', textAlign: 'center', fontWeight: '800', color: '#D97706', fontSize: '12.5px' }}>
                              ⚡ {s.xpVal} XP
                            </td>
                            <td style={{ padding: '12px', textAlign: 'center' }}>
                              <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                                <span title="ATS Master" style={{ fontSize: '13px' }}>📜</span>
                                <span title="Orator" style={{ fontSize: '13px' }}>🎙️</span>
                                <span title="Star Performer" style={{ fontSize: '13px' }}>⭐</span>
                              </div>
                            </td>
                            <td style={{ padding: '12px', width: '100px' }}>
                              <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '3px', width: '100%' }}>
                                <div style={{ height: '100%', width: `${score}%`, background: score >= 90 ? '#10B981' : '#2563EB', borderRadius: '3px' }} />
                              </div>
                            </td>
                            <td style={{ padding: '12px', textAlign: 'right' }}>
                              <button
                                style={{
                                  padding: '5px 12px', fontSize: '11.5px', fontWeight: '700', borderRadius: '8px',
                                  background: 'rgba(37,99,235,0.08)', color: '#2563EB', border: '1px solid rgba(37,99,235,0.2)',
                                  cursor: 'pointer'
                                }}
                                onClick={() => onSwitchUser && onSwitchUser(s.register || s.name)}
                              >
                                View Profile
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '12px', color: '#10B981', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  <span>📈</span> Keep learning, Keep growing!
                </div>
              </div>

              {/* RIGHT COLUMN: QUICK STATS & BADGES PANEL */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                {/* QUICK STATS PANEL */}
                <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid rgba(46,49,53,0.08)', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: '800', color: '#1E293B' }}>Quick Stats</h3>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #F1F5F9' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Total Candidates</span>
                      <h4 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: '800', color: '#1E293B' }}>{totalStudentsCount}</h4>
                    </div>
                    <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #F1F5F9' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Avg Score</span>
                      <h4 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: '800', color: '#10B981' }}>{avgLeaderboardScore}%</h4>
                    </div>
                    <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #F1F5F9' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Badges Earned</span>
                      <h4 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: '800', color: '#7C3AED' }}>842</h4>
                    </div>
                    <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #F1F5F9' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: '700', color: '#64748B', textTransform: 'uppercase' }}>Total XP</span>
                      <h4 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: '800', color: '#D97706' }}>3,420 XP</h4>
                    </div>
                  </div>
                </div>

                {/* TOP BADGES PANEL */}
                <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid rgba(46,49,53,0.08)', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: '800', color: '#1E293B' }}>Top Badges</h3>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {[
                      { icon: '📄', label: 'Resume Ready', desc: 'ATS Score 85%+' },
                      { icon: '🎙️', label: 'Comm Pro', desc: 'Fluency 85%+' },
                      { icon: '💬', label: 'Interview Star', desc: 'Mock Score 88%+' },
                      { icon: '🔥', label: 'Consistent', desc: '5 Day Streak' },
                    ].map((b, i) => (
                      <div key={i} style={{ background: '#F8FAFC', padding: '10px', borderRadius: '12px', border: '1px solid #F1F5F9', textCenter: 'center' }}>
                        <div style={{ fontSize: '20px', marginBottom: '4px' }}>{b.icon}</div>
                        <strong style={{ fontSize: '12px', color: '#1E293B', display: 'block' }}>{b.label}</strong>
                        <span style={{ fontSize: '10px', color: '#64748B' }}>{b.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* YOUR PROGRESS PANEL */}
                <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid rgba(46,49,53,0.08)', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: '800', color: '#1E293B' }}>Cohort Performance</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                        <span>Resume Readiness</span>
                        <span style={{ color: '#10B981' }}>88%</span>
                      </div>
                      <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '3px' }}>
                        <div style={{ height: '100%', width: '88%', background: '#10B981', borderRadius: '3px' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                        <span>Communication Mastery</span>
                        <span style={{ color: '#2563EB' }}>82%</span>
                      </div>
                      <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '3px' }}>
                        <div style={{ height: '100%', width: '82%', background: '#2563EB', borderRadius: '3px' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                        <span>Technical Mock Readiness</span>
                        <span style={{ color: '#D97706' }}>87%</span>
                      </div>
                      <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '3px' }}>
                        <div style={{ height: '100%', width: '87%', background: '#D97706', borderRadius: '3px' }} />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>
        );
      })()}

      {/* ── 11. RESOURCES ── */}
      {currentTab === 'resources' && (
        <div>
          <div className="admin-title-row">
            <h1>Resources Library</h1>
            <p>Administer courses, video guides, practice links, and PDFs referenced across the app.</p>
          </div>

          <div className="table-card">
            <div className="table-header-title">
              <h2>Shared Placement Resource Links</h2>
              <button className="btn-premium-primary" onClick={() => handleOpenAddModal('add_resource')}>+ Add Resource</button>
            </div>
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Resource Title</th>
                    <th>Target Link</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resourcesList.map(r => (
                    <tr key={r.id}>
                      <td><span style={{ fontSize: '11px', background: 'rgba(46, 49, 53,0.06)', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', color: '#2E3135' }}>{r.type}</span></td>
                      <td style={{ fontWeight: '700' }}>{r.title}</td>
                      <td><a href={r.link} target="_blank" rel="noreferrer" style={{ color: '#2E3135', textDecoration: 'underline' }}>{r.link}</a></td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-action" onClick={() => handleOpenEditModal('edit_resource', r)} title="Edit"><Icon name="pencil" size={14} color="#D97706" /></button>
                        <button className="btn-action" onClick={() => handleDeleteRecord('resources_list', r.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── DIALOG MODALS ── */}
      {showModal && (
        <div className="admin-modal-overlay" onClick={handleCloseModal}>
          <div className="admin-modal-card" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={handleCloseModal}>&times;</button>

            {/* View Profile Modal */}
            {modalType === 'view_profile' && activeItem && (
              <div>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '18px', fontWeight: '800' }}>Student Profile</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                  <div>Name: <strong>{activeItem.name}</strong></div>
                  <div>Register Number: <strong>{activeItem.register}</strong></div>
                  <div>Department: <strong>{activeItem.dept}</strong></div>
                  <div>Graduation Year: <strong>2026</strong></div>
                  <div>Placement Score Average: <strong>{Math.round((activeItem.resumeScore + activeItem.commScore + activeItem.interviewScore) / 3)}%</strong></div>
                  <div>CGPA: <strong>{activeItem.cgpa}</strong></div>
                  <div>Platform Level: <strong>Level {Math.floor(activeItem.xp / 500) + 1}</strong></div>
                  <div>Weekly Streak: <strong>{activeItem.streak} days</strong></div>
                  <div>Status: <strong>{activeItem.status}</strong></div>
                </div>
              </div>
            )}

            {/* Reset Password Modal */}
            {modalType === 'reset_pwd' && activeItem && (
              <form onSubmit={(e) => {
                e.preventDefault();
                handleResetPassword(activeItem.id, e.target.newPass.value);
              }}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Reset Student Password</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '700' }}>New Password:</label>
                  <input type="text" name="newPass" required className="admin-input" defaultValue="placement2026" />
                  <button type="submit" className="btn-premium-primary" style={{ width: '100%' }}>Update Password</button>
                </div>
              </form>
            )}

            {/* CRUD Student Modal */}
            {(modalType === 'add_student' || modalType === 'edit_student') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>
                  {activeItem ? 'Edit Student Details' : 'Add New Student'}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Register Number *</label>
                    <input
                      type="text"
                      placeholder="e.g. 953623243001"
                      required
                      className="admin-input"
                      style={{ width: '100%' }}
                      value={formData.register || formData.register_number || ''}
                      onChange={e => {
                        const reg = e.target.value;
                        let parsedDept = '';
                        if (reg && reg.length >= 9) {
                          const code = reg.substring(6, 9);
                          const map = {
                            '103': 'CIVIL',
                            '104': 'CSE',
                            '105': 'EEE',
                            '106': 'ECE',
                            '114': 'MECH',
                            '205': 'IT',
                            '243': 'AD',
                            '244': 'CSBS',
                            '321': 'AI&ML'
                          };
                          parsedDept = map[code] || '';
                        }
                        setFormData({
                          ...formData,
                          register: reg,
                          register_number: reg,
                          dept: parsedDept || formData.dept || ''
                        });
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Saravanan"
                      required
                      className="admin-input"
                      style={{ width: '100%' }}
                      value={formData.name || formData.full_name || ''}
                      onChange={e => setFormData({ ...formData, name: e.target.value, full_name: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Department *</label>
                    <select
                      required
                      className="admin-input"
                      style={{ width: '100%' }}
                      value={formData.dept || formData.department || ''}
                      onChange={e => setFormData({ ...formData, dept: e.target.value, department: e.target.value })}
                    >
                      <option value="">Select Department</option>
                      {DEPT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Batch</label>
                      <input
                        type="text"
                        placeholder="e.g. 23-27"
                        className="admin-input"
                        style={{ width: '100%' }}
                        value={formData.batch || ''}
                        onChange={e => setFormData({ ...formData, batch: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Section</label>
                      <input
                        type="text"
                        placeholder="e.g. A"
                        className="admin-input"
                        style={{ width: '100%' }}
                        value={formData.section || ''}
                        onChange={e => setFormData({ ...formData, section: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Gender</label>
                      <select
                        className="admin-input"
                        style={{ width: '100%' }}
                        value={formData.gender || ''}
                        onChange={e => setFormData({ ...formData, gender: e.target.value })}
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Mobile Number</label>
                      <input
                        type="text"
                        placeholder="e.g. 9876543210"
                        className="admin-input"
                        style={{ width: '100%' }}
                        value={formData.mobile || formData.mobile_number || ''}
                        onChange={e => setFormData({ ...formData, mobile: e.target.value, mobile_number: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--mm-ink)', marginBottom: '4px', display: 'block' }}>Personal Email</label>
                    <input
                      type="email"
                      placeholder="e.g. student@example.com"
                      className="admin-input"
                      style={{ width: '100%' }}
                      value={formData.email || formData.personal_email || ''}
                      onChange={e => setFormData({ ...formData, email: e.target.value, personal_email: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="btn-premium-primary" style={{ marginTop: '12px', padding: '12px', width: '100%', fontWeight: '700' }}>
                    Save Student
                  </button>
                </div>
              </form>
            )}

            {/* CRUD Staff Modal */}
            {(modalType === 'add_staff' || modalType === 'edit_staff') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>
                  {activeItem ? 'Edit Staff Details' : 'Add New Staff'}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Full Name" required className="admin-input" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                  <input type="text" placeholder="Username / Employee ID" required className="admin-input" value={formData.username || ''} onChange={e => setFormData({ ...formData, username: e.target.value })} />
                  <select required className="admin-input" value={formData.role || 'JA'} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                    <option value="HOD">Head of Department (HOD)</option>
                    <option value="JA">Junior Assistant (JA)</option>
                  </select>
                  <select required className="admin-input" value={formData.dept || ''} onChange={e => setFormData({ ...formData, dept: e.target.value })}>
                    <option value="">Select Department</option>
                    {DEPT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <button type="submit" className="btn-premium-primary" style={{ marginTop: '10px' }}>Save Staff</button>
                </div>
              </form>
            )}

            {/* Template Modal */}
            {(modalType === 'add_template' || modalType === 'edit_template') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>{activeItem ? 'Edit' : 'Upload'} Resume Template</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Template Name" required className="admin-input" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                  <select required className="admin-input" value={formData.category || ''} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                    <option value="">Select Category</option>
                    {TEMPLATE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select required className="admin-input" value={formData.layout || 'single-column'} onChange={e => setFormData({ ...formData, layout: e.target.value })}>
                    <option value="single-column">Single Column</option>
                    <option value="two-column">Two Column</option>
                    <option value="infographic">Infographic / Visual</option>
                  </select>
                  <select required className="admin-input" value={formData.fontStyle || 'sans-serif'} onChange={e => setFormData({ ...formData, fontStyle: e.target.value })}>
                    <option value="sans-serif">Sans-Serif (Modern)</option>
                    <option value="serif">Serif (Traditional)</option>
                  </select>
                  <input type="color" className="admin-input" title="Accent Color" value={formData.colorScheme || '#2E3135'} onChange={e => setFormData({ ...formData, colorScheme: e.target.value })} style={{ height: '40px', cursor: 'pointer' }} />
                  <input type="text" placeholder="Sections (comma-separated, e.g. Summary,Skills,Experience)" required className="admin-input" value={Array.isArray(formData.sections) ? formData.sections.join(',') : (formData.sections || '')} onChange={e => setFormData({ ...formData, sections: e.target.value.split(',').map(s => s.trim()) })} />
                  <textarea placeholder="Description" required className="admin-input" rows={2} value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} style={{ resize: 'vertical' }} />
                  <div
                    onClick={() => document.getElementById('template-file-input').click()}
                    style={{ background: '#F0FDF4', border: '1px dashed #16A34A', borderRadius: '8px', padding: '12px', textAlign: 'center', fontSize: '12px', color: '#16A34A', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <Icon name="download" size={13} color="#16A34A" />
                    {formData.fileName ? `Selected: ${formData.fileName}` : 'Upload Template File (PDF/DOCX) — Click to browse'}
                    <input
                      id="template-file-input"
                      type="file"
                      accept=".pdf,.doc,.docx"
                      style={{ display: 'none' }}
                      onChange={e => setFormData({ ...formData, fileName: e.target.files[0]?.name || '' })}
                    />
                  </div>
                  <button type="submit" className="btn-premium-primary">Save & Publish Template</button>
                </div>
              </form>
            )}

            {/* Rule Modal */}
            {(modalType === 'add_ats_rule' || modalType === 'edit_ats_rule') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>ATS Engine Rule</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Rule Name" required className="admin-input" value={formData.ruleName || ''} onChange={e => setFormData({ ...formData, ruleName: e.target.value })} />
                  <select required className="admin-input" value={formData.ruleType || 'section_check'} onChange={e => setFormData({ ...formData, ruleType: e.target.value })}>
                    <option value="section_check">Section Check — verifies required resume sections</option>
                    <option value="format_check">Format Check — detects ATS-incompatible formatting</option>
                    <option value="keyword_check">Keyword Check — scans for role-specific keywords</option>
                    <option value="length_check">Length Check — validates page count range</option>
                    <option value="contact_check">Contact Check — ensures contact info completeness</option>
                  </select>
                  <textarea placeholder="Description" required className="admin-input" rows={2} value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} style={{ resize: 'vertical' }} />
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <select className="admin-input" style={{ flex: 1 }} value={formData.severity || 'Medium'} onChange={e => setFormData({ ...formData, severity: e.target.value })}>
                      <option value="High">High Severity</option>
                      <option value="Medium">Medium Severity</option>
                      <option value="Low">Low Severity</option>
                    </select>
                    <input type="number" placeholder="Weight (1-10)" min="1" max="10" className="admin-input" style={{ width: '120px' }} value={formData.weight || 5} onChange={e => setFormData({ ...formData, weight: Number(e.target.value) })} />
                  </div>
                  <button type="submit" className="btn-premium-primary">Save Rule</button>
                </div>
              </form>
            )}

            {/* Challenge Modal */}
            {(modalType === 'add_challenge' || modalType === 'edit_challenge') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Daily speaking Challenge</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Topic Prompt" required className="admin-input" value={formData.topic || ''} onChange={e => setFormData({ ...formData, topic: e.target.value })} />
                  <input type="date" required className="admin-input" value={formData.date || ''} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                  <input type="text" placeholder="Difficulty" required className="admin-input" value={formData.difficulty || ''} onChange={e => setFormData({ ...formData, difficulty: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Challenge</button>
                </div>
              </form>
            )}

            {/* Reading Passage Modal */}
            {(modalType === 'add_passage' || modalType === 'edit_passage') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Reading Passage</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Title" required className="admin-input" value={formData.title || ''} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                  <input type="number" placeholder="Words Count" required className="admin-input" value={formData.words || ''} onChange={e => setFormData({ ...formData, words: Number(e.target.value) })} />
                  <input type="text" placeholder="Vocabulary Level" required className="admin-input" value={formData.vocabularyLevel || ''} onChange={e => setFormData({ ...formData, vocabularyLevel: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Passage</button>
                </div>
              </form>
            )}

            {/* Vocab Modal */}
            {(modalType === 'add_vocab' || modalType === 'edit_vocab') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Vocabulary word</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Word" required className="admin-input" value={formData.word || ''} onChange={e => setFormData({ ...formData, word: e.target.value })} />
                  <input type="text" placeholder="Definition" required className="admin-input" value={formData.definition || ''} onChange={e => setFormData({ ...formData, definition: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Word</button>
                </div>
              </form>
            )}

            {/* Question Modal */}
            {(modalType === 'add_question' || modalType === 'edit_question') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Interview Question</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Target SDE Role" required className="admin-input" value={formData.role || ''} onChange={e => setFormData({ ...formData, role: e.target.value })} />
                  <input type="text" placeholder="Category" required className="admin-input" value={formData.category || ''} onChange={e => setFormData({ ...formData, category: e.target.value })} />
                  <input type="text" placeholder="Question Text" required className="admin-input" value={formData.question || ''} onChange={e => setFormData({ ...formData, question: e.target.value })} />
                  <input type="text" placeholder="Difficulty" required className="admin-input" value={formData.difficulty || ''} onChange={e => setFormData({ ...formData, difficulty: e.target.value })} />
                  <input type="text" placeholder="Company Tag" required className="admin-input" value={formData.company || ''} onChange={e => setFormData({ ...formData, company: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Question</button>
                </div>
              </form>
            )}

            {/* Roadmap Modal */}
            {(modalType === 'add_roadmap' || modalType === 'edit_roadmap') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Roadmap Template</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="SDE Role" required className="admin-input" value={formData.roleName || ''} onChange={e => setFormData({ ...formData, roleName: e.target.value })} />
                  <input type="text" placeholder="Path Nodes (e.g. Node1 ➔ Node2)" required className="admin-input" value={formData.pathNodes || ''} onChange={e => setFormData({ ...formData, pathNodes: e.target.value })} />
                  <input type="text" placeholder="Platforms/Courses" required className="admin-input" value={formData.platformLink || ''} onChange={e => setFormData({ ...formData, platformLink: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Roadmap</button>
                </div>
              </form>
            )}

            {/* AI Topics Modal */}
            {(modalType === 'add_ai_topic' || modalType === 'edit_ai_topic') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>AI Prompt overrides</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Domain" required className="admin-input" value={formData.category || ''} onChange={e => setFormData({ ...formData, category: e.target.value })} />
                  <input type="text" placeholder="Title/Goal" required className="admin-input" value={formData.title || ''} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                  <input type="text" placeholder="System Override Prompt" required className="admin-input" value={formData.promptOverride || ''} onChange={e => setFormData({ ...formData, promptOverride: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Config</button>
                </div>
              </form>
            )}

            {/* Student Analysis Report Modal */}
            {modalType === 'view_student_report' && activeItem && (() => {
              const placementAvg = Math.round((activeItem.resumeScore + activeItem.commScore + activeItem.interviewScore) / 3);

              // Derived sub-scores (deterministic from stored scores, no magic strings)
              const fluency = Math.min(100, activeItem.commScore + 3);
              const grammar = Math.max(50, activeItem.commScore - 5);
              const vocabulary = Math.min(100, activeItem.commScore + 7);
              const confidence = Math.max(50, activeItem.commScore - 8);
              const keywordMatch = Math.max(50, activeItem.resumeScore - 6);
              const formatScore = Math.min(100, activeItem.resumeScore + 4);
              const sectionComplete = Math.min(100, activeItem.resumeScore + 8);

              // Dynamic comm feedback from actual sub-scores
              const weakestCommDimension =
                grammar < fluency && grammar < vocabulary && grammar < confidence ? 'grammar'
                  : confidence < fluency && confidence < vocabulary ? 'confidence'
                    : vocabulary < fluency ? 'vocabulary' : 'fluency';
              const commFeedback = (() => {
                if (fluency >= 88 && vocabulary >= 88 && grammar >= 80)
                  return `Exceptional communicator — ${activeItem.dept} domain vocabulary is strong. Work on reducing filler words in high-pressure responses.`;
                if (fluency >= 75)
                  return `Good fluency (${fluency}%) — ${weakestCommDimension} (${activeItem[weakestCommDimension] || grammar}%) is the weakest sub-metric; targeted exercises will close the gap quickly.`;
                if (fluency >= 60)
                  return `Moderate fluency (${fluency}%); ${weakestCommDimension} needs focused practice. Daily speaking challenges improve this within 2–3 weeks.`;
                return `Low fluency (${fluency}%) — recommend structured speaking drills targeting sentence construction and pacing before the next assessment.`;
              })();

              // Dynamic missing skills based on dept + keyword gap
              const deptSkillGaps = {
                'AI&ML': ['MLOps', 'Docker', 'Model Deployment', 'System Design'],
                'CSE': ['Docker', 'Kubernetes', 'System Design', 'CI/CD'],
                'AI&DS': ['Apache Spark', 'MLflow', 'Docker', 'Data Pipelines'],
                'IT': ['DevOps', 'CI/CD', 'Terraform', 'Cloud (AWS/GCP)'],
                'ECE': ['Embedded Linux', 'RTOS', 'IoT Protocols', 'Python'],
                'EEE': ['PLC Programming', 'SCADA', 'Python', 'Power Electronics'],
              };
              const allGaps = deptSkillGaps[activeItem.dept] || ['Docker', 'System Design'];
              // Fewer gaps if resume/keyword score is high, more if low
              const gapCount = keywordMatch >= 85 ? 1 : keywordMatch >= 75 ? 2 : keywordMatch >= 65 ? 3 : allGaps.length;
              const missingSkills = allGaps.slice(0, gapCount).join(', ') || 'None detected';

              const commRows = [
                { metric: 'Overall Comm Score', value: activeItem.commScore },
                { metric: 'Fluency', value: fluency },
                { metric: 'Grammar', value: grammar },
                { metric: 'Vocabulary', value: vocabulary },
                { metric: 'Confidence', value: confidence },
              ];
              const resumeRows = [
                { metric: 'ATS Score', value: activeItem.resumeScore },
                { metric: 'Keyword Match', value: keywordMatch },
                { metric: 'Format Score', value: formatScore },
                { metric: 'Section Completeness', value: sectionComplete },
              ];

              const handleDownload = () => {
                const includeComm = downloadSelection.comm;
                const includeResume = downloadSelection.resume;
                const pw = window.open('', '_blank', 'width=800,height=900');
                const barHtml = (v) =>
                  `<div style="display:flex;align-items:center;gap:10px">
                    <div style="flex:1;height:6px;background:#e2e8f0;border-radius:3px;max-width:160px">
                      <div style="height:100%;width:${v}%;background:${v >= 80 ? '#10b981' : v >= 60 ? '#f59e0b' : '#ef4444'};border-radius:3px"></div>
                    </div>
                    <span style="font-weight:700;min-width:36px;text-align:right;color:${v >= 80 ? '#10b981' : v >= 60 ? '#f59e0b' : '#ef4444'}">${v}%</span>
                  </div>`;
                const html = `<!DOCTYPE html><html><head><title>Report — ${activeItem.name}</title>
                <style>
                  *{box-sizing:border-box}body{font-family:'Segoe UI',sans-serif;color:#1e293b;padding:40px;max-width:700px;margin:0 auto}
                  h1{font-size:22px;color:#2E3135;margin:0 0 4px}.sub{font-size:12px;color:#64748b;margin:0 0 24px}
                  .sec{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.8px;padding:8px 12px;margin:0}
                  table{width:100%;border-collapse:collapse;font-size:13px}td{padding:8px 12px;border-bottom:1px solid #f1f5f9}
                  tr:nth-child(odd)td{background:#f8fafc}.card{border-radius:10px;overflow:hidden;margin-bottom:18px}
                  .comm-hdr{background:rgba(46, 49, 53,.07);color:#2E3135;border-bottom:1px solid rgba(46, 49, 53,.1)}
                  .res-hdr{background:rgba(3,105,161,.07);color:#0369A1;border-bottom:1px solid rgba(3,105,161,.1)}
                  .fb{background:#f0fff4;font-style:italic;font-size:11.5px}.miss{color:#ef4444;font-weight:700}
                  .overall{display:flex;align-items:center;gap:12px;padding:12px 14px;background:rgba(46, 49, 53,.05);border:1px solid rgba(46, 49, 53,.12);border-radius:8px}
                  @media print{body{padding:20px}}
                </style></head><body>
                <h1>Student Analysis Report</h1>
                <p class="sub">${activeItem.name} &bull; ${activeItem.register} &bull; ${activeItem.dept} Y${activeItem.year}${activeItem.section} &bull; Generated: ${new Date().toLocaleDateString()}</p>
                ${includeComm ? `<div class="card" style="border:1px solid rgba(46, 49, 53,.1)">
                  <p class="sec comm-hdr">&#127897; Communication Analysis</p>
                  <table><tbody>
                    ${commRows.map(r => `<tr><td style="width:45%;color:#64748b">${r.metric}</td><td>${barHtml(r.value)}</td></tr>`).join('')}
                    <tr class="fb"><td>AI Feedback</td><td>${commFeedback}</td></tr>
                  </tbody></table></div>` : ''}
                ${includeResume ? `<div class="card" style="border:1px solid rgba(3,105,161,.1)">
                  <p class="sec res-hdr">&#128196; Resume Analysis</p>
                  <table><tbody>
                    ${resumeRows.map(r => `<tr><td style="width:45%;color:#64748b">${r.metric}</td><td>${barHtml(r.value)}</td></tr>`).join('')}
                    <tr style="background:#fff7ed"><td>Missing Skills</td><td class="miss">${missingSkills}</td></tr>
                  </tbody></table></div>` : ''}
                <div class="overall">
                  <strong style="flex:0 0 200px;font-size:13px">Overall Placement Score</strong>
                  <div style="flex:1;height:6px;background:#e2e8f0;border-radius:3px">
                    <div style="height:100%;width:${placementAvg}%;background:#2E3135;border-radius:3px"></div>
                  </div>
                  <strong style="font-size:20px;color:#2E3135;flex:0 0 50px;text-align:right">${placementAvg}%</strong>
                </div>
                <p style="font-size:11px;color:#94a3b8;margin-top:20px;text-align:center">Interview: ${activeItem.interviewScore}% &bull; CGPA: ${activeItem.cgpa} &bull; XP: ${activeItem.xp} &bull; Learn2lead AI</p>
                <script>window.onload=()=>{window.print()}<\/script></body></html>`;
                pw.document.write(html);
                pw.document.close();
              };

              const ScoreRow = ({ metric, value }) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ flex: '0 0 165px', fontSize: '12.5px', color: '#5C6E6D' }}>{metric}</span>
                  <div style={{ flex: 1, height: '5px', background: '#EEF2F5', borderRadius: '3px' }}>
                    <div style={{ height: '100%', width: `${value}%`, background: value >= 80 ? '#10B981' : value >= 60 ? '#F59E0B' : '#EF4444', borderRadius: '3px', transition: 'width 0.4s ease' }} />
                  </div>
                  <span style={{ flex: '0 0 36px', textAlign: 'right', fontSize: '12.5px', fontWeight: '700', color: value >= 80 ? '#10B981' : value >= 60 ? '#F59E0B' : '#EF4444' }}>{value}%</span>
                </div>
              );

              return (
                <div style={{ width: '580px' }}>
                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ color: '#2E3135', margin: '0 0 3px', fontSize: '16px', fontWeight: '800' }}>Student Analysis Report</h3>
                      <p style={{ fontSize: '11.5px', color: '#8BA1A0', margin: 0 }}>{activeItem.name} &bull; {activeItem.register} &bull; {activeItem.dept} Y{activeItem.year}{activeItem.section}</p>
                    </div>
                    <button onClick={handleDownload} style={{ background: '#2E3135', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                      <Icon name="download" size={13} color="#fff" /> Download PDF
                    </button>
                  </div>

                  {/* Filter Tabs */}
                  <div style={{ display: 'flex', gap: '4px', marginBottom: '10px', background: '#F8F3EA', borderRadius: '8px', padding: '3px' }}>
                    {[{ key: 'all', label: 'Full Report' }, { key: 'communication', label: 'Comm Only' }, { key: 'resume', label: 'Resume Only' }].map(tab => (
                      <button key={tab.key} onClick={() => setReportFilter(tab.key)} style={{ flex: 1, padding: '7px 0', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700', background: reportFilter === tab.key ? '#2E3135' : 'transparent', color: reportFilter === tab.key ? '#fff' : '#5C6E6D', transition: 'all 0.18s' }}>
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* PDF Section Checkboxes */}
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '8px 12px', background: 'rgba(46, 49, 53,0.04)', borderRadius: '7px', marginBottom: '14px', border: '1px solid rgba(46, 49, 53,0.1)' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#5C6E6D' }}>Include in PDF:</span>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '600', color: '#2E3135', cursor: 'pointer' }}>
                      <input type="checkbox" checked={downloadSelection.comm} onChange={e => setDownloadSelection(p => ({ ...p, comm: e.target.checked }))} style={{ accentColor: '#2E3135', width: '14px', height: '14px' }} />
                      Communication
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '600', color: '#0369A1', cursor: 'pointer' }}>
                      <input type="checkbox" checked={downloadSelection.resume} onChange={e => setDownloadSelection(p => ({ ...p, resume: e.target.checked }))} style={{ accentColor: '#0369A1', width: '14px', height: '14px' }} />
                      Resume
                    </label>
                  </div>

                  {/* Communication Section */}
                  {(reportFilter === 'all' || reportFilter === 'communication') && (
                    <div style={{ marginBottom: '14px', background: '#fff', borderRadius: '10px', border: '1px solid rgba(46, 49, 53,0.08)', overflow: 'hidden' }}>
                      <div style={{ fontSize: '11px', fontWeight: '800', color: '#2E3135', textTransform: 'uppercase', letterSpacing: '0.6px', padding: '8px 10px', background: 'rgba(46, 49, 53,0.04)', display: 'flex', alignItems: 'center', gap: '5px', borderBottom: '1px solid rgba(46, 49, 53,0.08)' }}>
                        <Icon name="mic" size={12} color="#2E3135" /> Communication
                      </div>
                      {commRows.map(r => <ScoreRow key={r.metric} metric={r.metric} value={r.value} />)}
                      <div style={{ display: 'flex', gap: '10px', padding: '8px 10px', background: '#f0fff4', borderTop: '1px solid #dcfce7' }}>
                        <span style={{ flex: '0 0 165px', fontSize: '11px', color: '#5C6E6D' }}>AI Feedback</span>
                        <span style={{ flex: 1, fontSize: '11px', color: '#2F3E46', fontStyle: 'italic', lineHeight: '1.5' }}>{commFeedback}</span>
                      </div>
                    </div>
                  )}

                  {/* Resume Section */}
                  {(reportFilter === 'all' || reportFilter === 'resume') && (
                    <div style={{ marginBottom: '14px', background: '#fff', borderRadius: '10px', border: '1px solid rgba(3,105,161,0.1)', overflow: 'hidden' }}>
                      <div style={{ fontSize: '11px', fontWeight: '800', color: '#0369A1', textTransform: 'uppercase', letterSpacing: '0.6px', padding: '8px 10px', background: 'rgba(3,105,161,0.04)', display: 'flex', alignItems: 'center', gap: '5px', borderBottom: '1px solid rgba(3,105,161,0.08)' }}>
                        <Icon name="file" size={12} color="#0369A1" /> Resume
                      </div>
                      {resumeRows.map(r => <ScoreRow key={r.metric} metric={r.metric} value={r.value} />)}
                      <div style={{ display: 'flex', gap: '10px', padding: '8px 10px', background: '#fff7ed', borderTop: '1px solid #fed7aa' }}>
                        <span style={{ flex: '0 0 165px', fontSize: '11px', color: '#5C6E6D' }}>Missing Skills</span>
                        <span style={{ flex: 1, fontSize: '11px', color: '#EF4444', fontWeight: '700' }}>{missingSkills}</span>
                      </div>
                    </div>
                  )}

                  {/* Overall Score */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(46, 49, 53,0.05)', borderRadius: '8px', padding: '10px 14px', border: '1px solid rgba(46, 49, 53,0.12)' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#5C6E6D', flex: '0 0 165px' }}>Overall Placement Score</span>
                    <div style={{ flex: 1, height: '6px', background: '#E2E8F0', borderRadius: '3px' }}>
                      <div style={{ height: '100%', width: `${placementAvg}%`, background: '#2E3135', borderRadius: '3px' }} />
                    </div>
                    <strong style={{ fontSize: '18px', color: '#2E3135', flex: '0 0 44px', textAlign: 'right' }}>{placementAvg}%</strong>
                  </div>
                </div>
              );
            })()}

            {/* Resource Modal */}
            {(modalType === 'add_resource' || modalType === 'edit_resource') && (
              <form onSubmit={handleFormSubmit}>
                <h3 style={{ color: '#2E3135', margin: '0 0 16px', fontSize: '16px', fontWeight: '800' }}>Resource Link</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Type (e.g. YouTube, Platform, PDF)" required className="admin-input" value={formData.type || ''} onChange={e => setFormData({ ...formData, type: e.target.value })} />
                  <input type="text" placeholder="Title" required className="admin-input" value={formData.title || ''} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                  <input type="text" placeholder="URL Link" required className="admin-input" value={formData.link || ''} onChange={e => setFormData({ ...formData, link: e.target.value })} />
                  <button type="submit" className="btn-premium-primary">Save Resource</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* ── DELETION REQUESTS ── */}
      {currentTab === 'deletion_requests' && (
        <DeletionRequestsPanel fetchWithAuth={fetchWithAuth} />
      )}

      {/* ── BULK STUDENT UPLOAD ── */}
      {currentTab === 'bulk_upload' && (
        <BulkStudentUploadPanel onUploadSuccess={onUploadSuccess} fetchWithAuth={fetchWithAuth} onSwitchUser={onSwitchUser} />
      )}

      {/* ── MODULE CONTROL ── */}
      {currentTab === 'module_control' && (
        <ModuleControlPanel moduleFlags={moduleFlags} setModuleFlags={setModuleFlags} />
      )}
    </div>
  );
};

export default AdminDashboard;
