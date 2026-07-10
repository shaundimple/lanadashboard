import React, { useEffect, useState } from 'react';
import KpiCards from './components/KpiCards.jsx';
import SkuTable from './components/SkuTable.jsx';
import LoginGate from './components/LoginGate.jsx';
import ConfigPanel from './components/ConfigPanel.jsx';
import SnapshotsPanel from './components/SnapshotsPanel.jsx';
import { fetchResults, triggerCalculation } from './api.js';

const SESSION_KEY = 'dc_planner_user';

const WAREHOUSES = [
  { code: 'AU', label: 'Australia' },
  { code: 'NZ', label: 'New Zealand' },
  { code: 'HK', label: 'Hong Kong + Singapore' },
];

export default function App() {
  const [user, setUser] = useState(() => {
    const stored = sessionStorage.getItem(SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  });
  const [activeTab, setActiveTab] = useState('AU');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastRun, setLastRun] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchResults();
      setRows(data);
      if (data.length) setLastRun(data[0].run_date);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRunCalculation() {
    setLoading(true);
    setError(null);
    try {
      const data = await triggerCalculation();
      setRows(data);
      if (data.length) setLastRun(data[0].run_date);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) load();
  }, [user]);

  function handleSignIn(profile) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
  }

  function handleSignOut() {
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  if (!user) {
    return <LoginGate onSignIn={handleSignIn} />;
  }

  const warehouseRows = rows.filter((r) => r.warehouse === activeTab);

  return (
    <div className="dc-app">
      <div className="dc-topbar">Dimple Contacts · Internal Demand Planner</div>
      <header className="dc-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img src="/dimple-logo.svg" alt="Dimple" style={{ height: 22 }} />
          <span
            style={{
              fontFamily: 'var(--dc-font-body)',
              fontWeight: 600,
              fontSize: 15,
              color: 'var(--dc-navy)',
            }}
          >
            Demand Planner
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="dc-warehouse-tabs">
            {WAREHOUSES.map((w) => (
              <button
                key={w.code}
                className={`dc-tab ${activeTab === w.code ? 'active' : ''}`}
                onClick={() => setActiveTab(w.code)}
              >
                {w.label}
              </button>
            ))}
            <button
              className={`dc-tab ${activeTab === 'snapshots' ? 'active' : ''}`}
              onClick={() => setActiveTab('snapshots')}
            >
              Snapshots
            </button>
            <button
              className={`dc-tab ${activeTab === 'config' ? 'active' : ''}`}
              onClick={() => setActiveTab('config')}
            >
              Config
            </button>
          </div>

          <div style={{ fontSize: 13, color: 'var(--dc-muted)' }}>
            {user.email}{' '}
            <button
              onClick={handleSignOut}
              style={{
                border: 'none',
                background: 'none',
                color: 'var(--dc-blue)',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 13,
                padding: 0,
                marginLeft: 6,
              }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="dc-main">
        {activeTab === 'config' ? (
          <ConfigPanel />
        ) : activeTab === 'snapshots' ? (
          <SnapshotsPanel />
        ) : (
          <>
            <div className="dc-toolbar">
              <div style={{ color: 'var(--dc-muted)', fontSize: 13 }}>
                {lastRun
                  ? `Last calculated ${new Date(lastRun).toLocaleString('en-AU')}`
                  : 'No calculation run yet'}
              </div>
              <button className="dc-btn" onClick={handleRunCalculation} disabled={loading}>
                {loading ? 'Calculating…' : 'Run Calculation'}
              </button>
            </div>

            {warehouseRows.length > 0 && (
              <div
                style={{
                  background: 'var(--dc-blue-tint-2)',
                  border: '1px solid var(--dc-border)',
                  borderRadius: 'var(--dc-radius-md)',
                  padding: '14px 20px',
                  marginBottom: 20,
                  fontSize: 14,
                  color: 'var(--dc-navy)',
                }}
              >
                If ordered today, this order would land at{' '}
                <strong>{WAREHOUSES.find((w) => w.code === activeTab)?.label}</strong> on{' '}
                <strong>
                  {new Date(
                    Date.now() + Number(warehouseRows[0].lead_time_days) * 86400000
                  ).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}
                </strong>{' '}
                ({warehouseRows[0].lead_time_days}-day lead time).
              </div>
            )}

            {error && (
              <div className="dc-empty" style={{ color: 'var(--dc-red)' }}>
                {error}. Check the APPS_SCRIPT_URL in src/api.js is set to your deployed web app.
              </div>
            )}

            {!error && (
              <>
                <KpiCards rows={warehouseRows} />
                <SkuTable rows={warehouseRows} />
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
