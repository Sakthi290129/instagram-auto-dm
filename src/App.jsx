import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Instagram,
  LayoutDashboard,
  Link2,
  Menu,
  Plus,
  ScrollText,
  Zap,
} from 'lucide-react';
import { api } from './api.js';
import AutomationModal from './components/AutomationModal.jsx';
import DashboardView from './views/DashboardView.jsx';
import AutomationsView from './views/AutomationsView.jsx';
import SimulatorView from './views/SimulatorView.jsx';
import LogsView from './views/LogsView.jsx';
import ConnectView from './views/ConnectView.jsx';

const ROUTE_TO_TAB = {
  '/': 'dashboard',
  '/automations': 'automations',
  '/simulator': 'simulator',
  '/logs': 'logs',
  '/connect': 'connect',
};

const TAB_TO_ROUTE = {
  dashboard: '/',
  automations: '/automations',
  simulator: '/simulator',
  logs: '/logs',
  connect: '/connect',
};

const PAGE_TITLES = {
  dashboard: 'Overview',
  automations: 'Automations',
  simulator: 'Webhook Simulator',
  logs: 'Activity Logs',
  connect: 'Connect Instagram',
};

function getInitialTab() {
  return ROUTE_TO_TAB[window.location.pathname] || 'dashboard';
}

export default function App() {
  const [tab, setTab] = useState(getInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [configStatus, setConfigStatus] = useState(null);
  const [account, setAccount] = useState(null);
  const [media, setMedia] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [logs, setLogs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  }, []);

  const refreshAll = useCallback(async () => {
    const [cfg, acc, med, autoRes, logRes, ana] = await Promise.all([
      api.getConfigStatus(),
      api.getAccount(),
      api.getMedia(),
      api.getAutomations(),
      api.getLogs(),
      api.getAnalytics(),
    ]);
    setConfigStatus(cfg);
    setAccount(acc.account);
    setMedia(med.media || []);
    setAutomations(autoRes.automations || []);
    setLogs(logRes.logs || []);
    setAnalytics(ana);
  }, []);

  useEffect(() => {
    refreshAll()
      .catch((err) => notify(err.message || 'Failed to load dashboard data', true))
      .finally(() => setLoading(false));

    // Handle OAuth callback query parameters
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
    const nextPath = TAB_TO_ROUTE[nextTab] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }

  async function handleConnectDemo() {
    try {
      const data = await api.connectDemo();
      setAccount(data.account);
      setMedia(data.media || []);
      notify(`Demo account @${data.account.username} connected!`);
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
      notify('Access token refreshed for another 60 days.');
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
      notify('Automation updated.');
    } else {
      await api.createAutomation(form);
      notify('Automation created.');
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
      await api.createAutomation({
        ...rule,
        name: `${rule.name} (Copy)`,
        active: false,
      });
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

  const navItems = [
    { key: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'automations',
      label: 'Automations',
      icon: Zap,
      badge: automations.filter((a) => a.active).length,
    },
    { key: 'simulator', label: 'Simulator', icon: FlaskConical },
    { key: 'logs', label: 'Activity Logs', icon: ScrollText, badge: logs.length },
    { key: 'connect', label: 'Connect Account', icon: Link2 },
  ];

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Instagram size={19} />
          </div>
          <div>
            <div className="brand-title">PulseDM</div>
            <div className="brand-sub">Instagram Auto-DM</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                className={`nav-item ${tab === item.key ? 'active' : ''}`}
                onClick={() => navigate(item.key)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {typeof item.badge === 'number' ? <span className="nav-badge">{item.badge}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="account-chip" onClick={() => navigate('connect')}>
            <div className="avatar-ring">
              <div className="avatar-inner">
                {account ? account.username.slice(0, 2).toUpperCase() : <Instagram size={15} />}
              </div>
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {account ? `@${account.username}` : 'Not connected'}
              </div>
              <div style={{ fontSize: 11.5, color: '#7c879d' }}>
                {account
                  ? account.mode === 'live'
                    ? 'Live Meta API'
                    : 'Demo mode'
                  : 'Click to connect'}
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
              {account?.mode === 'live' ? 'Live Meta API' : 'Demo Mode'}
            </span>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingRule(null);
                setModalOpen(true);
              }}
            >
              <Plus size={15} /> New Automation
            </button>
          </div>
        </header>

        <main className="content">
          {loading ? (
            <div className="card empty-state" style={{ padding: 60 }}>
              Loading PulseDM...
            </div>
          ) : tab === 'dashboard' ? (
            <DashboardView
              account={account}
              analytics={analytics}
              automations={automations}
              logs={logs}
              configStatus={configStatus}
              onConnectDemo={handleConnectDemo}
              onConnectLive={handleConnectLive}
              onNavigate={navigate}
              onNewRule={() => {
                setEditingRule(null);
                setModalOpen(true);
              }}
              onToggleRule={handleToggleRule}
            />
          ) : tab === 'automations' ? (
            <AutomationsView
              automations={automations}
              onNewRule={() => {
                setEditingRule(null);
                setModalOpen(true);
              }}
              onEditRule={(rule) => {
                setEditingRule(rule);
                setModalOpen(true);
              }}
              onDuplicateRule={handleDuplicateRule}
              onDeleteRule={handleDeleteRule}
              onToggleRule={handleToggleRule}
            />
          ) : tab === 'simulator' ? (
            <SimulatorView
              account={account}
              media={media}
              onSimulated={refreshAll}
              notify={notify}
            />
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

      <AutomationModal
        open={modalOpen}
        initialRule={editingRule}
        media={media}
        account={account}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveRule}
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
