import React, { useState } from 'react';
import Tilt3D from '../components/Tilt3D.jsx';
import { FileText, Plus, Trash2, X, Zap } from 'lucide-react';
import { api } from '../api.js';

const EMPTY = {
  title: '',
  category: 'GENERAL',
  body: '',
  buttonLabel: '',
  buttonUrl: '',
};

export default function TemplatesView({ templates = [], onChanged, onUseTemplate, notify }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createTemplate(form);
      setOpen(false);
      setForm(EMPTY);
      await onChanged?.();
      notify('Reply template saved.');
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(tpl) {
    try {
      await api.deleteTemplate(tpl.id);
      await onChanged?.();
      notify('Template deleted.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: 19 }}>Reply Templates</h2>
          <p className="card-subtitle">Save reusable automated message copy and apply it to new automations in one click.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus size={15} /> New Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="card empty-state" style={{ padding: '48px 20px' }}>
          <FileText size={26} />
          <div style={{ fontWeight: 700, color: 'var(--text)' }}>No saved templates yet</div>
          <p style={{ fontSize: 13.5, maxWidth: 420 }}>
            Create reusable message templates for product links, inquiries, or follow verification prompts.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            <Plus size={14} /> Create First Template
          </button>
        </div>
      ) : (
        <div className="automations-grid">
          {templates.map((tpl) => (
            <Tilt3D className="flow-card" maxTilt={6} key={tpl.id}>
              <div className="flow-card-body">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <span className="pill pill-neutral" style={{ marginBottom: 6, fontSize: 10.5 }}>
                      {tpl.category}
                    </span>
                    <h3 style={{ fontSize: 15.5 }}>{tpl.title}</h3>
                  </div>
                  <button type="button" className="icon-btn danger" onClick={() => handleDelete(tpl)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="rule-preview">{tpl.body}</div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onUseTemplate(tpl)}>
                    <Zap size={13} /> Use in Automation
                  </button>
                </div>
              </div>
            </Tilt3D>
          ))}
        </div>
      )}

      {open ? (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleCreate}>
            <div className="modal-head">
              <h3 style={{ fontSize: 17 }}>New Reply Template</h3>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body-stack">
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label className="field-label">Template name</label>
                  <input
                    className="input"
                    placeholder="Product Link Delivery"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label">Category</label>
                  <select
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="GENERAL">General</option>
                    <option value="PRODUCT">Product Link</option>
                    <option value="FOLLOW">Follow Prompt</option>
                    <option value="INQUIRY">Inquiry Reply</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label className="field-label">Message body</label>
                <textarea
                  className="textarea"
                  placeholder="Hello {{username}}, here is the requested link."
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  required
                />
                <span className="field-hint">Supports {'{{username}}'} and {'{{keyword}}'} placeholders.</span>
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label className="field-label">Default button label (optional)</label>
                  <input
                    className="input"
                    value={form.buttonLabel}
                    onChange={(e) => setForm({ ...form, buttonLabel: e.target.value })}
                    placeholder="Open Link"
                  />
                </div>
                <div className="field">
                  <label className="field-label">Default URL (optional)</label>
                  <input
                    className="input"
                    value={form.buttonUrl}
                    onChange={(e) => setForm({ ...form, buttonUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Template'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
