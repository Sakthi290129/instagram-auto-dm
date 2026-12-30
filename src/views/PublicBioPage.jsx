import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BadgeCheck, CheckCircle2, Globe, Instagram, Youtube } from 'lucide-react';
import { api } from '../api.js';

export default function PublicBioPage() {
  const [data, setData] = useState(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  const showBackButton =
    window.location.search.includes('from=studio') ||
    (typeof document !== 'undefined' &&
      document.referrer &&
      document.referrer.startsWith(window.location.origin));

  useEffect(() => {
    api.getBio().then(setData).catch(() => {});
    api.trackBioView().catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="bio-stage theme-editorial public-bio-shell">
        <div style={{ color: '#848078', fontSize: 14 }}>Loading creator page...</div>
      </div>
    );
  }

  const bio = data.bioPage || {};
  const account = data.account;
  const products = (data.products || []).filter((p) => p.visibleInBio !== false);
  const theme = bio.theme || 'editorial';
  const igHandle = account?.username || bio.handle || 'creator';

  async function handleOptin(e) {
    e.preventDefault();
    setError('');
    try {
      await api.submitLeadOptin(email);
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setError(err.message);
    }
  }

  function handleProductClick(p) {
    api.trackProductClick(p.id).catch(() => {});
  }

  function handleBack() {
    if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  }

  return (
    <div className={`bio-stage theme-${theme} public-bio-shell`} style={{ position: 'relative' }}>
      {showBackButton ? (
        <button
          type="button"
          onClick={handleBack}
          className="btn btn-secondary btn-sm"
          style={{
            position: 'fixed',
            top: 16,
            left: 16,
            zIndex: 20,
            borderRadius: 999,
            background: theme === 'obsidian' ? 'rgba(24,24,27,0.88)' : 'rgba(255,255,255,0.92)',
            color: theme === 'obsidian' ? '#fafafa' : '#0f172a',
            borderColor: theme === 'obsidian' ? 'rgba(255,255,255,0.18)' : '#d1d5db',
            backdropFilter: 'blur(10px)',
          }}
        >
          <ArrowLeft size={14} /> Back
        </button>
      ) : null}

      <div className="public-bio-inner">
        <div className="avatar-ring" style={{ width: 92, height: 92 }}>
          <div className="avatar-inner" style={{ fontSize: 28 }}>
            {account?.profilePictureUrl ? (
              <img src={account.profilePictureUrl} alt={bio.displayName} />
            ) : (
              (bio.displayName || igHandle).slice(0, 2).toUpperCase()
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 22, fontWeight: 800 }}>
            {bio.displayName || igHandle}
            {bio.verified ? <BadgeCheck size={20} color={theme === 'obsidian' ? '#fafafa' : '#0f172a'} /> : null}
          </div>
          <div style={{ fontSize: 13.5, opacity: 0.68, marginTop: 2 }}>@{igHandle}</div>
          {bio.tagline ? (
            <p style={{ fontSize: 14.5, opacity: 0.8, marginTop: 8, lineHeight: 1.5, maxWidth: 360 }}>
              {bio.tagline}
            </p>
          ) : null}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <a
            href={`https://instagram.com/${encodeURIComponent(igHandle)}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm"
            style={{
              background: theme === 'obsidian' ? '#fafafa' : '#141413',
              color: theme === 'obsidian' ? '#141413' : '#fff',
              borderRadius: 999,
              padding: '8px 16px',
            }}
          >
            <Instagram size={14} /> Follow on Instagram
          </a>
          {bio.youtubeUrl ? (
            <a href={bio.youtubeUrl} target="_blank" rel="noreferrer" className="icon-btn" style={{ borderRadius: 999 }}>
              <Youtube size={15} />
            </a>
          ) : null}
          {bio.websiteUrl ? (
            <a href={bio.websiteUrl} target="_blank" rel="noreferrer" className="icon-btn" style={{ borderRadius: 999 }}>
              <Globe size={15} />
            </a>
          ) : null}
        </div>

        {bio.showEmailCapture ? (
          <form
            className="bio-link-card"
            onSubmit={handleOptin}
            style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10, padding: 16 }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, textAlign: 'center' }}>
              {bio.emailCaptureTitle || 'Get weekly creator drops'}
            </div>
            {subscribed ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#059669', fontSize: 13, fontWeight: 600 }}>
                <CheckCircle2 size={16} /> You're subscribed!
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{ color: '#141413' }}
                />
                <button
                  type="submit"
                  className="btn btn-sm"
                  style={{
                    background: theme === 'obsidian' ? '#fafafa' : '#141413',
                    color: theme === 'obsidian' ? '#141413' : '#fff',
                  }}
                >
                  {bio.emailCaptureCta || 'Join Free'}
                </button>
              </div>
            )}
            {error ? <div style={{ color: '#dc2626', fontSize: 12, textAlign: 'center' }}>{error}</div> : null}
          </form>
        ) : null}

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {products.map((p) => (
            <a
              key={p.id}
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className="bio-link-card"
              onClick={() => handleProductClick(p)}
            >
              <div className="bio-link-icon" style={{ background: p.accent }}>
                {(p.category || 'LK').slice(0, 2)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 700 }}>{p.title}</div>
                {p.subtitle ? (
                  <div style={{ fontSize: 12.25, opacity: 0.68, marginTop: 2 }}>{p.subtitle}</div>
                ) : null}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '4px 9px',
                    borderRadius: 999,
                    background: theme === 'obsidian' ? 'rgba(255,255,255,0.14)' : '#f1eee8',
                  }}
                >
                  {p.priceLabel}
                </span>
                <ArrowUpRight size={15} style={{ opacity: 0.55 }} />
              </div>
            </a>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            window.location.href = '/';
          }}
          style={{
            marginTop: 22,
            fontSize: 11.5,
            opacity: 0.55,
            color: 'inherit',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            letterSpacing: '0.02em',
            fontWeight: 600,
          }}
        >
          {showBackButton ? '← Back to PulseDM Studio' : `@${igHandle}`}
        </button>
      </div>
    </div>
  );
}
