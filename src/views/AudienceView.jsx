import React, { useMemo, useState } from 'react';
import { Download, Mail, Search, UserCheck, Users } from 'lucide-react';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function AudienceView({ contacts = [], emailLeads = [] }) {
  const [tab, setTab] = useState('instagram');
  const [statusFilter, setStatusFilter] = useState('all');
  const [q, setQ] = useState('');

  const filteredContacts = useMemo(() => {
    const query = q.trim().toLowerCase();
    return contacts.filter((c) => {
      if (statusFilter !== 'all' && c.followStatus !== statusFilter) return false;
      if (!query) return true;
      return (
        c.username.toLowerCase().includes(query) ||
        (c.lastKeyword || '').toLowerCase().includes(query) ||
        (c.lastText || '').toLowerCase().includes(query)
      );
    });
  }, [contacts, statusFilter, q]);

  const filteredEmails = useMemo(() => {
    const query = q.trim().toLowerCase();
    return emailLeads.filter((e) => !query || e.email.toLowerCase().includes(query));
  }, [emailLeads, q]);

  function exportCsv() {
    const rows =
      tab === 'emails'
        ? [['email', 'source', 'created_at'], ...filteredEmails.map((e) => [e.email, e.source, e.createdAt])]
        : [
            ['username', 'follow_status', 'interactions', 'dms_sent', 'last_keyword', 'last_seen'],
            ...filteredContacts.map((c) => [
              c.username,
              c.followStatus,
              c.interactions,
              c.dmsSent,
              c.lastKeyword,
              c.lastSeen,
            ]),
          ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = tab === 'emails' ? 'pulsedm-email-leads.csv' : 'pulsedm-instagram-audience.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 4 }}>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Instagram Contacts</span>
            <div className="stat-icon" style={{ background: '#f1eee8', color: '#141413' }}>
              <Users size={16} />
            </div>
          </div>
          <div className="stat-value">{contacts.length}</div>
          <div className="stat-meta">Unique users who triggered AutoDM</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Verified Followers</span>
            <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <UserCheck size={16} />
            </div>
          </div>
          <div className="stat-value">{contacts.filter((c) => c.followStatus === 'following').length}</div>
          <div className="stat-meta">Passed Follow-Gate check</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Bio Email Leads</span>
            <div className="stat-icon" style={{ background: '#f3e8ff', color: '#6d28d9' }}>
              <Mail size={16} />
            </div>
          </div>
          <div className="stat-value">{emailLeads.length}</div>
          <div className="stat-meta">Captured via Link-in-Bio page</div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="tabs">
            <button className={`tab-btn ${tab === 'instagram' ? 'active' : ''}`} onClick={() => setTab('instagram')}>
              Instagram Contacts ({contacts.length})
            </button>
            <button className={`tab-btn ${tab === 'emails' ? 'active' : ''}`} onClick={() => setTab('emails')}>
              Email Leads ({emailLeads.length})
            </button>
          </div>
          {tab === 'instagram' ? (
            <select
              className="select"
              style={{ width: 170 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="following">Following Verified</option>
              <option value="pending">Asked to Follow</option>
              <option value="interacted">Interacted</option>
            </select>
          ) : null}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-wrap" style={{ width: 220 }}>
            <Search size={15} />
            <input
              className="input"
              placeholder="Search audience..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button className="btn btn-secondary btn-sm" onClick={exportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-wrap">
          {tab === 'instagram' ? (
            <table>
              <thead>
                <tr>
                  <th>Instagram User</th>
                  <th>Follow Status</th>
                  <th>Last Keyword</th>
                  <th>DMs Sent</th>
                  <th>Last Active</th>
                </tr>
              </thead>
              <tbody>
                {filteredContacts.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
                      No contacts recorded yet. Real Instagram interactions will appear here automatically.
                    </td>
                  </tr>
                ) : (
                  filteredContacts.map((c) => (
                    <tr key={c.username}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar-ring" style={{ width: 30, height: 30 }}>
                            <div className="avatar-inner" style={{ fontSize: 10 }}>
                              {c.username.slice(0, 2).toUpperCase()}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>@{c.username}</div>
                            <div style={{ fontSize: 11.5, color: '#848078' }}>
                              {(c.lastText || '').slice(0, 46)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`pill ${
                            c.followStatus === 'following'
                              ? 'pill-green'
                              : c.followStatus === 'pending'
                                ? 'pill-amber'
                                : 'pill-neutral'
                          }`}
                        >
                          {c.followStatus === 'following'
                            ? 'Following'
                            : c.followStatus === 'pending'
                              ? 'Follow Requested'
                              : 'Interacted'}
                        </span>
                      </td>
                      <td>{c.lastKeyword ? <span className="kw-chip">{c.lastKeyword}</span> : '—'}</td>
                      <td style={{ fontWeight: 600 }}>{c.dmsSent}</td>
                      <td style={{ fontSize: 12.5, color: '#848078', whiteSpace: 'nowrap' }}>
                        {formatTime(c.lastSeen)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Source</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmails.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: 36, color: '#848078' }}>
                      No email leads yet. Share your Link-in-Bio page to capture subscribers!
                    </td>
                  </tr>
                ) : (
                  filteredEmails.map((lead) => (
                    <tr key={lead.id}>
                      <td style={{ fontWeight: 600 }}>{lead.email}</td>
                      <td>
                        <span className="pill pill-violet">Link-in-Bio</span>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#848078' }}>{formatTime(lead.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
