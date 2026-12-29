import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Instagram,
  LogOut,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

function CopyField({ label, value, onCopy }) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      <div className="copy-row">
        <code>{value}</code>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy(value, label)}>
          <Copy size={13} /> Copy
        </button>
      </div>
    </div>
  );
}

export default function ConnectView({
  account,
  media,
  configStatus,
  onConnectLive,
  onConnectToken,
  onConnectDemo,
  onRefreshToken,
  onSyncMedia,
  onDisconnect,
  notify,
}) {
  const [busy, setBusy] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [accountIdInput, setAccountIdInput] = useState('');

  async function handleTokenSubmit(e) {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setBusy(true);
    try {
      await onConnectToken({
        accessToken: tokenInput.trim(),
        accountId: accountIdInput.trim(),
      });
      setTokenInput('');
      setAccountIdInput('');
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied to clipboard`);
    } catch {
      notify('Could not copy automatically — please select and copy.', true);
    }
  }

  async function runAction(fn) {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  const readinessItems = [
    { label: 'META_APP_ID configured in .env', ok: Boolean(configStatus?.metaAppIdSet) },
    { label: 'META_APP_SECRET configured in .env', ok: Boolean(configStatus?.metaAppSecretSet) },
    { label: 'WEBHOOK_VERIFY_TOKEN configured in .env', ok: Boolean(configStatus?.webhookVerifyTokenSet) },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="grid-2">
        {/* Account Connection Card */}
        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <h3 className="card-title">Instagram Account</h3>
              <p className="card-subtitle">Official Instagram API with Instagram Login (no Facebook Page needed).</p>
            </div>
            {account ? (
              <span className={`pill ${account.mode === 'live' ? 'pill-green' : 'pill-amber'}`}>
                <span className="pill-dot" />
                {account.mode === 'live' ? 'Live' : 'Demo'}
              </span>
            ) : (
              <span className="pill pill-neutral">Disconnected</span>
            )}
          </div>

          {account ? (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: 14,
                  background: '#f6f7fb',
                  borderRadius: 14,
                  border: '1px solid #e5e8f0',
                }}
              >
                <div className="avatar-ring" style={{ width: 52, height: 52 }}>
                  <div className="avatar-inner" style={{ fontSize: 16 }}>
                    {account.profilePictureUrl ? (
                      <img src={account.profilePictureUrl} alt={account.username} />
                    ) : (
                      account.username.slice(0, 2).toUpperCase()
                    )}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>@{account.username}</div>
                  <div style={{ fontSize: 12.5, color: '#64748b' }}>
                    {account.accountType} • {Number(account.followersCount || 0).toLocaleString()} followers •{' '}
                    {media.length} synced posts
                  </div>
                  <div style={{ fontSize: 11.5, color: '#7c879d', marginTop: 3 }}>
                    Token expires:{' '}
                    {account.tokenExpiresAt
                      ? new Date(account.tokenExpiresAt).toLocaleDateString()
                      : 'Never (System-User Token)'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => runAction(onSyncMedia)}
                >
                  <RefreshCw size={13} /> Sync Posts
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => runAction(onRefreshToken)}
                >
                  <ShieldCheck size={13} /> Refresh Token
                </button>
                {account.mode !== 'live' ? (
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => runAction(onConnectLive)}
                  >
                    <Instagram size={13} /> Switch to Live OAuth
                  </button>
                ) : null}
                <button
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={() => runAction(onDisconnect)}
                  style={{ marginLeft: 'auto' }}
                >
                  <LogOut size={13} /> Disconnect
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="alert alert-amber">
                Connect your Instagram Professional (Creator or Business) account via Meta OAuth, or try the Demo
                Account right away.
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" disabled={busy} onClick={() => runAction(onConnectLive)}>
                  <Instagram size={16} /> Connect with Instagram
                </button>
                <button className="btn btn-secondary" disabled={busy} onClick={() => runAction(onConnectDemo)}>
                  Use Demo Account
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="field-label" style={{ marginBottom: 8 }}>
              Required OAuth Scopes
            </div>
            <div className="kw-list">
              {(
                configStatus?.requiredScopes || [
                  'instagram_business_basic',
                  'instagram_business_manage_comments',
                  'instagram_business_manage_messages',
                ]
              ).map((scope) => (
                <code key={scope} style={{ fontSize: 11.5 }}>
                  {scope}
                </code>
              ))}
            </div>
          </div>
        </div>

        {/* Meta Config Status & URLs */}
        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h3 className="card-title">Meta Developer App Configuration</h3>
            <p className="card-subtitle">Copy these endpoints into your Meta App Dashboard.</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {readinessItems.map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  fontSize: 13,
                  color: item.ok ? '#065f46' : '#475569',
                }}
              >
                {item.ok ? (
                  <CheckCircle2 size={16} color="#10b981" />
                ) : (
                  <XCircle size={16} color="#94a3b8" />
                )}
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <CopyField
            label="OAuth Redirect URI"
            value={configStatus?.redirectUri || 'http://localhost:3001/api/auth/instagram/callback'}
            onCopy={handleCopy}
          />
          <CopyField
            label="Webhook Callback URL (use ngrok / HTTPS domain in live mode)"
            value={configStatus?.webhookUrl || 'http://localhost:3001/webhooks/instagram'}
            onCopy={handleCopy}
          />
          <div className="field-hint">
            Copy <code>.env.example</code> to <code>.env</code> inside <code>instagram-auto-dm/</code>, add your Meta
            App ID, App Secret, and Verify Token, then restart the server.
          </div>
        </div>
      </div>

      {/* Quick Connect with Generated Access Token (Single Account) */}
      <form className="card card-pad" onSubmit={handleTokenSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h3 className="card-title">Quick Connect with Generated Token (Recommended for Personal Use)</h3>
          <p className="card-subtitle">
            In Meta Dashboard → <strong>2. Generate access tokens</strong>, add your Instagram account, generate a
            token, and paste it here — PulseDM automatically detects your account, syncs posts, and subscribes webhooks.
          </p>
        </div>
        <div className="grid-2" style={{ gap: 12 }}>
          <div className="field">
            <label className="field-label">Generated Access Token</label>
            <input
              className="input"
              type="password"
              placeholder="Paste your Meta access token here..."
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field-label">Instagram Account ID (optional)</label>
            <input
              className="input"
              placeholder="Auto-detected if left blank"
              value={accountIdInput}
              onChange={(e) => setAccountIdInput(e.target.value)}
            />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !tokenInput.trim()}>
            <ShieldCheck size={14} /> {busy ? 'Connecting...' : 'Connect Account with Token'}
          </button>
          <span className="field-hint">Stored locally in server/data/db.json and never sent back to the browser.</span>
        </div>
      </form>

      {/* Synced Posts Grid */}
      {media.length > 0 ? (
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Synced Posts & Reels</h3>
              <p className="card-subtitle">Select any of these posts inside your Comment-to-DM rules.</p>
            </div>
          </div>
          <div className="media-grid">
            {media.map((m) => (
              <div className="media-tile" key={m.id}>
                <div className="media-thumb" style={{ background: m.accent }}>
                  {m.imageUrl ? <img src={m.imageUrl} alt={m.caption} /> : null}
                  <span
                    style={{
                      position: 'relative',
                      background: 'rgba(15,23,42,0.55)',
                      padding: '2px 7px',
                      borderRadius: 6,
                      width: 'fit-content',
                    }}
                  >
                    {m.media_type}
                  </span>
                  {typeof m.comments_count === 'number' ? (
                    <span
                      style={{
                        position: 'relative',
                        background: 'rgba(15,23,42,0.55)',
                        padding: '2px 7px',
                        borderRadius: 6,
                        width: 'fit-content',
                      }}
                    >
                      {m.comments_count} comments
                    </span>
                  ) : null}
                </div>
                <div className="media-body">
                  {(m.caption || '').slice(0, 74)}
                  {(m.caption || '').length > 74 ? '...' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Step-by-step Setup Guide */}
      <div className="card card-pad">
        <div style={{ marginBottom: 8 }}>
          <h3 className="card-title">How to Go Live with Your Real Instagram Account</h3>
          <p className="card-subtitle">Follow these 5 steps once — then any Comment or DM triggers real Auto-DMs.</p>
        </div>

        <div>
          <div className="setup-step">
            <div className="step-num">1</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Switch Instagram to a Professional account</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                In Instagram app → Settings → Account type and tools → Switch to Creator or Business account.
              </div>
            </div>
          </div>

          <div className="setup-step">
            <div className="step-num">2</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Create a Meta App & add the Instagram product</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                Go to <code>developers.facebook.com/apps</code> → Create App → select Instagram API with Instagram
                Login. Copy your Instagram App ID & App Secret into <code>.env</code>.
              </div>
            </div>
          </div>

          <div className="setup-step">
            <div className="step-num">3</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Add your OAuth Redirect URI</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                Paste the OAuth Redirect URI shown above into Business Login Settings in your Meta App Dashboard.
              </div>
            </div>
          </div>

          <div className="setup-step">
            <div className="step-num">4</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Expose HTTPS & subscribe Webhooks</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                Use <code>ngrok http 3001</code> (or deploy to Render/Railway). Set the Webhook Callback URL to{' '}
                <code>https://your-domain/webhooks/instagram</code> and subscribe to <code>comments</code>,{' '}
                <code>messages</code>, and <code>messaging_postbacks</code> (required for Follow-Gate buttons).
              </div>
            </div>
          </div>

          <div className="setup-step">
            <div className="step-num">5</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Click “Connect with Instagram”</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                Approve the 3 scopes. PulseDM automatically exchanges the code for a 60-day long-lived token, syncs
                your posts, and starts replying automatically.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
