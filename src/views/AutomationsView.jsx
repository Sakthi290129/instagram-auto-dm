import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  ExternalLink,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';

const TRIGGER_LABELS = {
  comment: { label: 'Comment → DM', cls: 'pill-pink', icon: MessageSquare },
  dm_keyword: { label: 'DM Keyword', cls: 'pill-blue', icon: Send },
  story_reply: { label: 'Story Reply', cls: 'pill-amber', icon: Sparkles },
};

export default function AutomationsView({
  automations,
  onNewRule,
  onEditRule,
  onDuplicateRule,
  onDeleteRule,
  onToggleRule,
}) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return automations.filter((rule) => {
      if (filter === 'active' && !rule.active) return false;
      if (filter === 'paused' && rule.active) return false;
      if (['comment', 'dm_keyword', 'story_reply'].includes(filter) && rule.triggerType !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        rule.name.toLowerCase().includes(q) ||
        rule.dmMessage.toLowerCase().includes(q) ||
        (rule.keywords || []).some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [automations, filter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
            ['comment', 'Comment-to-DM'],
            ['dm_keyword', 'DM Keywords'],
            ['story_reply', 'Story Replies'],
            ['active', 'Active'],
            ['paused', 'Paused'],
          ].map(([key, label]) => (
            <button
              key={key}
              className={`tab-btn ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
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
              placeholder="Search rules or keywords..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={onNewRule}>
            <Plus size={15} /> New Automation
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <Sparkles size={26} />
          <div style={{ fontWeight: 600, color: '#0f172a' }}>No automations match your filter</div>
          <p style={{ fontSize: 13 }}>Create a new Comment-to-DM or Keyword rule to start replying automatically.</p>
          <button className="btn btn-primary btn-sm" onClick={onNewRule} style={{ marginTop: 4 }}>
            <Plus size={14} /> Create Automation
          </button>
        </div>
      ) : (
        <div className="automations-grid">
          {filtered.map((rule) => {
            const meta = TRIGGER_LABELS[rule.triggerType] || TRIGGER_LABELS.comment;
            const Icon = meta.icon;
            return (
              <div className={`rule-card ${rule.active ? '' : 'paused'}`} key={rule.id}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className={`pill ${meta.cls}`} style={{ width: 'fit-content' }}>
                        <Icon size={12} /> {meta.label}
                      </span>
                      {rule.requireFollow ? (
                        <span className="pill pill-green" style={{ width: 'fit-content', fontSize: 11 }}>
                          Follow-Gate
                        </span>
                      ) : null}
                    </div>
                    <h3 style={{ fontSize: 15.5, color: '#0f172a' }}>{rule.name}</h3>
                    <span style={{ fontSize: 12, color: '#7c879d' }}>
                      Target: {rule.mediaCaption || 'Any post'}
                    </span>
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

                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: '#7c879d', marginBottom: 6 }}>
                    MATCHES ({rule.matchMode.toUpperCase()})
                  </div>
                  <div className="kw-list">
                    {rule.matchMode === 'any' ? (
                      <span className="kw-chip">Any incoming message</span>
                    ) : (
                      (rule.keywords || []).map((kw) => (
                        <span key={kw} className="kw-chip">
                          {kw}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="rule-preview">
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#7c879d', marginBottom: 4 }}>DM REPLY</div>
                  <div>{rule.dmMessage}</div>
                  {rule.buttonLabel && rule.buttonUrl ? (
                    <div
                      style={{
                        marginTop: 8,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: '#2563eb',
                      }}
                    >
                      <ExternalLink size={11} /> {rule.buttonLabel}
                    </div>
                  ) : null}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 'auto',
                    paddingTop: 6,
                    borderTop: '1px solid #f1f3f8',
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>
                    {rule.triggeredCount || 0} DMs sent
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit"
                      onClick={() => onEditRule(rule)}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Duplicate"
                      onClick={() => onDuplicateRule(rule)}
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete"
                      onClick={() => onDeleteRule(rule)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
