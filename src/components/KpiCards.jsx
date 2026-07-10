import React from 'react';

export default function KpiCards({ rows }) {
  const toOrder = rows.filter((r) => r.order_flag === 'ORDER').length;
  const atRiskSoon = rows.filter(
    (r) => typeof r.days_of_cover === 'number' && r.days_of_cover < 30
  ).length;
  const totalUnitsToOrder = rows.reduce((sum, r) => sum + (Number(r.order_qty_rounded) || 0), 0);
  const skuCount = rows.length;

  return (
    <div className="dc-kpi-row">
      <div className="dc-kpi-card">
        <div className="dc-kpi-label">SKUs to order</div>
        <div className={`dc-kpi-value ${toOrder ? 'alert' : ''}`}>{toOrder}</div>
      </div>
      <div className="dc-kpi-card">
        <div className="dc-kpi-label">Units to order</div>
        <div className="dc-kpi-value">{totalUnitsToOrder.toLocaleString()}</div>
      </div>
      <div className="dc-kpi-card">
        <div className="dc-kpi-label">Under 30 days cover</div>
        <div className={`dc-kpi-value ${atRiskSoon ? 'alert' : ''}`}>{atRiskSoon}</div>
      </div>
      <div className="dc-kpi-card">
        <div className="dc-kpi-label">Active SKUs tracked</div>
        <div className="dc-kpi-value">{skuCount}</div>
      </div>
    </div>
  );
}
