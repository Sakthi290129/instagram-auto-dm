import React from 'react';
import Tilt3D from '../components/Tilt3D.jsx';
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
              className={day.count > 0 ? 'bar-3d' : ''}
              title={`${day.date}: ${day.count} DMs`}
              style={{
                width: '100%',
                maxWidth: 44,
                height: `${pct}%`,
                borderRadius: '11px 11px 5px 5px',
                background:
                  day.count > 0
                    ? 'linear-gradient(180deg, #0f172a 0%, #334155 100%)'
                    : '#e5e7eb',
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
      <Tilt3D className="creator-hero" maxTilt={3} scale={1.005}>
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
              <span className={`pill ${account?.mode === 'live' ? 'pill-green' : 'pill-neutral'}`}>
                <span className="pill-dot" />
                {account?.mode === 'live' ? 'Instagram Connected' : 'Not Connected'}
              </span>
              {account?.followersCount ? (
                <span className="pill pill-neutral">
                  {Number(account.followersCount).toLocaleString()} followers
                </span>
              ) : null}
            </div>
            <h2 style={{ fontSize: 23, marginBottom: 4 }}>
              {account ? `@${account.username}` : 'Instagram Automation'}
            </h2>
            <p style={{ fontSize: 13.75, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Real-time overview of automated direct messages, follow verifications, and profile link activity.
            </p>
          </div>
        </div>

        <div className="hero-actions">
          <a href={`${bioPath}?from=studio`} className="btn btn-secondary">
            <ExternalLink size={14} /> View Bio Page
          </a>
          <button className="btn btn-primary" onClick={onNewRule}>
            <Zap size={14} /> New Automation
          </button>
        </div>
      </Tilt3D>

      {/* Quick Actions */}
      <div className="quick-grid">
        <Tilt3D as="button" className="quick-tile" maxTilt={8} onClick={onNewRule}>
          <div className="quick-icon" style={{ background: '#f1f5f9', color: '#0f172a' }}>
            <Zap size={17} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Create Automation</div>
            <div style={{ fontSize: 11.75, color: 'var(--text-muted)' }}>Comment and follow rules</div>
          </div>
        </Tilt3D>

        <Tilt3D as="button" className="quick-tile" maxTilt={8} onClick={() => onNavigate('bio')}>
          <div className="quick-icon" style={{ background: '#f1f5f9', color: '#0f172a' }}>
            <LayoutTemplate size={17} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Edit Bio Page</div>
            <div style={{ fontSize: 11.75, color: 'var(--text-muted)' }}>Profile and appearance</div>
          </div>
        </Tilt3D>

        <Tilt3D as="button" className="quick-tile" maxTilt={8} onClick={() => onNavigate('products')}>
          <div className="quick-icon" style={{ background: '#f1f5f9', color: '#0f172a' }}>
            <Package size={17} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Links & Products</div>
            <div style={{ fontSize: 11.75, color: 'var(--text-muted)' }}>Manage destination links</div>
          </div>
        </Tilt3D>

        <Tilt3D as="button" className="quick-tile" maxTilt={8} onClick={() => onNavigate('audience')}>
          <div className="quick-icon" style={{ background: '#f1f5f9', color: '#0f172a' }}>
            <Users size={17} />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Audience</div>
            <div style={{ fontSize: 11.75, color: 'var(--text-muted)' }}>Contacts and subscribers</div>
          </div>
        </Tilt3D>
      </div>

      {/* KPI Strip */}
      <div className="stats-grid">
        <Tilt3D className="stat-card" maxTilt={8}>
          <div className="stat-top">
            <span className="stat-label">Auto-DMs Sent</span>
            <div className="stat-icon" style={{ background: '#f1eee8', color: '#141413' }}>
              <Send size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalDmsSent ?? 0}</div>
          <div className="stat-meta">{analytics?.activeRules ?? 0} active flows running</div>
        </Tilt3D>

        <Tilt3D className="stat-card" maxTilt={8}>
          <div className="stat-top">
            <span className="stat-label">Follows Unlocked</span>
            <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <UserCheck size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.followVerified ?? 0}</div>
          <div className="stat-meta">{analytics?.followAsked ?? 0} asked to follow first</div>
        </Tilt3D>

        <Tilt3D className="stat-card" maxTilt={8}>
          <div className="stat-top">
            <span className="stat-label">Bio Store Clicks</span>
            <div className="stat-icon" style={{ background: '#f3e8ff', color: '#6d28d9' }}>
              <MousePointerClick size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalBioClicks ?? 0}</div>
          <div className="stat-meta">{analytics?.bioProfileViews ?? 0} profile views</div>
        </Tilt3D>

        <Tilt3D className="stat-card" maxTilt={8}>
          <div className="stat-top">
            <span className="stat-label">Audience & Leads</span>
            <div className="stat-icon" style={{ background: '#fce7f3', color: '#db2777' }}>
              <Users size={16} />
            </div>
          </div>
          <div className="stat-value">{analytics?.totalLeads ?? 0}</div>
          <div className="stat-meta">{analytics?.replyRate ?? 0}% webhook match rate</div>
        </Tilt3D>
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid-2-wide">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Direct Message Activity (7 Days)</h3>
              <p className="card-subtitle">Verified automated messages sent via Instagram API.</p>
            </div>
            <span className="pill pill-neutral">Live Data</span>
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

      {/* Conversion Funnel */}
      <div className="card card-pad" style={{ marginBottom: 22 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Automation Conversion Funnel</h3>
            <p className="card-subtitle">Live progression from incoming comments to verified deliveries.</p>
          </div>
        </div>
        {(() => {
          const f = analytics?.funnel || { comments: 0, followPrompts: 0, verified: 0, delivered: 0 };
          const max = Math.max(1, f.comments, f.delivered, f.followPrompts, f.verified);
          const rows = [
            { label: 'Comments Received', value: f.comments },
            { label: 'Follow Verifications Triggered', value: f.followPrompts },
            { label: 'Followers Verified', value: f.verified },
            { label: 'Automated Messages Delivered', value: f.delivered },
          ];
          return (
            <div className="funnel-list">
              {rows.map((row) => {
                const pct = row.value > 0 ? Math.max(6, Math.round((row.value / max) * 100)) : 0;
                return (
                  <div className="funnel-row" key={row.label}>
                    <div className="funnel-meta">
                      <span>{row.label}</span>
                      <strong style={{ color: 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                        {row.value}
                      </strong>
                    </div>
                    <div className="funnel-track">
                      <div className="funnel-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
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

        {topRules.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 16px' }}>
            <span style={{ fontSize: 13.5 }}>No active automations yet. Create your first rule to begin responding automatically.</span>
            <button className="btn btn-primary btn-sm" onClick={onNewRule}>
              New Automation
            </button>
          </div>
        ) : (
        <div className="automations-grid">
          {topRules.map((rule) => {
            const mediaItem = mediaById.get(rule.mediaId);
            return (
              <Tilt3D className={`flow-card ${rule.active ? '' : 'paused'}`} maxTilt={5} key={rule.id}>
                <div
                  className="flow-card-banner"
                  style={{ background: mediaItem?.accent || 'linear-gradient(135deg, #0f172a, #334155)' }}
                >
                  {mediaItem?.imageUrl ? <img src={mediaItem.imageUrl} alt={rule.name} /> : null}
                  <span className="pill" style={{ background: 'rgba(15,23,42,0.78)', color: '#fff' }}>
                    {rule.triggerType === 'comment'
                      ? 'Post Comment'
                      : rule.triggerType === 'story_reply'
                        ? 'Story Reply'
                        : 'DM Keyword'}
                  </span>
                  {rule.requireFollow ? (
                    <span className="pill" style={{ background: '#ecfdf5', color: '#047857' }}>
                      Follow Required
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
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 'auto' }}>
                    <strong style={{ color: 'var(--text)' }}>{rule.triggeredCount || 0}</strong> messages sent
                  </div>
                </div>
              </Tilt3D>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
}
