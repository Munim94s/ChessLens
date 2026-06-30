import React from 'react';
import './EvalBar.css';

export default function EvalBar({ evaluation }) {
  const { cp, isMate } = evaluation || { cp: 0, isMate: false };

  let whitePct;
  if (isMate) {
    whitePct = cp > 0 ? 100 : 0;
  } else {
    // Sigmoid-like scaling: map cp to 0-100
    const sigmoid = 1 / (1 + Math.exp(-cp / 400));
    whitePct = sigmoid * 100;
  }

  const displayPct = whitePct;
  
  let evalText = '0.0';
  if (evaluation) {
    if (isMate) {
      evalText = `M${Math.abs(cp)}`;
    } else {
      evalText = Math.abs(cp / 100).toFixed(1);
    }
  }

  return (
    <div className="eval-bar-wrapper">
      <div className="eval-bar">
        <div
          className="eval-bar-fill white"
          style={{ height: `${displayPct}%` }}
        />
        <div
          className="eval-bar-fill black"
          style={{ height: `${100 - displayPct}%`, top: 0 }}
        />
        <div className="eval-number top">{evalText}</div>
        <div className="eval-number bottom">{evalText}</div>
      </div>
    </div>
  );
}
