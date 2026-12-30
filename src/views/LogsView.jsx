import React, { useEffect, useMemo, useState } from 'react';
import { Code2, Search, Trash2, X } from 'lucide-react';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LogsView({ logs, onClearLogs }) {
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return logs.filter((log) => {
      if (status !== 'all' && log.status !== status) return false;
      if (!query) return true;
      return (
        (log.senderUsername || '').toLowerCase().includes(query) ||
        (log.incomingText || '').toLowerCase().includes(query) ||
        (log.automationName || '').toLowerCase().includes(query) ||
        (log.matchedKeyword || '').toLowerCase().includes(query)
      );
    });
  }, [logs, status, q]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div className="tabs">
          {[
            ['all', 'All'],
            ['sent', 'Live Sent'],
            ['simulated', 'Simulated'],
            ['follow_required', 'Follow Required'],
            ['skipped', 'Skipped'],
            ['failed', 'Failed'],
          ].map(([key, label]) => (
            <button
              key={key}
              className={`tab-btn ${status === key ? 'active' : ''}`}
              onClick={() => setStatus(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-wrap" style={{ width: 220 }}>
            <Search size={15} />
            <input
              className="input"
              placeholder="Filter logs..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {logs.length > 0 ? (
            <button className="btn btn-secondary btn-sm" onClick={onClearLogs}>
              <Trash2 size={14} /> Clear Logs
            </button>
          ) : null}
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Trigger</th>
                <th>Incoming Text</th>
                <th>Matched Rule</th>
                <th>Status</th>
                <th style={{ width: 64 }} />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: '#7c879d' }}>
                    No webhook events recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap', color: '#64748b', fontSize: 12.5 }}>
                      {formatTime(log.createdAt)}
                    </td>
                    <td style={{ fontWeight: 600 }}>@{log.senderUsername}</td>
                    <td>
                      <span className="pill pill-neutral" style={{ fontSize: 11.5 }}>
                        {log.triggerType === 'comment'
                          ? 'Comment'
                          : log.triggerType === 'story_reply'
                            ? 'Story Reply'
                            : log.triggerType === 'postback'
                              ? 'Button Click'
                              : 'DM'}
                      </span>
                    </td>
                    <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.incomingText}
                    </td>
                    <td>
                      {log.automationName ? (
                        <div>
                          <div style={{ fontWeight: 500 }}>{log.automationName}</div>
                          {log.matchedKeyword ? (
                            <span style={{ fontSize: 11.5, color: '#7c879d' }}>
                              Keyword: {log.matchedKeyword}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`pill ${
                          log.status === 'sent'
                            ? 'pill-green'
                            : log.status === 'simulated'
                              ? 'pill-blue'
                              : log.status === 'follow_required'
                                ? 'pill-amber'
                                : log.status === 'failed'
                                  ? 'pill-red'
                                  : 'pill-neutral'
                        }`}
                      >
                        {log.status === 'follow_required' ? 'follow required' : log.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Inspect payload"
                        onClick={() => setSelected(log)}
                      >
                        <Code2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected ? (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal-panel" style={{ width: 'min(680px, 100%)' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3 style={{ fontSize: 16 }}>Event Inspector — @{selected.senderUsername}</h3>
                <p className="card-subtitle">{selected.reason}</p>
              </div>
              <button type="button" className="icon-btn" aria-label="Close inspector" onClick={() => setSelected(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div className="field-label" style={{ marginBottom: 6 }}>
                  Incoming message
                </div>
                <div className="rule-preview">{selected.incomingText}</div>
              </div>
              {selected.replyText ? (
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>
                    Automated DM sent
                  </div>
                  <div className="rule-preview">{selected.replyText}</div>
                </div>
              ) : null}
              <div>
                <div className="field-label" style={{ marginBottom: 6 }}>
                  Raw event JSON
                </div>
                <pre className="pre-json">{JSON.stringify(selected, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
