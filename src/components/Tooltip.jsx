import React, { useRef, useState } from 'react';

export default function Tooltip({ text, children }) {
  const anchorRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  function handleEnter() {
    const rect = anchorRef.current.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 8,
      left: rect.left + rect.width / 2,
    });
    setVisible(true);
  }

  return (
    <span
      ref={anchorRef}
      className="dc-tooltip-anchor"
      onMouseEnter={handleEnter}
      onMouseLeave={() => setVisible(false)}
      style={{ display: 'inline-flex' }}
    >
      {children}
      {visible && (
        <span
          className="dc-tooltip-bubble-fixed"
          style={{ top: coords.top, left: coords.left }}
        >
          {text}
        </span>
      )}
    </span>
  );
}
