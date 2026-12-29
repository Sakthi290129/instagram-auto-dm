import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

export const SAMPLE_MEDIA = [
  {
    id: 'media_reel_01',
    media_type: 'REEL',
    caption: '5 AI tools that save me 10 hours every week — comment "GUIDE" for the full PDF link!',
    permalink: 'https://instagram.com/p/example1',
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    like_count: 1842,
    comments_count: 312,
    accent: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)',
  },
  {
    id: 'media_post_02',
    media_type: 'CAROUSEL_ALBUM',
    caption: 'My complete Notion creator dashboard setup. Drop "TEMPLATE" below and I will DM it to you.',
    permalink: 'https://instagram.com/p/example2',
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    like_count: 964,
    comments_count: 189,
    accent: 'linear-gradient(135deg, #515BD4 0%, #8134AF 50%, #DD2A7B 100%)',
  },
  {
    id: 'media_reel_03',
    media_type: 'REEL',
    caption: 'Behind the scenes of our product launch shoot + pricing breakdown. Comment "PRICE" for details.',
    permalink: 'https://instagram.com/p/example3',
    timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    like_count: 2310,
    comments_count: 428,
    accent: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 55%, #A855F7 100%)',
  },
  {
    id: 'media_post_04',
    media_type: 'IMAGE',
    caption: 'Free workshop this Saturday: automating leads on Instagram without spam. Comment "SEAT".',
    permalink: 'https://instagram.com/p/example4',
    timestamp: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    like_count: 745,
    comments_count: 96,
    accent: 'linear-gradient(135deg, #F97316 0%, #EC4899 60%, #9333EA 100%)',
  },
];

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function defaultProducts() {
  return [
    {
      id: 'prod_guide_01',
      title: 'Free AI Productivity Guide',
      subtitle: '5 workflows that save 10 hours every week (PDF)',
      category: 'FREEBIE',
      priceLabel: 'Free',
      url: 'https://example.com/ai-guide',
      accent: 'linear-gradient(135deg, #6D28D9 0%, #DB2777 100%)',
      clicks: 42,
      visibleInBio: true,
      featured: true,
      createdAt: hoursAgo(200),
    },
    {
      id: 'prod_notion_02',
      title: 'Creator Content OS Template',
      subtitle: 'Plan reels, hooks, sponsors & Auto-DMs in Notion',
      category: 'TEMPLATE',
      priceLabel: '$19',
      url: 'https://example.com/notion-template',
      accent: 'linear-gradient(135deg, #0F172A 0%, #4338CA 100%)',
      clicks: 28,
      visibleInBio: true,
      featured: false,
      createdAt: hoursAgo(160),
    },
    {
      id: 'prod_call_03',
      title: '1:1 Strategy Call (30 min)',
      subtitle: 'Instagram growth, content audit & automation setup',
      category: 'BOOKING',
      priceLabel: '$49',
      url: 'https://example.com/booking',
      accent: 'linear-gradient(135deg, #EA580C 0%, #E11D48 100%)',
      clicks: 16,
      visibleInBio: true,
      featured: false,
      createdAt: hoursAgo(110),
    },
    {
      id: 'prod_comm_04',
      title: 'Private Creators Club',
      subtitle: 'Weekly hooks, trends & live Q&A community',
      category: 'COMMUNITY',
      priceLabel: 'Free',
      url: 'https://example.com/club',
      accent: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)',
      clicks: 21,
      visibleInBio: true,
      featured: false,
      createdAt: hoursAgo(80),
    },
  ];
}

function defaultBioPage(account) {
  const handle = account?.username || 'sakthieee._';
  return {
    handle: handle.replace(/\.+$/, '').replace(/[^a-zA-Z0-9._-]/g, '') || 'creator',
    displayName: account?.name || handle,
    tagline: 'Creator • Tech, AI Workflows & Digital Resources ✨',
    verified: true,
    theme: 'editorial',
    showEmailCapture: true,
    emailCaptureTitle: 'Get my weekly creator drops',
    emailCaptureCta: 'Join Free',
    instagramUrl: `https://instagram.com/${encodeURIComponent(handle)}`,
    youtubeUrl: '',
    twitterUrl: '',
    websiteUrl: '',
    profileViews: 318,
  };
}

function createInitialDb() {
  return {
    account: null,
    media: [],
    products: defaultProducts(),
    bioPage: defaultBioPage(null),
    emailLeads: [
      {
        id: 'lead_email_1',
        email: 'maya.creates@example.com',
        source: 'bio_page',
        createdAt: hoursAgo(9),
      },
      {
        id: 'lead_email_2',
        email: 'arjun.builds@example.com',
        source: 'bio_page',
        createdAt: hoursAgo(38),
      },
    ],
    automations: [
      {
        id: 'auto_guide_01',
        name: 'Free AI Guide — Comment to DM',
        triggerType: 'comment',
        matchMode: 'contains',
        keywords: ['GUIDE', 'PDF', 'INFO'],
        mediaId: 'media_reel_01',
        mediaCaption: '5 AI tools that save me 10 hours every week',
        publicCommentReply: 'Just sent you the guide link in your DMs! Check your inbox ✨',
        dmMessage:
          'Hey {{username}}! Thanks for commenting "{{keyword}}" 👋 Here is your free AI Productivity Guide with all 5 tools and prompts.',
        buttonLabel: 'Open Free Guide',
        buttonUrl: 'https://example.com/ai-guide',
        requireFollow: true,
        gateIntroMessage:
          'Hey {{username}}! Thanks for commenting "{{keyword}}" 👋 Tap the button below to unlock your free AI Productivity Guide.',
        gateButtonLabel: 'Send Me The Guide',
        followPromptMessage:
          'Quick step before I send it 🙌 Please follow @{{account}} first, then tap "I Followed — Send" below and I will unlock your link right away!',
        followRetryButtonLabel: 'I Followed — Send',
        active: true,
        triggeredCount: 48,
        createdAt: hoursAgo(240),
        updatedAt: hoursAgo(6),
      },
      {
        id: 'auto_template_02',
        name: 'Notion Template Drop',
        triggerType: 'comment',
        matchMode: 'contains',
        keywords: ['TEMPLATE', 'NOTION'],
        mediaId: 'media_post_02',
        mediaCaption: 'My complete Notion creator dashboard setup',
        publicCommentReply: 'Sent it straight to your DMs!',
        dmMessage:
          'Hey {{username}}! Here is the Notion Creator Dashboard you asked for. Duplicate it in one click and make it yours 🚀',
        buttonLabel: 'Duplicate Template',
        buttonUrl: 'https://example.com/notion-template',
        active: true,
        triggeredCount: 31,
        createdAt: hoursAgo(180),
        updatedAt: hoursAgo(12),
      },
      {
        id: 'auto_price_03',
        name: 'Pricing & Packages DM',
        triggerType: 'dm_keyword',
        matchMode: 'contains',
        keywords: ['PRICE', 'COST', 'RATE', 'PLAN'],
        mediaId: 'any',
        mediaCaption: 'Any incoming DM',
        publicCommentReply: '',
        dmMessage:
          'Hi {{username}}! Happy to share our pricing. Starter starts at $49/mo and Creator Pro is $99/mo. Tap below to compare plans.',
        buttonLabel: 'View Pricing',
        buttonUrl: 'https://example.com/pricing',
        active: true,
        triggeredCount: 19,
        createdAt: hoursAgo(140),
        updatedAt: hoursAgo(18),
      },
      {
        id: 'auto_story_04',
        name: 'Story Reply Welcome',
        triggerType: 'story_reply',
        matchMode: 'any',
        keywords: [],
        mediaId: 'any',
        mediaCaption: 'Any story reply',
        publicCommentReply: '',
        dmMessage:
          'Appreciate the story reply, {{username}}! Reply with "GUIDE" anytime if you want our free creator toolkit.',
        buttonLabel: 'Browse Toolkit',
        buttonUrl: 'https://example.com/toolkit',
        active: false,
        triggeredCount: 7,
        createdAt: hoursAgo(96),
        updatedAt: hoursAgo(30),
      },
    ],
    logs: [
      {
        id: 'log_seed_1',
        source: 'demo',
        triggerType: 'comment',
        senderUsername: 'maya.creates',
        senderId: 'igsid_1001',
        mediaId: 'media_reel_01',
        eventId: 'cmt_seed_1001',
        incomingText: 'Can you send the GUIDE please!',
        matchedKeyword: 'GUIDE',
        automationId: 'auto_guide_01',
        automationName: 'Free AI Guide — Comment to DM',
        replyText:
          'Hey maya.creates! Thanks for commenting "GUIDE" 👋 Here is your free AI Productivity Guide with all 5 tools and prompts.',
        buttonLabel: 'Open Free Guide',
        buttonUrl: 'https://example.com/ai-guide',
        publicReplySent: true,
        status: 'simulated',
        reason: 'Matched active rule (demo mode)',
        createdAt: hoursAgo(2),
      },
      {
        id: 'log_seed_2',
        source: 'demo',
        triggerType: 'dm_keyword',
        senderUsername: 'arjun.builds',
        senderId: 'igsid_1002',
        mediaId: null,
        eventId: 'msg_seed_1002',
        incomingText: 'Hey what is the price for your setup?',
        matchedKeyword: 'PRICE',
        automationId: 'auto_price_03',
        automationName: 'Pricing & Packages DM',
        replyText:
          'Hi arjun.builds! Happy to share our pricing. Starter starts at $49/mo and Creator Pro is $99/mo. Tap below to compare plans.',
        buttonLabel: 'View Pricing',
        buttonUrl: 'https://example.com/pricing',
        publicReplySent: false,
        status: 'simulated',
        reason: 'Matched active rule (demo mode)',
        createdAt: hoursAgo(11),
      },
      {
        id: 'log_seed_3',
        source: 'demo',
        triggerType: 'comment',
        senderUsername: 'lin.studio',
        senderId: 'igsid_1003',
        mediaId: 'media_post_02',
        eventId: 'cmt_seed_1003',
        incomingText: 'TEMPLATE 🙌',
        matchedKeyword: 'TEMPLATE',
        automationId: 'auto_template_02',
        automationName: 'Notion Template Drop',
        replyText:
          'Hey lin.studio! Here is the Notion Creator Dashboard you asked for. Duplicate it in one click and make it yours 🚀',
        buttonLabel: 'Duplicate Template',
        buttonUrl: 'https://example.com/notion-template',
        publicReplySent: true,
        status: 'simulated',
        reason: 'Matched active rule (demo mode)',
        createdAt: hoursAgo(26),
      },
      {
        id: 'log_seed_4',
        source: 'demo',
        triggerType: 'comment',
        senderUsername: 'dev.karthik',
        senderId: 'igsid_1004',
        mediaId: 'media_reel_01',
        eventId: 'cmt_seed_1004',
        incomingText: 'info!',
        matchedKeyword: 'INFO',
        automationId: 'auto_guide_01',
        automationName: 'Free AI Guide — Comment to DM',
        replyText:
          'Hey dev.karthik! Thanks for commenting "INFO" 👋 Here is your free AI Productivity Guide with all 5 tools and prompts.',
        buttonLabel: 'Open Free Guide',
        buttonUrl: 'https://example.com/ai-guide',
        publicReplySent: true,
        status: 'simulated',
        reason: 'Matched active rule (demo mode)',
        createdAt: hoursAgo(49),
      },
      {
        id: 'log_seed_5',
        source: 'demo',
        triggerType: 'comment',
        senderUsername: 'sofia.edits',
        senderId: 'igsid_1005',
        mediaId: 'media_reel_03',
        eventId: 'cmt_seed_1005',
        incomingText: 'Love the lighting in this video!',
        matchedKeyword: null,
        automationId: null,
        automationName: null,
        replyText: null,
        buttonLabel: null,
        buttonUrl: null,
        publicReplySent: false,
        status: 'skipped',
        reason: 'No matching active automation rule',
        createdAt: hoursAgo(74),
      },
      {
        id: 'log_seed_6',
        source: 'demo',
        triggerType: 'comment',
        senderUsername: 'nina.growth',
        senderId: 'igsid_1006',
        mediaId: 'media_reel_01',
        eventId: 'cmt_seed_1006',
        incomingText: 'GUIDE please',
        matchedKeyword: 'GUIDE',
        automationId: 'auto_guide_01',
        automationName: 'Free AI Guide — Comment to DM',
        replyText:
          'Hey nina.growth! Thanks for commenting "GUIDE" 👋 Here is your free AI Productivity Guide with all 5 tools and prompts.',
        buttonLabel: 'Open Free Guide',
        buttonUrl: 'https://example.com/ai-guide',
        publicReplySent: true,
        status: 'simulated',
        reason: 'Matched active rule (demo mode)',
        createdAt: hoursAgo(102),
      },
      {
        id: 'log_seed_7',
        source: 'demo',
        triggerType: 'dm_keyword',
        senderUsername: 'rahul.agency',
        senderId: 'igsid_1007',
        mediaId: null,
        eventId: 'msg_seed_1007',
        incomingText: 'Can you share your rate?',
        matchedKeyword: 'RATE',
        automationId: 'auto_price_03',
        automationName: 'Pricing & Packages DM',
        replyText:
          'Hi rahul.agency! Happy to share our pricing. Starter starts at $49/mo and Creator Pro is $99/mo. Tap below to compare plans.',
        buttonLabel: 'View Pricing',
        buttonUrl: 'https://example.com/pricing',
        publicReplySent: false,
        status: 'simulated',
        reason: 'Matched active rule (demo mode)',
        createdAt: hoursAgo(125),
      },
    ],
    processedEventIds: [],
    oauthStates: {},
  };
}

let dbCache = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb() {
  if (dbCache) return dbCache;
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    dbCache = createInitialDb();
    saveDb(dbCache);
    return dbCache;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    dbCache = JSON.parse(raw);
    dbCache.automations ||= [];
    dbCache.logs ||= [];
    dbCache.media ||= [];
    dbCache.processedEventIds ||= [];
    dbCache.oauthStates ||= {};
    let mutated = false;
    if (!Array.isArray(dbCache.products)) {
      dbCache.products = defaultProducts();
      mutated = true;
    }
    if (!dbCache.bioPage) {
      dbCache.bioPage = defaultBioPage(dbCache.account);
      mutated = true;
    }
    if (!Array.isArray(dbCache.emailLeads)) {
      dbCache.emailLeads = [];
      mutated = true;
    }
    // Backfill Follow-Gate fields on existing starter rule
    const guideRule = dbCache.automations.find((a) => a.id === 'auto_guide_01');
    if (guideRule && typeof guideRule.requireFollow !== 'boolean') {
      guideRule.requireFollow = true;
      guideRule.gateIntroMessage =
        'Hey {{username}}! Thanks for commenting "{{keyword}}" 👋 Tap the button below to unlock your free AI Productivity Guide.';
      guideRule.gateButtonLabel = 'Send Me The Guide';
      guideRule.followPromptMessage =
        'Quick step before I send it 🙌 Please follow @{{account}} first, then tap "I Followed — Send" below and I will unlock your link right away!';
      guideRule.followRetryButtonLabel = 'I Followed — Send';
      mutated = true;
    }
    if (mutated) saveDb(dbCache);
    return dbCache;
  } catch {
    dbCache = createInitialDb();
    saveDb(dbCache);
    return dbCache;
  }
}

export function saveDb(nextDb) {
  ensureDir();
  dbCache = nextDb;
  const tmpPath = `${DB_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(nextDb, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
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
