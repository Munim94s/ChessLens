import React, { useMemo } from 'react';
import './AnalysisPanel.css';

const SAN_PIECES = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', p: '♙' };

function formatEval(cp, isMate) {
  if (isMate) {
    return { text: `M${Math.abs(cp)}`, color: cp > 0 ? 'green' : 'red', isMate: true };
  }
  const pawns = cp / 100;
  const sign = pawns > 0 ? '+' : '';
  const color = pawns > 0.3 ? 'green' : pawns < -0.3 ? 'red' : 'neutral';
  return { text: `${sign}${pawns.toFixed(2)}`, color };
}



function formatSanWithPieces(san) {
  return san;
}

function LineItem({ line, idx, game }) {
  const { moves, cp, isMate, depth } = line;
  const evalInfo = formatEval(cp, isMate);

  const firstTwo = moves ? moves.slice(0, 6) : [];

  return (
    <div className={`line-item ${idx === 0 ? 'best-line' : ''}`}>
      <div className="line-header">
        <span className={`line-eval line-eval--${evalInfo.color}`}>
          {evalInfo.text}
        </span>
        <span className="line-depth">depth {depth}</span>
      </div>
      <div className="line-moves">
        {firstTwo.map((move, i) => (
          <span key={i} className={`line-move ${i === 0 ? 'first-move' : ''}`}>
            {move}
          </span>
        ))}
        {moves && moves.length > 6 && (
          <span className="line-ellipsis">···</span>
        )}
      </div>
    </div>
  );
}

export default function AnalysisPanel({
  evaluation,
  bestMove,
  lines,
  isAnalyzing,
  isEngineReady,
  isLoading,
  game,
  fen,
}) {
  const evalInfo = evaluation ? formatEval(evaluation.cp, evaluation.isMate) : null;

  const turn = game?.turn() === 'w' ? 'White' : 'Black';

  return (
    <div className="analysis-panel">
      <div className="analysis-header">
        <div className="engine-badge">
          <div className={`engine-dot ${isLoading ? 'loading' : isEngineReady ? (isAnalyzing ? 'active' : 'idle') : 'loading'}`} />
          <span className="engine-name">Stockfish 18</span>
        </div>
        {isEngineReady && evaluation && (
          <div className={`eval-badge eval-badge--${evalInfo?.color}`}>
            {evalInfo?.isMate ? '⚡' : '⚖️'} {evalInfo?.text}
          </div>
        )}
      </div>

      {/* Score */}
      <div className="eval-section">
        <div className="eval-details">
          <div className="eval-scores">
            <div className="eval-score-row">
              <div className="side-indicator white-side">
                <span className="side-dot" style={{ background: '#f0ece4', boxShadow: '0 0 0 1px #888' }} />
                White
              </div>
              <span className={`eval-number ${evaluation && evaluation.cp > 0 ? 'positive' : ''}`}>
                {evaluation ? (evaluation.isMate && evaluation.cp > 0 ? `M${evaluation.cp}` :
                  evaluation.cp > 0 ? `+${(evaluation.cp / 100).toFixed(2)}` : '0.00') : '—'}
              </span>
            </div>
            <div className="eval-score-row">
              <div className="side-indicator black-side">
                <span className="side-dot" style={{ background: '#1a1208' }} />
                Black
              </div>
              <span className={`eval-number ${evaluation && evaluation.cp < 0 ? 'positive' : ''}`}>
                {evaluation ? (evaluation.isMate && evaluation.cp < 0 ? `M${Math.abs(evaluation.cp)}` :
                  evaluation.cp < 0 ? `+${(Math.abs(evaluation.cp) / 100).toFixed(2)}` : '0.00') : '—'}
              </span>
            </div>
          </div>

          {bestMove && (
            <div className="best-move-card">
              <div className="best-move-label">Best move</div>
              <div className="best-move-value">
                <span className="best-move-from">{bestMove.from}</span>
                <span className="best-move-arrow">→</span>
                <span className="best-move-to">{bestMove.to}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Analysis Lines */}
      <div className="lines-section">
        <div className="lines-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
          Analysis Lines
          {isAnalyzing && <span className="analyzing-pulse" />}
        </div>
        <div className="lines-list">
          {!isEngineReady && (
            <div className="engine-loading">
              <div className="spinner" />
              <span>Loading Stockfish engine…</span>
            </div>
          )}
          {isEngineReady && !isAnalyzing && (
            <div className="analysis-paused">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
              </svg>
              Analysis paused
            </div>
          )}
          {isEngineReady && isAnalyzing && lines.length === 0 && (
            <div className="engine-loading">
              <div className="spinner" />
              <span>Calculating…</span>
            </div>
          )}
          {lines.map((line, i) => (
            <LineItem key={i} line={line} idx={i} game={game} />
          ))}
        </div>
      </div>
    </div>
  );
}
