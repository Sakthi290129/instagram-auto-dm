import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

export const SAMPLE_MEDIA = [];

const SEEDED_AUTOMATION_IDS = new Set([
  'auto_guide_01',
  'auto_template_02',
  'auto_price_03',
  'auto_story_04',
]);
const SEEDED_PRODUCT_IDS = new Set([
  'prod_guide_01',
  'prod_notion_02',
  'prod_call_03',
  'prod_comm_04',
]);
const SEEDED_EMAIL_IDS = new Set(['lead_email_1', 'lead_email_2']);

function defaultBioPage(account) {
  const handle = account?.username || 'creator';
  return {
    handle: handle.replace(/[^a-zA-Z0-9._-]/g, '') || 'creator',
    displayName: account?.name || handle,
    tagline: '',
    verified: true,
    theme: 'pure',
    showEmailCapture: true,
    emailCaptureTitle: 'Subscribe for updates',
    emailCaptureCta: 'Subscribe',
    instagramUrl: `https://instagram.com/${encodeURIComponent(handle)}`,
    youtubeUrl: '',
    twitterUrl: '',
    websiteUrl: '',
    profileViews: 0,
  };
}

function createInitialDb() {
  return {
    account: null,
    media: [],
    products: [],
    templates: [],
    bioPage: defaultBioPage(null),
    emailLeads: [],
    automations: [],
    logs: [],
    processedEventIds: [],
    pendingFollowChecks: {},
    oauthStates: {},
    metaCleanedDemoV1: true,
  };
}

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const SUPABASE_ROW_ID = 'main';

let dbCache = null;
let supabaseSaveTimer = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function normalizeDb(db) {
  db.automations ||= [];
  db.logs ||= [];
  db.media ||= [];
  db.products ||= [];
  db.templates ||= [];
  db.emailLeads ||= [];
  db.processedEventIds ||= [];
  db.pendingFollowChecks ||= {};
  db.oauthStates ||= {};
  let mutated = false;

  if (!db.bioPage) {
    db.bioPage = defaultBioPage(db.account);
    mutated = true;
  }

  // One-time cleanup: remove seeded demo/fake data while preserving 100% of real account, flows, and live logs
  if (!db.metaCleanedDemoV1) {
    const beforeAuto = db.automations.length;
    db.automations = db.automations.filter((a) => !SEEDED_AUTOMATION_IDS.has(a.id));
    if (db.automations.length !== beforeAuto) mutated = true;

    const beforeProd = db.products.length;
    db.products = db.products.filter((p) => !SEEDED_PRODUCT_IDS.has(p.id));
    if (db.products.length !== beforeProd) mutated = true;

    const beforeLogs = db.logs.length;
    db.logs = db.logs.filter((l) => !String(l.id || '').startsWith('log_seed_') && l.source !== 'demo');
    if (db.logs.length !== beforeLogs) mutated = true;

    const beforeEmails = db.emailLeads.length;
    db.emailLeads = db.emailLeads.filter((e) => !SEEDED_EMAIL_IDS.has(e.id));
    if (db.emailLeads.length !== beforeEmails) mutated = true;

    if (db.bioPage && typeof db.bioPage.tagline === 'string' && db.bioPage.tagline.includes('Tech, AI Workflows')) {
      db.bioPage.tagline = '';
      mutated = true;
    }
    if (db.bioPage && db.bioPage.profileViews === 318) {
      db.bioPage.profileViews = 0;
      mutated = true;
    }
    if (db.bioPage && db.bioPage.emailCaptureTitle === 'Get my weekly creator drops') {
      db.bioPage.emailCaptureTitle = 'Subscribe for updates';
      db.bioPage.emailCaptureCta = 'Subscribe';
      mutated = true;
    }

    db.metaCleanedDemoV1 = true;
    mutated = true;
  }

  return { db, mutated };
}

async function flushToSupabase(data) {
  if (!USE_SUPABASE) return;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/pulsedm_state`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: SUPABASE_ROW_ID,
        data,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.error(`Supabase sync failed (HTTP ${res.status}):`, txt.slice(0, 200));
    }
  } catch (err) {
    console.error('Supabase sync error:', err.message);
  }
}

export function isSupabaseEnabled() {
  return USE_SUPABASE;
}

export async function initStore() {
  if (USE_SUPABASE) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/pulsedm_state?id=eq.${encodeURIComponent(SUPABASE_ROW_ID)}&select=data`,
        {
          headers: {
            apikey: SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          },
        },
      );
      if (res.ok) {
        const rows = await res.json().catch(() => []);
        if (Array.isArray(rows) && rows[0]?.data) {
          const { db, mutated } = normalizeDb(rows[0].data);
          dbCache = db;
          if (mutated) await flushToSupabase(dbCache);
          console.log('PulseDM storage: Supabase (real-data mode) connected');
          return dbCache;
        }
        dbCache = loadLocalDb();
        await flushToSupabase(dbCache);
        console.log('PulseDM storage: Supabase initialized clean');
        return dbCache;
      }
      console.error(`Supabase load returned HTTP ${res.status} — falling back to local file`);
    } catch (err) {
      console.error('Supabase load error — falling back to local file:', err.message);
    }
  }
  console.log('PulseDM storage: local JSON (server/data/db.json)');
  return loadLocalDb();
}

function loadLocalDb() {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    saveLocalDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const { db, mutated } = normalizeDb(JSON.parse(raw));
    if (mutated) saveLocalDb(db);
    return db;
  } catch {
    const initial = createInitialDb();
    saveLocalDb(initial);
    return initial;
  }
}

function saveLocalDb(nextDb) {
  ensureDir();
  const tmpPath = `${DB_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(nextDb, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function loadDb() {
  if (dbCache) return dbCache;
  dbCache = loadLocalDb();
  return dbCache;
}

export function saveDb(nextDb) {
  dbCache = nextDb;
  saveLocalDb(nextDb);
  if (USE_SUPABASE) {
    if (supabaseSaveTimer) clearTimeout(supabaseSaveTimer);
    supabaseSaveTimer = setTimeout(() => {
      flushToSupabase(dbCache);
    }, 150);
  }
}

export function sanitizeAccount(account) {
  if (!account) return null;
  const { accessToken, ...safe } = account;
  return {
    ...safe,
    hasToken: Boolean(accessToken),
  };
}

export function generateId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}
