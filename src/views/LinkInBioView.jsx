import React, { useEffect, useState } from 'react';
import { BadgeCheck, Copy, ExternalLink, Globe, Instagram, Save, Youtube } from 'lucide-react';
import { api } from '../api.js';

const THEMES = [
  { key: 'editorial', label: 'Warm Editorial', bar: 'linear-gradient(135deg, #faf7f2, #e9e2d5)' },
  { key: 'pure', label: 'Minimal Pure', bar: '#ffffff' },
  { key: 'obsidian', label: 'Obsidian Dark', bar: 'linear-gradient(135deg, #27272a, #09090b)' },
  { key: 'sunset', label: 'Sunset Glow', bar: 'linear-gradient(135deg, #fff1eb, #fce7f3, #ede9fe)' },
];

export default function LinkInBioView({ bioPage, products, account, onSaved, onNavigate, notify }) {
  const [form, setForm] = useState(bioPage || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (bioPage) setForm(bioPage);
  }, [bioPage]);

  const liveUrl = `${window.location.origin}/p/${form.handle || 'creator'}`;
  const visibleProducts = (products || []).filter((p) => p.visibleInBio !== false);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await api.saveBio(form);
      onSaved?.(data.bioPage);
      notify('Link-in-Bio page saved!');
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(liveUrl);
      notify('Bio link copied!');
    } catch {
      notify('Could not copy automatically.', true);
    }
  }

  return (
    <div className="split-studio">
      <form style={{ display: 'flex', flexDirection: 'column', gap: 16 }} onSubmit={handleSave}>
        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h3 className="card-title">Your Public Bio Link</h3>
              <p className="card-subtitle">Put this link in your Instagram bio — clicks are tracked live.</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={copyLink}>
                <Copy size={13} /> Copy URL
              </button>
              <a href={`/p/${form.handle || 'creator'}`} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                <ExternalLink size={13} /> Open Live
              </a>
            </div>
          </div>
          <div className="copy-row">
            <code>{liveUrl}</code>
          </div>
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="card-title">Profile Details</h3>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label">Display name</label>
              <input
                className="input"
                value={form.displayName || ''}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Page URL handle</label>
              <input
                className="input"
                value={form.handle || ''}
                onChange={(e) => setForm({ ...form, handle: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label className="field-label">Bio tagline</label>
            <textarea
              className="textarea"
              style={{ minHeight: 72 }}
              value={form.tagline || ''}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>Show verified badge</div>
              <div style={{ fontSize: 12, color: '#848078' }}>Displays a sleek verification check next to your name.</div>
            </div>
            <button
              type="button"
              className={`switch ${form.verified ? 'on' : ''}`}
              onClick={() => setForm({ ...form, verified: !form.verified })}
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 className="card-title">Aesthetic Theme</h3>
          <div className="theme-swatch-grid">
            {THEMES.map((t) => (
              <button
                type="button"
                key={t.key}
                className={`theme-swatch ${form.theme === t.key ? 'active' : ''}`}
                onClick={() => setForm({ ...form, theme: t.key })}
              >
                <div className="theme-swatch-bar" style={{ background: t.bar }} />
                <span style={{ fontSize: 12, fontWeight: 600 }}>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 className="card-title">Email Lead Capture Block</h3>
              <p className="card-subtitle">Collect subscriber emails straight into your Audience & Leads CRM.</p>
            </div>
            <button
              type="button"
              className={`switch ${form.showEmailCapture ? 'on' : ''}`}
              onClick={() => setForm({ ...form, showEmailCapture: !form.showEmailCapture })}
            >
              <span className="switch-knob" />
            </button>
          </div>
          {form.showEmailCapture ? (
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="field-label">Headline</label>
                <input
                  className="input"
                  value={form.emailCaptureTitle || ''}
                  onChange={(e) => setForm({ ...form, emailCaptureTitle: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">Button label</label>
                <input
                  className="input"
                  value={form.emailCaptureCta || ''}
                  onChange={(e) => setForm({ ...form, emailCaptureCta: e.target.value })}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 className="card-title">Storefront Links & Freebies ({visibleProducts.length})</h3>
              <p className="card-subtitle">Manage which digital products appear on your bio page.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('products')}>
              Manage Products
            </button>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label">YouTube URL (optional)</label>
              <input
                className="input"
                placeholder="https://youtube.com/@..."
                value={form.youtubeUrl || ''}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field-label">Website URL (optional)</label>
              <input
                className="input"
                placeholder="https://..."
                value={form.websiteUrl || ''}
                onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Bio Page'}
          </button>
        </div>
      </form>

      {/* Sticky Live Bio Mobile Preview */}
      <div className="sticky-preview">
        <div style={{ textAlign: 'center', marginBottom: 10, fontSize: 12.5, fontWeight: 600, color: '#52504b' }}>
          Live Mobile Preview
        </div>
        <div className="phone-frame">
          <div className="phone-notch" />
          <div className="phone-screen" style={{ minHeight: 540 }}>
            <div className={`bio-stage theme-${form.theme || 'editorial'}`}>
              <div className="avatar-ring" style={{ width: 68, height: 68 }}>
                <div className="avatar-inner" style={{ fontSize: 20 }}>
                  {account?.profilePictureUrl ? (
                    <img src={account.profilePictureUrl} alt={form.displayName} />
                  ) : (
                    (form.displayName || 'CR').slice(0, 2).toUpperCase()
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 17, fontWeight: 800 }}>
                  {form.displayName || 'Creator'}
                  {form.verified ? <BadgeCheck size={16} color="#6d28d9" /> : null}
                </div>
                <div style={{ fontSize: 12, opacity: 0.72, marginTop: 4, lineHeight: 1.45, maxWidth: 235 }}>
                  {form.tagline}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, opacity: 0.78 }}>
                <Instagram size={15} />
                {form.youtubeUrl ? <Youtube size={15} /> : null}
                {form.websiteUrl ? <Globe size={15} /> : null}
              </div>

              {form.showEmailCapture ? (
                <div className="bio-link-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
                    {form.emailCaptureTitle || 'Join my newsletter'}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: form.theme === 'obsidian' ? '#fafafa' : '#141413',
                      color: form.theme === 'obsidian' ? '#141413' : '#fff',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {form.emailCaptureCta || 'Join Free'}
                  </div>
                </div>
              ) : null}

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 9 }}>
                {visibleProducts.map((p) => (
                  <div className="bio-link-card" key={p.id}>
                    <div className="bio-link-icon" style={{ background: p.accent }}>
                      {(p.category || 'LK').slice(0, 2)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.title}
                      </div>
                      <div style={{ fontSize: 10.5, opacity: 0.65, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.subtitle || p.category}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: form.theme === 'obsidian' ? 'rgba(255,255,255,0.14)' : '#f1eee8',
                      }}
                    >
                      {p.priceLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
