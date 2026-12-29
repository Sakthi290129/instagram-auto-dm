import React, { useState } from 'react';
import { AlertTriangle, Check, Play, UserCheck, UserX, XCircle } from 'lucide-react';
import PhonePreview from '../components/PhonePreview.jsx';
import { api } from '../api.js';

export default function SimulatorView({ account, media = [], onSimulated, notify }) {
  const [triggerType, setTriggerType] = useState('comment');
  const [senderUsername, setSenderUsername] = useState('alex.creates');
  const [mediaId, setMediaId] = useState(media[0]?.id || 'media_reel_01');
  const [text, setText] = useState('Can you send me the GUIDE please?');
  const [userFollows, setUserFollows] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [thread, setThread] = useState([]);

  async function runTest(e) {
    e.preventDefault();
    setRunning(true);
    try {
      const data = await api.simulateEvent({
        triggerType,
        senderUsername,
        mediaId: triggerType === 'comment' ? mediaId : null,
        text,
      });
      setResult(data);
      const nextThread = [
        {
          role: 'note',
          text:
            triggerType === 'comment'
              ? `Comment on post by @${senderUsername.replace(/^@/, '') || 'alex.creates'}`
              : triggerType === 'story_reply'
                ? `Story reply from @${senderUsername.replace(/^@/, '') || 'alex.creates'}`
                : `Incoming DM from @${senderUsername.replace(/^@/, '') || 'alex.creates'}`,
        },
        { role: 'user', text },
      ];
      if (data.log?.publicReplyText) {
        nextThread.push({ role: 'note', text: `Public reply: “${data.log.publicReplyText}”`, highlight: true });
      }
      if (data.matched && data.log?.replyText) {
        nextThread.push({
          role: 'bot',
          text: data.log.replyText,
          buttons: data.buttons || data.log.buttons || [],
        });
      }
      setThread(nextThread);
      onSimulated?.();
      notify(
        data.matched
          ? data.followGateActive
            ? `Matched Follow-Gate rule — tap the button inside the phone!`
            : `Matched "${data.rule?.name}" — DM simulated!`
          : 'No active rule matched this text.',
      );
    } catch (err) {
      notify(err.message, true);
    } finally {
      setRunning(false);
    }
  }

  async function handlePostbackClick(btn) {
    if (!btn?.payload) return;
    setRunning(true);
    try {
      const data = await api.simulatePostback({
        senderUsername,
        payload: btn.payload,
        buttonTitle: btn.title,
        follows: userFollows,
      });
      setResult(data);
      setThread((prev) => [
        ...prev,
        { role: 'user', text: `[Clicked] ${btn.title}` },
        ...(data.log?.replyText
          ? [{ role: 'bot', text: data.log.replyText, buttons: data.buttons || [] }]
          : []),
      ]);
      onSimulated?.();
      notify(
        data.unlocked
          ? 'Follower verified! Final link unlocked and sent.'
          : 'Not following yet — asked user to follow first!',
      );
    } catch (err) {
      notify(err.message, true);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="grid-2-wide" style={{ alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <form className="card card-pad" onSubmit={runTest} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h3 className="card-title">Live Webhook & Follow-Gate Simulator</h3>
            <p className="card-subtitle">
              Test the full flow: trigger a rule, click the button inside the phone with Follow OFF (asks to follow),
              then flip Follow ON and click again to unlock!
            </p>
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label">Event type</label>
              <select className="select" value={triggerType} onChange={(e) => setTriggerType(e.target.value)}>
                <option value="comment">Comment on Post / Reel</option>
                <option value="dm_keyword">Incoming DM</option>
                <option value="story_reply">Story Reply</option>
              </select>
            </div>

            <div className="field">
              <label className="field-label">Sender username</label>
              <input
                className="input"
                value={senderUsername}
                onChange={(e) => setSenderUsername(e.target.value)}
                placeholder="alex.creates"
              />
            </div>
          </div>

          {triggerType === 'comment' ? (
            <div className="field">
              <label className="field-label">Target post</label>
              <select className="select" value={mediaId} onChange={(e) => setMediaId(e.target.value)}>
                {media.length === 0 ? <option value="media_reel_01">Sample Reel (media_reel_01)</option> : null}
                {media.map((m) => (
                  <option key={m.id} value={m.id}>
                    [{m.media_type}] {(m.caption || m.id).slice(0, 56)}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="field">
            <label className="field-label">Sample comment or message</label>
            <textarea
              className="textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder='Try "GUIDE", "TEMPLATE", "PRICE", or random text...'
              required
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
              {['Can you send the GUIDE?', 'TEMPLATE please!', 'What is your PRICE?', 'Awesome video!'].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setText(sample)}
                  >
                    {sample}
                  </button>
                ),
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={running} style={{ alignSelf: 'flex-start' }}>
            <Play size={15} /> {running ? 'Running Webhook...' : 'Simulate Webhook Event'}
          </button>
        </form>

        {result ? (
          <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="card-title">Execution Trace</h3>
              <span
                className={`pill ${
                  result.unlocked
                    ? 'pill-green'
                    : result.follows === false && result.log?.status === 'follow_required'
                      ? 'pill-amber'
                      : result.matched
                        ? 'pill-green'
                        : 'pill-amber'
                }`}
              >
                {result.unlocked
                  ? 'Unlocked!'
                  : result.log?.status === 'follow_required'
                    ? 'Follow Required'
                    : result.matched
                      ? 'Rule Matched'
                      : 'No Match'}
              </span>
            </div>

            <div className="trace-list">
              {(result.steps || []).map((step, i) => (
                <div className="trace-item" key={i}>
                  <div className={`trace-dot ${step.status}`}>
                    {step.status === 'done' ? (
                      <Check size={13} />
                    ) : step.status === 'error' ? (
                      <XCircle size={13} />
                    ) : (
                      <AlertTriangle size={13} />
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>{step.label}</div>
                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>{step.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#7c879d', marginBottom: 6 }}>
                META WEBHOOK PAYLOAD SENT TO ENGINE
              </div>
              <pre className="pre-json">{JSON.stringify(result.rawPayload, null, 2)}</pre>
            </div>
          </div>
        ) : null}
      </div>

      <div className="card card-pad" style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center' }}>
          <h3 className="card-title">Interactive Instagram DM</h3>
          <p className="card-subtitle">Click buttons inside the phone to test the Follow-Gate.</p>
        </div>

        <button
          type="button"
          className={`btn btn-sm ${userFollows ? 'btn-dark' : 'btn-secondary'}`}
          onClick={() => setUserFollows((v) => !v)}
          style={{
            alignSelf: 'center',
            background: userFollows ? '#ecfdf5' : '#fffbeb',
            color: userFollows ? '#065f46' : '#92400e',
            borderColor: userFollows ? '#6ee7b7' : '#fcd34d',
          }}
        >
          {userFollows ? <UserCheck size={14} /> : <UserX size={14} />}
          <span>
            Simulate user follows @{account?.username || 'yourbrand.studio'}:{' '}
            <strong>{userFollows ? 'YES' : 'NO'}</strong>
          </span>
        </button>

        <PhonePreview
          account={account}
          triggerType={triggerType}
          senderUsername={senderUsername.replace(/^@/, '') || 'alex.creates'}
          incomingText={text}
          dmMessage="Run a simulation on the left to test your active rules (try GUIDE for the Follow-Gate demo!)."
          thread={thread.length > 0 ? thread : null}
          onPostbackClick={handlePostbackClick}
        />
      </div>
    </div>
  );
}
