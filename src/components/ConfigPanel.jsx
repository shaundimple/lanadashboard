import React, { useEffect, useState } from 'react';
import { fetchConfig, saveConfig } from '../api.js';

const FIELD_GROUPS = [
  {
    title: 'Lead times (days)',
    description: 'Time from placing an order to stock arriving at each warehouse (sea freight).',
    fields: [
      { key: 'lead_time_days_au', label: 'Australia' },
      { key: 'lead_time_days_nz', label: 'New Zealand' },
      { key: 'lead_time_days_hk', label: 'Hong Kong + Singapore' },
    ],
  },
  {
    title: 'Stock policy',
    description:
      'How much stock to hold and how often to reorder. Target stock covers lead time + safety buffer + one order cycle, so you never overstock but also never run out before the next order arrives.',
    fields: [
      { key: 'safety_buffer_days', label: 'Safety buffer (days)' },
      { key: 'order_cycle_days', label: 'Order cycle (days)' },
      { key: 'rate_of_sale_window_months', label: 'Rate of sale window (months)' },
    ],
  },
  {
    title: 'MOQ (units per lot)',
    description:
      'Minimum order quantities — each variant SKU must be ordered in a multiple of this amount, per warehouse, per order. Shortfalls always round up and never carry forward.',
    fields: [
      { key: 'ten_pack_moq_multiple', label: '10pc trial pack' },
      { key: 'thirty_pack_moq_multiple', label: '30pc repeat pack' },
    ],
  },
];

export default function ConfigPanel() {
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedAt, setSavedAt] = useState(null);

  useEffect(() => {
    fetchConfig()
      .then((data) => setValues(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  function handleChange(key, value) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSavedAt(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const numeric = {};
      Object.keys(values).forEach((k) => {
        const n = Number(values[k]);
        numeric[k] = isNaN(n) ? values[k] : n;
      });
      await saveConfig(numeric);
      setSavedAt(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="dc-empty">Loading config…</div>;

  return (
    <div>
      <div className="dc-toolbar">
        <h2 className="dc-section-title" style={{ margin: 0 }}>
          Settings
        </h2>
        <button className="dc-btn" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {error && (
        <div className="dc-empty" style={{ color: 'var(--dc-red)' }}>
          {error}
        </div>
      )}
      {savedAt && !error && (
        <p style={{ color: 'var(--dc-green)', fontSize: 13, marginTop: -4, marginBottom: 16 }}>
          Saved to the spreadsheet at {savedAt.toLocaleTimeString('en-AU')}. Run a calculation
          to see it reflected in the numbers.
        </p>
      )}

      {FIELD_GROUPS.map((group) => (
        <div key={group.title} style={{ marginBottom: 24 }}>
          <h3
            style={{
              fontSize: 13,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--dc-muted)',
              fontWeight: 700,
              margin: '0 0 4px',
            }}
          >
            {group.title}
          </h3>
          <p style={{ fontSize: 13, color: 'var(--dc-muted)', margin: '0 0 12px', maxWidth: 640 }}>
            {group.description}
          </p>
          <div className="dc-config-grid">
            {group.fields.map((field) => (
              <div className="dc-field" key={field.key}>
                <label htmlFor={field.key}>{field.label}</label>
                <input
                  id={field.key}
                  type="number"
                  value={values[field.key] ?? ''}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
