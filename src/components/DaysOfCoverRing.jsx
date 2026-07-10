import React from 'react';

/**
 * Small radial ring showing days of cover against the lead time + safety
 * buffer target. Echoes the "10 days free" circular-arrow mark from the
 * Dimple Contacts brand, repurposed as a stock-health indicator.
 */
export default function DaysOfCoverRing({ daysOfCover, targetDays }) {
  const size = 34;
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const safeDays = isFinite(daysOfCover) ? daysOfCover : targetDays * 2;
  const ratio = Math.max(0, Math.min(1, safeDays / (targetDays || 1)));
  const offset = circumference * (1 - ratio);

  let color = '#1c8a5e'; // green
  if (ratio < 0.5) color = '#d1483f'; // red
  else if (ratio < 0.85) color = '#b8791a'; // amber

  return (
    <span className="dc-ring-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#dcedfc"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="dc-ring-value">
        {isFinite(daysOfCover) ? `${daysOfCover}d` : '—'}
      </span>
    </span>
  );
}
