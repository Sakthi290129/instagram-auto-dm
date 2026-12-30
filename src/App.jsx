import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  FlaskConical,
  Home,
  Instagram,
  LayoutTemplate,
  Link2,
  Lock,
  Menu,
  Moon,
  Package,
  Plus,
  ScrollText,
  Search,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import { api } from './api.js';
import CommandPalette from './components/CommandPalette.jsx';
import DashboardView from './views/DashboardView.jsx';
import AutoDmStudioView from './views/AutoDmStudioView.jsx';
import TemplatesView from './views/TemplatesView.jsx';
import LinkInBioView from './views/LinkInBioView.jsx';
import ProductsView from './views/ProductsView.jsx';
import AudienceView from './views/AudienceView.jsx';
import SimulatorView from './views/SimulatorView.jsx';
import LogsView from './views/LogsView.jsx';
import ConnectView from './views/ConnectView.jsx';
import PublicBioPage from './views/PublicBioPage.jsx';

const ROUTE_TO_TAB = {
  '/': 'dashboard',
  '/automations': 'automations',
  '/templates': 'templates',
  '/bio': 'bio',
  '/products': 'products',
  '/audience': 'audience',
  '/simulator': 'simulator',
  '/logs': 'logs',
  '/connect': 'connect',
};

const TAB_TO_ROUTE = {
  dashboard: '/',
  automations: '/automations',
  templates: '/templates',
  bio: '/bio',
  products: '/products',
  audience: '/audience',
  simulator: '/simulator',
  logs: '/logs',
  connect: '/connect',
};

const PAGE_TITLES = {
  dashboard: 'Overview',
  automations: 'Automations',
  templates: 'Reply Templates',
  bio: 'Bio Page',
  products: 'Links & Products',
  audience: 'Audience',
  simulator: 'Simulator',
  logs: 'Activity Logs',
  connect: 'Settings',
};

function getInitialTab() {
  return ROUTE_TO_TAB[window.location.pathname] || 'dashboard';
}

export default function App() {
  // Standalone public Link-in-Bio page at /p/:handle
  if (window.location.pathname.startsWith('/p/')) {
    return <PublicBioPage />;
  }

  const [theme, setTheme] = useState(() => localStorage.getItem('pulsedm_theme') || 'light');
  const [tab, setTab] = useState(getInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const [lockRequired, setLockRequired] = useState(false);
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('pulsedm_unlocked') === '1');
  const [pwInput, setPwInput] = useState('');
  const [pwError, setPwError] = useState('');

  const [configStatus, setConfigStatus] = useState(null);
  const [account, setAccount] = useState(null);
  const [media, setMedia] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [products, setProducts] = useState([]);
  const [bioPage, setBioPage] = useState(null);
  const [leadsData, setLeadsData] = useState({ contacts: [], emailLeads: [] });
  const [logs, setLogs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [builderState, setBuilderState] = useState({ open: false, rule: null });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pulsedm_theme', theme);
  }, [theme]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  }, []);

  const refreshAll = useCallback(async () => {
    const [cfg, acc, med, autoRes, tplRes, prodRes, bioRes, leadRes, logRes, ana] = await Promise.all([
      api.getConfigStatus(),
      api.getAccount(),
      api.getMedia(),
      api.getAutomations(),
      api.getTemplates(),
      api.getProducts(),
      api.getBio(),
      api.getLeads(),
      api.getLogs(),
      api.getAnalytics(),
    ]);
    setConfigStatus(cfg);
    setAccount(acc.account);
    setMedia(med.media || []);
    setAutomations(autoRes.automations || []);
    setTemplates(tplRes.templates || []);
    setProducts(prodRes.products || []);
    setBioPage(bioRes.bioPage || null);
    setLeadsData({ contacts: leadRes.contacts || [], emailLeads: leadRes.emailLeads || [] });
    setLogs(logRes.logs || []);
    setAnalytics(ana);
  }, []);

  useEffect(() => {
    api
      .getSecurityStatus()
      .then((sec) => setLockRequired(Boolean(sec.lockEnabled)))
      .catch(() => {});

    refreshAll()
      .catch((err) => notify(err.message || 'Failed to load workspace data', true))
      .finally(() => setLoading(false));

    const params = new URLSearchParams(window.location.search);
    if (params.get('connected') === '1') {
      notify('Instagram account connected.');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('error')) {
      notify(`Connection error: ${params.get('error')}`, true);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const onPop = () => setTab(getInitialTab());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [refreshAll, notify]);

  async function handleUnlock(e) {
    e.preventDefault();
    setPwError('');
    try {
      await api.verifyAdminPassword(pwInput);
      sessionStorage.setItem('pulsedm_unlocked', '1');
      setUnlocked(true);
      setPwInput('');
    } catch (err) {
      setPwError(err.message || 'Incorrect password.');
    }
  }

  function navigate(nextTab) {
    setTab(nextTab);
    setMobileMenuOpen(false);
    if (nextTab !== 'automations') setBuilderState({ open: false, rule: null });
    const nextPath = TAB_TO_ROUTE[nextTab] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo(0, 0);
  }

  function openNewAutoDm(prefillRule = null) {
    setTab('automations');
    setMobileMenuOpen(false);
    if (window.location.pathname !== '/automations') {
      window.history.pushState({}, '', '/automations');
    }
    setBuilderState({ open: true, rule: prefillRule });
    window.scrollTo(0, 0);
  }

  function handleCreateAutoDmForProduct(product) {
    openNewAutoDm({
      name: `${product.title}`,
      triggerType: 'comment',
      matchMode: 'contains',
      keywords: [product.category === 'FREEBIE' ? 'GUIDE' : 'LINK'],
      mediaId: 'any',
      publicCommentReply: 'We have sent the link to your direct messages.',
      dmMessage: `Hello {{username}}, here is the requested link for ${product.title}.`,
      buttonLabel: product.title.slice(0, 20),
      buttonUrl: product.url,
      requireFollow: true,
      gateIntroMessage: `Hello {{username}}, reply YES to receive ${product.title}.`,
      gateButtonLabel: 'Send Link',
      followPromptMessage:
        'Please follow @{{account}} first, then tap "I Followed" below to unlock the link.',
      followRetryButtonLabel: 'I Followed',
      cooldownHours: 0,
      active: true,
    });
  }

  function handleUseTemplate(tpl) {
    openNewAutoDm({
      name: tpl.title,
      triggerType: 'comment',
      matchMode: 'contains',
      keywords: ['LINK'],
      mediaId: 'any',
      publicCommentReply: 'We have sent the link to your direct messages.',
      dmMessage: tpl.body,
      buttonLabel: tpl.buttonLabel || '',
      buttonUrl: tpl.buttonUrl || '',
      requireFollow: true,
      gateIntroMessage: 'Hello {{username}}, reply YES to receive the requested link.',
      gateButtonLabel: 'Send Link',
      followPromptMessage:
        'Please follow @{{account}} first, then tap "I Followed" below to unlock the link.',
      followRetryButtonLabel: 'I Followed',
      cooldownHours: 24,
      active: true,
    });
  }

  async function handleConnectDemo() {
    notify('Demo mode is disabled in production.', true);
  }

  async function handleConnectLive() {
    try {
      const { url } = await api.getInstagramAuthUrl();
      window.location.href = url;
    } catch (err) {
      notify(err.message, true);
      navigate('connect');
    }
  }

  async function handleConnectToken(payload) {
    try {
      const data = await api.connectWithToken(payload);
      setAccount(data.account);
      setMedia(data.media || []);
      notify(
        data.webhookSubscribed
          ? `Connected @${data.account.username} and subscribed webhooks.`
          : `Connected @${data.account.username}.`,
      );
      await refreshAll();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleRefreshToken() {
    try {
      const data = await api.refreshToken();
      setAccount(data.account);
      notify('Access token refreshed.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleSyncMedia() {
    try {
      const data = await api.getMedia(true);
      setMedia(data.media || []);
      notify(`Synced ${(data.media || []).length} posts.`);
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleDisconnect() {
    try {
      await api.disconnectAccount();
      setAccount(null);
      setMedia([]);
      notify('Instagram account disconnected.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleSaveRule(form, id) {
    if (id) {
      await api.updateAutomation(id, form);
      notify('Automation updated.');
    } else {
      await api.createAutomation(form);
      notify('Automation published.');
    }
    await refreshAll();
  }

  async function handleToggleRule(rule) {
    try {
      await api.toggleAutomation(rule.id, !rule.active);
      await refreshAll();
      notify(`${rule.name} ${!rule.active ? 'activated' : 'paused'}.`);
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleDuplicateRule(rule) {
    try {
      await api.createAutomation({ ...rule, name: `${rule.name} (Copy)`, active: false });
      await refreshAll();
      notify('Automation duplicated.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleDeleteRule(rule) {
    try {
      await api.deleteAutomation(rule.id);
      await refreshAll();
      notify('Automation deleted.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleClearLogs() {
    try {
      await api.clearLogs();
      await refreshAll();
      notify('Activity logs cleared.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  if (lockRequired && !unlocked) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
        <form
          className="card card-pad"
          style={{ width: 'min(380px, 100%)', display: 'flex', flexDirection: 'column', gap: 14 }}
          onSubmit={handleUnlock}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark">
              <Lock size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: 18 }}>PulseDM Admin</h2>
              <p className="card-subtitle">Enter your workspace password to continue.</p>
            </div>
          </div>
          {pwError ? <div className="alert alert-red">{pwError}</div> : null}
          <input
            className="input"
            type="password"
            placeholder="Password"
            value={pwInput}
            onChange={(e) => setPwInput(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary">
            Unlock Workspace
          </button>
        </form>
      </div>
    );
  }

  const navGroups = [
    {
      label: 'Workspace',
      items: [
        { key: 'dashboard', label: 'Overview', icon: Home },
        { key: 'automations', label: 'Automations', icon: Zap, badge: automations.filter((a) => a.active).length },
        { key: 'templates', label: 'Templates', icon: FileText, badge: templates.length },
        { key: 'bio', label: 'Bio Page', icon: LayoutTemplate },
        { key: 'products', label: 'Links & Products', icon: Package, badge: products.length },
      ],
    },
    {
      label: 'Analytics',
      items: [
        {
          key: 'audience',
          label: 'Audience',
          icon: Users,
          badge: leadsData.contacts.length + leadsData.emailLeads.length,
        },
        { key: 'logs', label: 'Activity Logs', icon: ScrollText },
        { key: 'simulator', label: 'Simulator', icon: FlaskConical },
      ],
    },
    {
      label: 'System',
      items: [{ key: 'connect', label: 'Settings', icon: Link2 }],
    },
  ];

  const bioHandle = bioPage?.handle || 'creator';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Instagram size={18} />
          </div>
          <div>
            <div className="brand-title">PulseDM</div>
            <div className="brand-sub">Automation Suite</div>
          </div>
        </div>

        <div className="nav-scroll">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              <nav className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      className={`nav-item ${tab === item.key ? 'active' : ''}`}
                      onClick={() => navigate(item.key)}
                    >
                      <Icon size={16.5} />
                      <span>{item.label}</span>
                      {typeof item.badge === 'number' && item.badge > 0 ? (
                        <span className="nav-badge">{item.badge}</span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <a href={`/p/${bioHandle}?from=studio`} className="bio-shortcut">
            <span>/p/{bioHandle}</span>
            <ExternalLink size={13} />
          </a>
          <button className="account-chip" onClick={() => navigate('connect')}>
            <div className="avatar-ring">
              <div className="avatar-inner">
                {account?.profilePictureUrl ? (
                  <img src={account.profilePictureUrl} alt={account.username} />
                ) : account ? (
                  account.username.slice(0, 2).toUpperCase()
                ) : (
                  <Instagram size={15} />
                )}
              </div>
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'var(--text)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {account ? `@${account.username}` : 'Not connected'}
              </div>
              <div style={{ fontSize: 11.25, color: account?.mode === 'live' ? '#059669' : 'var(--text-muted)', fontWeight: 500 }}>
                {account ? (account.mode === 'live' ? 'Connected' : 'Pending') : 'Not connected'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="topbar-title">{PAGE_TITLES[tab] || 'PulseDM'}</h1>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => setCmdOpen(true)}
              aria-label="Quick search"
            >
              <Search size={14} />
              <span className="cmd-trigger-label">Search...</span>
              <span className="cmd-kbd">Ctrl K</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <span className={`pill ${account?.mode === 'live' ? 'pill-green' : 'pill-neutral'}`}>
              <span className="pill-dot" />
              {account?.mode === 'live' ? 'Connected' : 'Disconnected'}
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => openNewAutoDm(null)}>
              <Plus size={15} /> New Automation
            </button>
          </div>
        </header>

        <main className="content">
          {loading ? (
            <div className="card empty-state" style={{ padding: 64 }}>
              Loading workspace...
            </div>
          ) : tab === 'dashboard' ? (
            <DashboardView
              account={account}
              bioPage={bioPage}
              media={media}
              analytics={analytics}
              automations={automations}
              logs={logs}
              onNavigate={navigate}
              onNewRule={() => openNewAutoDm(null)}
              onToggleRule={handleToggleRule}
            />
          ) : tab === 'automations' ? (
            <AutoDmStudioView
              automations={automations}
              media={media}
              products={products}
              account={account}
              builderState={builderState}
              onSyncMedia={handleSyncMedia}
              onOpenBuilder={(rule) => setBuilderState({ open: true, rule })}
              onCloseBuilder={() => setBuilderState({ open: false, rule: null })}
              onSaveRule={handleSaveRule}
              onDuplicateRule={handleDuplicateRule}
              onDeleteRule={handleDeleteRule}
              onToggleRule={handleToggleRule}
            />
          ) : tab === 'templates' ? (
            <TemplatesView
              templates={templates}
              onChanged={refreshAll}
              onUseTemplate={handleUseTemplate}
              notify={notify}
            />
          ) : tab === 'bio' ? (
            <LinkInBioView
              bioPage={bioPage}
              products={products}
              account={account}
              onSaved={(nextBio) => setBioPage(nextBio)}
              onNavigate={navigate}
              notify={notify}
            />
          ) : tab === 'products' ? (
            <ProductsView
              products={products}
              onChanged={refreshAll}
              onCreateAutoDmForProduct={handleCreateAutoDmForProduct}
              notify={notify}
            />
          ) : tab === 'audience' ? (
            <AudienceView contacts={leadsData.contacts} emailLeads={leadsData.emailLeads} />
          ) : tab === 'simulator' ? (
            <SimulatorView account={account} media={media} onSimulated={refreshAll} notify={notify} />
          ) : tab === 'logs' ? (
            <LogsView logs={logs} onClearLogs={handleClearLogs} />
          ) : (
            <ConnectView
              account={account}
              media={media}
              configStatus={configStatus}
              onConnectLive={handleConnectLive}
              onConnectToken={handleConnectToken}
              onConnectDemo={handleConnectDemo}
              onRefreshToken={handleRefreshToken}
              onSyncMedia={handleSyncMedia}
              onDisconnect={handleDisconnect}
              notify={notify}
            />
          )}
        </main>
      </div>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        automations={automations}
        products={products}
        contacts={leadsData.contacts}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onNavigate={navigate}
        onOpenRule={(rule) => openNewAutoDm(rule)}
        onNewRule={() => openNewAutoDm(null)}
      />

      {toast ? (
        <div className={`toast ${toast.isError ? 'error' : ''}`}>
          {toast.isError ? <AlertCircle size={17} /> : <CheckCircle2 size={17} color="#34d399" />}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
