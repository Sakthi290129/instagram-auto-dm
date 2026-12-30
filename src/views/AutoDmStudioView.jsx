import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Edit3,
  ExternalLink,
  Instagram,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import PhonePreview from '../components/PhonePreview.jsx';
import Tilt3D from '../components/Tilt3D.jsx';

const EMPTY_FORM = {
  name: '',
  triggerType: 'comment',
  matchMode: 'contains',
  keywords: ['LINK'],
  mediaId: 'any',
  publicCommentReply: 'We have sent the link to your direct messages.',
  dmMessage: 'Hello {{username}}, here is the requested link.',
  buttonLabel: 'Open Link',
  buttonUrl: '',
  requireFollow: true,
  gateIntroMessage: 'Hello {{username}}, reply YES to receive the requested link.',
  gateButtonLabel: 'Send Link',
  followPromptMessage:
    'Please follow @{{account}} first, then tap "I Followed" below to unlock the link.',
  followRetryButtonLabel: 'I Followed',
  cooldownHours: 0,
  active: true,
};

function FlowBuilder({ initialRule, media = [], products = [], account, onSyncMedia, onCancel, onSave }) {
  const [syncing, setSyncing] = useState(false);
  const [form, setForm] = useState(() =>
    initialRule
      ? {
          name: initialRule.name || '',
          triggerType: initialRule.triggerType || 'comment',
          matchMode: initialRule.matchMode || 'contains',
          keywords: Array.isArray(initialRule.keywords) ? [...initialRule.keywords] : [],
          mediaId: initialRule.mediaId || 'any',
          publicCommentReply: initialRule.publicCommentReply || '',
          dmMessage: initialRule.dmMessage || '',
          buttonLabel: initialRule.buttonLabel || '',
          buttonUrl: initialRule.buttonUrl || '',
          requireFollow: Boolean(initialRule.requireFollow),
          gateIntroMessage:
            initialRule.gateIntroMessage ||
            'Hey {{username}}! Tap the button below and I will send your link right over.',
          gateButtonLabel: initialRule.gateButtonLabel || 'Send Me The Link',
          followPromptMessage:
            initialRule.followPromptMessage ||
            'Please follow @{{account}} first, then tap "I Followed" below to unlock the link.',
          followRetryButtonLabel: initialRule.followRetryButtonLabel || 'I Followed',
          cooldownHours: Number(initialRule.cooldownHours || 0),
          active: initialRule.active !== false,
        }
      : EMPTY_FORM,
  );
  const [kwInput, setKwInput] = useState('');
  const [previewTab, setPreviewTab] = useState(form.requireFollow ? 'gate' : 'unlocked');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const brandHandle = account?.username || 'sakthieee._';
  const firstKw = form.keywords[0] || 'INFO';

  function addKw() {
    const parts = kwInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...form.keywords];
    for (const p of parts) {
      if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    setForm({ ...form, keywords: next });
    setKwInput('');
  }

  function applyProduct(productId) {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      buttonLabel: p.title.slice(0, 20),
      buttonUrl: p.url,
    }));
  }

  function buildPreviewThread() {
    const render = (s) =>
      (s || '')
        .replace(/\{\{\s*username\s*\}\}/gi, 'follower')
        .replace(/\{\{\s*keyword\s*\}\}/gi, firstKw)
        .replace(/\{\{\s*account\s*\}\}/gi, brandHandle);

    if (previewTab === 'post') {
      return [
        { role: 'note', text: `Comment on @${brandHandle}'s post` },
        { role: 'user', text: form.matchMode === 'any' ? 'Love this!!' : `Can you send ${firstKw}?` },
        ...(form.publicCommentReply
          ? [{ role: 'note', text: `Public reply: “${render(form.publicCommentReply)}”`, highlight: true }]
          : []),
      ];
    }
    if (previewTab === 'gate') {
      return [
        { role: 'note', text: 'Opening DM (Step 1)' },
        {
          role: 'bot',
          text: render(form.gateIntroMessage),
          buttons: [{ type: 'postback', title: form.gateButtonLabel || 'Send Me The Link', payload: 'preview' }],
        },
      ];
    }
    if (previewTab === 'ask') {
      const followBtn = `Follow @${brandHandle}`.length <= 20 ? `Follow @${brandHandle}` : 'Follow Profile';
      return [
        { role: 'user', text: `[Clicked] ${form.gateButtonLabel || 'Send Me The Link'}` },
        { role: 'note', text: 'User not following yet → Follow-Gate triggered' },
        {
          role: 'bot',
          text: render(form.followPromptMessage),
          buttons: [
            { type: 'web_url', title: followBtn, url: `https://instagram.com/${brandHandle}` },
            { type: 'postback', title: form.followRetryButtonLabel || 'I Followed', payload: 'preview_retry' },
          ],
        },
      ];
    }
    return [
      { role: 'note', text: form.requireFollow ? 'Follower verified → Unlocked!' : 'Instant DM Reply' },
      {
        role: 'bot',
        text: render(form.dmMessage),
        buttons:
          form.buttonLabel && form.buttonUrl
            ? [{ type: 'web_url', title: form.buttonLabel, url: form.buttonUrl }]
            : [],
      },
    ];
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(form, initialRule?.id || null);
      onCancel();
    } catch (err) {
      setError(err.message || 'Could not save flow.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingBottom: 86 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
            <ArrowLeft size={14} /> Back to Flows
          </button>
          <div>
            <h2 style={{ fontSize: 19 }}>{initialRule ? 'Edit AutoDM Flow' : 'Create AutoDM Flow'}</h2>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : initialRule ? 'Save Flow' : 'Publish Flow'}
          </button>
        </div>
      </div>

      {error ? <div className="alert alert-red">{error}</div> : null}

      <div className="split-studio">
        {/* Left: Step-by-Step SuperProfile Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Flow Name + Trigger */}
          <div className="builder-step">
            <div className="builder-step-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="step-pill-num">1</span>
                <div>
                  <h3 className="card-title">When this happens</h3>
                  <p className="card-subtitle">Pick your Instagram trigger and target post or reel.</p>
                </div>
              </div>
            </div>

            <div className="field">
              <label className="field-label">Flow name</label>
              <input
                className="input"
                placeholder="e.g. AI Guide Reel → Follow-Gate DM"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="tabs" style={{ width: 'fit-content' }}>
              {[
                ['comment', 'Post / Reel Comment'],
                ['dm_keyword', 'Incoming DM'],
                ['story_reply', 'Story Reply'],
              ].map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  className={`tab-btn ${form.triggerType === key ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, triggerType: key })}
                >
                  {label}
                </button>
              ))}
            </div>

            {form.triggerType === 'comment' ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
                  <div className="field-label" style={{ marginBottom: 0 }}>
                    Choose post or reel ({media.length} synced)
                  </div>
                  {onSyncMedia ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={syncing}
                      onClick={async () => {
                        setSyncing(true);
                        try {
                          await onSyncMedia();
                        } finally {
                          setSyncing(false);
                        }
                      }}
                    >
                      <RefreshCw size={12} /> {syncing ? 'Syncing...' : 'Sync Reels'}
                    </button>
                  ) : null}
                </div>
                <div className="post-picker-grid">
                  <button
                    type="button"
                    className={`post-pick ${form.mediaId === 'any' ? 'selected' : ''}`}
                    onClick={() => setForm({ ...form, mediaId: 'any' })}
                  >
                    <div className="post-pick-thumb" style={{ background: '#141413' }}>
                      <Instagram size={22} />
                    </div>
                    <div className="post-pick-cap">Any Post / Reel</div>
                  </button>
                  {media.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      className={`post-pick ${form.mediaId === m.id ? 'selected' : ''}`}
                      onClick={() => setForm({ ...form, mediaId: m.id })}
                    >
                      <div className="post-pick-thumb" style={{ background: m.accent }}>
                        {m.imageUrl ? <img src={m.imageUrl} alt={m.caption} /> : m.media_type}
                      </div>
                      <div className="post-pick-cap">{m.caption || m.media_type}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Step 2: Keywords */}
          <div className="builder-step">
            <div className="builder-step-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="step-pill-num">2</span>
                <div>
                  <h3 className="card-title">If comment contains</h3>
                  <p className="card-subtitle">Set keywords (case-insensitive) and optional public reply.</p>
                </div>
              </div>
              <select
                className="select"
                style={{ width: 150 }}
                value={form.matchMode}
                onChange={(e) => setForm({ ...form, matchMode: e.target.value })}
              >
                <option value="contains">Contains</option>
                <option value="exact">Exact match</option>
                <option value="any">Any message</option>
              </select>
            </div>

            {form.matchMode !== 'any' ? (
              <div className="field">
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Type keyword (e.g. GUIDE, LINK) and press Enter"
                    value={kwInput}
                    onChange={(e) => setKwInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addKw();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-secondary" onClick={addKw}>
                    <Plus size={14} /> Add
                  </button>
                </div>
                <div className="kw-list" style={{ marginTop: 4 }}>
                  {form.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="kw-chip"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      {kw}
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, keywords: form.keywords.filter((x) => x !== kw) })}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, display: 'grid', color: '#848078' }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {form.triggerType === 'comment' ? (
              <div className="field">
                <label className="field-label">Public comment reply (boosts engagement)</label>
                <input
                  className="input"
                  value={form.publicCommentReply}
                  onChange={(e) => setForm({ ...form, publicCommentReply: e.target.value })}
                  placeholder="Sent it to your DMs! ✨"
                />
              </div>
            ) : null}
          </div>

          {/* Step 3: Follow-Gate */}
          <div className="builder-step">
                <div className="builder-step-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="step-pill-num">
                  3
                </span>
                <div>
                  <h3 className="card-title">Follow verification</h3>
                  <p className="card-subtitle">Verify follower status via the Instagram API before sending the destination link.</p>
                </div>
              </div>
              <button
                type="button"
                className={`switch ${form.requireFollow ? 'on' : ''}`}
                onClick={() => {
                  const next = !form.requireFollow;
                  setForm({ ...form, requireFollow: next });
                  setPreviewTab(next ? 'gate' : 'unlocked');
                }}
              >
                <span className="switch-knob" />
              </button>
            </div>

            {form.requireFollow ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label className="field-label">Opening DM (with unlock button)</label>
                  <input
                    className="input"
                    value={form.gateIntroMessage}
                    onChange={(e) => {
                      setForm({ ...form, gateIntroMessage: e.target.value });
                      setPreviewTab('gate');
                    }}
                  />
                </div>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="field">
                    <label className="field-label">Opening button (max 20 chars)</label>
                    <input
                      className="input"
                      maxLength={20}
                      value={form.gateButtonLabel}
                      onChange={(e) => setForm({ ...form, gateButtonLabel: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Retry button after following</label>
                    <input
                      className="input"
                      maxLength={20}
                      value={form.followRetryButtonLabel}
                      onChange={(e) => setForm({ ...form, followRetryButtonLabel: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label className="field-label">Message if they are NOT following yet</label>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 70 }}
                    value={form.followPromptMessage}
                    onChange={(e) => {
                      setForm({ ...form, followPromptMessage: e.target.value });
                      setPreviewTab('ask');
                    }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* Step 4: Final Reward DM & Link */}
          <div className="builder-step">
            <div className="builder-step-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="step-pill-num">4</span>
                <div>
                  <h3 className="card-title">{form.requireFollow ? 'Unlocked Reward DM' : 'Send DM Reply'}</h3>
                  <p className="card-subtitle">Attach a freebie or link from your Storefront.</p>
                </div>
              </div>
            </div>

            {products.length > 0 ? (
              <div className="field">
                <label className="field-label">Quick-fill from your Products & Freebies</label>
                <select className="select" defaultValue="" onChange={(e) => applyProduct(e.target.value)}>
                  <option value="" disabled>
                    Pick a link or freebie to attach...
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.priceLabel}] {p.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="field-label">DM message</label>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setForm({ ...form, dmMessage: `${form.dmMessage} {{username}}` })}
                  >
                    + {'{{username}}'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setForm({ ...form, dmMessage: `${form.dmMessage} {{keyword}}` })}
                  >
                    + {'{{keyword}}'}
                  </button>
                </div>
              </div>
              <textarea
                className="textarea"
                value={form.dmMessage}
                onChange={(e) => {
                  setForm({ ...form, dmMessage: e.target.value });
                  setPreviewTab('unlocked');
                }}
                required
              />
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="field-label">Button label (optional)</label>
                <input
                  className="input"
                  value={form.buttonLabel}
                  onChange={(e) => setForm({ ...form, buttonLabel: e.target.value })}
                  placeholder="Open Link"
                />
              </div>
              <div className="field">
                <label className="field-label">Destination URL</label>
                <input
                  className="input"
                  value={form.buttonUrl}
                  onChange={(e) => setForm({ ...form, buttonUrl: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label">Per-user cooldown protection</label>
              <select
                className="select"
                value={form.cooldownHours}
                onChange={(e) => setForm({ ...form, cooldownHours: Number(e.target.value) })}
              >
                <option value={0}>No cooldown (reply every eligible trigger)</option>
                <option value={1}>1 hour per user</option>
                <option value={24}>24 hours per user</option>
                <option value={168}>7 days per user</option>
                <option value={720}>30 days per user</option>
              </select>
              <span className="field-hint">Prevents repeat replies when the same account comments multiple times.</span>
            </div>
          </div>
        </div>

        {/* Right: Sticky iPhone Preview with 4 tabs */}
        <div className="sticky-preview card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ textAlign: 'center' }}>
            <h3 className="card-title">Live Flow Preview</h3>
            <p className="card-subtitle">Switch tabs to inspect every step.</p>
          </div>

          <div className="tabs" style={{ alignSelf: 'center' }}>
            {[
              ['post', 'Post'],
              ...(form.requireFollow
                ? [
                    ['gate', 'Step 1'],
                    ['ask', 'Follow'],
                  ]
                : []),
              ['unlocked', 'Reward'],
            ].map(([key, label]) => (
              <button
                type="button"
                key={key}
                className={`tab-btn ${previewTab === key ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 11.75 }}
                onClick={() => setPreviewTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <PhonePreview account={account} thread={buildPreviewThread()} />
        </div>
      </div>

      {/* Always-visible Sticky Bottom Publish Bar (especially helpful on mobile) */}
      <div className="builder-sticky-bar">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving} style={{ minWidth: 160 }}>
          {saving ? 'Publishing...' : initialRule ? 'Save Flow' : 'Publish Flow'}
        </button>
      </div>
    </form>
  );
}

export default function AutoDmStudioView({
  automations,
  media,
  products,
  account,
  builderState,
  onSyncMedia,
  onOpenBuilder,
  onCloseBuilder,
  onSaveRule,
  onDuplicateRule,
  onDeleteRule,
  onToggleRule,
}) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const mediaById = useMemo(() => new Map((media || []).map((m) => [m.id, m])), [media]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return automations.filter((rule) => {
      if (filter === 'active' && !rule.active) return false;
      if (filter === 'follow' && !rule.requireFollow) return false;
      if (['comment', 'dm_keyword', 'story_reply'].includes(filter) && rule.triggerType !== filter) return false;
      if (!q) return true;
      return (
        rule.name.toLowerCase().includes(q) ||
        rule.dmMessage.toLowerCase().includes(q) ||
        (rule.keywords || []).some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [automations, filter, search]);

  if (builderState.open) {
    return (
      <FlowBuilder
        initialRule={builderState.rule}
        media={media}
        products={products}
        account={account}
        onSyncMedia={onSyncMedia}
        onCancel={onCloseBuilder}
        onSave={onSaveRule}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div className="tabs">
          {[
            ['all', 'All Flows'],
            ['comment', 'Comments'],
            ['follow', 'Follow-Gate'],
            ['dm_keyword', 'DMs'],
            ['story_reply', 'Stories'],
            ['active', 'Active'],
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
              placeholder="Search flows..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={() => onOpenBuilder(null)}>
            <Plus size={15} /> New AutoDM
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <Sparkles size={26} />
          <div style={{ fontWeight: 700, color: '#141413' }}>No flows found</div>
          <p style={{ fontSize: 13 }}>Create a Comment-to-DM flow with Follow-Gate to start converting followers.</p>
          <button className="btn btn-primary btn-sm" onClick={() => onOpenBuilder(null)}>
            <Plus size={14} /> Create Flow
          </button>
        </div>
      ) : (
        <div className="automations-grid">
          {filtered.map((rule) => {
            const mediaItem = mediaById.get(rule.mediaId);
            return (
              <Tilt3D className={`flow-card ${rule.active ? '' : 'paused'}`} maxTilt={5} key={rule.id}>
                <div
                  className="flow-card-banner"
                  style={{ background: mediaItem?.accent || 'linear-gradient(135deg, #141413 0%, #4338ca 100%)' }}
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
                      <UserPlus size={11} /> Follow-Gate
                    </span>
                  ) : null}
                </div>

                <div className="flow-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: 15.5 }}>{rule.name}</h3>
                      <div style={{ fontSize: 12, color: '#848078', marginTop: 2 }}>
                        {rule.mediaCaption || 'Any post or reel'}
                      </div>
                    </div>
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
                      <span className="kw-chip">Any message</span>
                    ) : (
                      (rule.keywords || []).map((kw) => (
                        <span className="kw-chip" key={kw}>
                          {kw}
                        </span>
                      ))
                    )}
                  </div>

                  <div className="rule-preview">
                    <div>{rule.dmMessage}</div>
                    {rule.buttonLabel && rule.buttonUrl ? (
                      <div
                        style={{
                          marginTop: 7,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: '#6d28d9',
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
                      paddingTop: 8,
                      borderTop: '1px solid #f1eee8',
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#52504b' }}>
                      {rule.triggeredCount || 0} DMs sent
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-btn" title="Edit flow" onClick={() => onOpenBuilder(rule)}>
                        <Edit3 size={14} />
                      </button>
                      <button type="button" className="icon-btn" title="Duplicate" onClick={() => onDuplicateRule(rule)}>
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
              </Tilt3D>
            );
          })}
        </div>
      )}
    </div>
  );
}
