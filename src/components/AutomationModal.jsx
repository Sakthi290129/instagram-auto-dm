import React, { useEffect, useState } from 'react';
import { X, Plus } from 'lucide-react';
import PhonePreview from './PhonePreview.jsx';

const EMPTY_FORM = {
  name: '',
  triggerType: 'comment',
  matchMode: 'contains',
  keywords: ['INFO'],
  mediaId: 'any',
  publicCommentReply: 'Just sent you a DM! Check your inbox ✨',
  dmMessage: 'Hey {{username}}! Thanks for reaching out about "{{keyword}}" — here is the link you asked for.',
  buttonLabel: '',
  buttonUrl: '',
  requireFollow: false,
  gateIntroMessage: 'Hey {{username}}! Tap the button below and I will send your link right over.',
  gateButtonLabel: 'Send Me The Link',
  followPromptMessage:
    'Quick step before I send it 🙌 Please follow @{{account}} first, then tap "I Followed" below!',
  followRetryButtonLabel: 'I Followed',
  active: true,
};

export default function AutomationModal({ open, initialRule, media = [], account, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [keywordInput, setKeywordInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setKeywordInput('');
    if (initialRule) {
      setForm({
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
          'Quick step before I send it 🙌 Please follow @{{account}} first, then tap "I Followed" below!',
        followRetryButtonLabel: initialRule.followRetryButtonLabel || 'I Followed',
        active: initialRule.active !== false,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialRule]);

  if (!open) return null;

  function addKeyword() {
    const parts = keywordInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...form.keywords];
    for (const p of parts) {
      if (!next.some((existing) => existing.toLowerCase() === p.toLowerCase())) {
        next.push(p);
      }
    }
    setForm({ ...form, keywords: next });
    setKeywordInput('');
  }

  function removeKeyword(kw) {
    setForm({ ...form, keywords: form.keywords.filter((k) => k !== kw) });
  }

  function insertVar(token) {
    setForm((prev) => ({
      ...prev,
      dmMessage: `${prev.dmMessage}${prev.dmMessage && !prev.dmMessage.endsWith(' ') ? ' ' : ''}${token}`,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(form, initialRule?.id || null);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save automation.');
    } finally {
      setSaving(false);
    }
  }

  const firstKw = form.keywords[0] || 'INFO';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-head">
          <div>
            <h3 style={{ fontSize: 17 }}>{initialRule ? 'Edit Automation' : 'New Auto-DM Automation'}</h3>
            <p className="card-subtitle">Configure your trigger, keywords, and instant Instagram DM reply.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {error ? <div className="alert alert-red">{error}</div> : null}

            <div className="field">
              <label className="field-label">Automation name</label>
              <input
                className="input"
                placeholder="e.g. Reel Comment → Send Free Guide"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="field-label">Trigger type</label>
                <select
                  className="select"
                  value={form.triggerType}
                  onChange={(e) => setForm({ ...form, triggerType: e.target.value })}
                >
                  <option value="comment">Comment on Post / Reel</option>
                  <option value="dm_keyword">Incoming DM Keyword</option>
                  <option value="story_reply">Story Reply</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label">Keyword match mode</label>
                <select
                  className="select"
                  value={form.matchMode}
                  onChange={(e) => setForm({ ...form, matchMode: e.target.value })}
                >
                  <option value="contains">Contains keyword</option>
                  <option value="exact">Exact match</option>
                  <option value="any">Any message / comment</option>
                </select>
              </div>
            </div>

            {form.triggerType === 'comment' ? (
              <div className="field">
                <label className="field-label">Target post or reel</label>
                <select
                  className="select"
                  value={form.mediaId}
                  onChange={(e) => setForm({ ...form, mediaId: e.target.value })}
                >
                  <option value="any">Any post or reel</option>
                  {media.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.media_type}] {(m.caption || m.id).slice(0, 56)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {form.matchMode !== 'any' ? (
              <div className="field">
                <label className="field-label">Trigger keywords</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Type a keyword (e.g. GUIDE) and press Enter"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addKeyword();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-secondary" onClick={addKeyword}>
                    <Plus size={15} /> Add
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
                        onClick={() => removeKeyword(kw)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'grid',
                          color: '#64748b',
                        }}
                        aria-label={`Remove ${kw}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="field-label">DM reply message</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => insertVar('{{username}}')}>
                    + {'{{username}}'}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => insertVar('{{keyword}}')}>
                    + {'{{keyword}}'}
                  </button>
                </div>
              </div>
              <textarea
                className="textarea"
                value={form.dmMessage}
                onChange={(e) => setForm({ ...form, dmMessage: e.target.value })}
                placeholder="Write the DM your follower will receive instantly..."
                required
              />
            </div>

            {form.triggerType === 'comment' ? (
              <div className="field">
                <label className="field-label">Public comment reply (optional)</label>
                <input
                  className="input"
                  value={form.publicCommentReply}
                  onChange={(e) => setForm({ ...form, publicCommentReply: e.target.value })}
                  placeholder="e.g. Just sent it to your DMs! Check your inbox ✨"
                />
                <span className="field-hint">Helps boost post engagement by replying under the comment too.</span>
              </div>
            ) : null}

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="field-label">Link label (optional)</label>
                <input
                  className="input"
                  value={form.buttonLabel}
                  onChange={(e) => setForm({ ...form, buttonLabel: e.target.value })}
                  placeholder="e.g. Open Free Guide"
                />
              </div>
              <div className="field">
                <label className="field-label">Link URL (optional)</label>
                <input
                  className="input"
                  value={form.buttonUrl}
                  onChange={(e) => setForm({ ...form, buttonUrl: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>

            {/* Follow-Gate (Ask to follow before unlocking) */}
            <div
              style={{
                border: '1px solid #e5e8f0',
                background: '#f8f9fc',
                borderRadius: 12,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                    Require Follow Before Unlocking
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    When they click the button, check if they follow you. If not, ask them to follow first!
                  </div>
                </div>
                <button
                  type="button"
                  className={`switch ${form.requireFollow ? 'on' : ''}`}
                  onClick={() => setForm({ ...form, requireFollow: !form.requireFollow })}
                  aria-label="Toggle follow gate"
                >
                  <span className="switch-knob" />
                </button>
              </div>

              {form.requireFollow ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="field">
                    <label className="field-label">Step 1: Intro message with button</label>
                    <input
                      className="input"
                      value={form.gateIntroMessage}
                      onChange={(e) => setForm({ ...form, gateIntroMessage: e.target.value })}
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label className="field-label">Step 1 button (max 20 chars)</label>
                      <input
                        className="input"
                        maxLength={20}
                        value={form.gateButtonLabel}
                        onChange={(e) => setForm({ ...form, gateButtonLabel: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Retry button (max 20 chars)</label>
                      <input
                        className="input"
                        maxLength={20}
                        value={form.followRetryButtonLabel}
                        onChange={(e) => setForm({ ...form, followRetryButtonLabel: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label className="field-label">If NOT following yet — ask to follow message</label>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 68 }}
                      value={form.followPromptMessage}
                      onChange={(e) => setForm({ ...form, followPromptMessage: e.target.value })}
                    />
                    <span className="field-hint">
                      Use {'{{account}}'} for your handle. Adds a Follow button + “{form.followRetryButtonLabel}”
                      check button automatically.
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#475569', textAlign: 'center' }}>
              {form.requireFollow ? 'Step 1 — Follow-Gate Preview' : 'Live DM Preview'}
            </div>
            <PhonePreview
              account={account}
              triggerType={form.triggerType}
              senderUsername="maya.creates"
              incomingText={
                form.matchMode === 'any'
                  ? 'Hey, love this!'
                  : form.triggerType === 'comment'
                    ? `Please send the ${firstKw}!`
                    : `Hey can I get ${firstKw}?`
              }
              dmMessage={form.requireFollow ? form.gateIntroMessage : form.dmMessage}
              publicCommentReply={form.publicCommentReply}
              buttonLabel={form.buttonLabel}
              buttonUrl={form.buttonUrl}
              requireFollow={form.requireFollow}
              gateButtonLabel={form.gateButtonLabel}
              keyword={firstKw}
            />
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : initialRule ? 'Save Changes' : 'Create Automation'}
          </button>
        </div>
      </form>
    </div>
  );
}
