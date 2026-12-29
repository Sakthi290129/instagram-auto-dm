import React from 'react';
import {
  ArrowRight,
  ExternalLink,
  FlaskConical,
  LayoutTemplate,
  MousePointerClick,
  Package,
  Send,
  Sparkles,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';

function WeeklyChart({ series = [] }) {
  const maxVal = Math.max(1, ...series.map((d) => d.count));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 185, paddingTop: 18 }}>
      {series.map((day) => {
        const pct = Math.max(8, Math.round((day.count / maxVal) * 100));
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
            <span style={{ fontSize: 11.5, fontWeight: 600, color: '#52504b' }}>{day.count}</span>
            <div
              title={`${day.date}: ${day.count} DMs`}
              style={{
                width: '100%',
                maxWidth: 44,
                height: `${pct}%`,
                borderRadius: '11px 11px 5px 5px',
                background:
                  day.count > 0
                    ? 'linear-gradient(180deg, #141413 0%, #3f3d39 100%)'
                    : '#ece8e0',
                transition: 'height 0.25s ease',
              }}
            />
            <span style={{ fontSize: 11.5, color: '#848078', fontWeight: 500 }}>{day.label}</span>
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
  bioPage,
  media = [],
  analytics,
  automations,
  logs,
  onNavigate,
  onNewRule,
  onToggleRule,
}) {
  const recentLogs = logs.slice(0, 5);
  const topRules = automations.slice(0, 3);
  const bioPath = `/p/${bioPage?.handle || 'creator'}`;
  const mediaById = new Map(media.map((m) => [m.id, m]));

  return (
    <div>
      {/* Creator Hero Banner */}
      <div className="creator-hero">
        <div className="hero-left">
          <div className="avatar-ring" style={{ width: 64, height: 64 }}>
            <div className="avatar-inner" style={{ fontSize: 20 }}>
              {account?.profilePictureUrl ? (
                <img src={account.profilePictureUrl} alt={account.username} />
              ) : (
                (account?.username || 'SA').slice(0, 2).toUpperCase()
              )}
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <span className={`pill ${account?.mode === 'live' ? 'pill-green' : 'pill-amber'}`}>
                <span className="pill-dot" />
                {account?.mode === 'live' ? 'Instagram Live' : 'Demo Mode'}
              </span>
              {account?.followersCount ? (
                <span className="pill pill-neutral">
                  {Number(account.followersCount).toLocaleString()} followers
                </span>
              ) : null}
            </div>
            <h2 style={{ fontSize: 24, marginBottom: 4 }}>
              Hey, @{account?.username || 'creator'} ✨
            </h2>
            <p style={{ fontSize: 13.75, color: '#52504b', lineHeight: 1.45 }}>
              Turn comments & DMs into followers, leads, and clicks from one clean creator studio.
            </p>
          </div>
        </div>

        <div className="hero-actions">
          <a href={bioPath} target="_blank" rel="noreferrer" className="btn btn-secondary">
            <ExternalLink size={14} /> Open Bio Page
          </a>
          <button className="btn btn-primary" onClick={onNewRule}>
            <Zap size={14} /> New AutoDM
          </button>
        </div>
      </div>

      {/* SuperProfile Quick Actions */}
      <div className="quick-grid">
        <button className="quick-tile" onClick={onNewRule}>
          <div className="quick-icon" style={{ background: '#f3e8ff', color: '#6d28d9' }}>
            <Zap size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Create AutoDM</div>
            <div style={{ fontSize: 11.75, color: '#848078' }}>Comment → Follow-Gate</div>
          </div>
        </button>

        <button className="quick-tile" onClick={() => onNavigate('bio')}>
          <div className="quick-icon" style={{ background: '#fce7f3', color: '#db2777' }}>
            <LayoutTemplate size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Edit Link-in-Bio</div>
            <div style={{ fontSize: 11.75, color: '#848078' }}>Themes & storefront</div>
          </div>
        </button>

        <button className="quick-tile" onClick={() => onNavigate('products')}>
          <div className="quick-icon" style={{ background: '#ffedd5', color: '#ea580c' }}>
            <Package size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Freebies & Links</div>
            <div style={{ fontSize: 11.75, color: '#848078' }}>Attach to AutoDM</div>
          </div>
        </button>

        <button className="quick-tile" onClick={() => onNavigate('simulator')}>
          <div className="quick-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <FlaskConical size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>Test Simulator</div>
            <div style={{ fontSize: 11.75, color: '#848078' }}>Click buttons live</div>
          </div>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Auto-DMs Sent</span>
            <div className="stat-icon" style={{ background: '#f1eee8', color: '#141413' }}>
              <Send size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalDmsSent ?? 0}</div>
          <div className="stat-meta">{analytics?.activeRules ?? 0} active flows running</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Follows Unlocked</span>
            <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <UserCheck size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.followVerified ?? 0}</div>
          <div className="stat-meta">{analytics?.followAsked ?? 0} asked to follow first</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Bio Store Clicks</span>
            <div className="stat-icon" style={{ background: '#f3e8ff', color: '#6d28d9' }}>
              <MousePointerClick size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalBioClicks ?? 0}</div>
          <div className="stat-meta">{analytics?.bioProfileViews ?? 0} profile views</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Audience & Leads</span>
            <div className="stat-icon" style={{ background: '#fce7f3', color: '#db2777' }}>
              <Users size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalLeads ?? 0}</div>
          <div className="stat-meta">{analytics?.replyRate ?? 0}% webhook match rate</div>
        </div>
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid-2-wide">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Automated DM Growth (7 Days)</h3>
              <p className="card-subtitle">Live webhook deliveries & simulator test triggers.</p>
            </div>
            <span className="pill pill-neutral">
              <Sparkles size={11} /> Live
            </span>
          </div>
          <WeeklyChart series={analytics?.dailySeries || []} />
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Interactions</h3>
              <p className="card-subtitle">Comments, DMs & Follow-Gate unlocks</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('logs')}>
              All logs <ArrowRight size={13} />
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 12px' }}>
              <span>No interactions yet. Run a test in the Simulator!</span>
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
                    <div style={{ fontSize: 13, fontWeight: 600 }}>@{log.senderUsername}</div>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#848078',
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
                          : log.status === 'follow_required'
                            ? 'pill-amber'
                            : log.status === 'simulated'
                              ? 'pill-violet'
                              : log.status === 'failed'
                                ? 'pill-red'
                                : 'pill-neutral'
                      }`}
                      style={{ padding: '2px 8px', fontSize: 10.5 }}
                    >
                      {log.status === 'follow_required' ? 'follow gate' : log.status}
                    </span>
                    <span style={{ fontSize: 10.5, color: '#9c978f' }}>{formatRelative(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top AutoDM Flows */}
      <div className="card card-pad">
        <div className="card-header">
          <div>
            <h3 className="card-title">Active AutoDM Flows</h3>
            <p className="card-subtitle">Manage your top Instagram reply automations.</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('automations')}>
            Open AutoDM Studio <ArrowRight size={13} />
          </button>
        </div>

        <div className="automations-grid">
          {topRules.map((rule) => {
            const mediaItem = mediaById.get(rule.mediaId);
            return (
              <div className={`flow-card ${rule.active ? '' : 'paused'}`} key={rule.id}>
                <div
                  className="flow-card-banner"
                  style={{ background: mediaItem?.accent || 'linear-gradient(135deg, #6d28d9, #db2777)' }}
                >
                  {mediaItem?.imageUrl ? <img src={mediaItem.imageUrl} alt={rule.name} /> : null}
                  <span className="pill" style={{ background: 'rgba(20,20,19,0.72)', color: '#fff' }}>
                    {rule.triggerType === 'comment'
                      ? 'Post Comment'
                      : rule.triggerType === 'story_reply'
                        ? 'Story Reply'
                        : 'DM Keyword'}
                  </span>
                  {rule.requireFollow ? (
                    <span className="pill" style={{ background: '#ecfdf5', color: '#047857' }}>
                      Follow-Gate
                    </span>
                  ) : null}
                </div>
                <div className="flow-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{rule.name}</div>
                    <button
                      type="button"
                      className={`switch ${rule.active ? 'on' : ''}`}
                      onClick={() => onToggleRule(rule)}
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
                  <div style={{ fontSize: 12.5, color: '#848078', marginTop: 'auto' }}>
                    <strong style={{ color: '#141413' }}>{rule.triggeredCount || 0}</strong> DMs sent
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
