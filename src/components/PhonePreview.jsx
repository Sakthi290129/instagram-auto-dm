import React from 'react';
import { ExternalLink, Instagram, Send, UserPlus } from 'lucide-react';

function renderPreviewText(template, username, keyword, accountHandle) {
  if (!template) return 'Your automated DM message will appear here...';
  return template
    .replace(/\{\{\s*username\s*\}\}/gi, username || 'maya.creates')
    .replace(/\{\{\s*keyword\s*\}\}/gi, keyword || 'INFO')
    .replace(/\{\{\s*account\s*\}\}/gi, accountHandle || 'yourbrand.studio');
}

export default function PhonePreview({
  account,
  triggerType = 'comment',
  senderUsername = 'maya.creates',
  incomingText = 'Can you send me the GUIDE?',
  dmMessage = '',
  publicCommentReply = '',
  buttonLabel = '',
  buttonUrl = '',
  keyword = 'GUIDE',
  requireFollow = false,
  gateButtonLabel = 'Send Me The Link',
  thread = null,
  onPostbackClick = null,
}) {
  const brandHandle = account?.username || 'yourbrand.studio';
  const renderedDm = renderPreviewText(dmMessage, senderUsername, keyword, brandHandle);
  const renderedPublic = renderPreviewText(publicCommentReply, senderUsername, keyword, brandHandle);

  const renderButtons = (buttons = []) =>
    buttons.map((btn, idx) =>
      btn.type === 'postback' ? (
        <button
          key={`${btn.payload}-${idx}`}
          type="button"
          className="dm-cta-card"
          style={{
            cursor: onPostbackClick ? 'pointer' : 'default',
            background: '#fff',
            color: '#be185d',
            borderColor: 'rgba(221, 42, 123, 0.35)',
          }}
          onClick={() => onPostbackClick?.(btn)}
        >
          <span>{btn.title}</span>
        </button>
      ) : (
        <a
          key={`${btn.url}-${idx}`}
          href={btn.url}
          target="_blank"
          rel="noreferrer"
          className="dm-cta-card"
          onClick={(e) => {
            if (!btn.url || btn.url.includes('example.com')) e.preventDefault();
          }}
        >
          {btn.title?.toLowerCase().includes('follow') ? <UserPlus size={12} /> : <ExternalLink size={12} />}
          <span>{btn.title}</span>
        </a>
      ),
    );

  return (
    <div className="phone-frame">
      <div className="phone-notch" />
      <div className="phone-screen">
        <div className="phone-header">
          <div className="avatar-ring" style={{ width: 28, height: 28 }}>
            <div className="avatar-inner" style={{ fontSize: 10 }}>
              {brandHandle.slice(0, 2).toUpperCase()}
            </div>
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>@{brandHandle}</div>
            <div style={{ fontSize: 10.5, color: '#64748b' }}>Instagram Auto-DM</div>
          </div>
          <Instagram size={15} style={{ marginLeft: 'auto', color: '#dd2a7b' }} />
        </div>

        <div className="phone-body">
          {Array.isArray(thread) && thread.length > 0 ? (
            thread.map((msg, i) => {
              if (msg.role === 'note') {
                return (
                  <div
                    key={i}
                    className="dm-meta-note"
                    style={msg.highlight ? { color: '#059669', fontWeight: 600 } : undefined}
                  >
                    {msg.text}
                  </div>
                );
              }
              if (msg.role === 'user') {
                return (
                  <div key={i} className="dm-bubble-in">
                    {msg.text}
                  </div>
                );
              }
              return (
                <React.Fragment key={i}>
                  <div className="dm-bubble-out">{msg.text}</div>
                  {msg.buttons?.length ? renderButtons(msg.buttons) : null}
                </React.Fragment>
              );
            })
          ) : (
            <>
              <div className="dm-meta-note">
                {triggerType === 'comment'
                  ? `Comment on post by @${senderUsername}`
                  : triggerType === 'story_reply'
                    ? `Story reply from @${senderUsername}`
                    : `Incoming DM from @${senderUsername}`}
              </div>

              <div className="dm-bubble-in">{incomingText || 'GUIDE please!'}</div>

              {triggerType === 'comment' && publicCommentReply ? (
                <div className="dm-meta-note" style={{ color: '#059669', fontWeight: 600 }}>
                  Public reply: “{renderedPublic}”
                </div>
              ) : null}

              <div className="dm-bubble-out">{renderedDm}</div>

              {requireFollow ? (
                <div
                  className="dm-cta-card"
                  style={{
                    background: '#fff',
                    color: '#be185d',
                    borderColor: 'rgba(221, 42, 123, 0.35)',
                  }}
                >
                  <span>{gateButtonLabel || 'Send Me The Link'}</span>
                </div>
              ) : buttonLabel && buttonUrl ? (
                renderButtons([{ type: 'web_url', title: buttonLabel, url: buttonUrl }])
              ) : null}
            </>
          )}
        </div>

        <div className="phone-footer">
          <span style={{ flex: 1 }}>Message...</span>
          <Send size={14} />
        </div>
      </div>
    </div>
  );
}
