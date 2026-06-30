import React, { useRef, useEffect } from 'react';
import './MoveHistory.css';

export default function MoveHistory({ moves, currentIdx, onGoToMove }) {
  const scrollRef = useRef(null);

  // Pair moves into [white, black] pairs
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ num: Math.floor(i / 2) + 1, white: moves[i], black: moves[i + 1] });
  }

  useEffect(() => {
    if (scrollRef.current) {
      const active = scrollRef.current.querySelector('.move-btn.current');
      if (active) {
        active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [currentIdx]);

  return (
    <div className="move-history">
      <div className="move-history-header">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 3h18v4H3z"/><path d="M3 10h18v4H3z"/><path d="M3 17h18v4H3z"/>
        </svg>
        Move History
        <span className="move-count">{moves.length} moves</span>
      </div>

      <div className="moves-container" ref={scrollRef}>
        {pairs.length === 0 ? (
          <div className="no-moves">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            No moves yet. Click a piece to start.
          </div>
        ) : (
          <div className="moves-grid">
            {pairs.map(({ num, white, black }) => {
              const whiteIdx = (num - 1) * 2;
              const blackIdx = (num - 1) * 2 + 1;
              return (
                <React.Fragment key={num}>
                  <span className="move-num">{num}.</span>
                  <button
                    className={`move-btn white-move ${currentIdx === whiteIdx ? 'current' : ''}`}
                    onClick={() => onGoToMove(whiteIdx)}
                  >
                    {white}
                  </button>
                  <button
                    className={`move-btn black-move ${black && currentIdx === blackIdx ? 'current' : ''}`}
                    onClick={() => black && onGoToMove(blackIdx)}
                    disabled={!black}
                  >
                    {black || ''}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
