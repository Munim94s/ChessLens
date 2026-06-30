import React, { useEffect, useRef, useCallback } from 'react';
import './ChessBoard.css';
import EvalBar from './EvalBar';

// Unicode chess pieces
const PIECES = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function getSquareName(col, row) {
  return FILES[col] + RANKS[row];
}

function parseSquare(sq) {
  const col = FILES.indexOf(sq[0]);
  const row = RANKS.indexOf(sq[1]);
  return { col, row };
}

export default function ChessBoard({
  game,
  fen,
  flipped,
  selectedSquare,
  legalMoves,
  lastMove,
  bestMove,
  evaluation,
  onSquareClick,
}) {
  const boardRef = useRef(null);
  const dragRef = useRef(null);
  const [dragging, setDragging] = React.useState(null);
  const [dragPos, setDragPos] = React.useState({ x: 0, y: 0 });

  const cols = flipped ? [...FILES].reverse() : FILES;
  const rows = flipped ? [...RANKS].reverse() : RANKS;

  const handleMouseDown = useCallback((e, square) => {
    if (e.button !== 0) return; // Only left click

    const piece = game.get(square);
    
    // If it's a friendly piece, start dragging and select it
    if (piece && piece.color === game.turn()) {
      dragRef.current = {
        square,
        startX: e.clientX,
        startY: e.clientY,
        isClick: true,
      };

      setDragging({ square, piece });
      setDragPos({ x: e.clientX, y: e.clientY });
      
      // Select it if not already selected, or toggle it off if it is
      onSquareClick(square);
    } else {
      // Empty square or enemy piece
      if (selectedSquare) {
        onSquareClick(square);
      }
    }
  }, [game, selectedSquare, onSquareClick]);

  const handleMouseMove = useCallback((e) => {
    if (!dragRef.current) return;
    
    if (Math.abs(e.clientX - dragRef.current.startX) > 3 || 
        Math.abs(e.clientY - dragRef.current.startY) > 3) {
      dragRef.current.isClick = false;
    }
    
    setDragPos({ x: e.clientX, y: e.clientY });
  }, []);

  const handleMouseUp = useCallback((e) => {
    if (!dragRef.current || !boardRef.current) {
      setDragging(null);
      dragRef.current = null;
      return;
    }

    const { square: startSquare, isClick } = dragRef.current;

    if (!isClick) {
      const board = boardRef.current;
      const rect = board.getBoundingClientRect();
      const squareSize = rect.width / 8;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const fileIdx = Math.floor(x / squareSize);
      const rankIdx = Math.floor(y / squareSize);

      if (fileIdx >= 0 && fileIdx < 8 && rankIdx >= 0 && rankIdx < 8) {
        const targetCol = flipped ? 7 - fileIdx : fileIdx;
        const targetRow = flipped ? 7 - rankIdx : rankIdx;
        const targetSquare = getSquareName(targetCol, targetRow);

        if (targetSquare !== startSquare) {
          onSquareClick(targetSquare);
        }
      }
    }

    setDragging(null);
    dragRef.current = null;
  }, [flipped, onSquareClick]);

  useEffect(() => {
    if (dragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [dragging, handleMouseMove, handleMouseUp]);

  const isLightSquare = (col, row) => (col + row) % 2 === 0;

  const getSquareClasses = (square, col, row) => {
    const classes = ['square', isLightSquare(col, row) ? 'light' : 'dark'];
    if (selectedSquare === square) classes.push('selected');
    if (legalMoves.includes(square)) classes.push('legal');
    if (lastMove && (lastMove.from === square || lastMove.to === square)) classes.push('last-move');
    if (bestMove && bestMove.from === square) classes.push('best-from');
    if (bestMove && bestMove.to === square) classes.push('best-to');
    return classes.join(' ');
  };

  const renderPiece = (square, piece, col, row) => {
    if (!piece) return null;
    const key = `${piece.color}${piece.type.toUpperCase()}`;
    const unicode = PIECES[key];
    const isDragged = dragging?.square === square;

    return (
      <span
        className={`piece ${piece.color === 'w' ? 'white-piece' : 'black-piece'} ${isDragged ? 'dragging' : ''}`}
        data-square={square}
      >
        {unicode}
      </span>
    );
  };

  return (
    <div className="board-wrapper">
      <EvalBar evaluation={evaluation} />
      {/* Rank labels (left) */}
      <div className="rank-labels">
        {rows.map(rank => (
          <div key={rank} className="rank-label">{rank}</div>
        ))}
      </div>

      <div>
        <div
          className="chess-board"
          ref={boardRef}
          style={{ cursor: dragging ? 'grabbing' : 'default' }}
        >
          {rows.map((rank, rowIdx) =>
            cols.map((file, colIdx) => {
              const sq = file + rank;
              const piece = game.get(sq);
              const col = FILES.indexOf(file);
              const row = RANKS.indexOf(rank);
              const isLegal = legalMoves.includes(sq);
              const hasPiece = !!piece;

              return (
                <div
                  key={sq}
                  className={getSquareClasses(sq, col, row)}
                  onMouseDown={(e) => handleMouseDown(e, sq)}
                >
                  {isLegal && (
                    <div className={`move-hint ${hasPiece ? 'capture-hint' : 'dot-hint'}`} />
                  )}
                  {piece && !(dragging?.square === sq) && renderPiece(sq, piece, col, row)}
                </div>
              );
            })
          )}
        </div>

        {/* File labels (bottom) */}
        <div className="file-labels">
          {cols.map(file => (
            <div key={file} className="file-label">{file}</div>
          ))}
        </div>
      </div>

      {/* Drag ghost piece */}
      {dragging && (
        <div
          className="drag-ghost"
          style={{
            left: dragPos.x,
            top: dragPos.y,
          }}
        >
          <span className={`piece ${dragging.piece.color === 'w' ? 'white-piece' : 'black-piece'}`}>
            {PIECES[`${dragging.piece.color}${dragging.piece.type.toUpperCase()}`]}
          </span>
        </div>
      )}
    </div>
  );
}
