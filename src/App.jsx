import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Home,
  Instagram,
  LayoutTemplate,
  Link2,
  Menu,
  Package,
  Plus,
  ScrollText,
  Users,
  Zap,
} from 'lucide-react';
import { api } from './api.js';
import DashboardView from './views/DashboardView.jsx';
import AutoDmStudioView from './views/AutoDmStudioView.jsx';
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
  bio: '/bio',
  products: '/products',
  audience: '/audience',
  simulator: '/simulator',
  logs: '/logs',
  connect: '/connect',
};

const PAGE_TITLES = {
  dashboard: 'Creator Home',
  automations: 'AutoDM Studio',
  bio: 'Link-in-Bio Editor',
  products: 'Products & Freebies',
  audience: 'Audience & Leads',
  simulator: 'Webhook Simulator',
  logs: 'Activity Logs',
  connect: 'Connect & Setup',
};

function getInitialTab() {
  return ROUTE_TO_TAB[window.location.pathname] || 'dashboard';
}

export default function App() {
  // Standalone public SuperProfile-style Link-in-Bio page at /p/:handle
  if (window.location.pathname.startsWith('/p/')) {
    return <PublicBioPage />;
  }

  const [tab, setTab] = useState(getInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [configStatus, setConfigStatus] = useState(null);
  const [account, setAccount] = useState(null);
  const [media, setMedia] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [products, setProducts] = useState([]);
  const [bioPage, setBioPage] = useState(null);
  const [leadsData, setLeadsData] = useState({ contacts: [], emailLeads: [] });
  const [logs, setLogs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [builderState, setBuilderState] = useState({ open: false, rule: null });
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  }, []);

  const refreshAll = useCallback(async () => {
    const [cfg, acc, med, autoRes, prodRes, bioRes, leadRes, logRes, ana] = await Promise.all([
      api.getConfigStatus(),
      api.getAccount(),
      api.getMedia(),
      api.getAutomations(),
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
    setProducts(prodRes.products || []);
    setBioPage(bioRes.bioPage || null);
    setLeadsData({ contacts: leadRes.contacts || [], emailLeads: leadRes.emailLeads || [] });
    setLogs(logRes.logs || []);
    setAnalytics(ana);
  }, []);

  useEffect(() => {
    refreshAll()
      .catch((err) => notify(err.message || 'Failed to load studio data', true))
      .finally(() => setLoading(false));

    const params = new URLSearchParams(window.location.search);
    if (params.get('connected') === '1') {
      notify('Instagram account connected successfully!');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('error')) {
      notify(`Instagram connection failed: ${params.get('error')}`, true);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const onPop = () => setTab(getInitialTab());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [refreshAll, notify]);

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
  }

  function handleCreateAutoDmForProduct(product) {
    openNewAutoDm({
      name: `${product.title} — AutoDM`,
      triggerType: 'comment',
      matchMode: 'contains',
      keywords: [product.category === 'FREEBIE' ? 'GUIDE' : 'LINK'],
      mediaId: 'any',
      publicCommentReply: 'Just sent you the link in your DMs! Check your inbox ✨',
      dmMessage: `Hey {{username}}! Here is ${product.title} — tap below to open it.`,
      buttonLabel: product.title.slice(0, 20),
      buttonUrl: product.url,
      requireFollow: true,
      gateIntroMessage: `Hey {{username}}! Tap below to unlock ${product.title}.`,
      gateButtonLabel: 'Send Me The Link',
      followPromptMessage:
        'Quick step before I send it 🙌 Please follow @{{account}} first, then tap "I Followed — Send" below!',
      followRetryButtonLabel: 'I Followed — Send',
      active: true,
    });
  }

  async function handleConnectDemo() {
    try {
      const data = await api.connectDemo();
      setAccount(data.account);
      setMedia(data.media || []);
      notify(`Demo account @${data.account.username} connected!`);
      await refreshAll();
    } catch (err) {
      notify(err.message, true);
    }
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
          ? `Connected @${data.account.username} & subscribed webhooks!`
          : `Connected @${data.account.username}!`,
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
      notify(`Synced ${(data.media || []).length} posts & reels.`);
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
      notify('Flow updated.');
    } else {
      await api.createAutomation(form);
      notify('Flow published!');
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
      notify('Flow duplicated.');
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleDeleteRule(rule) {
    try {
      await api.deleteAutomation(rule.id);
      await refreshAll();
      notify('Flow deleted.');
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

  const navGroups = [
    {
      label: 'Studio',
      items: [
        { key: 'dashboard', label: 'Home', icon: Home },
        { key: 'automations', label: 'AutoDM Flows', icon: Zap, badge: automations.filter((a) => a.active).length },
        { key: 'bio', label: 'Link-in-Bio', icon: LayoutTemplate },
        { key: 'products', label: 'Products & Links', icon: Package, badge: products.length },
      ],
    },
    {
      label: 'Growth',
      items: [
        {
          key: 'audience',
          label: 'Audience & Leads',
          icon: Users,
          badge: leadsData.contacts.length + leadsData.emailLeads.length,
        },
        { key: 'simulator', label: 'Simulator', icon: FlaskConical },
        { key: 'logs', label: 'Activity Logs', icon: ScrollText },
      ],
    },
    {
      label: 'Account',
      items: [{ key: 'connect', label: 'Connect & Setup', icon: Link2 }],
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
            <div className="brand-sub">Creator Studio</div>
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
          <a href={`/p/${bioHandle}`} target="_blank" rel="noreferrer" className="bio-shortcut">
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
                  color: '#141413',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {account ? `@${account.username}` : 'Not connected'}
              </div>
              <div style={{ fontSize: 11.25, color: account?.mode === 'live' ? '#059669' : '#848078', fontWeight: 500 }}>
                {account ? (account.mode === 'live' ? '● Live connected' : 'Demo mode') : 'Click to connect'}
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
            <span className={`pill ${account?.mode === 'live' ? 'pill-green' : 'pill-amber'}`}>
              <span className="pill-dot" />
              {account?.mode === 'live' ? 'Live' : 'Demo'}
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => openNewAutoDm(null)}>
              <Plus size={15} /> New AutoDM
            </button>
          </div>
        </header>

        <main className="content">
          {loading ? (
            <div className="card empty-state" style={{ padding: 64 }}>
              Loading your Creator Studio...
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
              onOpenBuilder={(rule) => setBuilderState({ open: true, rule })}
              onCloseBuilder={() => setBuilderState({ open: false, rule: null })}
              onSaveRule={handleSaveRule}
              onDuplicateRule={handleDuplicateRule}
              onDeleteRule={handleDeleteRule}
              onToggleRule={handleToggleRule}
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

      {toast ? (
        <div className={`toast ${toast.isError ? 'error' : ''}`}>
          {toast.isError ? <AlertCircle size={17} /> : <CheckCircle2 size={17} color="#34d399" />}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
