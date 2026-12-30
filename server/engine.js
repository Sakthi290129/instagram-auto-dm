import { generateId, loadDb, saveDb } from './store.js';

export const GRAPH_VERSION = process.env.IG_GRAPH_VERSION || 'v22.0';
export const IG_GRAPH_BASE = `https://graph.instagram.com/${GRAPH_VERSION}`;
export const FB_GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;
// Keep exported alias for compatibility
export const GRAPH_BASE = FB_GRAPH_BASE;

export const REQUIRED_SCOPES = [
  'instagram_basic',
  'instagram_manage_comments',
  'instagram_manage_messages',
];

export function getApiBase(account) {
  return account?.apiHost === 'graph.instagram.com' ? IG_GRAPH_BASE : FB_GRAPH_BASE;
}

export function renderTemplate(template, vars) {
  if (!template) return '';
  return template
    .replace(/\{\{\s*username\s*\}\}/gi, vars.username || 'there')
    .replace(/\{\{\s*keyword\s*\}\}/gi, vars.keyword || '')
    .replace(/\{\{\s*account\s*\}\}/gi, vars.account || 'our page');
}

export function isSafeHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function matchAutomation({ triggerType, text, mediaId, automations }) {
  const normalizedText = String(text || '').trim().toLowerCase();

  for (const rule of automations) {
    if (!rule.active) continue;
    if (rule.triggerType !== triggerType) continue;

    if (
      triggerType === 'comment' &&
      rule.mediaId &&
      rule.mediaId !== 'any' &&
      mediaId &&
      rule.mediaId !== mediaId
    ) {
      continue;
    }

    if (rule.matchMode === 'any') {
      return { rule, matchedKeyword: 'ANY' };
    }

    const keywords = Array.isArray(rule.keywords) ? rule.keywords : [];
    for (const rawKw of keywords) {
      const kw = String(rawKw || '').trim().toLowerCase();
      if (!kw) continue;

      if (rule.matchMode === 'exact' && normalizedText === kw) {
        return { rule, matchedKeyword: rawKw.trim() };
      }
      if (rule.matchMode !== 'exact' && normalizedText.includes(kw)) {
        return { rule, matchedKeyword: rawKw.trim() };
      }
    }
  }

  return null;
}

export async function subscribeAccountWebhooks({ account }) {
  const base = getApiBase(account);
  const fields = 'comments,messages,messaging_postbacks';
  const endpoint = `${base}/${encodeURIComponent(account.id)}/subscribed_apps?subscribed_fields=${encodeURIComponent(
    fields,
  )}&access_token=${encodeURIComponent(account.accessToken)}`;

  const res = await fetch(endpoint, { method: 'POST' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Webhook subscription failed (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export async function checkUserFollowsBusiness({ account, senderId }) {
  const base = getApiBase(account);
  const endpoint = `${base}/${encodeURIComponent(
    senderId,
  )}?fields=name,username,is_user_follow_business&access_token=${encodeURIComponent(account.accessToken)}`;

  const response = await fetch(endpoint);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `Follow check failed (HTTP ${response.status})`;
    throw new Error(errMsg);
  }
  return {
    follows: Boolean(data.is_user_follow_business),
    username: data.username || null,
    raw: data,
  };
}

export async function sendInstagramDm({
  account,
  triggerType,
  recipientId,
  commentId,
  text,
  buttonLabel,
  buttonUrl,
}) {
  const base = getApiBase(account);
  const recipient =
    triggerType === 'comment' && commentId
      ? { comment_id: commentId }
      : { id: recipientId };

  const endpoint = `${base}/${encodeURIComponent(account.id)}/messages`;
  const payload =
    buttonUrl && buttonLabel && triggerType !== 'comment'
      ? {
          recipient,
          message: {
            attachment: {
              type: 'template',
              payload: {
                template_type: 'button',
                text,
                buttons: [{ type: 'web_url', url: buttonUrl, title: buttonLabel.slice(0, 20) }],
              },
            },
          },
        }
      : {
          recipient,
          message: { text: buttonUrl && buttonLabel ? `${text}\n\n${buttonLabel}: ${buttonUrl}` : text },
        };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${account.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `Instagram API returned HTTP ${response.status}`;
    throw new Error(errMsg);
  }
  return { endpoint, payload, response: data };
}

export async function sendButtonTemplateDm({ account, triggerType, recipientId, commentId, text, buttons }) {
  const base = getApiBase(account);
  const recipient =
    triggerType === 'comment' && commentId
      ? { comment_id: commentId }
      : { id: recipientId };

  const endpoint = `${base}/${encodeURIComponent(account.id)}/messages`;
  const payload = {
    recipient,
    message: {
      attachment: {
        type: 'template',
        payload: {
          template_type: 'button',
          text,
          buttons: (buttons || []).map((btn) =>
            btn.type === 'web_url'
              ? { type: 'web_url', url: btn.url, title: String(btn.title || 'Open').slice(0, 20) }
              : { type: 'postback', title: String(btn.title || 'Continue').slice(0, 20), payload: btn.payload },
          ),
        },
      },
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${account.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `Button template failed (HTTP ${response.status})`;
    throw new Error(errMsg);
  }
  return { endpoint, payload, response: data };
}

export async function sendPublicCommentReply({ account, commentId, text }) {
  if (!commentId || !text) return null;
  const base = getApiBase(account);
  const endpoint = `${base}/${encodeURIComponent(commentId)}/replies`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${account.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message: text }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = data?.error?.message || `Comment reply failed (HTTP ${response.status})`;
    throw new Error(errMsg);
  }
  return data;
}

export async function processIncomingEvent({
  source,
  triggerType,
  senderId,
  senderUsername,
  mediaId,
  eventId,
  text,
  rawPayload,
}) {
  const db = loadDb();
  const safeEventId = eventId || generateId('evt');
  const accountHandle = db.account?.username || 'yourbrand.studio';
  const activeBase = getApiBase(db.account);

  const steps = [
    {
      stage: 'webhook_received',
      label: 'Event received',
      detail: `${triggerType} from @${senderUsername || 'unknown'}`,
      status: 'done',
    },
  ];

  if (eventId && db.processedEventIds.includes(eventId)) {
    const skippedLog = {
      id: generateId('log'),
      source,
      triggerType,
      senderUsername: senderUsername || 'unknown',
      senderId: senderId || 'unknown',
      mediaId: mediaId || null,
      eventId: safeEventId,
      incomingText: text || '',
      matchedKeyword: null,
      automationId: null,
      automationName: null,
      replyText: null,
      buttonLabel: null,
      buttonUrl: null,
      publicReplySent: false,
      status: 'skipped',
      reason: 'Duplicate event ID — already replied once',
      rawPayload: rawPayload || null,
      createdAt: new Date().toISOString(),
    };
    db.logs.unshift(skippedLog);
    db.logs = db.logs.slice(0, 250);
    saveDb(db);
    steps.push({
      stage: 'dedup',
      label: 'Duplicate skipped',
      detail: 'Already processed this comment/message ID',
      status: 'warn',
    });
    return { log: skippedLog, steps, matched: false };
  }

  const match = matchAutomation({
    triggerType,
    text,
    mediaId,
    automations: db.automations,
  });

  if (!match) {
    const log = {
      id: generateId('log'),
      source,
      triggerType,
      senderUsername: senderUsername || 'unknown',
      senderId: senderId || 'unknown',
      mediaId: mediaId || null,
      eventId: safeEventId,
      incomingText: text || '',
      matchedKeyword: null,
      automationId: null,
      automationName: null,
      replyText: null,
      buttonLabel: null,
      buttonUrl: null,
      publicReplySent: false,
      status: 'skipped',
      reason: 'No matching active automation rule',
      rawPayload: rawPayload || null,
      createdAt: new Date().toISOString(),
    };
    db.logs.unshift(log);
    db.logs = db.logs.slice(0, 250);
    saveDb(db);
    steps.push({
      stage: 'rule_match',
      label: 'No rule matched',
      detail: `Checked ${db.automations.filter((a) => a.active).length} active rules`,
      status: 'warn',
    });
    return { log, steps, matched: false };
  }

  const { rule, matchedKeyword } = match;
  const tplVars = {
    username: senderUsername || 'there',
    keyword: matchedKeyword === 'ANY' ? '' : matchedKeyword,
    account: accountHandle,
  };
  const publicReplyText =
    triggerType === 'comment' && rule.publicCommentReply
      ? renderTemplate(rule.publicCommentReply, tplVars)
      : '';

  const isFollowGate = Boolean(rule.requireFollow);
  const replyText = isFollowGate
    ? renderTemplate(
        rule.gateIntroMessage ||
          'Hey {{username}}! Tap the button below and I will send your link right over.',
        tplVars,
      )
    : renderTemplate(rule.dmMessage, tplVars);

  const postbackPayload = isFollowGate ? `CHECK_FOLLOW:${rule.id}` : null;
  const interactiveButtons = isFollowGate
    ? [
        {
          type: 'postback',
          title: (rule.gateButtonLabel || 'Send Me The Link').slice(0, 20),
          payload: postbackPayload,
        },
      ]
    : rule.buttonLabel && rule.buttonUrl
      ? [{ type: 'web_url', title: rule.buttonLabel, url: rule.buttonUrl }]
      : [];

  steps.push({
    stage: 'rule_match',
    label: `Matched "${rule.name}"`,
    detail: isFollowGate
      ? `Follow-Gate enabled • Keyword "${matchedKeyword}"`
      : matchedKeyword === 'ANY'
        ? 'Any message trigger'
        : `Keyword "${matchedKeyword}"`,
    status: 'done',
  });

  const isLive = source === 'webhook' && db.account?.mode === 'live' && Boolean(db.account?.accessToken);

  // Per-rule user cooldown protection (prevents spamming repeat commenters)
  const cooldownHours = Number(rule.cooldownHours || 0);
  if (cooldownHours > 0 && senderId) {
    const cutoff = Date.now() - cooldownHours * 60 * 60 * 1000;
    const recentHit = db.logs.find(
      (l) =>
        l.automationId === rule.id &&
        l.senderId === senderId &&
        (l.status === 'sent' || l.status === 'simulated') &&
        new Date(l.createdAt).getTime() >= cutoff,
    );
    if (recentHit) {
      const skippedLog = {
        id: generateId('log'),
        source,
        triggerType,
        senderUsername: senderUsername || 'unknown',
        senderId,
        mediaId: mediaId || null,
        eventId: safeEventId,
        incomingText: text || '',
        matchedKeyword,
        automationId: rule.id,
        automationName: rule.name,
        replyText: null,
        buttonLabel: null,
        buttonUrl: null,
        publicReplySent: false,
        status: 'skipped',
        reason: `Cooldown active (${cooldownHours}h per user)`,
        rawPayload: rawPayload || null,
        createdAt: new Date().toISOString(),
      };
      db.logs.unshift(skippedLog);
      db.logs = db.logs.slice(0, 250);
      saveDb(db);
      steps.push({
        stage: 'cooldown',
        label: 'Skipped (cooldown)',
        detail: `User already received this automation within the last ${cooldownHours}h`,
        status: 'warn',
      });
      return { log: skippedLog, steps, matched: false };
    }
  }

  let status = isLive ? 'sent' : 'simulated';
  let reason = isFollowGate
    ? isLive
      ? triggerType === 'comment'
        ? 'Private Reply sent asking user to reply to verify follow status'
        : 'Follow-Gate button sent — waiting for user click'
      : 'Simulated Follow-Gate button (click button in preview to test follow check)'
    : isLive
      ? `Sent via Instagram Graph API (${GRAPH_VERSION})`
      : source === 'simulator'
        ? 'Simulated successfully (preview mode)'
        : 'Simulated — connect a live Instagram account to send real DMs';
  let publicReplySent = false;
  let apiResponse = null;

  if (isLive) {
    try {
      let dmResult;
      if (isFollowGate && triggerType === 'comment') {
        // Meta Private Replies (recipient.comment_id) only accept plain text (no button_template attachments).
        // Save a pending Follow-Gate check so when the user replies to this DM, we verify follow status
        // and send the rich Follow / Reward Button Template inside the open 24-hour window.
        db.pendingFollowChecks ||= {};
        if (senderId) {
          db.pendingFollowChecks[senderId] = {
            automationId: rule.id,
            senderUsername: senderUsername || 'instagram_user',
            createdAt: new Date().toISOString(),
          };
        }
        const safeText = `${replyText}\n\nReply "YES" right here and I'll check & send your link instantly!`;
        dmResult = await sendInstagramDm({
          account: db.account,
          triggerType,
          recipientId: senderId,
          commentId: eventId,
          text: safeText,
          buttonLabel: '',
          buttonUrl: '',
        });
      } else if (isFollowGate) {
        dmResult = await sendButtonTemplateDm({
          account: db.account,
          triggerType,
          recipientId: senderId,
          commentId: null,
          text: replyText,
          buttons: interactiveButtons,
        });
      } else {
        dmResult = await sendInstagramDm({
          account: db.account,
          triggerType,
          recipientId: senderId,
          commentId: triggerType === 'comment' ? eventId : null,
          text: replyText,
          buttonLabel: rule.buttonLabel,
          buttonUrl: rule.buttonUrl,
        });
      }
      apiResponse = dmResult.response;
      steps.push({
        stage: 'dm_sent',
        label: isFollowGate ? 'Follow-Gate button sent' : 'DM sent via Instagram API',
        detail: `POST ${dmResult.endpoint}`,
        status: 'done',
      });

      if (publicReplyText && eventId) {
        try {
          await sendPublicCommentReply({
            account: db.account,
            commentId: eventId,
            text: publicReplyText,
          });
          publicReplySent = true;
          steps.push({
            stage: 'comment_reply',
            label: 'Public comment reply posted',
            detail: publicReplyText,
            status: 'done',
          });
        } catch (commentErr) {
          steps.push({
            stage: 'comment_reply',
            label: 'Public reply failed',
            detail: commentErr.message,
            status: 'warn',
          });
        }
      }
    } catch (err) {
      status = 'failed';
      reason = err.message;
      steps.push({
        stage: 'dm_sent',
        label: 'Instagram API error',
        detail: err.message,
        status: 'error',
      });
    }
  } else {
    publicReplySent = Boolean(publicReplyText);
    steps.push({
      stage: 'dm_sent',
      label: isFollowGate ? 'Follow-Gate button ready (simulated)' : 'DM ready (simulated)',
      detail: isFollowGate
        ? `Postback button "${interactiveButtons[0].title}" → payload ${postbackPayload}`
        : `Would POST ${activeBase}/{ig_id}/messages`,
      status: 'done',
    });
    if (publicReplySent) {
      steps.push({
        stage: 'comment_reply',
        label: 'Public comment reply (simulated)',
        detail: publicReplyText,
        status: 'done',
      });
    }
  }

  if (eventId && status !== 'failed') {
    db.processedEventIds.push(eventId);
    if (db.processedEventIds.length > 1000) {
      db.processedEventIds = db.processedEventIds.slice(-1000);
    }
  }

  const ruleInDb = db.automations.find((a) => a.id === rule.id);
  if (ruleInDb && status !== 'failed' && !isFollowGate) {
    ruleInDb.triggeredCount = (ruleInDb.triggeredCount || 0) + 1;
    ruleInDb.updatedAt = new Date().toISOString();
  }

  const log = {
    id: generateId('log'),
    source,
    triggerType,
    senderUsername: senderUsername || 'unknown',
    senderId: senderId || 'unknown',
    mediaId: mediaId || null,
    eventId: safeEventId,
    incomingText: text || '',
    matchedKeyword,
    automationId: rule.id,
    automationName: rule.name,
    replyText,
    publicReplyText: publicReplyText || null,
    buttonLabel: isFollowGate ? null : rule.buttonLabel || null,
    buttonUrl: isFollowGate ? null : rule.buttonUrl || null,
    buttons: interactiveButtons,
    requireFollow: isFollowGate,
    publicReplySent,
    status,
    reason,
    apiResponse,
    rawPayload: rawPayload || null,
    createdAt: new Date().toISOString(),
  };

  db.logs.unshift(log);
  db.logs = db.logs.slice(0, 250);
  saveDb(db);

  return { log, steps, matched: true, rule, buttons: interactiveButtons, followGateActive: isFollowGate };
}

export async function processPostbackEvent({
  source,
  senderId,
  senderUsername,
  eventId,
  payload,
  buttonTitle,
  simulatedFollows,
  rawPayload,
}) {
  const db = loadDb();
  const accountHandle = db.account?.username || 'yourbrand.studio';
  const rawString = String(payload || '');
  const parts = rawString.split(':');
  const action = parts[0];
  const automationId = parts.slice(1).join(':');

  const steps = [
    {
      stage: 'postback_received',
      label: 'Button click received',
      detail: `messaging_postbacks → "${buttonTitle || action}" (${rawString})`,
      status: 'done',
    },
  ];

  const rule = db.automations.find((a) => a.id === automationId);
  if (action !== 'CHECK_FOLLOW' || !rule) {
    const log = {
      id: generateId('log'),
      source,
      triggerType: 'postback',
      senderUsername: senderUsername || 'unknown',
      senderId: senderId || 'unknown',
      mediaId: null,
      eventId: eventId || generateId('pb'),
      incomingText: buttonTitle || rawString,
      matchedKeyword: action || null,
      automationId: null,
      automationName: null,
      replyText: null,
      buttonLabel: null,
      buttonUrl: null,
      publicReplySent: false,
      status: 'skipped',
      reason: 'Unknown postback payload or deleted automation',
      rawPayload: rawPayload || null,
      createdAt: new Date().toISOString(),
    };
    db.logs.unshift(log);
    db.logs = db.logs.slice(0, 250);
    saveDb(db);
    steps.push({ stage: 'rule_lookup', label: 'Rule not found', detail: rawString, status: 'warn' });
    return { log, steps, follows: false, unlocked: false };
  }

  const isLive = source === 'webhook' && db.account?.mode === 'live' && Boolean(db.account?.accessToken);
  let follows = Boolean(simulatedFollows);
  let resolvedUsername = senderUsername || 'instagram_user';

  if (isLive) {
    try {
      const check = await checkUserFollowsBusiness({ account: db.account, senderId });
      follows = check.follows;
      if (check.username) resolvedUsername = check.username;
      steps.push({
        stage: 'follow_check',
        label: follows ? 'Follower verified' : 'Not following yet',
        detail: `GET /${senderId}?fields=is_user_follow_business → ${follows}`,
        status: follows ? 'done' : 'warn',
      });
    } catch (err) {
      steps.push({
        stage: 'follow_check',
        label: 'Follow status API error',
        detail: err.message,
        status: 'error',
      });
      const failLog = {
        id: generateId('log'),
        source,
        triggerType: 'postback',
        senderUsername: resolvedUsername,
        senderId: senderId || 'unknown',
        mediaId: null,
        eventId: eventId || generateId('pb'),
        incomingText: buttonTitle || rawString,
        matchedKeyword: 'CHECK_FOLLOW',
        automationId: rule.id,
        automationName: rule.name,
        replyText: null,
        buttonLabel: null,
        buttonUrl: null,
        publicReplySent: false,
        status: 'failed',
        reason: err.message,
        rawPayload: rawPayload || null,
        createdAt: new Date().toISOString(),
      };
      db.logs.unshift(failLog);
      db.logs = db.logs.slice(0, 250);
      saveDb(db);
      return { log: failLog, steps, follows: false, unlocked: false };
    }
  } else {
    steps.push({
      stage: 'follow_check',
      label: follows ? 'Follower verified (simulated)' : 'User is not following yet (simulated)',
      detail: `is_user_follow_business → ${follows}`,
      status: follows ? 'done' : 'warn',
    });
  }

  const tplVars = {
    username: resolvedUsername,
    keyword: (rule.keywords || [])[0] || '',
    account: accountHandle,
  };

  if (!follows) {
    const promptText = renderTemplate(
      rule.followPromptMessage ||
        'Quick step before I send it! Please follow @{{account}} first, then tap "I Followed" below.',
      tplVars,
    );
    const followBtnTitle =
      `Follow @${accountHandle}`.length <= 20 ? `Follow @${accountHandle}` : 'Follow Profile';
    const buttons = [
      {
        type: 'web_url',
        title: followBtnTitle,
        url: `https://instagram.com/${encodeURIComponent(accountHandle)}`,
      },
      {
        type: 'postback',
        title: (rule.followRetryButtonLabel || 'I Followed').slice(0, 20),
        payload: `CHECK_FOLLOW:${rule.id}`,
      },
    ];

    let status = 'follow_required';
    let reason = 'Asked user to follow before unlocking the reward DM';

    if (isLive) {
      try {
        const res = await sendButtonTemplateDm({
          account: db.account,
          triggerType: 'dm_keyword',
          recipientId: senderId,
          text: promptText,
          buttons,
        });
        steps.push({
          stage: 'ask_follow',
          label: 'Sent "Please Follow" prompt',
          detail: `POST ${res.endpoint}`,
          status: 'done',
        });
      } catch (err) {
        status = 'failed';
        reason = err.message;
        steps.push({ stage: 'ask_follow', label: 'Failed to send prompt', detail: err.message, status: 'error' });
      }
    } else {
      steps.push({
        stage: 'ask_follow',
        label: 'Sent "Please Follow" prompt (simulated)',
        detail: `Buttons: "${buttons[0].title}" + "${buttons[1].title}"`,
        status: 'done',
      });
    }

    const log = {
      id: generateId('log'),
      source,
      triggerType: 'postback',
      senderUsername: resolvedUsername,
      senderId: senderId || 'unknown',
      mediaId: null,
      eventId: eventId || generateId('pb'),
      incomingText: buttonTitle || 'Clicked button',
      matchedKeyword: 'NOT_FOLLOWING',
      automationId: rule.id,
      automationName: rule.name,
      replyText: promptText,
      buttons,
      publicReplySent: false,
      status,
      reason,
      rawPayload: rawPayload || null,
      createdAt: new Date().toISOString(),
    };
    db.logs.unshift(log);
    db.logs = db.logs.slice(0, 250);
    saveDb(db);
    return { log, steps, follows: false, unlocked: false, buttons, rule };
  }

  const unlockText = renderTemplate(rule.dmMessage, tplVars);
  const buttons =
    rule.buttonLabel && rule.buttonUrl
      ? [{ type: 'web_url', title: rule.buttonLabel, url: rule.buttonUrl }]
      : [];

  let status = isLive ? 'sent' : 'simulated';
  let reason = 'Follower verified — reward DM unlocked and sent';

  if (isLive) {
    try {
      const dmResult = await sendInstagramDm({
        account: db.account,
        triggerType: 'dm_keyword',
        recipientId: senderId,
        text: unlockText,
        buttonLabel: rule.buttonLabel,
        buttonUrl: rule.buttonUrl,
      });
      steps.push({
        stage: 'unlock_sent',
        label: 'Final reward DM sent!',
        detail: `POST ${dmResult.endpoint}`,
        status: 'done',
      });
    } catch (err) {
      status = 'failed';
      reason = err.message;
      steps.push({ stage: 'unlock_sent', label: 'Failed to send reward DM', detail: err.message, status: 'error' });
    }
  } else {
    steps.push({
      stage: 'unlock_sent',
      label: 'Final reward DM unlocked! (simulated)',
      detail: rule.buttonUrl ? `Delivered link: ${rule.buttonUrl}` : 'Delivered reward message',
      status: 'done',
    });
  }

  if (status !== 'failed') {
    rule.triggeredCount = (rule.triggeredCount || 0) + 1;
    rule.updatedAt = new Date().toISOString();
  }

  const log = {
    id: generateId('log'),
    source,
    triggerType: 'postback',
    senderUsername: resolvedUsername,
    senderId: senderId || 'unknown',
    mediaId: null,
    eventId: eventId || generateId('pb'),
    incomingText: buttonTitle || 'Clicked button',
    matchedKeyword: 'FOLLOW_VERIFIED',
    automationId: rule.id,
    automationName: rule.name,
    replyText: unlockText,
    buttonLabel: rule.buttonLabel || null,
    buttonUrl: rule.buttonUrl || null,
    buttons,
    publicReplySent: false,
    status,
    reason,
    rawPayload: rawPayload || null,
    createdAt: new Date().toISOString(),
  };

  db.logs.unshift(log);
  db.logs = db.logs.slice(0, 250);
  saveDb(db);
  return { log, steps, follows: true, unlocked: status !== 'failed', buttons, rule };
}
