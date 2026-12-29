import React from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Instagram,
  MessageSquare,
  Send,
  Sparkles,
  Zap,
} from 'lucide-react';

function WeeklyChart({ series = [] }) {
  const maxVal = Math.max(1, ...series.map((d) => d.count));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 180, paddingTop: 18 }}>
      {series.map((day) => {
        const pct = Math.max(6, Math.round((day.count / maxVal) * 100));
        return (
          <div
            key={day.date}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              height: '100%',
              justifyContent: 'flex-end',
            }}
          >
            <span style={{ fontSize: 11.5, fontWeight: 600, color: '#475569' }}>{day.count}</span>
            <div
              title={`${day.date}: ${day.count} DMs`}
              style={{
                width: '100%',
                maxWidth: 42,
                height: `${pct}%`,
                borderRadius: '10px 10px 4px 4px',
                background:
                  day.count > 0
                    ? 'linear-gradient(180deg, #dd2a7b 0%, #8134af 100%)'
                    : '#e5e8f0',
                transition: 'height 0.25s ease',
              }}
            />
            <span style={{ fontSize: 11.5, color: '#7c879d', fontWeight: 500 }}>{day.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function formatRelative(iso) {
  if (!iso) return '';
  const diffMin = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export default function DashboardView({
  account,
  analytics,
  automations,
  logs,
  configStatus,
  onConnectDemo,
  onConnectLive,
  onNavigate,
  onNewRule,
  onToggleRule,
}) {
  const recentLogs = logs.slice(0, 5);
  const topRules = automations.slice(0, 4);

  return (
    <div>
      {/* Account Hero Banner */}
      <div className="hero-banner">
        <div className="hero-content">
          {account ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span className={`pill ${account.mode === 'live' ? 'pill-green' : 'pill-amber'}`}>
                  <span className="pill-dot" />
                  {account.mode === 'live' ? 'Live Instagram Connected' : 'Demo Account Connected'}
                </span>
                <span className="pill pill-neutral">{account.accountType}</span>
              </div>
              <h2 style={{ fontSize: 22, marginBottom: 6 }}>@{account.username} is ready to auto-reply</h2>
              <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.5 }}>
                {account.mode === 'live'
                  ? 'Webhooks and Instagram Login OAuth are active. Incoming comments and DMs trigger instant replies.'
                  : 'Test every rule in the Webhook Simulator right now. Add your Meta App keys anytime to switch to live DMs.'}
              </p>
            </>
          ) : (
            <>
              <div style={{ marginBottom: 8 }}>
                <span className="pill pill-pink">
                  <Sparkles size={12} /> Official Instagram API ({configStatus?.graphVersion || 'v26.0'})
                </span>
              </div>
              <h2 style={{ fontSize: 23, marginBottom: 6 }}>Connect your Instagram account to automate DMs</h2>
              <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.5 }}>
                Automatically reply to post comments, story replies, and DM keywords using the official Meta Instagram
                Login flow — safe, compliant, and zero bots.
              </p>
            </>
          )}
        </div>

        <div className="hero-actions">
          {account ? (
            <>
              <button className="btn btn-primary" onClick={() => onNavigate('simulator')}>
                <FlaskConical size={15} /> Test Auto-DM
              </button>
              <button className="btn btn-secondary" onClick={() => onNavigate('connect')}>
                Manage Connection
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-primary" onClick={onConnectLive}>
                <Instagram size={15} /> Connect Instagram
              </button>
              <button className="btn btn-secondary" onClick={onConnectDemo}>
                Try Demo Account
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total DMs Sent</span>
            <div className="stat-icon" style={{ background: 'rgba(221, 42, 123, 0.1)', color: '#dd2a7b' }}>
              <Send size={17} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalDmsSent ?? 0}</div>
          <div className="stat-meta">Across all active & paused rules</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Active Automations</span>
            <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Zap size={17} />
            </div>
          </div>
          <div className="stat-value">{analytics?.activeRules ?? 0}</div>
          <div className="stat-meta">of {analytics?.totalRules ?? 0} total rules configured</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Comments Matched</span>
            <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <MessageSquare size={17} />
            </div>
          </div>
          <div className="stat-value">{analytics?.commentsMatched ?? 0}</div>
          <div className="stat-meta">From recent webhook log history</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Match Rate</span>
            <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <Activity size={17} />
            </div>
          </div>
          <div className="stat-value">{analytics?.replyRate ?? 0}%</div>
          <div className="stat-meta">Incoming events matched a rule</div>
        </div>
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid-2-wide">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Automated DM Volume (Last 7 Days)</h3>
              <p className="card-subtitle">Counts both live webhook deliveries and simulated test triggers.</p>
            </div>
          </div>
          <WeeklyChart series={analytics?.dailySeries || []} />
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Activity</h3>
              <p className="card-subtitle">Latest webhook triggers & DM replies</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('logs')}>
              View all <ArrowRight size={13} />
            </button>
          </div>

          {recentLogs.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 12px' }}>
              <span>No activity yet. Try running a test in the Simulator!</span>
            </div>
          ) : (
            <div>
              {recentLogs.map((log) => (
                <div className="activity-row" key={log.id}>
                  <div className="avatar-ring" style={{ width: 30, height: 30 }}>
                    <div className="avatar-inner" style={{ fontSize: 10 }}>
                      {(log.senderUsername || 'U').slice(0, 2).toUpperCase()}
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                      @{log.senderUsername}{' '}
                      <span style={{ fontWeight: 400, color: '#64748b' }}>
                        {log.triggerType === 'comment'
                          ? 'commented'
                          : log.triggerType === 'story_reply'
                            ? 'replied to story'
                            : 'sent DM'}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#7c879d',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      “{log.incomingText}”
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3 }}>
                    <span
                      className={`pill ${
                        log.status === 'sent'
                          ? 'pill-green'
                          : log.status === 'simulated'
                            ? 'pill-blue'
                            : log.status === 'failed'
                              ? 'pill-red'
                              : 'pill-neutral'
                      }`}
                      style={{ padding: '2px 8px', fontSize: 11 }}
                    >
                      {log.status}
                    </span>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatRelative(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Automations Quick List */}
      <div className="card card-pad">
        <div className="card-header">
          <div>
            <h3 className="card-title">Your Automations</h3>
            <p className="card-subtitle">Toggle rules on or off instantly, or create a new keyword flow.</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('automations')}>
              Manage all
            </button>
            <button className="btn btn-primary btn-sm" onClick={onNewRule}>
              New Rule
            </button>
          </div>
        </div>

        <div className="automations-grid">
          {topRules.map((rule) => (
            <div className={`rule-card ${rule.active ? '' : 'paused'}`} key={rule.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a' }}>{rule.name}</div>
                  <div style={{ fontSize: 12, color: '#7c879d', marginTop: 2 }}>
                    {rule.triggerType === 'comment'
                      ? 'Comment → DM'
                      : rule.triggerType === 'story_reply'
                        ? 'Story Reply → DM'
                        : 'DM Keyword → Reply'}{' '}
                    • {rule.triggeredCount || 0} sent
                  </div>
                </div>
                <button
                  type="button"
                  className={`switch ${rule.active ? 'on' : ''}`}
                  onClick={() => onToggleRule(rule)}
                  aria-label={`Toggle ${rule.name}`}
                >
                  <span className="switch-knob" />
                </button>
              </div>
              <div className="kw-list">
                {rule.matchMode === 'any' ? (
                  <span className="kw-chip">ANY MESSAGE</span>
                ) : (
                  (rule.keywords || []).slice(0, 4).map((kw) => (
                    <span className="kw-chip" key={kw}>
                      {kw}
                    </span>
                  ))
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#059669' }}>
                <CheckCircle2 size={13} />
                <span>{rule.active ? 'Listening via webhook' : 'Paused'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
