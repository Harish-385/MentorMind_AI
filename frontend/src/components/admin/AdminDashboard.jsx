import React, { useState, useEffect } from 'react';

// ── Inline SVG icon set (Feather-style, matches sidebar) ──────────────────
const Icon = ({ name, size = 16, color = 'currentColor', strokeWidth = 2 }) => {
  const paths = {
    bar2:      <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
    eye:       <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>,
    pencil:    <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
    key:       <><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></>,
    pause:     <><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></>,
    play:      <><polygon points="5 3 19 12 5 21 5 3"/></>,
    trash:     <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></>,
    file:      <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></>,
    trendUp:   <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>,
    alertTri:  <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
    download:  <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
    target:    <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>,
    mic:       <><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></>,
    volume:    <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></>,
    chart:     <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
    users:     <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    cpu:       <><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></>,
    map:       <><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></>,
    layers:    <><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></>,
    msgCircle: <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    award:     <><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></>,
    book:      <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></>,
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

const DeletionRequestsPanel = () => {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionNote, setActionNote] = useState('');

  const token = localStorage.getItem('access') || localStorage.getItem('access_token');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/deletion-requests/?status=${statusFilter}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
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
        await fetch(`${API_BASE}/api/admin/deletion-requests/${ids[0]}/${action}/`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ admin_note: actionNote }),
        });
      } else {
        await fetch(`${API_BASE}/api/admin/deletion-requests/bulk-action/`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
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
      pending:  { background: 'rgba(245,158,11,0.1)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)' },
      approved: { background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)' },
      rejected: { background: 'rgba(239,68,68,0.1)',  color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)' },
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
        {['pending','approved','rejected'].map(s => (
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
                      <button type="button" onClick={() => doAction('reject',  [r.id])} style={{ padding: '4px 10px', borderRadius: '6px', background: 'rgba(239,68,68,0.08)',  color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)',  fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Reject</button>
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

const BulkStudentUploadPanel = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const token = localStorage.getItem('access') || localStorage.getItem('access_token');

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
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const [importStatusText, setImportStatusText] = useState('');
  const [error, setError] = useState('');

  const handleUpload = () => {
    if (!file) { setError('Please select a file first.'); return; }
    setUploading(true);
    setUploadProgress(0);
    setImportStatusText('Uploading spreadsheet file...');
    setError('');
    setResult(null);

    const uploadId = 'up_' + Date.now();
    const formData = new FormData();
    formData.append('excel_file', file);
    formData.append('upload_id', uploadId);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/api/admin/students/bulk-upload/`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    let pollInterval = null;

    const startPolling = () => {
      if (pollInterval) return;
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`${API_BASE}/api/admin/students/bulk-upload-progress/?upload_id=${uploadId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const progressData = await res.json();
            if (progressData.total > 0) {
              const current = progressData.current;
              const total = progressData.total;
              const percent = Math.round((current / total) * 100);
              setUploadProgress(percent);
              setImportStatusText(`Importing database records: ${current} of ${total} students added...`);
            }
          }
        } catch (e) {
          console.warn('Error polling progress:', e);
        }
      }, 1000);
    };

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        if (percent < 100) {
          setUploadProgress(Math.round(percent * 0.2)); // Scale upload to 20% of total bar
          setImportStatusText(`Uploading file: ${percent}%...`);
        } else {
          setImportStatusText('File uploaded successfully. Processing records on server...');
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
          alert(`Successfully uploaded! ${data.created} accounts created, ${data.skipped} skipped.`);
          if (onUploadSuccess) onUploadSuccess();
        } else {
          setError(data.detail || 'Upload failed.');
        }
      } catch (e) {
        setError('Upload failed. Unexpected server response.');
      }
    };

    xhr.onerror = () => {
      if (pollInterval) clearInterval(pollInterval);
      setUploading(false);
      setImportStatusText('');
      setError('Network error occurred during upload.');
    };

    xhr.send(formData);
  };

  const downloadTemplate = () => {
    const header = ['register_number', 'name', 'batch', 'section', 'title', 'personal_email', 'mobile_number', 'gender'];
    const sample = ['953623243001', 'Arun Kumar', '23-27', 'A', 'Mr. Arun Kumar', 'arun@example.com', '9876543210', 'Male'];
    const csv = [header, sample].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'student_upload_template.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const box = {
    background: 'var(--mm-surface)',
    border: '1px solid var(--mm-line)',
    borderRadius: 'var(--mm-radius-lg)',
    padding: '24px',
    boxShadow: 'var(--mm-shadow-md)'
  };

  return (
    <div>
      <div className="admin-title-row">
        <h1>Bulk Student Upload</h1>
        <p>Upload an Excel file to create multiple student accounts at once. Each student gets a default password of <strong>123</strong> and will be prompted to set a new password on first login.</p>
      </div>

      {/* Format reference */}
      <div style={{ ...box, marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: 'var(--mm-ink)' }}>
            Required Excel Format
          </h3>
          <button
            type="button"
            onClick={downloadTemplate}
            className="btn-premium-secondary"
            style={{ padding: '6px 14px', fontSize: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download Template
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr>
                {['register_number*', 'name*', 'batch', 'section', 'title', 'personal_email', 'mobile_number', 'gender'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', background: 'rgba(16,185,129,0.1)', color: '#10B981', textAlign: 'left', border: '1px solid rgba(16,185,129,0.2)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {['953623243001', 'Arun Kumar', '23-27', 'A', 'Mr. Arun Kumar', 'arun@example.com', '9876543210', 'Male'].map((v, i) => (
                  <td key={i} style={{ padding: '8px 12px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)', whiteSpace: 'nowrap' }}>{v}</td>
                ))}
              </tr>
              <tr>
                {['953623243002', 'Priya Sharma', '23-27', 'B', 'Ms. Priya Sharma', 'priya@example.com', '9876543211', 'Female'].map((v, i) => (
                  <td key={i} style={{ padding: '8px 12px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)', whiteSpace: 'nowrap' }}>{v}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ margin: '10px 0 0', fontSize: '11px', color: 'var(--mm-muted)' }}>
          * Required columns &nbsp;|&nbsp; Default password: <strong style={{ color: '#D97706' }}>123</strong> &nbsp;|&nbsp; Students will be prompted to set a new password on first login.
        </p>
      </div>

      {/* Drop zone */}
      <div style={{ ...box, marginBottom: '20px' }}>
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('bulk-file-input').click()}
          style={{
            border: `2px dashed ${dragOver ? 'var(--mm-brand)' : 'var(--mm-line-strong)'}`,
            borderRadius: '10px',
            padding: '36px 24px',
            textAlign: 'center',
            cursor: 'pointer',
            background: dragOver ? 'var(--mm-brand-soft)' : 'var(--mm-canvas-soft)',
            transition: 'all 0.2s',
          }}
        >
          <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="var(--mm-faint)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '12px' }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <p style={{ margin: '0 0 6px', fontSize: '14px', fontWeight: '600', color: 'var(--mm-ink)' }}>
            {file ? file.name : 'Drag & drop your Excel or CSV file here'}
          </p>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--mm-muted)' }}>
            {file ? `${(file.size / 1024).toFixed(1)} KB · Click to change` : 'or click to browse — .xlsx / .xls / .csv'}
          </p>
          <input
            id="bulk-file-input"
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])}
          />
        </div>

        {uploading && (
          <div style={{ marginTop: '16px', background: 'var(--mm-canvas-soft)', padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--mm-line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: 'var(--mm-ink)', fontWeight: '600', marginBottom: '6px' }}>
              <span>{importStatusText || 'Uploading and processing...'}</span>
              <strong>{uploadProgress}%</strong>
            </div>
            <div style={{ width: '100%', height: '8px', background: 'rgba(24, 49, 47, 0.08)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${uploadProgress}%`, background: 'var(--mm-brand)', transition: 'width 0.15s ease-out' }}></div>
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
            onClick={handleUpload}
            disabled={uploading || !file}
            style={{
              padding: '10px 28px',
              borderRadius: 'var(--mm-radius-sm)',
              fontSize: '14px',
              fontWeight: '700',
              cursor: uploading || !file ? 'not-allowed' : 'pointer',
              background: uploading || !file ? 'rgba(24, 49, 47, 0.06)' : 'var(--mm-brand)',
              color: uploading || !file ? 'rgba(24, 49, 47, 0.35)' : '#fff',
              border: '1px solid rgba(24, 49, 47, 0.08)',
              transition: 'all 0.2s',
            }}
          >
            {uploading ? 'Uploading…' : 'Upload Students'}
          </button>
        </div>
      </div>


      {result && (
        <div style={box}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '120px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: '800', color: '#10B981' }}>{result.created}</div>
              <div style={{ fontSize: '12px', color: 'var(--mm-muted)', marginTop: '4px' }}>Created</div>
            </div>
            <div style={{ flex: 1, minWidth: '120px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: '800', color: '#D97706' }}>{result.skipped}</div>
              <div style={{ fontSize: '12px', color: 'var(--mm-muted)', marginTop: '4px' }}>Skipped</div>
            </div>
          </div>

          {result.created_records?.length > 0 && (
            <>
              <h4 style={{ margin: '0 0 10px', fontSize: '13px', color: '#10B981', fontWeight: '700' }}>✓ Created ({result.created})</h4>
              <div style={{ overflowX: 'auto', marginBottom: '20px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr>
                      {['Row', 'Register No.', 'Name', 'Batch', 'Section', 'Dept', 'Year', 'Active'].map(h => (
                        <th key={h} style={{ padding: '8px 10px', background: 'rgba(16,185,129,0.08)', color: '#065F46', textAlign: 'left', border: '1px solid var(--mm-line)', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.created_records.map(r => (
                      <tr key={r.row}>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>#{r.row}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', fontFamily: 'monospace', fontSize: '11px', color: 'var(--mm-ink)' }}>{r.regno}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-ink)' }}>{r.name}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.batch || '—'}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.section || '—'}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.dept}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>{r.year}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)' }}>
                          <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '700', background: r.active ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.1)', color: r.active ? '#10B981' : '#EF4444' }}>
                            {r.active ? 'Active' : 'Locked'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {result.skipped_records?.length > 0 && (
            <>
              <h4 style={{ margin: '0 0 10px', fontSize: '13px', color: '#D97706', fontWeight: '700' }}>⚠ Skipped ({result.skipped})</h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr>
                      {['Row', 'Register No.', 'Reason'].map(h => (
                        <th key={h} style={{ padding: '8px 10px', background: 'rgba(245,158,11,0.08)', color: '#92400E', textAlign: 'left', border: '1px solid var(--mm-line)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.skipped_records.map(r => (
                      <tr key={r.row}>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: 'var(--mm-muted)' }}>#{r.row}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', fontFamily: 'monospace', fontSize: '11px', color: 'var(--mm-ink)' }}>{r.regno}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid var(--mm-line)', color: '#DC2626' }}>{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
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
                        {val === 'visible' && <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
                        {val === 'maintenance' && <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>}
                        {val === 'hidden' && <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>}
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
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>Changes are applied immediately and persist across sessions. Admins switching to Student view are <strong>not restricted</strong> — they always see all modules.</span>
      </div>
    </div>
  );
};


const AdminDashboard = ({ activeSection, onNavigate, onSwitchUser }) => {
  const token = localStorage.getItem('access') || localStorage.getItem('access_token');
  // Current active section (falls back to overview)
  const currentTab = activeSection || 'overview';

  // Module flags state — lifted here to follow Rules of Hooks
  const [moduleFlags, setModuleFlags] = useState(() => {
    try { return JSON.parse(localStorage.getItem('admin_module_flags') || '{}'); } catch { return {}; }
  });

  // Helper to load/save state
  const getInitialData = (key, fallback) => {
    const saved = localStorage.getItem(`admin_db_${key}`);
    return saved ? JSON.parse(saved) : fallback;
  };

  // 1. Students State
  const [students, setStudents] = useState(() => getInitialData('students', [
    { id: 'stud-1', name: 'Harish S', register: '9536-23-321-042', dept: 'AI&ML', year: '3', section: 'A', status: 'Ready', resumeScore: 89, commScore: 85, interviewScore: 92, suspended: false, password: 'password123', cgpa: 8.8, xp: 2850, streak: 5 },
    { id: 'stud-2', name: 'Sneha R', register: '9536-23-104-098', dept: 'CSE', year: '3', section: 'B', status: 'Ready', resumeScore: 94, commScore: 88, interviewScore: 90, suspended: false, password: 'password123', cgpa: 9.2, xp: 2720, streak: 6 },
    { id: 'stud-3', name: 'Divya T', register: '9536-23-243-012', dept: 'AI&DS', year: '4', section: 'A', status: 'Ready', resumeScore: 90, commScore: 82, interviewScore: 88, suspended: false, password: 'password123', cgpa: 9.0, xp: 2600, streak: 4 },
    { id: 'stud-4', name: 'Vignesh K', register: '9536-23-205-055', dept: 'IT', year: '3', section: 'A', status: 'Near Ready', resumeScore: 82, commScore: 78, interviewScore: 84, suspended: false, password: 'password123', cgpa: 8.5, xp: 2450, streak: 3 },
    { id: 'stud-5', name: 'Ananya M', register: '9536-23-106-071', dept: 'ECE', year: '2', section: 'B', status: 'Needs Focus', resumeScore: 65, commScore: 70, interviewScore: 68, suspended: false, password: 'password123', cgpa: 7.9, xp: 2100, streak: 2 },
    { id: 'stud-6', name: 'Rajesh P', register: '9536-23-114-023', dept: 'EEE', year: '4', section: 'A', status: 'Near Ready', resumeScore: 78, commScore: 72, interviewScore: 75, suspended: false, password: 'password123', cgpa: 8.1, xp: 1950, streak: 1 }
  ]));

  // 2. Resume templates
  const [resumeTemplates, setResumeTemplates] = useState(() => getInitialData('resume_templates', [
    { id: 'tpl-1', name: 'Modern SDE Template', category: 'Tech/Software', usedCount: 145, description: 'Single-column ATS-optimized for software engineering roles.', layout: 'single-column', fontStyle: 'sans-serif', colorScheme: '#2E3135', sections: ['Summary','Skills','Experience','Projects','Education'] },
    { id: 'tpl-2', name: 'Full-Stack Developer Pro', category: 'Tech/Software', usedCount: 98, description: 'Two-column layout highlighting both frontend and backend skill sets.', layout: 'two-column', fontStyle: 'sans-serif', colorScheme: '#1D4ED8', sections: ['Summary','Technical Skills','Experience','Projects','Education','Certifications'] },
    { id: 'tpl-3', name: 'Data Science & ML Resume', category: 'Tech/Software', usedCount: 76, description: 'Research-oriented with model metrics and publication sections.', layout: 'single-column', fontStyle: 'sans-serif', colorScheme: '#7C3AED', sections: ['Summary','Core Skills','Research','Experience','Projects','Education'] },
    { id: 'tpl-4', name: 'Cloud & DevOps Engineer', category: 'Tech/Software', usedCount: 52, description: 'Highlights cloud certifications, CI/CD pipelines, and infrastructure skills.', layout: 'single-column', fontStyle: 'sans-serif', colorScheme: '#0369A1', sections: ['Summary','Cloud Skills','Experience','Certifications','Projects','Education'] },
    { id: 'tpl-5', name: 'Classic Harvard Resume', category: 'Business/Consulting', usedCount: 88, description: 'Traditional serif format best suited for consulting and management roles.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#1E293B', sections: ['Education','Experience','Leadership','Skills'] },
    { id: 'tpl-6', name: 'MBA Executive Format', category: 'Business/Consulting', usedCount: 54, description: 'Structured for MBA graduates targeting leadership and strategy roles.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#B45309', sections: ['Profile','Education','Professional Experience','Leadership','Skills'] },
    { id: 'tpl-7', name: 'Management Consulting Layout', category: 'Business/Consulting', usedCount: 41, description: 'Impact-driven bullet format preferred by top consulting firms.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#0C4A6E', sections: ['Summary','Education','Experience','Skills','Achievements'] },
    { id: 'tpl-8', name: 'Minimalist Creative', category: 'Creative/Design', usedCount: 62, description: 'Clean white-space design for creative, UX, and product design roles.', layout: 'infographic', fontStyle: 'sans-serif', colorScheme: '#EC4899', sections: ['About','Skills','Work','Education','Portfolio'] },
    { id: 'tpl-9', name: 'Academic CV Format', category: 'Academic/Research', usedCount: 27, description: 'Comprehensive CV for research positions with publications section.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#065F46', sections: ['Education','Research','Publications','Teaching','Awards','Skills'] },
    { id: 'tpl-10', name: 'Research Scholar Template', category: 'Academic/Research', usedCount: 19, description: 'Highlights thesis work, research contributions, and academic awards.', layout: 'single-column', fontStyle: 'serif', colorScheme: '#1E40AF', sections: ['Summary','Education','Research Experience','Publications','Skills','Awards'] }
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

  // Fetch Students from backend
  const fetchStudents = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const resStudents = await fetch(`${API_BASE}/api/admin/students/`, { headers });
      if (resStudents.ok) {
        const data = await resStudents.json();
        const mappedStudents = data.map(s => {
          const avg = Math.round(((s.resumeScore || 80) + (s.commScore || 80) + (s.interviewScore || 80)) / 3);
          let statusStr = 'Needs Focus';
          if (avg >= 85) statusStr = 'Ready';
          else if (avg >= 75) statusStr = 'Near Ready';
          return {
            id: s.id || `stud-${s.register_number}`,
            name: s.full_name || s.username || 'Student',
            register: s.register_number || s.username || '',
            dept: s.department || 'CSE',
            year: s.graduation_year ? String(2028 - s.graduation_year) : '3',
            section: s.section || 'A',
            status: statusStr,
            resumeScore: s.resumeScore || 80,
            commScore: s.commScore || 80,
            interviewScore: s.interviewScore || 80,
            suspended: !s.is_active,
            password: 'password123',
            cgpa: s.cgpa || 8.5,
            xp: s.xp || 0,
            streak: s.streak || 0
          };
        });
        setStudents(mappedStudents);
      }
    } catch (e) {
      console.error('Failed to refresh students:', e);
    }
  };

  // Called after a successful bulk upload — refresh student list and navigate to Students tab
  const onUploadSuccess = () => {
    fetchStudents();
    if (onNavigate) onNavigate('students');
  };


  // Fetch real data from backend API endpoints (excluding students which has its own helper)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };

        // 1. Fetch Students
        await fetchStudents();

        // 2. Fetch Interview Questions
        const resQuestions = await fetch(`${API_BASE}/api/admin/interview-questions/`, { headers });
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
        const resChallenges = await fetch(`${API_BASE}/api/admin/daily-challenges/`, { headers });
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
        const resPassages = await fetch(`${API_BASE}/api/admin/reading-passages/`, { headers });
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

  // Pagination for Student Management
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(25);

  // Dropdown constants
  const DEPT_OPTIONS = ['AI&ML', 'CSE', 'IT', 'ECE', 'EEE', 'AI&DS'];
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
  const handleFormSubmit = (e) => {
    e.preventDefault();
    const uniqueId = activeItem ? activeItem.id : `id-${Date.now()}`;
    const newRecord = { ...formData, id: uniqueId };

    if (modalType.startsWith('add_') || modalType.startsWith('edit_')) {
      const mode = activeItem ? 'edit' : 'add';
      
      // Select appropriate state updater
      if (modalType.includes('student')) {
        const studentRecord = {
          status: 'Ready',
          resumeScore: 0,
          commScore: 0,
          interviewScore: 0,
          cgpa: 0,
          xp: 0,
          streak: 0,
          ...newRecord
        };
        if (!studentRecord.status) studentRecord.status = 'Ready';
        if (mode === 'add') setStudents([...students, { ...studentRecord, suspended: false }]);
        else setStudents(students.map(s => s.id === uniqueId ? { ...s, ...studentRecord } : s));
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

  const handleDeleteRecord = (listName, id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    if (listName === 'students') setStudents(students.filter(s => s.id !== id));
    else if (listName === 'resume_templates') setResumeTemplates(resumeTemplates.filter(t => t.id !== id));
    else if (listName === 'ats_rules') setAtsRules(atsRules.filter(r => r.id !== id));
    else if (listName === 'daily_challenges') setDailyChallenges(dailyChallenges.filter(c => c.id !== id));
    else if (listName === 'reading_passages') setReadingPassages(readingPassages.filter(p => p.id !== id));
    else if (listName === 'vocab_words') setVocabWords(vocabWords.filter(v => v.id !== id));
    else if (listName === 'interview_questions') setInterviewQuestions(interviewQuestions.filter(q => q.id !== id));
    else if (listName === 'roadmaps') setRoadmaps(roadmaps.filter(r => r.id !== id));
    else if (listName === 'ai_topics') setAiTopics(aiTopics.filter(t => t.id !== id));
    else if (listName === 'resources_list') setResourcesList(resourcesList.filter(r => r.id !== id));
  };

  const handleToggleSuspend = (id) => {
    setStudents(students.map(s => s.id === id ? { ...s, suspended: !s.suspended } : s));
  };

  const handleResetPassword = (id, newPass) => {
    setStudents(students.map(s => s.id === id ? { ...s, password: newPass } : s));
    alert('Student password updated successfully!');
    handleCloseModal();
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
        const filteredStudents = students.filter(s => {
          const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.register.includes(searchQuery);
          const matchesDept = filterDept === 'All' ? true : s.dept === filterDept;
          const matchesYear = filterYear === 'All' ? true : s.year === filterYear;
          const matchesStatus = filterStatus === 'All' ? true : s.status === filterStatus;
          const avg = Math.round((s.resumeScore + s.commScore + s.interviewScore) / 3);
          const matchesScore = avg >= filterMinScore;
          return matchesSearch && matchesDept && matchesYear && matchesStatus && matchesScore;
        });
        const totalPages = Math.ceil(filteredStudents.length / entriesPerPage) || 1;
        const validCurrentPage = Math.min(currentPage, totalPages);
        const startIndex = (validCurrentPage - 1) * entriesPerPage;
        const paginatedStudents = filteredStudents.slice(startIndex, startIndex + entriesPerPage);

        return (
        <div>
          <div className="admin-title-row">
            <h1>Student Management</h1>
            <p>Administer enrolled students, credentials, status flags, and placement scores.</p>
          </div>

          <div className="admin-controls-card">
            <div className="filters-flex-row">
              <input 
                type="text" 
                placeholder="Search name or register no..." 
                className="admin-input" 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ minWidth: '220px' }}
              />

              <select className="admin-input" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                <option value="All">All Departments</option>
                <option value="AI&ML">AI&ML</option>
                <option value="CSE">CSE</option>
                <option value="AI&DS">AI&DS</option>
                <option value="IT">IT</option>
                <option value="ECE">ECE</option>
                <option value="EEE">EEE</option>
              </select>

              <select className="admin-input" value={filterYear} onChange={e => setFilterYear(e.target.value)}>
                <option value="All">All Years</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>

              <select className="admin-input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="All">All Statuses</option>
                <option value="Ready">Placement Ready</option>
                <option value="Near Ready">Near Ready</option>
                <option value="Needs Focus">Needs Focus</option>
              </select>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#5C6E6D' }}>
                <span>Min Placement Score:</span>
                <input 
                  type="number" 
                  min="0" max="100" 
                  className="admin-input" 
                  style={{ width: '60px' }}
                  value={filterMinScore}
                  onChange={e => setFilterMinScore(Number(e.target.value))}
                />
              </div>

              <button className="btn-premium-primary" style={{ marginLeft: 'auto' }} onClick={() => handleOpenAddModal('add_student')}>
                + Add Student
              </button>
            </div>
          </div>

          <div className="table-card">
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Register Number</th>
                    <th>Name</th>
                    <th>Dept & Year</th>
                    <th>Status</th>
                    <th>Resume</th>
                    <th>Comm</th>
                    <th>Interview</th>
                    <th>Avg Score</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map(s => {
                    const avg = Math.round((s.resumeScore + s.commScore + s.interviewScore) / 3);
                    return (
                      <tr key={s.id} style={{ opacity: s.suspended ? 0.5 : 1 }}>
                        <td style={{ fontFamily: 'monospace', fontWeight: '600' }}>{s.register}</td>
                        <td style={{ fontWeight: '700', color: '#2E3135', display: 'flex', alignItems: 'center', gap: '6px' }}>{s.name} {s.suspended && <span style={{ fontSize: '11px', background: 'rgba(239,68,68,0.1)', color: '#EF4444', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>Suspended</span>}</td>
                        <td>{s.dept} - Y{s.year}{s.section}</td>
                        <td>
                          <span className={`status-badge ${s.status === 'Ready' ? 'ready' : s.status === 'Near Ready' ? 'near' : 'focus'}`}>
                            {s.status}
                          </span>
                        </td>
                        <td style={{ fontWeight: '600' }}>{s.resumeScore}%</td>
                        <td style={{ fontWeight: '600' }}>{s.commScore}%</td>
                        <td style={{ fontWeight: '600' }}>{s.interviewScore}%</td>
                        <td style={{ fontWeight: '700', color: '#2E3135' }}>{avg}%</td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn-action" onClick={() => { setReportFilter('all'); handleOpenEditModal('view_student_report', s); }} title="View Analysis Report" style={{ color: '#7C3AED' }}><Icon name="chart" size={14} color="#7C3AED" /></button>
                          <button className="btn-action" onClick={() => handleOpenEditModal('view_profile', s)} title="View Profile"><Icon name="eye" size={14} color="#0369A1" /></button>
                          <button className="btn-action" onClick={() => handleOpenEditModal('edit_student', s)} title="Edit Student"><Icon name="pencil" size={14} color="#D97706" /></button>
                          <button className="btn-action" onClick={() => handleOpenEditModal('reset_pwd', s)} title="Reset Password"><Icon name="key" size={14} color="#D97706" /></button>
                          <button className="btn-action" onClick={() => onSwitchUser && onSwitchUser(s.register)} title="Log in as Student" style={{ color: '#10B981' }}>
                            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ display: 'inline-block', verticalAlign: 'middle' }}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                          </button>
                          <button className="btn-action" onClick={() => handleToggleSuspend(s.id)} title={s.suspended ? 'Unsuspend' : 'Suspend'}>
                            <Icon name={s.suspended ? 'play' : 'pause'} size={14} color={s.suspended ? '#10B981' : '#F59E0B'} />
                          </button>
                          <button className="btn-action" onClick={() => handleDeleteRecord('students', s.id)} title="Delete"><Icon name="trash" size={14} color="#EF4444" /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
              <div style={{ fontSize: '13px', color: '#5C6E6D' }}>
                Show 
                <select 
                  value={entriesPerPage} 
                  onChange={e => { setEntriesPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  style={{ margin: '0 8px', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(46, 49, 53, 0.15)', outline: 'none', background: '#FFFFFF', color: '#2E3135', fontWeight: '600' }}
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                entries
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
              { icon: 'file',     label: 'Total Resume Analyses', value: totalAnalyses.toLocaleString(), color: '#2E3135', bg: 'rgba(46, 49, 53,0.07)' },
              { icon: 'trendUp',  label: 'Average ATS Score',     value: `${avgAts}%`,                  color: '#0369A1', bg: 'rgba(3,105,161,0.07)'  },
              { icon: 'alertTri', label: 'Common Missing Skills',  value: commonMissing,                 color: '#D97706', bg: 'rgba(217,119,6,0.07)'  },
              { icon: 'download', label: 'Resume Downloads',       value: `${totalDownloads} times`,     color: '#7C3AED', bg: 'rgba(124,58,237,0.07)' },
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
              { icon: 'target',  label: 'Daily Challenges Done',      value: challengesDone, color: '#2E3135', bg: 'rgba(46, 49, 53,0.07)' },
              { icon: 'mic',     label: 'Voice Practicals Completed', value: voiceDone,      color: '#7C3AED', bg: 'rgba(124,58,237,0.07)' },
              { icon: 'volume',  label: 'Conversation Sessions',      value: convSessions,   color: '#0369A1', bg: 'rgba(3,105,161,0.07)'  },
              { icon: 'chart',   label: 'Average Fluency Score',      value: `${avgFluency}%`, color: '#10B981', bg: 'rgba(16,185,129,0.07)' },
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

      {/* ── 9. DEPARTMENT ANALYTICS ── */}
      {currentTab === 'departments' && (
        <div>
          <div className="admin-title-row">
            <h1>Department Placement Analytics</h1>
            <p>Compare performance metrics and placement rates across engineering disciplines.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            {['AI&ML', 'CSE', 'AI&DS', 'IT', 'ECE', 'EEE'].map(dept => {
              const deptStudents = students.filter(s => s.dept === dept);
              const avgResume = Math.round(deptStudents.reduce((sum, s) => sum + s.resumeScore, 0) / (deptStudents.length || 1));
              const avgComm = Math.round(deptStudents.reduce((sum, s) => sum + s.commScore, 0) / (deptStudents.length || 1));
              const avgInterview = Math.round(deptStudents.reduce((sum, s) => sum + s.interviewScore, 0) / (deptStudents.length || 1));
              const readyPct = Math.round((deptStudents.filter(s => s.status === 'Ready').length / (deptStudents.length || 1)) * 100);

              return (
                <div className="table-card" key={dept} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(46, 49, 53,0.06)', paddingBottom: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', color: '#2E3135', fontWeight: '800' }}>{dept} Department</h3>
                    <span style={{ fontSize: '11px', background: 'rgba(46, 49, 53,0.06)', padding: '3px 8px', borderRadius: '4px', fontWeight: '700' }}>{deptStudents.length} Students</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#8BA1A0' }}>Average Resume Score</span>
                      <strong style={{ color: '#2E3135' }}>{avgResume}%</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#8BA1A0' }}>Average Comm Score</span>
                      <strong style={{ color: '#2E3135' }}>{avgComm}%</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#8BA1A0' }}>Average Interview Score</span>
                      <strong style={{ color: '#2E3135' }}>{avgInterview}%</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #FAF8F5', paddingTop: '6px', marginTop: '4px' }}>
                      <span style={{ color: '#5C6E6D', fontWeight: '600' }}>Placement Ready %</span>
                      <strong style={{ color: '#10B981' }}>{readyPct}%</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 10. TOP PERFORMERS LEADERBOARD ── */}
      {currentTab === 'performers' && (
        <div>
          <div className="admin-title-row">
            <h1>Placement Leaderboard</h1>
            <p>Identify outstanding candidates based on total gamified platform experience and scores.</p>
          </div>

          <div className="admin-controls-card">
            <div className="filters-flex-row">
              <span style={{ fontSize: '13px', fontWeight: '600' }}>Leaderboard Metric Filter:</span>
              {['Overall', 'Resume', 'Communication', 'Interviews'].map(opt => (
                <button 
                  key={opt}
                  className={`btn-premium-secondary ${performerFilter === opt ? 'active' : ''}`}
                  onClick={() => setPerformerFilter(opt)}
                  style={{
                    backgroundColor: performerFilter === opt ? '#2E3135' : '#FFFFFF',
                    color: performerFilter === opt ? '#FFFFFF' : '#2E3135',
                    borderColor: performerFilter === opt ? '#2E3135' : 'rgba(46, 49, 53, 0.15)'
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="table-card">
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Student Name</th>
                    <th>Department</th>
                    <th>Placement Score</th>
                    <th>Earned XP</th>
                    <th>Achieved Badges</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => ({
                    ...s,
                    sortingMetric: performerFilter === 'Overall' ? (s.resumeScore + s.commScore + s.interviewScore) / 3 
                                  : performerFilter === 'Resume' ? s.resumeScore 
                                  : performerFilter === 'Communication' ? s.commScore 
                                  : s.interviewScore
                  })).sort((a, b) => b.sortingMetric - a.sortingMetric).map((s, idx) => {
                    const avg = Math.round((s.resumeScore + s.commScore + s.interviewScore) / 3);
                    return (
                      <tr key={s.id}>
                        <td style={{ fontWeight: '800', color: idx === 0 ? '#D97706' : idx === 1 ? '#4B5563' : '#B45309' }}>
                          #{idx + 1} {idx === 0 ? '★' : idx === 1 ? '✦' : idx === 2 ? '◆' : ''}
                        </td>
                        <td style={{ fontWeight: '700', color: '#2E3135' }}>{s.name}</td>
                        <td><span style={{ fontSize: '11px', background: 'rgba(46, 49, 53,0.06)', padding: '3px 8px', borderRadius: '4px', fontWeight: '700' }}>{s.dept}</span></td>
                        <td style={{ fontWeight: '800' }}>{Math.round(s.sortingMetric)}%</td>
                        <td style={{ fontWeight: '700', color: '#14B8A6' }}>{s.xp} XP</td>
                        <td>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            {avg >= 90 && <span title="Perfect Placement Score" style={{ background: '#FEF3C7', color: '#D97706', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>★ Super Elite</span>}
                            {s.resumeScore >= 90 && <span title="ATS Master Resume" style={{ background: '#DBEAFE', color: '#1D4ED8', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>ATS Pro</span>}
                            {s.commScore >= 85 && <span title="Highly Fluent Speaker" style={{ background: '#D1FAE5', color: '#047857', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>Orator</span>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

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
                  {activeItem ? 'Edit Student' : 'Add New Student'}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input type="text" placeholder="Full Name" required className="admin-input" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                  <input type="text" placeholder="Register Number" required className="admin-input" value={formData.register || ''} onChange={e => setFormData({ ...formData, register: e.target.value })} />
                  <select required className="admin-input" value={formData.dept || ''} onChange={e => setFormData({ ...formData, dept: e.target.value })}>
                    <option value="">Select Department</option>
                    {DEPT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select required className="admin-input" value={formData.year || ''} onChange={e => setFormData({ ...formData, year: e.target.value })}>
                    <option value="">Select Year</option>
                    {YEAR_OPTIONS.map(y => <option key={y.value} value={y.value}>{y.label}</option>)}
                  </select>
                  <select required className="admin-input" value={formData.section || ''} onChange={e => setFormData({ ...formData, section: e.target.value })}>
                    <option value="">Select Section</option>
                    {SECTION_OPTIONS.map(s => <option key={s} value={s}>Section {s}</option>)}
                  </select>
                  <select className="admin-input" value={formData.status || 'Ready'} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                    <option value="Ready">Ready</option>
                    <option value="Near Ready">Near Ready</option>
                    <option value="Needs Focus">Needs Focus</option>
                  </select>
                  <input type="number" placeholder="Resume Score" className="admin-input" value={formData.resumeScore || ''} onChange={e => setFormData({ ...formData, resumeScore: Number(e.target.value) })} />
                  <input type="number" placeholder="Comm Score" className="admin-input" value={formData.commScore || ''} onChange={e => setFormData({ ...formData, commScore: Number(e.target.value) })} />
                  <input type="number" placeholder="Interview Score" className="admin-input" value={formData.interviewScore || ''} onChange={e => setFormData({ ...formData, interviewScore: Number(e.target.value) })} />
                  <input type="number" placeholder="CGPA" className="admin-input" step="0.01" value={formData.cgpa || ''} onChange={e => setFormData({ ...formData, cgpa: Number(e.target.value) })} />
                  <input type="number" placeholder="XP" className="admin-input" value={formData.xp || ''} onChange={e => setFormData({ ...formData, xp: Number(e.target.value) })} />
                  <button type="submit" className="btn-premium-primary" style={{ marginTop: '10px' }}>Save Student</button>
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
              const fluency     = Math.min(100, activeItem.commScore + 3);
              const grammar     = Math.max(50,  activeItem.commScore - 5);
              const vocabulary  = Math.min(100, activeItem.commScore + 7);
              const confidence  = Math.max(50,  activeItem.commScore - 8);
              const keywordMatch     = Math.max(50, activeItem.resumeScore - 6);
              const formatScore      = Math.min(100, activeItem.resumeScore + 4);
              const sectionComplete  = Math.min(100, activeItem.resumeScore + 8);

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
                'AI&ML':  ['MLOps', 'Docker', 'Model Deployment', 'System Design'],
                'CSE':    ['Docker', 'Kubernetes', 'System Design', 'CI/CD'],
                'AI&DS':  ['Apache Spark', 'MLflow', 'Docker', 'Data Pipelines'],
                'IT':     ['DevOps', 'CI/CD', 'Terraform', 'Cloud (AWS/GCP)'],
                'ECE':    ['Embedded Linux', 'RTOS', 'IoT Protocols', 'Python'],
                'EEE':    ['PLC Programming', 'SCADA', 'Python', 'Power Electronics'],
              };
              const allGaps = deptSkillGaps[activeItem.dept] || ['Docker', 'System Design'];
              // Fewer gaps if resume/keyword score is high, more if low
              const gapCount = keywordMatch >= 85 ? 1 : keywordMatch >= 75 ? 2 : keywordMatch >= 65 ? 3 : allGaps.length;
              const missingSkills = allGaps.slice(0, gapCount).join(', ') || 'None detected';

              const commRows = [
                { metric: 'Overall Comm Score',   value: activeItem.commScore },
                { metric: 'Fluency',               value: fluency },
                { metric: 'Grammar',               value: grammar },
                { metric: 'Vocabulary',            value: vocabulary },
                { metric: 'Confidence',            value: confidence },
              ];
              const resumeRows = [
                { metric: 'ATS Score',             value: activeItem.resumeScore },
                { metric: 'Keyword Match',         value: keywordMatch },
                { metric: 'Format Score',          value: formatScore },
                { metric: 'Section Completeness',  value: sectionComplete },
              ];

              const handleDownload = () => {
                const includeComm   = downloadSelection.comm;
                const includeResume = downloadSelection.resume;
                const pw = window.open('', '_blank', 'width=800,height=900');
                const barHtml = (v) =>
                  `<div style="display:flex;align-items:center;gap:10px">
                    <div style="flex:1;height:6px;background:#e2e8f0;border-radius:3px;max-width:160px">
                      <div style="height:100%;width:${v}%;background:${v>=80?'#10b981':v>=60?'#f59e0b':'#ef4444'};border-radius:3px"></div>
                    </div>
                    <span style="font-weight:700;min-width:36px;text-align:right;color:${v>=80?'#10b981':v>=60?'#f59e0b':'#ef4444'}">${v}%</span>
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
                    ${commRows.map(r=>`<tr><td style="width:45%;color:#64748b">${r.metric}</td><td>${barHtml(r.value)}</td></tr>`).join('')}
                    <tr class="fb"><td>AI Feedback</td><td>${commFeedback}</td></tr>
                  </tbody></table></div>` : ''}
                ${includeResume ? `<div class="card" style="border:1px solid rgba(3,105,161,.1)">
                  <p class="sec res-hdr">&#128196; Resume Analysis</p>
                  <table><tbody>
                    ${resumeRows.map(r=>`<tr><td style="width:45%;color:#64748b">${r.metric}</td><td>${barHtml(r.value)}</td></tr>`).join('')}
                    <tr style="background:#fff7ed"><td>Missing Skills</td><td class="miss">${missingSkills}</td></tr>
                  </tbody></table></div>` : ''}
                <div class="overall">
                  <strong style="flex:0 0 200px;font-size:13px">Overall Placement Score</strong>
                  <div style="flex:1;height:6px;background:#e2e8f0;border-radius:3px">
                    <div style="height:100%;width:${placementAvg}%;background:#2E3135;border-radius:3px"></div>
                  </div>
                  <strong style="font-size:20px;color:#2E3135;flex:0 0 50px;text-align:right">${placementAvg}%</strong>
                </div>
                <p style="font-size:11px;color:#94a3b8;margin-top:20px;text-align:center">Interview: ${activeItem.interviewScore}% &bull; CGPA: ${activeItem.cgpa} &bull; XP: ${activeItem.xp} &bull; MentorMind AI</p>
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
        <DeletionRequestsPanel />
      )}

      {/* ── BULK STUDENT UPLOAD ── */}
      {currentTab === 'bulk_upload' && (
        <BulkStudentUploadPanel onUploadSuccess={onUploadSuccess} />
      )}

      {/* ── MODULE CONTROL ── */}
      {currentTab === 'module_control' && (
        <ModuleControlPanel moduleFlags={moduleFlags} setModuleFlags={setModuleFlags} />
      )}
    </div>
  );
};

export default AdminDashboard;
