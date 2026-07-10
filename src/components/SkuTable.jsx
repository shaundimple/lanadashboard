import React, { useMemo, useState } from 'react';
import DaysOfCoverRing from './DaysOfCoverRing.jsx';
import Tooltip from './Tooltip.jsx';
import { saveSnapshot } from '../api.js';

const COLUMNS = [
  { key: 'power', label: 'Power' },
  { key: 'pack_size', label: 'Pack' },
  { key: 'variant_sku_code', label: 'SKU' },
  { key: 'velocity_daily_90d', label: 'Daily rate' },
  { key: 'stock_on_hand', label: 'On hand' },
  { key: 'incoming_units', label: 'Incoming' },
  { key: 'total_stock', label: 'Total stock' },
  { key: 'days_of_cover', label: 'Days cover' },
  { key: 'stockout_date', label: 'Stockout est.' },
  { key: 'reorder_point_units', label: 'Reorder pt' },
  { key: 'order_qty_rounded', label: 'Order qty' },
  { key: 'place_order', label: 'Place order' },
  { key: 'order_to_last', label: 'Order to last' },
  { key: 'order_flag', label: 'Status' },
];

function badgeFor(row) {
  if (row.order_flag === 'ORDER') return <span className="dc-badge order">Order</span>;
  if (row.warning) return <span className="dc-badge warn">Check</span>;
  return <span className="dc-badge ok">OK</span>;
}

function sortValue(row, key, placeOrderQtys) {
  if (key === 'total_stock') {
    return (Number(row.stock_on_hand) || 0) + (Number(row.incoming_units) || 0);
  }
  if (key === 'place_order') {
    const stored = placeOrderQtys[rowKey(row)];
    return stored !== undefined ? Number(stored) || 0 : Number(row.order_qty_rounded) || 0;
  }
  if (key === 'order_to_last') {
    const stored = placeOrderQtys[rowKey(row)];
    const qty = stored !== undefined ? stored : row.order_qty_rounded;
    const d = computeOrderToLast(row, qty);
    return d ? d.getTime() : Infinity;
  }
  const v = row[key];
  if (v === '' || v === null || v === undefined) return -Infinity;
  if (key === 'stockout_date') return v ? new Date(v).getTime() : Infinity;
  if (typeof v === 'number') return v;
  const n = Number(v);
  return isNaN(n) ? String(v).toLowerCase() : n;
}

function rowKey(row) {
  return row.variant_sku_code + '|' + row.warehouse;
}

function computeOrderToLast(row, placeOrderQty) {
  const dailyRate = Number(row.velocity_daily_90d) || 0;
  if (dailyRate <= 0 || !row.stockout_date) return null;
  const extraDays = (Number(placeOrderQty) || 0) / dailyRate;
  const base = new Date(row.stockout_date);
  base.setDate(base.getDate() + Math.floor(extraDays));
  return base;
}

export default function SkuTable({ rows }) {
  const [search, setSearch] = useState('');
  const [packFilter, setPackFilter] = useState('all');
  const [sort, setSort] = useState({ key: 'power', direction: 'asc' });
  const [placeOrderQtys, setPlaceOrderQtys] = useState({});
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [snapshotMessage, setSnapshotMessage] = useState(null);

  async function handleSaveSnapshot() {
    if (rows.length === 0) return;
    setSavingSnapshot(true);
    setSnapshotMessage(null);
    try {
      const takenAt = new Date().toISOString();
      const snapshotRows = rows.map((r) => {
        const placeOrderQty = getPlaceOrderQty(r);
        const orderToLast = computeOrderToLast(r, placeOrderQty);
        const totalStock = (Number(r.stock_on_hand) || 0) + (Number(r.incoming_units) || 0);
        return [
          takenAt,
          r.warehouse,
          r.variant_sku_code,
          r.pack_size,
          r.power,
          r.velocity_daily_90d,
          r.total_units_window,
          r.window_months,
          r.stock_on_hand,
          r.incoming_units,
          totalStock,
          r.days_of_cover,
          r.stockout_date,
          r.lead_time_days,
          r.safety_buffer_days,
          r.order_cycle_days,
          r.reorder_point_units,
          r.order_qty_rounded,
          placeOrderQty,
          orderToLast ? orderToLast.toISOString() : '',
          r.order_flag,
        ];
      });
      const result = await saveSnapshot(snapshotRows);
      setSnapshotMessage({
        type: 'success',
        text: `Saved ${result.savedRows} SKUs for ${rows[0].warehouse} at ${new Date(
          takenAt
        ).toLocaleTimeString('en-AU')}.`,
      });
    } catch (e) {
      setSnapshotMessage({ type: 'error', text: e.message });
    } finally {
      setSavingSnapshot(false);
    }
  }

  function getPlaceOrderQty(row) {
    const key = rowKey(row);
    return placeOrderQtys[key] !== undefined
      ? placeOrderQtys[key]
      : Number(row.order_qty_rounded) || 0;
  }

  function handlePlaceOrderChange(row, value) {
    setPlaceOrderQtys((prev) => ({
      ...prev,
      [rowKey(row)]: value === '' ? '' : Number(value),
    }));
  }

  function handleSort(key) {
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  }

  const filtered = useMemo(() => {
    const result = rows.filter((r) => {
      if (packFilter !== 'all' && String(r.pack_size) !== packFilter) return false;
      if (search && !String(r.power).includes(search) && !String(r.variant_sku_code).includes(search))
        return false;
      return true;
    });

    result.sort((a, b) => {
      const av = sortValue(a, sort.key, placeOrderQtys);
      const bv = sortValue(b, sort.key, placeOrderQtys);
      if (av < bv) return sort.direction === 'asc' ? -1 : 1;
      if (av > bv) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [rows, search, packFilter, sort, placeOrderQtys]);

  return (
    <div>
      <div className="dc-toolbar">
        <h2 className="dc-section-title" style={{ margin: 0 }}>
          Stock &amp; reorder detail
        </h2>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div className="dc-warehouse-tabs">
            {['all', '10', '30'].map((p) => (
              <button
                key={p}
                className={`dc-tab ${packFilter === p ? 'active' : ''}`}
                onClick={() => setPackFilter(p)}
                style={{ padding: '6px 16px', fontSize: 13 }}
              >
                {p === 'all' ? 'All packs' : `${p}pc`}
              </button>
            ))}
          </div>
          <input
            className="dc-search"
            placeholder="Search power or SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="dc-btn" onClick={handleSaveSnapshot} disabled={savingSnapshot}>
            {savingSnapshot ? 'Saving…' : 'Save Snapshot'}
          </button>
        </div>
      </div>

      {snapshotMessage && (
        <p
          style={{
            fontSize: 13,
            marginTop: -6,
            marginBottom: 14,
            color: snapshotMessage.type === 'success' ? 'var(--dc-green)' : 'var(--dc-red)',
          }}
        >
          {snapshotMessage.text}
        </p>
      )}

      <div className="dc-table-card">
        {filtered.length === 0 ? (
          <div className="dc-empty">No SKUs match. Run a calculation or clear filters.</div>
        ) : (
          <div className="dc-table-scroll">
          <table className="dc-table">
            <thead>
              <tr>
                {COLUMNS.map((col) => (
                  <th key={col.key} className="sortable" onClick={() => handleSort(col.key)}>
                    {col.label}
                    {sort.key === col.key && (
                      <span className="dc-sort-arrow">{sort.direction === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const windowMonths = Number(r.window_months) || 3;
                const windowDays = windowMonths * 30;
                const tooltipText = `${r.total_units_window ?? '—'} units sold over the last ${windowMonths} month${
                  windowMonths === 1 ? '' : 's'
                } (~${windowDays} days), ÷ ${windowDays} days = ${Number(r.velocity_daily_90d).toFixed(
                  2
                )} units/day.`;

                return (
                  <tr key={r.variant_sku_code + r.warehouse}>
                    <td className="dc-sku-power">{r.power}</td>
                    <td>
                      <span className="dc-pack-badge">{r.pack_size}pc</span>
                    </td>
                    <td>{r.variant_sku_code}</td>
                    <td>
                      <Tooltip text={tooltipText}>
                        <span>{Number(r.velocity_daily_90d).toFixed(2)}/day</span>
                      </Tooltip>
                    </td>
                    <td>{r.stock_on_hand}</td>
                    <td>{r.incoming_units}</td>
                    <td style={{ fontWeight: 600 }}>
                      {(Number(r.stock_on_hand) || 0) + (Number(r.incoming_units) || 0)}
                    </td>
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
                      <Tooltip
                        text={`Reorder point = target stock = daily rate × (lead time + safety buffer + order cycle) = ${Number(
                          r.velocity_daily_90d
                        ).toFixed(2)} × (${r.lead_time_days} + ${r.safety_buffer_days} + ${
                          r.order_cycle_days
                        }) = ${r.reorder_point_units} units. Since you review roughly monthly, this is also the level you top back up to — there's no separate lower trigger.`}
                      >
                        <span>{r.reorder_point_units}</span>
                      </Tooltip>
                    </td>
                    <td style={{ fontWeight: r.order_qty_rounded > 0 ? 700 : 400 }}>
                      {r.order_qty_rounded > 0 ? r.order_qty_rounded : '—'}
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        value={getPlaceOrderQty(r)}
                        onChange={(e) => handlePlaceOrderChange(r, e.target.value)}
                        className="dc-inline-input"
                      />
                    </td>
                    <td>
                      {(() => {
                        const orderToLast = computeOrderToLast(r, getPlaceOrderQty(r));
                        return orderToLast
                          ? orderToLast.toLocaleDateString('en-AU', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—';
                      })()}
                    </td>
                    <td>{badgeFor(r)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
