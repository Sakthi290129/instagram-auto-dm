import React, { useState } from 'react';
import Tilt3D from '../components/Tilt3D.jsx';
import { Edit3, ExternalLink, MousePointerClick, Plus, Trash2, X, Zap } from 'lucide-react';
import { api } from '../api.js';

const GRADIENTS = [
  'linear-gradient(135deg, #6D28D9 0%, #DB2777 100%)',
  'linear-gradient(135deg, #0F172A 0%, #4338CA 100%)',
  'linear-gradient(135deg, #EA580C 0%, #E11D48 100%)',
  'linear-gradient(135deg, #059669 0%, #0D9488 100%)',
];

const EMPTY = {
  title: '',
  subtitle: '',
  category: 'FREEBIE',
  priceLabel: 'Free',
  url: '',
  accent: GRADIENTS[0],
  visibleInBio: true,
};

export default function ProductsView({ products, onChanged, onCreateAutoDmForProduct, notify }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setForm({
      title: p.title,
      subtitle: p.subtitle || '',
      category: p.category || 'LINK',
      priceLabel: p.priceLabel || 'Free',
      url: p.url || '',
      accent: p.accent || GRADIENTS[0],
      visibleInBio: p.visibleInBio !== false,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.updateProduct(editing.id, form);
        notify('Product updated.');
      } else {
        await api.createProduct(form);
        notify('Product added to your Storefront!');
      }
      setModalOpen(false);
      await onChanged?.();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible(p) {
    try {
      await api.updateProduct(p.id, { visibleInBio: !p.visibleInBio });
      await onChanged?.();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function remove(p) {
    try {
      await api.deleteProduct(p.id);
      await onChanged?.();
      notify('Removed from storefront.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <div>
          <h2 style={{ fontSize: 19 }}>Links & Products</h2>
          <p className="card-subtitle">Published on your bio page and available to attach inside automations.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <Plus size={15} /> Add Product / Link
        </button>
      </div>

      {products.length === 0 ? (
        <div className="card empty-state" style={{ padding: '48px 20px' }}>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>No links or products added yet</div>
          <p style={{ fontSize: 13.5, maxWidth: 420 }}>
            Add your first destination link, resource, or product to display it on your public bio page and attach it to automated direct messages.
          </p>
          <button className="btn btn-primary btn-sm" onClick={openNew}>
            <Plus size={14} /> Add Link or Product
          </button>
        </div>
      ) : (
      <div className="products-grid">
        {products.map((p) => (
          <Tilt3D className="product-card" maxTilt={6} key={p.id}>
            <div className="product-cover" style={{ background: p.accent }}>
              <span className="pill" style={{ background: 'rgba(20,20,19,0.45)', color: '#fff' }}>
                {p.category}
              </span>
              <span className="pill" style={{ background: 'rgba(255,255,255,0.92)', color: '#141413' }}>
                {p.priceLabel}
              </span>
            </div>
            <div className="product-body">
              <div style={{ fontSize: 15.5, fontWeight: 700 }}>{p.title}</div>
              <div style={{ fontSize: 12.75, color: '#848078', lineHeight: 1.45 }}>{p.subtitle}</div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 'auto',
                  paddingTop: 10,
                  borderTop: '1px solid #f1eee8',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: '#52504b' }}>
                  <MousePointerClick size={13} /> {p.clicks || 0} clicks
                </span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11.5, color: '#848078' }}>
                  In bio
                  <button
                    type="button"
                    className={`switch ${p.visibleInBio !== false ? 'on' : ''}`}
                    style={{ width: 34, height: 20 }}
                    onClick={() => toggleVisible(p)}
                  >
                    <span
                      className="switch-knob"
                      style={{
                        width: 14,
                        height: 14,
                        transform: p.visibleInBio !== false ? 'translateX(14px)' : 'none',
                      }}
                    />
                  </button>
                </label>
              </div>

              <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onCreateAutoDmForProduct(p)}
                >
                  <Zap size={13} /> AutoDM This
                </button>
                <a href={p.url} target="_blank" rel="noreferrer" className="icon-btn" title="Open link">
                  <ExternalLink size={14} />
                </a>
                <button type="button" className="icon-btn" title="Edit" onClick={() => openEdit(p)}>
                  <Edit3 size={14} />
                </button>
                <button type="button" className="icon-btn danger" title="Delete" onClick={() => remove(p)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </Tilt3D>
        ))}
      </div>
      )}

      {modalOpen ? (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <div className="modal-head">
              <h3 style={{ fontSize: 17 }}>{editing ? 'Edit Product / Link' : 'Add Product or Freebie'}</h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body-stack">
              <div className="field">
                <label className="field-label">Title</label>
                <input
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Free Notion Creator Template"
                  required
                />
              </div>
              <div className="field">
                <label className="field-label">Short description</label>
                <input
                  className="input"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="1-line summary shown in your bio storefront"
                />
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label className="field-label">Category</label>
                  <select
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="FREEBIE">Freebie / Lead Magnet</option>
                    <option value="TEMPLATE">Template / PDF</option>
                    <option value="BOOKING">1:1 Call / Booking</option>
                    <option value="COMMUNITY">Community</option>
                    <option value="COURSE">Course</option>
                    <option value="LINK">External Link</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Price badge</label>
                  <input
                    className="input"
                    value={form.priceLabel}
                    onChange={(e) => setForm({ ...form, priceLabel: e.target.value })}
                    placeholder="Free or $19"
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Destination URL</label>
                <input
                  className="input"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://..."
                  required
                />
              </div>
              <div className="field">
                <label className="field-label">Cover gradient</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {GRADIENTS.map((g) => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setForm({ ...form, accent: g })}
                      style={{
                        width: 44,
                        height: 30,
                        borderRadius: 9,
                        background: g,
                        border: form.accent === g ? '3px solid #141413' : '2px solid transparent',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add to Storefront'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
