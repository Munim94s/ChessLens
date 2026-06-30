import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Chess } from 'chess.js';
import ChessBoard from './components/ChessBoard';
import AnalysisPanel from './components/AnalysisPanel';
import MoveHistory from './components/MoveHistory';
import Header from './components/Header';
import useStockfish, { STOCKFISH_MODELS } from './hooks/useStockfish';
import './App.css';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export default function App() {
  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(DEFAULT_FEN);
  const [flipped, setFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [currentMoveIdx, setCurrentMoveIdx] = useState(-1);
  const [analysisDepth, setAnalysisDepth] = useState(20);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [engineModel, setEngineModel] = useState('sf18-full');
  const [gameOver, setGameOver] = useState(null);
  const [fenInput, setFenInput] = useState('');
  const [showFenModal, setShowFenModal] = useState(false);

  // Full game history stored as {fen, move, san} objects
  const historyRef = useRef([{ fen: DEFAULT_FEN, move: null, san: null }]);

  const { evaluation, bestMove, lines, isEngineReady, isLoading } = useStockfish(
    fen,
    analysisDepth,
    isAnalyzing,
    engineModel
  );

  const makeMove = useCallback((from, to, promotion = 'q') => {
    const newGame = new Chess(game.fen());
    try {
      const move = newGame.move({ from, to, promotion });
      if (!move) return false;

      const newFen = newGame.fen();
      setGame(newGame);
      setFen(newFen);
      setLastMove({ from: move.from, to: move.to });
      setSelectedSquare(null);
      setLegalMoves([]);

      // Trim forward history if we're not at the end
      const truncated = historyRef.current.slice(0, currentMoveIdx + 2);
      const newEntry = { fen: newFen, move: { from: move.from, to: move.to }, san: move.san, flags: move.flags };
      historyRef.current = [...truncated, newEntry];
      setMoveHistory(historyRef.current.slice(1).map(h => h.san));
      setCurrentMoveIdx(historyRef.current.length - 2);

      // Check game over
      if (newGame.isGameOver()) {
        let result;
        if (newGame.isCheckmate()) result = `Checkmate! ${newGame.turn() === 'w' ? 'Black' : 'White'} wins`;
        else if (newGame.isDraw()) result = 'Draw';
        else if (newGame.isStalemate()) result = 'Stalemate';
        else result = 'Game Over';
        setGameOver(result);
      }

      return true;
    } catch {
      return false;
    }
  }, [game, currentMoveIdx]);

  const handleSquareClick = useCallback((square) => {
    if (gameOver) return;

    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }
      // Try to make a move
      const success = makeMove(selectedSquare, square);
      if (!success) {
        // Maybe clicking a different friendly piece
        const piece = game.get(square);
        if (piece && piece.color === game.turn()) {
          setSelectedSquare(square);
          const moves = game.moves({ square, verbose: true });
          setLegalMoves(moves.map(m => m.to));
        } else {
          setSelectedSquare(null);
          setLegalMoves([]);
        }
      }
    } else {
      const piece = game.get(square);
      if (piece && piece.color === game.turn()) {
        setSelectedSquare(square);
        const moves = game.moves({ square, verbose: true });
        setLegalMoves(moves.map(m => m.to));
      }
    }
  }, [selectedSquare, game, makeMove, gameOver]);

  const goToMove = useCallback((idx) => {
    const entry = historyRef.current[idx + 1];
    if (!entry) return;
    const g = new Chess(entry.fen);
    setGame(g);
    setFen(entry.fen);
    setCurrentMoveIdx(idx);
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(historyRef.current[idx + 1]?.move || null);
    setGameOver(null);
  }, []);

  const goToStart = () => {
    const entry = historyRef.current[0];
    setGame(new Chess(entry.fen));
    setFen(entry.fen);
    setCurrentMoveIdx(-1);
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(null);
    setGameOver(null);
  };

  const goToEnd = () => {
    const last = historyRef.current.length - 1;
    goToMove(last - 1);
  };

  const stepBack = () => {
    if (currentMoveIdx >= 0) goToMove(currentMoveIdx - 1);
    else goToStart();
  };

  const stepForward = () => {
    const maxIdx = historyRef.current.length - 2;
    if (currentMoveIdx < maxIdx) goToMove(currentMoveIdx + 1);
  };

  const resetGame = () => {
    const newGame = new Chess();
    setGame(newGame);
    setFen(DEFAULT_FEN);
    setLastMove(null);
    setSelectedSquare(null);
    setLegalMoves([]);
    setGameOver(null);
    historyRef.current = [{ fen: DEFAULT_FEN, move: null, san: null }];
    setMoveHistory([]);
    setCurrentMoveIdx(-1);
  };

  const loadFen = (fenStr) => {
    try {
      const newGame = new Chess(fenStr.trim());
      setGame(newGame);
      setFen(newGame.fen());
      setLastMove(null);
      setSelectedSquare(null);
      setLegalMoves([]);
      setGameOver(null);
      historyRef.current = [{ fen: newGame.fen(), move: null, san: null }];
      setMoveHistory([]);
      setCurrentMoveIdx(-1);
      setShowFenModal(false);
      setFenInput('');
    } catch {
      alert('Invalid FEN string');
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft') stepBack();
      if (e.key === 'ArrowRight') stepForward();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentMoveIdx, historyRef.current.length]);

  return (
    <div className="app">
      <Header
        isEngineReady={isEngineReady}
        isLoading={isLoading}
        isAnalyzing={isAnalyzing}
        setIsAnalyzing={setIsAnalyzing}
        onReset={resetGame}
        onFlip={() => setFlipped(f => !f)}
        onLoadFen={() => setShowFenModal(true)}
        analysisDepth={analysisDepth}
        setAnalysisDepth={setAnalysisDepth}
        engineModel={engineModel}
        setEngineModel={setEngineModel}
        models={STOCKFISH_MODELS}
      />

      <main className="main-layout">
        <div className="board-section">
          <ChessBoard
            game={game}
            fen={fen}
            flipped={flipped}
            selectedSquare={selectedSquare}
            legalMoves={legalMoves}
            lastMove={lastMove}
            bestMove={bestMove}
            evaluation={evaluation}
            onSquareClick={handleSquareClick}
          />

          <div className="nav-controls">
            <button className="nav-btn" onClick={goToStart} title="Start (Home)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>
              </svg>
            </button>
            <button className="nav-btn" onClick={stepBack} title="Previous (←)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <button className="nav-btn" onClick={stepForward} title="Next (→)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </button>
            <button className="nav-btn" onClick={goToEnd} title="End">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>
              </svg>
            </button>
          </div>

          {gameOver && (
            <div className="game-over-banner">
              <span className="game-over-icon">♛</span>
              <span>{gameOver}</span>
            </div>
          )}
        </div>

        <div className="side-panel">
          <AnalysisPanel
            evaluation={evaluation}
            bestMove={bestMove}
            lines={lines}
            isAnalyzing={isAnalyzing}
            isEngineReady={isEngineReady}
            isLoading={isLoading}
            game={game}
            fen={fen}
          />
          <MoveHistory
            moves={moveHistory}
            currentIdx={currentMoveIdx}
            onGoToMove={goToMove}
          />
        </div>
      </main>

      {showFenModal && (
        <div className="modal-overlay" onClick={() => setShowFenModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Load Position (FEN)</h3>
            <p className="modal-subtitle">Paste a FEN string to load any chess position</p>
            <textarea
              className="fen-input"
              value={fenInput}
              onChange={e => setFenInput(e.target.value)}
              placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
              rows={3}
              autoFocus
              onKeyDown={e => e.key === 'Enter' && e.ctrlKey && loadFen(fenInput)}
            />
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowFenModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={() => loadFen(fenInput)}>Load Position</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
