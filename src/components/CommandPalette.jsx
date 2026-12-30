import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, FileText, Home, LayoutTemplate, Moon, Package, Search, Sun, Users, Zap } from 'lucide-react';

export default function CommandPalette({
  open,
  onClose,
  automations = [],
  products = [],
  contacts = [],
  theme,
  onToggleTheme,
  onNavigate,
  onOpenRule,
  onNewRule,
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [
      { id: 'act_new', group: 'Actions', label: 'New Automation', icon: Zap, run: () => onNewRule() },
      {
        id: 'act_theme',
        group: 'Actions',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        icon: theme === 'dark' ? Sun : Moon,
        run: () => onToggleTheme(),
      },
      { id: 'nav_dash', group: 'Navigate', label: 'Overview', icon: Home, run: () => onNavigate('dashboard') },
      { id: 'nav_auto', group: 'Navigate', label: 'Automations', icon: Zap, run: () => onNavigate('automations') },
      { id: 'nav_tpl', group: 'Navigate', label: 'Reply Templates', icon: FileText, run: () => onNavigate('templates') },
      { id: 'nav_bio', group: 'Navigate', label: 'Bio Page', icon: LayoutTemplate, run: () => onNavigate('bio') },
      { id: 'nav_prod', group: 'Navigate', label: 'Links & Products', icon: Package, run: () => onNavigate('products') },
      { id: 'nav_aud', group: 'Navigate', label: 'Audience', icon: Users, run: () => onNavigate('audience') },
      ...automations.map((a) => ({
        id: `auto_${a.id}`,
        group: 'Automations',
        label: a.name,
        meta: a.active ? 'Active' : 'Paused',
        icon: Zap,
        run: () => onOpenRule(a),
      })),
      ...products.map((p) => ({
        id: `prod_${p.id}`,
        group: 'Links & Products',
        label: p.title,
        meta: p.priceLabel,
        icon: Package,
        run: () => onNavigate('products'),
      })),
      ...contacts.slice(0, 8).map((c) => ({
        id: `usr_${c.username}`,
        group: 'Audience',
        label: `@${c.username}`,
        meta: c.followStatus,
        icon: Users,
        run: () => onNavigate('audience'),
      })),
    ];

    if (!q) return list.slice(0, 14);
    return list.filter(
      (i) => i.label.toLowerCase().includes(q) || (i.group || '').toLowerCase().includes(q),
    );
  }, [query, automations, products, contacts, theme, onNavigate, onOpenRule, onNewRule, onToggleTheme]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ alignItems: 'start', paddingTop: '12vh' }}>
      <div className="cmd-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-row">
          <Search size={17} style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            className="cmd-input"
            placeholder="Search pages, automations, links, or contacts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && items[0]) {
                items[0].run();
                onClose();
              }
            }}
          />
          <span className="cmd-kbd">ESC</span>
        </div>

        <div className="cmd-list">
          {items.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              No matching results.
            </div>
          ) : (
            items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className="cmd-item"
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Icon size={15} style={{ color: 'var(--text-muted)' }} />
                    <span style={{ fontWeight: 500 }}>{item.label}</span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.group}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {item.meta ? (
                      <span className="pill pill-neutral" style={{ fontSize: 10.5, padding: '2px 7px' }}>
                        {item.meta}
                      </span>
                    ) : null}
                    <ArrowRight size={13} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
