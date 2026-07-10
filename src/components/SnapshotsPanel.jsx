import React, { useEffect, useMemo, useState } from 'react';
import DaysOfCoverRing from './DaysOfCoverRing.jsx';
import Tooltip from './Tooltip.jsx';
import { fetchSnapshots } from '../api.js';

function badgeFor(row) {
  if (row.order_flag === 'ORDER') return <span className="dc-badge order">Order</span>;
  return <span className="dc-badge ok">OK</span>;
}

export default function SnapshotsPanel() {
  const [allRows, setAllRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedKey, setSelectedKey] = useState(null);

  useEffect(() => {
    fetchSnapshots()
      .then((data) => setAllRows(data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const sessions = useMemo(() => {
    const map = {};
    allRows.forEach((r) => {
      const key = r.snapshot_taken_at + '|' + r.warehouse;
      if (!map[key]) {
        map[key] = {
          key,
          takenAt: r.snapshot_taken_at,
          warehouse: r.warehouse,
          count: 0,
          units10: 0,
          units30: 0,
          skusToOrder: 0,
        };
      }
      const s = map[key];
      s.count += 1;
      const suggested = Number(r.order_qty_suggested) || 0;
      if (suggested > 0) {
        s.skusToOrder += 1;
        if (Number(r.pack_size) === 10) s.units10 += suggested;
        if (Number(r.pack_size) === 30) s.units30 += suggested;
      }
    });
    return Object.values(map).sort((a, b) => new Date(b.takenAt) - new Date(a.takenAt));
  }, [allRows]);

  const selectedSession = sessions.find((s) => s.key === selectedKey);

  const selectedRows = useMemo(() => {
    if (!selectedKey) return [];
    return allRows
      .filter((r) => r.snapshot_taken_at + '|' + r.warehouse === selectedKey)
      .sort((a, b) => Number(a.power) - Number(b.power));
  }, [allRows, selectedKey]);

  if (loading) return <div className="dc-empty">Loading snapshots…</div>;
  if (error) return <div className="dc-empty" style={{ color: 'var(--dc-red)' }}>{error}</div>;

  if (selectedKey && selectedSession) {
    return (
      <div>
        <div className="dc-toolbar">
          <button
            className="dc-btn"
            onClick={() => setSelectedKey(null)}
            style={{ background: 'var(--dc-white)', color: 'var(--dc-blue)', border: '1px solid var(--dc-border)' }}
          >
            ← Back to Snapshots
          </button>
          <div style={{ color: 'var(--dc-muted)', fontSize: 13 }}>
            {selectedSession.warehouse} ·{' '}
            {new Date(selectedSession.takenAt).toLocaleString('en-AU', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </div>
        </div>

        <div className="dc-table-card">
          <div className="dc-table-scroll">
            <table className="dc-table">
              <thead>
                <tr>
                  <th>Power</th>
                  <th>Pack</th>
                  <th>SKU</th>
                  <th>Daily rate</th>
                  <th>On hand</th>
                  <th>Incoming</th>
                  <th>Total stock</th>
                  <th>Days cover</th>
                  <th>Stockout est.</th>
                  <th>Reorder pt</th>
                  <th>Order qty</th>
                  <th>Place order</th>
                  <th>Order to last</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {selectedRows.map((r) => {
                  const windowMonths = Number(r.window_months) || 3;
                  const windowDays = windowMonths * 30;
                  const velocityTooltip = `${r.total_units_window ?? '—'} units sold over the last ${windowMonths} month${
                    windowMonths === 1 ? '' : 's'
                  } (~${windowDays} days), ÷ ${windowDays} days = ${Number(
                    r.velocity_daily_90d
                  ).toFixed(2)} units/day. (as calculated at snapshot time)`;

                  const reorderTooltip = `Reorder point = target stock = daily rate × (lead time + safety buffer + order cycle) = ${Number(
                    r.velocity_daily_90d
                  ).toFixed(2)} × (${r.lead_time_days} + ${r.safety_buffer_days} + ${
                    r.order_cycle_days
                  }) = ${r.reorder_point_units} units. (as calculated at snapshot time)`;

                  return (
                    <tr key={r.variant_sku_code}>
                      <td className="dc-sku-power">{r.power}</td>
                      <td>
                        <span className="dc-pack-badge">{r.pack_size}pc</span>
                      </td>
                      <td>{r.variant_sku_code}</td>
                      <td>
                        <Tooltip text={velocityTooltip}>
                          <span>{Number(r.velocity_daily_90d).toFixed(2)}/day</span>
                        </Tooltip>
                      </td>
                      <td>{r.stock_on_hand}</td>
                      <td>{r.incoming_units}</td>
                      <td style={{ fontWeight: 600 }}>{r.total_stock}</td>
                      <td>
                        <DaysOfCoverRing
                          daysOfCover={r.days_of_cover === '' ? Infinity : Number(r.days_of_cover)}
                          targetDays={Number(r.lead_time_days) + Number(r.safety_buffer_days)}
                        />
                      </td>
                      <td>
                        {r.stockout_date
                          ? new Date(r.stockout_date).toLocaleDateString('en-AU', {
                              day: 'numeric',
                              month: 'short',
                            })
                          : '—'}
                      </td>
                      <td>
                        <Tooltip text={reorderTooltip}>
                          <span>{r.reorder_point_units}</span>
                        </Tooltip>
                      </td>
                      <td style={{ fontWeight: r.order_qty_suggested > 0 ? 700 : 400 }}>
                        {r.order_qty_suggested > 0 ? r.order_qty_suggested : '—'}
                      </td>
                      <td>{r.place_order_qty}</td>
                      <td>
                        {r.order_to_last_date
                          ? new Date(r.order_to_last_date).toLocaleDateString('en-AU', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td>{badgeFor(r)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="dc-section-title">Saved snapshots</h2>

      {sessions.length === 0 ? (
        <div className="dc-empty">
          No snapshots saved yet. Go to a country tab and click "Save Snapshot" to create one.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 16,
          }}
        >
          {sessions.map((s) => (
            <div
              key={s.key}
              onClick={() => setSelectedKey(s.key)}
              className="dc-table-card"
              style={{ padding: '18px 20px', cursor: 'pointer', margin: 0 }}
            >
              <div style={{ fontWeight: 700, color: 'var(--dc-navy)', fontSize: 16, marginBottom: 4 }}>
                {s.warehouse}
              </div>
              <div style={{ fontSize: 13, color: 'var(--dc-muted)', marginBottom: 14 }}>
                {new Date(s.takenAt).toLocaleString('en-AU', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}{' '}
                · {s.count} SKUs
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13 }}>
                <div>
                  <div style={{ color: 'var(--dc-muted)' }}>10pc to order</div>
                  <div style={{ fontWeight: 700, color: 'var(--dc-navy)', fontSize: 18 }}>
                    {s.units10}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--dc-muted)' }}>30pc to order</div>
                  <div style={{ fontWeight: 700, color: 'var(--dc-navy)', fontSize: 18 }}>
                    {s.units30}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--dc-muted)' }}>Total units</div>
                  <div style={{ fontWeight: 700, color: 'var(--dc-navy)', fontSize: 18 }}>
                    {s.units10 + s.units30}
                  </div>
                </div>
                <div>
                  <div style={{ color: 'var(--dc-muted)' }}>SKUs to order</div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 18,
                      color: s.skusToOrder > 0 ? 'var(--dc-red)' : 'var(--dc-green)',
                    }}
                  >
                    {s.skusToOrder}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
