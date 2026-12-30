import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SAMPLE_MEDIA,
  generateId,
  initStore,
  isSupabaseEnabled,
  loadDb,
  sanitizeAccount,
  saveDb,
} from './store.js';
import {
  FB_GRAPH_BASE,
  GRAPH_VERSION,
  IG_GRAPH_BASE,
  REQUIRED_SCOPES,
  isSafeHttpUrl,
  processIncomingEvent,
  processPostbackEvent,
  subscribeAccountWebhooks,
} from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 3001);
const APP_URL = process.env.APP_URL || 'http://localhost:5173';
const PUBLIC_URL = process.env.PUBLIC_URL || `http://localhost:${PORT}`;
const META_APP_ID = process.env.META_APP_ID || '';
const META_APP_SECRET = process.env.META_APP_SECRET || '';
const META_CONFIG_ID = process.env.META_CONFIG_ID || '';
const IG_REDIRECT_URI = process.env.IG_REDIRECT_URI || `${PUBLIC_URL}/api/auth/instagram/callback`;
const WEBHOOK_VERIFY_TOKEN = process.env.WEBHOOK_VERIFY_TOKEN || 'pulsedm_verify_token_change_me';

const app = express();
app.use(cors());

// Preserve raw body buffer for Meta X-Hub-Signature-256 verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

function getConfigStatus() {
  return {
    metaAppIdSet: Boolean(META_APP_ID),
    metaAppSecretSet: Boolean(META_APP_SECRET),
    metaConfigIdSet: Boolean(META_CONFIG_ID),
    redirectUri: IG_REDIRECT_URI,
    webhookUrl: `${PUBLIC_URL}/webhooks/instagram`,
    webhookVerifyTokenSet: Boolean(process.env.WEBHOOK_VERIFY_TOKEN),
    graphVersion: GRAPH_VERSION,
    requiredScopes: REQUIRED_SCOPES,
    liveOAuthReady: Boolean(META_APP_ID && META_APP_SECRET),
    loginMode: META_CONFIG_ID ? 'unified_login' : 'instagram_or_direct_token',
    storageMode: isSupabaseEnabled() ? 'supabase' : 'local_json',
  };
}

function verifyWebhookSignature(req) {
  if (!META_APP_SECRET) return true; // Skip signature verification when running unconfigured locally
  const sigHeader = req.get('x-hub-signature-256') || '';
  if (!sigHeader.startsWith('sha256=')) return false;
  const expected = `sha256=${crypto
    .createHmac('sha256', META_APP_SECRET)
    .update(req.rawBody || Buffer.alloc(0))
    .digest('hex')}`;
  const sigBuf = Buffer.from(sigHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

async function fetchLiveMedia(accessToken, accountId = 'me', apiHost = 'graph.facebook.com') {
  const base = apiHost === 'graph.instagram.com' ? IG_GRAPH_BASE : FB_GRAPH_BASE;
  const fields = 'id,caption,media_type,permalink,timestamp,thumbnail_url,media_url,comments_count';
  const res = await fetch(
    `${base}/${encodeURIComponent(accountId)}/media?fields=${encodeURIComponent(
      fields,
    )}&limit=25&access_token=${encodeURIComponent(accessToken)}`,
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Failed to fetch media (HTTP ${res.status})`);
  }
  const palette = [
    'linear-gradient(135deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)',
    'linear-gradient(135deg, #515BD4 0%, #8134AF 50%, #DD2A7B 100%)',
    'linear-gradient(135deg, #0EA5E9 0%, #6366F1 55%, #A855F7 100%)',
    'linear-gradient(135deg, #F97316 0%, #EC4899 60%, #9333EA 100%)',
  ];
  return (data.data || []).map((item, idx) => ({
    id: item.id,
    media_type: item.media_type || 'IMAGE',
    caption: item.caption || 'Instagram post',
    permalink: item.permalink || '',
    timestamp: item.timestamp || new Date().toISOString(),
    comments_count: typeof item.comments_count === 'number' ? item.comments_count : undefined,
    imageUrl: item.thumbnail_url || item.media_url || null,
    accent: palette[idx % palette.length],
  }));
}

async function resolveInstagramAccountFromToken(accessToken, providedAccountId = '') {
  // 1. If user explicitly supplied IG Account ID, verify on graph.facebook.com first
  if (providedAccountId) {
    const res = await fetch(
      `${FB_GRAPH_BASE}/${encodeURIComponent(
        providedAccountId,
      )}?fields=id,username,name,profile_picture_url,followers_count,media_count&access_token=${encodeURIComponent(
        accessToken,
      )}`,
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.id) {
      return { apiHost: 'graph.facebook.com', profile: data, expiresInSec: null };
    }
  }

  // 2. Unified Login (System-User Access Token): check assigned Instagram accounts
  const assignedRes = await fetch(
    `${FB_GRAPH_BASE}/me/assigned_instagram_accounts?fields=id,username,name,profile_picture_url,followers_count,media_count&access_token=${encodeURIComponent(
      accessToken,
    )}`,
  );
  const assignedData = await assignedRes.json().catch(() => ({}));
  if (assignedRes.ok && Array.isArray(assignedData.data) && assignedData.data.length > 0) {
    return { apiHost: 'graph.facebook.com', profile: assignedData.data[0], expiresInSec: null };
  }

  // 3. Fallback: Classic Instagram User Access Token on graph.instagram.com/me
  const igRes = await fetch(
    `${IG_GRAPH_BASE}/me?fields=user_id,username,name,account_type,profile_picture_url,followers_count,media_count&access_token=${encodeURIComponent(
      accessToken,
    )}`,
  );
  const igData = await igRes.json().catch(() => ({}));
  if (igRes.ok && (igData.user_id || igData.id)) {
    return {
      apiHost: 'graph.instagram.com',
      profile: { ...igData, id: String(igData.user_id || igData.id) },
      expiresInSec: 60 * 24 * 60 * 60,
    };
  }

  const hint =
    assignedData?.error?.message ||
    igData?.error?.message ||
    'Could not find an assigned Instagram account for this token.';
  throw new Error(`${hint} (If using Unified Login, select your Instagram account or enter its ID manually.)`);
}

function redirectToApp(res, query) {
  const base = fs.existsSync(DIST_DIR) && process.env.NODE_ENV === 'production' ? '' : APP_URL;
  res.redirect(`${base}/connect${query}`);
}

// Health & config
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pulsedm', time: new Date().toISOString() });
});

app.get('/api/config/status', (_req, res) => {
  res.json(getConfigStatus());
});

// Connected Instagram Account
app.get('/api/account', (_req, res) => {
  const db = loadDb();
  res.json({ account: sanitizeAccount(db.account) });
});

app.post('/api/auth/demo', (_req, res) => {
  const db = loadDb();
  const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();
  db.account = {
    id: 'demo_178414000000',
    username: 'yourbrand.studio',
    name: 'Your Brand Studio',
    accountType: 'BUSINESS',
    followersCount: 14820,
    mediaCount: SAMPLE_MEDIA.length,
    profilePictureUrl: null,
    mode: 'demo',
    connectedAt: new Date().toISOString(),
    tokenExpiresAt: expiresAt,
    scopes: REQUIRED_SCOPES,
    accessToken: null,
  };
  db.media = SAMPLE_MEDIA;
  saveDb(db);
  res.json({ account: sanitizeAccount(db.account), media: db.media });
});

// Direct Single-Account Connection (paste generated Meta token from Step 2)
app.post('/api/auth/token', async (req, res) => {
  const accessToken = String(req.body?.accessToken || '').trim();
  const providedAccountId = String(req.body?.accountId || '').trim();
  if (!accessToken) {
    return res.status(400).json({ error: 'Paste your generated Meta access token.' });
  }

  try {
    const resolved = await resolveInstagramAccountFromToken(accessToken, providedAccountId);
    const { apiHost, profile, expiresInSec } = resolved;
    const igId = String(profile.id || profile.user_id);

    let media = [];
    try {
      media = await fetchLiveMedia(accessToken, igId, apiHost);
    } catch {
      media = [];
    }

    const accountObj = {
      id: igId,
      username: profile.username || 'instagram_user',
      name: profile.name || profile.username || 'Instagram Account',
      accountType: profile.account_type || 'BUSINESS',
      followersCount: Number(profile.followers_count || 0),
      mediaCount: Number(profile.media_count || media.length),
      profilePictureUrl: profile.profile_picture_url || null,
      mode: 'live',
      apiHost,
      connectedAt: new Date().toISOString(),
      tokenExpiresAt: expiresInSec ? new Date(Date.now() + expiresInSec * 1000).toISOString() : null,
      scopes: REQUIRED_SCOPES,
      accessToken,
    };

    let webhookSubscribed = false;
    let webhookNote = '';
    try {
      await subscribeAccountWebhooks({ account: accountObj });
      webhookSubscribed = true;
    } catch (subErr) {
      webhookNote = subErr.message;
    }

    const db = loadDb();
    db.account = accountObj;
    db.media = media;
    saveDb(db);

    res.json({
      account: sanitizeAccount(db.account),
      media,
      webhookSubscribed,
      webhookNote,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not validate access token.' });
  }
});

app.get('/api/auth/instagram/url', (_req, res) => {
  if (!META_APP_ID || !META_APP_SECRET) {
    return res.status(400).json({
      error:
        'META_APP_ID and META_APP_SECRET are not set in .env yet. For a personal single-account setup, paste your generated token in "Quick Connect with Access Token" on the Connect Account page!',
    });
  }

  const db = loadDb();
  const state = crypto.randomBytes(18).toString('hex');
  db.oauthStates[state] = Date.now();
  for (const [k, ts] of Object.entries(db.oauthStates)) {
    if (Date.now() - ts > 15 * 60 * 1000) delete db.oauthStates[k];
  }
  saveDb(db);

  // Meta Unified Login (preferred for all new apps with META_CONFIG_ID)
  if (META_CONFIG_ID) {
    const authUrl = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
    authUrl.searchParams.set('client_id', META_APP_ID);
    authUrl.searchParams.set('config_id', META_CONFIG_ID);
    authUrl.searchParams.set('redirect_uri', IG_REDIRECT_URI);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('state', state);
    return res.json({ url: authUrl.toString() });
  }

  // Fallback legacy Instagram Login
  const authUrl = new URL('https://www.instagram.com/oauth/authorize');
  authUrl.searchParams.set('enable_fb_login', '0');
  authUrl.searchParams.set('force_authentication', '1');
  authUrl.searchParams.set('client_id', META_APP_ID);
  authUrl.searchParams.set('redirect_uri', IG_REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', REQUIRED_SCOPES.join(','));
  authUrl.searchParams.set('state', state);

  res.json({ url: authUrl.toString() });
});

app.get('/api/auth/instagram/callback', async (req, res) => {
  const { code, state, error, error_description: errorDescription } = req.query;

  if (error) {
    return redirectToApp(res, `?error=${encodeURIComponent(String(errorDescription || error))}`);
  }
  if (!code || !state) {
    return redirectToApp(res, `?error=${encodeURIComponent('Missing authorization code or state')}`);
  }

  const db = loadDb();
  if (!db.oauthStates[String(state)]) {
    return redirectToApp(res, `?error=${encodeURIComponent('Invalid or expired OAuth state')}`);
  }
  delete db.oauthStates[String(state)];
  saveDb(db);

  try {
    let accessToken = '';
    let apiHost = 'graph.facebook.com';
    let expiresInSec = null;

    if (META_CONFIG_ID) {
      // Unified Login token exchange (returns Business Integration System-User token — never expires!)
      const tokenRes = await fetch(
        `${FB_GRAPH_BASE}/oauth/access_token?client_id=${encodeURIComponent(
          META_APP_ID,
        )}&redirect_uri=${encodeURIComponent(IG_REDIRECT_URI)}&client_secret=${encodeURIComponent(
          META_APP_SECRET,
        )}&code=${encodeURIComponent(String(code))}`,
      );
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData?.error?.message || 'Failed to exchange Unified Login code');
      }
      accessToken = tokenData.access_token;
      apiHost = 'graph.facebook.com';
    } else {
      // Legacy Instagram Login exchange
      const form = new URLSearchParams();
      form.set('client_id', META_APP_ID);
      form.set('client_secret', META_APP_SECRET);
      form.set('grant_type', 'authorization_code');
      form.set('redirect_uri', IG_REDIRECT_URI);
      form.set('code', String(code));

      const tokenRes = await fetch('https://api.instagram.com/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData?.error_message || 'Failed to exchange code for access token');
      }

      const longRes = await fetch(
        `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(
          META_APP_SECRET,
        )}&access_token=${encodeURIComponent(tokenData.access_token)}`,
      );
      const longData = await longRes.json().catch(() => ({}));
      accessToken = longData.access_token || tokenData.access_token;
      expiresInSec = Number(longData.expires_in || 3600);
      apiHost = 'graph.instagram.com';
    }

    const resolved = await resolveInstagramAccountFromToken(accessToken);
    const profile = resolved.profile;
    const igId = String(profile.id || profile.user_id);

    let media = [];
    try {
      media = await fetchLiveMedia(accessToken, igId, resolved.apiHost || apiHost);
    } catch {
      media = [];
    }

    const accountObj = {
      id: igId,
      username: profile.username || 'instagram_user',
      name: profile.name || profile.username || 'Instagram Account',
      accountType: profile.account_type || 'BUSINESS',
      followersCount: Number(profile.followers_count || 0),
      mediaCount: Number(profile.media_count || media.length),
      profilePictureUrl: profile.profile_picture_url || null,
      mode: 'live',
      apiHost: resolved.apiHost || apiHost,
      connectedAt: new Date().toISOString(),
      tokenExpiresAt: expiresInSec ? new Date(Date.now() + expiresInSec * 1000).toISOString() : null,
      scopes: REQUIRED_SCOPES,
      accessToken,
    };

    try {
      await subscribeAccountWebhooks({ account: accountObj });
    } catch {
      // Non-fatal during OAuth callback; user can re-trigger from Connect page
    }

    const updatedDb = loadDb();
    updatedDb.account = accountObj;
    updatedDb.media = media;
    saveDb(updatedDb);

    return redirectToApp(res, '?connected=1');
  } catch (err) {
    return redirectToApp(res, `?error=${encodeURIComponent(err.message || 'OAuth failed')}`);
  }
});

app.post('/api/auth/refresh', async (_req, res) => {
  const db = loadDb();
  if (!db.account) {
    return res.status(400).json({ error: 'No account connected' });
  }
  if (db.account.mode === 'demo') {
    db.account.tokenExpiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();
    saveDb(db);
    return res.json({ account: sanitizeAccount(db.account), refreshed: true });
  }
  try {
    const refreshRes = await fetch(
      `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(
        db.account.accessToken,
      )}`,
    );
    const data = await refreshRes.json().catch(() => ({}));
    if (!refreshRes.ok || !data.access_token) {
      throw new Error(data?.error?.message || 'Token refresh failed');
    }
    db.account.accessToken = data.access_token;
    db.account.tokenExpiresAt = new Date(Date.now() + Number(data.expires_in || 5184000) * 1000).toISOString();
    saveDb(db);
    res.json({ account: sanitizeAccount(db.account), refreshed: true });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.post('/api/auth/disconnect', (_req, res) => {
  const db = loadDb();
  db.account = null;
  db.media = [];
  saveDb(db);
  res.json({ ok: true });
});

let lastMediaSyncAt = 0;

async function syncMediaSilently() {
  const db = loadDb();
  if (!db.account?.mode || db.account.mode !== 'live' || !db.account.accessToken) return { ok: false, reason: 'not_live' };
  try {
    const fresh = await fetchLiveMedia(db.account.accessToken, db.account.id, db.account.apiHost || 'graph.facebook.com');
    lastMediaSyncAt = Date.now();
    const prevIds = (db.media || []).map((m) => m.id).join(',');
    const nextIds = fresh.map((m) => m.id).join(',');
    const changed = prevIds !== nextIds || (db.media || []).length !== fresh.length;
    db.media = fresh;
    db.account.mediaCount = fresh.length;
    if (changed) saveDb(db);
    return { ok: true, count: fresh.length, changed };
  } catch (err) {
    lastMediaSyncAt = Date.now(); // Back off before retrying to avoid hammering Meta API
    console.warn('Auto media sync skipped:', err.message);
    return { ok: false, reason: err.message };
  }
}

// Media (auto-syncs when stale > 2 min, falls back gracefully to cached posts)
app.get('/api/media', async (req, res) => {
  const db = loadDb();
  const forceSync = req.query.sync === '1';
  const stale = Date.now() - lastMediaSyncAt > 2 * 60 * 1000;

  if (db.account?.mode === 'live' && db.account.accessToken && (forceSync || db.media.length === 0 || stale)) {
    try {
      const fresh = await fetchLiveMedia(db.account.accessToken, db.account.id, db.account.apiHost || 'graph.facebook.com');
      lastMediaSyncAt = Date.now();
      db.media = fresh;
      db.account.mediaCount = fresh.length;
      saveDb(db);
    } catch (err) {
      lastMediaSyncAt = Date.now();
      if (forceSync) {
        return res.status(502).json({ error: err.message, media: db.media });
      }
      // Graceful fallback for automatic background/page-load refreshes
    }
  }

  res.json({ media: db.media || [], lastSyncedAt: lastMediaSyncAt || null });
});

// Automations CRUD
function validateAutomationBody(body, mediaList) {
  const name = String(body.name || '').trim();
  const triggerType = ['comment', 'dm_keyword', 'story_reply'].includes(body.triggerType)
    ? body.triggerType
    : 'comment';
  const matchMode = ['contains', 'exact', 'any'].includes(body.matchMode) ? body.matchMode : 'contains';
  const keywords = Array.isArray(body.keywords)
    ? body.keywords.map((k) => String(k || '').trim()).filter(Boolean).slice(0, 20)
    : String(body.keywords || '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 20);
  const dmMessage = String(body.dmMessage || '').trim();
  const publicCommentReply = String(body.publicCommentReply || '').trim();
  const buttonLabel = String(body.buttonLabel || '').trim();
  const buttonUrl = String(body.buttonUrl || '').trim();
  const mediaId = String(body.mediaId || 'any').trim() || 'any';
  const requireFollow = Boolean(body.requireFollow);
  const gateIntroMessage = String(body.gateIntroMessage || '').trim();
  const gateButtonLabel = String(body.gateButtonLabel || '').trim() || 'Send Me The Link';
  const followPromptMessage = String(body.followPromptMessage || '').trim();
  const followRetryButtonLabel = String(body.followRetryButtonLabel || '').trim() || 'I Followed';
  const cooldownHours = Math.max(0, Math.min(720, Number(body.cooldownHours || 0)));

  if (!name) return { error: 'Automation name is required.' };
  if (!dmMessage) return { error: 'DM reply message is required.' };
  if (matchMode !== 'any' && keywords.length === 0) {
    return { error: 'Add at least one trigger keyword, or switch match mode to Any.' };
  }
  if (buttonUrl && !isSafeHttpUrl(buttonUrl)) {
    return { error: 'Button URL must start with https:// or http://.' };
  }

  let mediaCaption = 'Any post or reel';
  if (triggerType === 'dm_keyword') mediaCaption = 'Any incoming DM';
  else if (triggerType === 'story_reply') mediaCaption = 'Any story reply';
  else if (mediaId !== 'any') {
    const found = (mediaList || []).find((m) => m.id === mediaId);
    mediaCaption = found ? found.caption.slice(0, 64) : mediaId;
  }

  return {
    value: {
      name,
      triggerType,
      matchMode,
      keywords: matchMode === 'any' ? [] : keywords,
      mediaId: triggerType === 'comment' ? mediaId : 'any',
      mediaCaption,
      publicCommentReply: triggerType === 'comment' ? publicCommentReply : '',
      dmMessage,
      buttonLabel,
      buttonUrl,
      requireFollow,
      gateIntroMessage:
        gateIntroMessage ||
        'Hey {{username}}! Tap the button below and I will send your link right over.',
      gateButtonLabel: gateButtonLabel.slice(0, 20),
      followPromptMessage:
        followPromptMessage ||
        'Quick step before I send it! Please follow @{{account}} first, then tap "I Followed" below.',
      followRetryButtonLabel: followRetryButtonLabel.slice(0, 20),
      cooldownHours,
    },
  };
}

app.get('/api/automations', (_req, res) => {
  const db = loadDb();
  res.json({ automations: db.automations });
});

app.post('/api/automations', (req, res) => {
  const db = loadDb();
  const check = validateAutomationBody(req.body || {}, db.media);
  if (check.error) return res.status(400).json({ error: check.error });

  const now = new Date().toISOString();
  const created = {
    id: generateId('auto'),
    ...check.value,
    active: req.body?.active !== false,
    triggeredCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.automations.unshift(created);
  saveDb(db);
  res.status(201).json({ automation: created });
});

app.put('/api/automations/:id', (req, res) => {
  const db = loadDb();
  const idx = db.automations.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Automation not found.' });

  const check = validateAutomationBody(req.body || {}, db.media);
  if (check.error) return res.status(400).json({ error: check.error });

  db.automations[idx] = {
    ...db.automations[idx],
    ...check.value,
    active: typeof req.body?.active === 'boolean' ? req.body.active : db.automations[idx].active,
    updatedAt: new Date().toISOString(),
  };
  saveDb(db);
  res.json({ automation: db.automations[idx] });
});

app.patch('/api/automations/:id', (req, res) => {
  const db = loadDb();
  const rule = db.automations.find((a) => a.id === req.params.id);
  if (!rule) return res.status(404).json({ error: 'Automation not found.' });

  if (typeof req.body?.active === 'boolean') {
    rule.active = req.body.active;
  }
  rule.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ automation: rule });
});

app.delete('/api/automations/:id', (req, res) => {
  const db = loadDb();
  const before = db.automations.length;
  db.automations = db.automations.filter((a) => a.id !== req.params.id);
  if (db.automations.length === before) {
    return res.status(404).json({ error: 'Automation not found.' });
  }
  saveDb(db);
  res.json({ ok: true });
});

// Logs & Analytics
app.get('/api/logs', (req, res) => {
  const db = loadDb();
  const statusFilter = String(req.query.status || '').toLowerCase();
  const q = String(req.query.q || '').trim().toLowerCase();

  let logs = db.logs;
  if (statusFilter && statusFilter !== 'all') {
    logs = logs.filter((l) => l.status === statusFilter);
  }
  if (q) {
    logs = logs.filter(
      (l) =>
        (l.senderUsername || '').toLowerCase().includes(q) ||
        (l.incomingText || '').toLowerCase().includes(q) ||
        (l.automationName || '').toLowerCase().includes(q) ||
        (l.matchedKeyword || '').toLowerCase().includes(q),
    );
  }
  res.json({ logs });
});

app.delete('/api/logs', (_req, res) => {
  const db = loadDb();
  db.logs = [];
  db.processedEventIds = [];
  saveDb(db);
  res.json({ ok: true });
});

app.get('/api/analytics', (_req, res) => {
  const db = loadDb();
  const sentOrSimulated = db.logs.filter((l) => l.status === 'sent' || l.status === 'simulated');
  const commentsMatched = sentOrSimulated.filter((l) => l.triggerType === 'comment').length;
  const followVerified = db.logs.filter((l) => l.matchedKeyword === 'FOLLOW_VERIFIED').length;
  const followAsked = db.logs.filter((l) => l.status === 'follow_required').length;
  const commentsTotal = db.logs.filter((l) => l.triggerType === 'comment').length;
  const totalTriggered = db.automations.reduce((sum, a) => sum + (a.triggeredCount || 0), 0);
  const totalBioClicks = (db.products || []).reduce((sum, p) => sum + (p.clicks || 0), 0);
  const uniqueUsers = new Set(db.logs.map((l) => l.senderUsername).filter(Boolean)).size;
  const replyRate =
    db.logs.length > 0 ? Math.round((sentOrSimulated.length / db.logs.length) * 100) : 0;

  // Build last 7 days buckets
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const count = sentOrSimulated.filter((l) => (l.createdAt || '').slice(0, 10) === key).length;
    days.push({ date: key, label, count });
  }

  res.json({
    totalDmsSent: totalTriggered,
    activeRules: db.automations.filter((a) => a.active).length,
    totalRules: db.automations.length,
    commentsMatched,
    recentEvents: db.logs.length,
    replyRate,
    followVerified,
    followAsked,
    totalBioClicks,
    bioProfileViews: db.bioPage?.profileViews || 0,
    totalLeads: uniqueUsers + (db.emailLeads || []).length,
    dailySeries: days,
    funnel: {
      comments: commentsTotal,
      followPrompts: followAsked + followVerified,
      verified: followVerified,
      delivered: sentOrSimulated.length,
    },
  });
});

// Saved Reply Templates CRUD (reusable DM snippets)
app.get('/api/templates', (_req, res) => {
  const db = loadDb();
  res.json({ templates: db.templates || [] });
});

app.post('/api/templates', (req, res) => {
  const title = String(req.body?.title || '').trim();
  const body = String(req.body?.body || '').trim();
  if (!title || !body) {
    return res.status(400).json({ error: 'Template title and message body are required.' });
  }
  const db = loadDb();
  const item = {
    id: generateId('tpl'),
    title,
    category: String(req.body?.category || 'GENERAL').trim().toUpperCase(),
    body,
    buttonLabel: String(req.body?.buttonLabel || '').trim(),
    buttonUrl: String(req.body?.buttonUrl || '').trim(),
    createdAt: new Date().toISOString(),
  };
  if (item.buttonUrl && !isSafeHttpUrl(item.buttonUrl)) {
    return res.status(400).json({ error: 'Button URL must start with https:// or http://.' });
  }
  db.templates = [item, ...(db.templates || [])];
  saveDb(db);
  res.status(201).json({ template: item });
});

app.delete('/api/templates/:id', (req, res) => {
  const db = loadDb();
  db.templates = (db.templates || []).filter((t) => t.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// Safe JSON Backup Export (never includes access tokens or secrets)
app.get('/api/export', (_req, res) => {
  const db = loadDb();
  const payload = {
    exportedAt: new Date().toISOString(),
    account: sanitizeAccount(db.account),
    bioPage: db.bioPage,
    automations: db.automations || [],
    products: db.products || [],
    templates: db.templates || [],
    emailLeads: db.emailLeads || [],
    logsCount: (db.logs || []).length,
  };
  res.setHeader('Content-Disposition', 'attachment; filename="pulsedm-backup.json"');
  res.json(payload);
});

// Optional Admin Lock check (enabled only if ADMIN_PASSWORD env var is set)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
app.get('/api/security/status', (_req, res) => {
  res.json({ lockEnabled: Boolean(ADMIN_PASSWORD) });
});

app.post('/api/security/verify', (req, res) => {
  if (!ADMIN_PASSWORD) return res.json({ ok: true });
  const attempt = String(req.body?.password || '');
  const a = Buffer.from(attempt);
  const b = Buffer.from(ADMIN_PASSWORD);
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!valid) return res.status(401).json({ error: 'Incorrect password.' });
  res.json({ ok: true });
});

// Storefront Products & Freebies CRUD
app.get('/api/products', (_req, res) => {
  const db = loadDb();
  res.json({ products: db.products || [] });
});

app.post('/api/products', (req, res) => {
  const title = String(req.body?.title || '').trim();
  const url = String(req.body?.url || '').trim();
  if (!title) return res.status(400).json({ error: 'Product title is required.' });
  if (!url || !isSafeHttpUrl(url)) {
    return res.status(400).json({ error: 'Enter a valid https:// or http:// URL.' });
  }
  const palette = [
    'linear-gradient(135deg, #6D28D9 0%, #DB2777 100%)',
    'linear-gradient(135deg, #0F172A 0%, #4338CA 100%)',
    'linear-gradient(135deg, #EA580C 0%, #E11D48 100%)',
    'linear-gradient(135deg, #059669 0%, #0D9488 100%)',
  ];
  const db = loadDb();
  const item = {
    id: generateId('prod'),
    title,
    subtitle: String(req.body?.subtitle || '').trim(),
    category: String(req.body?.category || 'LINK').trim().toUpperCase(),
    priceLabel: String(req.body?.priceLabel || 'Free').trim() || 'Free',
    url,
    accent: req.body?.accent || palette[(db.products || []).length % palette.length],
    clicks: 0,
    visibleInBio: req.body?.visibleInBio !== false,
    featured: Boolean(req.body?.featured),
    createdAt: new Date().toISOString(),
  };
  db.products = [item, ...(db.products || [])];
  saveDb(db);
  res.status(201).json({ product: item });
});

app.put('/api/products/:id', (req, res) => {
  const db = loadDb();
  const idx = (db.products || []).findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
  const existing = db.products[idx];
  const url = req.body?.url !== undefined ? String(req.body.url || '').trim() : existing.url;
  if (url && !isSafeHttpUrl(url)) {
    return res.status(400).json({ error: 'URL must start with https:// or http://.' });
  }
  db.products[idx] = {
    ...existing,
    title: req.body?.title !== undefined ? String(req.body.title).trim() || existing.title : existing.title,
    subtitle: req.body?.subtitle !== undefined ? String(req.body.subtitle).trim() : existing.subtitle,
    category: req.body?.category !== undefined ? String(req.body.category).trim().toUpperCase() : existing.category,
    priceLabel: req.body?.priceLabel !== undefined ? String(req.body.priceLabel).trim() || 'Free' : existing.priceLabel,
    url,
    accent: req.body?.accent || existing.accent,
    visibleInBio: typeof req.body?.visibleInBio === 'boolean' ? req.body.visibleInBio : existing.visibleInBio,
    featured: typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
  };
  saveDb(db);
  res.json({ product: db.products[idx] });
});

app.delete('/api/products/:id', (req, res) => {
  const db = loadDb();
  db.products = (db.products || []).filter((p) => p.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/products/:id/click', (req, res) => {
  const db = loadDb();
  const item = (db.products || []).find((p) => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.clicks = (item.clicks || 0) + 1;
  saveDb(db);
  res.json({ clicks: item.clicks });
});

// Link-in-Bio Page Editor & Public Data
app.get('/api/bio', (_req, res) => {
  const db = loadDb();
  res.json({
    bioPage: db.bioPage,
    products: db.products || [],
    account: sanitizeAccount(db.account),
  });
});

app.put('/api/bio', (req, res) => {
  const db = loadDb();
  const curr = db.bioPage || {};
  const allowedThemes = ['editorial', 'pure', 'obsidian', 'sunset'];
  const nextTheme = allowedThemes.includes(req.body?.theme) ? req.body.theme : curr.theme || 'editorial';
  const cleanHandle = String(req.body?.handle ?? curr.handle ?? 'creator')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '') || 'creator';

  db.bioPage = {
    ...curr,
    handle: cleanHandle,
    displayName: String(req.body?.displayName ?? curr.displayName ?? '').trim() || cleanHandle,
    tagline: String(req.body?.tagline ?? curr.tagline ?? '').trim(),
    verified: typeof req.body?.verified === 'boolean' ? req.body.verified : Boolean(curr.verified),
    theme: nextTheme,
    showEmailCapture:
      typeof req.body?.showEmailCapture === 'boolean' ? req.body.showEmailCapture : Boolean(curr.showEmailCapture),
    emailCaptureTitle: String(req.body?.emailCaptureTitle ?? curr.emailCaptureTitle ?? 'Get weekly updates').trim(),
    emailCaptureCta: String(req.body?.emailCaptureCta ?? curr.emailCaptureCta ?? 'Subscribe').trim(),
    instagramUrl: String(req.body?.instagramUrl ?? curr.instagramUrl ?? '').trim(),
    youtubeUrl: String(req.body?.youtubeUrl ?? curr.youtubeUrl ?? '').trim(),
    twitterUrl: String(req.body?.twitterUrl ?? curr.twitterUrl ?? '').trim(),
    websiteUrl: String(req.body?.websiteUrl ?? curr.websiteUrl ?? '').trim(),
  };
  saveDb(db);
  res.json({ bioPage: db.bioPage });
});

app.post('/api/bio/view', (_req, res) => {
  const db = loadDb();
  if (db.bioPage) {
    db.bioPage.profileViews = (db.bioPage.profileViews || 0) + 1;
    saveDb(db);
  }
  res.json({ profileViews: db.bioPage?.profileViews || 0 });
});

app.post('/api/leads/optin', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const db = loadDb();
  db.emailLeads ||= [];
  if (!db.emailLeads.some((l) => l.email === email)) {
    db.emailLeads.unshift({
      id: generateId('email'),
      email,
      source: 'bio_page',
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
  }
  res.json({ ok: true });
});

// Audience & Leads CRM (aggregated from logs + email opt-ins)
app.get('/api/leads', (_req, res) => {
  const db = loadDb();
  const byUser = new Map();
  for (const log of db.logs || []) {
    const username = log.senderUsername;
    if (!username || username === 'unknown') continue;
    const existing = byUser.get(username) || {
      username,
      senderId: log.senderId,
      interactions: 0,
      dmsSent: 0,
      followStatus: 'interacted',
      lastTrigger: log.triggerType,
      lastKeyword: log.matchedKeyword || '',
      lastText: log.incomingText || '',
      lastSeen: log.createdAt,
    };
    existing.interactions += 1;
    if (log.status === 'sent' || log.status === 'simulated') existing.dmsSent += 1;
    if (log.matchedKeyword === 'FOLLOW_VERIFIED') {
      existing.followStatus = 'following';
    } else if (log.status === 'follow_required' && existing.followStatus !== 'following') {
      existing.followStatus = 'pending';
    }
    if (!existing.lastSeen || new Date(log.createdAt) > new Date(existing.lastSeen)) {
      existing.lastSeen = log.createdAt;
      existing.lastTrigger = log.triggerType;
      existing.lastKeyword = log.matchedKeyword || existing.lastKeyword;
      existing.lastText = log.incomingText || existing.lastText;
    }
    byUser.set(username, existing);
  }
  const contacts = Array.from(byUser.values()).sort(
    (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime(),
  );
  res.json({ contacts, emailLeads: db.emailLeads || [] });
});

// Live Simulator (runs the exact same rule engine used by the real Meta webhook)
app.post('/api/simulator/trigger', async (req, res) => {
  const triggerType = ['comment', 'dm_keyword', 'story_reply'].includes(req.body?.triggerType)
    ? req.body.triggerType
    : 'comment';
  const senderUsername = String(req.body?.senderUsername || 'alex.demo').replace(/^@/, '').trim() || 'alex.demo';
  const mediaId = req.body?.mediaId || (triggerType === 'comment' ? 'media_reel_01' : null);
  const text = String(req.body?.text || '').trim();

  if (!text) {
    return res.status(400).json({ error: 'Enter a sample comment or DM message to simulate.' });
  }

  const simulatedEventId = generateId(triggerType === 'comment' ? 'sim_cmt' : 'sim_msg');
  const rawPayload =
    triggerType === 'comment'
      ? {
          object: 'instagram',
          entry: [
            {
              id: 'ig_account_id',
              time: Math.floor(Date.now() / 1000),
              changes: [
                {
                  field: 'comments',
                  value: {
                    id: simulatedEventId,
                    text,
                    from: { id: `igsid_${senderUsername}`, username: senderUsername },
                    media: { id: mediaId },
                  },
                },
              ],
            },
          ],
        }
      : {
          object: 'instagram',
          entry: [
            {
              id: 'ig_account_id',
              time: Math.floor(Date.now() / 1000),
              messaging: [
                {
                  sender: { id: `igsid_${senderUsername}` },
                  recipient: { id: 'ig_account_id' },
                  timestamp: Date.now(),
                  message: {
                    mid: simulatedEventId,
                    text,
                    ...(triggerType === 'story_reply'
                      ? { reply_to: { story: { url: 'https://instagram.com/stories/example' } } }
                      : {}),
                  },
                },
              ],
            },
          ],
        };

  const result = await processIncomingEvent({
    source: 'simulator',
    triggerType,
    senderId: `igsid_${senderUsername}`,
    senderUsername,
    mediaId,
    eventId: simulatedEventId,
    text,
    rawPayload,
  });

  res.json({ ...result, rawPayload });
});

// Simulator Follow-Gate postback click
app.post('/api/simulator/postback', async (req, res) => {
  const senderUsername = String(req.body?.senderUsername || 'alex.demo').replace(/^@/, '').trim() || 'alex.demo';
  const payload = String(req.body?.payload || '').trim();
  const buttonTitle = String(req.body?.buttonTitle || 'Continue').trim();
  const follows = Boolean(req.body?.follows);

  if (!payload) {
    return res.status(400).json({ error: 'Postback payload is required.' });
  }

  const rawPayload = {
    object: 'instagram',
    entry: [
      {
        id: 'ig_account_id',
        time: Math.floor(Date.now() / 1000),
        messaging: [
          {
            sender: { id: `igsid_${senderUsername}` },
            recipient: { id: 'ig_account_id' },
            timestamp: Date.now(),
            postback: {
              title: buttonTitle,
              payload,
            },
          },
        ],
      },
    ],
  };

  const result = await processPostbackEvent({
    source: 'simulator',
    senderId: `igsid_${senderUsername}`,
    senderUsername,
    eventId: generateId('sim_pb'),
    payload,
    buttonTitle,
    simulatedFollows: follows,
    rawPayload,
  });

  res.json({ ...result, rawPayload });
});

// Real Meta Webhook Verification (GET)
app.get('/webhooks/instagram', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === WEBHOOK_VERIFY_TOKEN) {
    return res.status(200).send(String(challenge || ''));
  }
  return res.status(403).send('Verification failed');
});

// Real Meta Webhook Event Handler (POST)
app.post('/webhooks/instagram', async (req, res) => {
  if (!verifyWebhookSignature(req)) {
    return res.status(401).json({ error: 'Invalid X-Hub-Signature-256' });
  }

  const body = req.body || {};
  if (body.object !== 'instagram') {
    return res.status(200).json({ ok: true, ignored: true });
  }

  // Acknowledge fast to Meta, process entries
  res.status(200).send('EVENT_RECEIVED');

  const entries = Array.isArray(body.entry) ? body.entry : [];
  for (const entry of entries) {
    // Comment webhooks
    const changes = Array.isArray(entry.changes) ? entry.changes : [];
    for (const change of changes) {
      if (change.field !== 'comments' || !change.value) continue;
      const val = change.value;
      const db = loadDb();
      // Ignore our own account's comments to avoid loops
      if (db.account && val.from?.id === db.account.id) continue;

      await processIncomingEvent({
        source: 'webhook',
        triggerType: 'comment',
        senderId: val.from?.id || null,
        senderUsername: val.from?.username || 'instagram_user',
        mediaId: val.media?.id || null,
        eventId: val.id || null,
        text: val.text || '',
        rawPayload: change,
      });
    }

    // Messaging, Story Reply, & Button Postback webhooks
    const messaging = Array.isArray(entry.messaging) ? entry.messaging : [];
    for (const item of messaging) {
      if (item.postback && item.postback.payload) {
        await processPostbackEvent({
          source: 'webhook',
          senderId: item.sender?.id || null,
          senderUsername: item.sender?.username || item.sender?.id || 'instagram_user',
          eventId: item.postback.mid || generateId('pb'),
          payload: item.postback.payload,
          buttonTitle: item.postback.title || '',
          simulatedFollows: false,
          rawPayload: item,
        });
        continue;
      }
      if (!item.message || item.message.is_echo) continue;
      const isStoryReply = Boolean(item.message.reply_to?.story);
      const senderId = item.sender?.id || null;
      const dbSnap = loadDb();
      const pending = senderId && dbSnap.pendingFollowChecks?.[senderId];
      // If the user is replying to our initial comment-based Follow-Gate DM, run the follow verification now!
      if (pending && !isStoryReply) {
        delete dbSnap.pendingFollowChecks[senderId];
        saveDb(dbSnap);
        await processPostbackEvent({
          source: 'webhook',
          senderId,
          senderUsername: item.sender?.username || pending.senderUsername || 'instagram_user',
          eventId: item.message.mid || generateId('pb'),
          payload: `CHECK_FOLLOW:${pending.automationId}`,
          buttonTitle: item.message.text || 'Reply to unlock',
          simulatedFollows: false,
          rawPayload: item,
        });
        continue;
      }
      await processIncomingEvent({
        source: 'webhook',
        triggerType: isStoryReply ? 'story_reply' : 'dm_keyword',
        senderId,
        senderUsername: item.sender?.username || senderId || 'instagram_user',
        mediaId: null,
        eventId: item.message.mid || null,
        text: item.message.text || '',
        rawPayload: item,
      });
    }
  }
});

// Meta App Review compliant Privacy Policy & Data Deletion page (served as static HTML for Meta's crawler)
app.get(['/privacy', '/data-deletion'], (_req, res) => {
  const db = loadDb();
  const handle = db.account?.username || db.bioPage?.handle || 'sakthieee._';
  res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Privacy Policy — PulseDM (@${handle})</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; background: #f6f4f0; color: #141413; margin: 0; padding: 40px 18px; line-height: 1.6; }
      .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e8e4dc; border-radius: 18px; padding: 32px; box-shadow: 0 4px 20px rgba(20,20,19,.04); }
      h1 { margin: 0 0 8px; font-size: 26px; letter-spacing: -0.02em; }
      h2 { margin: 24px 0 8px; font-size: 17px; }
      p, li { color: #52504b; font-size: 14.5px; }
      .muted { color: #848078; font-size: 13px; margin-bottom: 20px; }
      a { color: #6d28d9; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Privacy Policy & Data Deletion</h1>
      <div class="muted">PulseDM Creator Studio — operated for Instagram account @${handle} · Updated December 2026</div>
      <p>This app uses the official Meta Instagram API solely to respond to users who voluntarily comment on posts/reels, reply to stories, or send direct messages to <strong>@${handle}</strong>.</p>
      <h2>What Data We Collect</h2>
      <ul>
        <li>Instagram-scoped user ID (IGSID), public username, comment/message text that triggers an automation, and follower status when a user interacts with a Follow-Gate prompt.</li>
        <li>Email address only if a visitor voluntarily submits it on the Link-in-Bio page.</li>
      </ul>
      <h2>How We Use Your Data</h2>
      <ul>
        <li>To send the requested automated DM reply, verify follow status before unlocking a link, and track basic engagement counts.</li>
        <li>We <strong>never</strong> send unsolicited cold DMs, sell data, or share user data with third-party advertisers.</li>
      </ul>
      <h2>Data Storage & Retention</h2>
      <p>Interaction logs and optional email opt-ins are stored securely in our private database and are deleted immediately upon request.</p>
      <h2>User Data Deletion Instructions</h2>
      <p>To request deletion of your data, send a direct message saying <strong>"DELETE MY DATA"</strong> to <a href="https://instagram.com/${encodeURIComponent(handle)}">@${handle} on Instagram</a>. All associated records will be removed within 7 days.</p>
      <p style="margin-top:28px;"><a href="/p/${encodeURIComponent(handle)}">← Back to @${handle}</a></p>
    </main>
  </body>
</html>`);
});

// Serve built frontend in production mode
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/webhooks/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

async function bootstrapEnvAccount() {
  const envToken = (process.env.IG_ACCESS_TOKEN || '').trim();
  if (!envToken) return;
  const db = loadDb();
  if (db.account?.mode === 'live' && db.account?.accessToken) return;
  try {
    const resolved = await resolveInstagramAccountFromToken(envToken, (process.env.IG_ACCOUNT_ID || '').trim());
    const igId = String(resolved.profile.id || resolved.profile.user_id);
    let media = [];
    try {
      media = await fetchLiveMedia(envToken, igId, resolved.apiHost);
    } catch {
      media = [];
    }
    const accountObj = {
      id: igId,
      username: resolved.profile.username || 'instagram_user',
      name: resolved.profile.name || resolved.profile.username || 'Instagram Account',
      accountType: resolved.profile.account_type || 'BUSINESS',
      followersCount: Number(resolved.profile.followers_count || 0),
      mediaCount: Number(resolved.profile.media_count || media.length),
      profilePictureUrl: resolved.profile.profile_picture_url || null,
      mode: 'live',
      apiHost: resolved.apiHost,
      connectedAt: new Date().toISOString(),
      tokenExpiresAt: resolved.expiresInSec
        ? new Date(Date.now() + resolved.expiresInSec * 1000).toISOString()
        : null,
      scopes: REQUIRED_SCOPES,
      accessToken: envToken,
    };
    try {
      await subscribeAccountWebhooks({ account: accountObj });
    } catch {
      // non-fatal on startup
    }
    db.account = accountObj;
    db.media = media;
    saveDb(db);
    console.log(`Auto-connected Instagram account @${accountObj.username} from IG_ACCESS_TOKEN`);
  } catch (err) {
    console.error('IG_ACCESS_TOKEN auto-connect failed:', err.message);
  }
}

async function startServer() {
  await initStore();
  await bootstrapEnvAccount();
  // Sync latest reels on boot and automatically every 5 minutes
  syncMediaSilently();
  setInterval(() => {
    syncMediaSilently();
  }, 5 * 60 * 1000);
  app.listen(PORT, () => {
    console.log(`PulseDM backend listening on http://localhost:${PORT}`);
    console.log(`Webhook endpoint: ${PUBLIC_URL}/webhooks/instagram`);
  });
}

startServer();
