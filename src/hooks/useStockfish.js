import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Available Stockfish engine models
 */
export const STOCKFISH_MODELS = [
  {
    id: 'sf16-single',
    label: 'SF 16 — Fast',
    description: 'Stockfish 16 NNUE, single-threaded — fast & reliable',
    file: '/stockfish-nnue-16-single.js',
  },
  {
    id: 'sf16-multi',
    label: 'SF 16 — Multi',
    description: 'Stockfish 16 NNUE, multi-threaded — stronger analysis',
    file: '/stockfish-nnue-16.js',
  },
  {
    id: 'sf17-lite-single',
    label: 'SF 17.1 — Lite',
    description: 'Stockfish 17.1 lite, single-threaded',
    file: '/stockfish-17.1-lite-single-03e3232.js',
  },
  {
    id: 'sf17-lite',
    label: 'SF 17.1 — Lite Multi',
    description: 'Stockfish 17.1 lite, multi-threaded',
    file: '/stockfish-17.1-lite-51f59da.js',
  },
  {
    id: 'sf17-single',
    label: 'SF 17.1 — Full',
    description: 'Stockfish 17.1 full NNUE, single-threaded',
    file: '/stockfish-17.1-single-a496a04.js',
  },
  {
    id: 'sf17-full',
    label: 'SF 17.1 — Full Multi',
    description: 'Stockfish 17.1 full NNUE, multi-threaded',
    file: '/stockfish-17.1-8e4d048.js',
  },
  {
    id: 'sf17-asm',
    label: 'SF 17.1 — ASM.js',
    description: 'No WASM required — maximum compatibility',
    file: '/stockfish-17.1-asm-341ff22.js',
  },
  {
    id: 'sf18-lite-single',
    label: 'SF 18 — Lite',
    description: 'Stockfish 18 lite, single-threaded — lightweight',
    file: '/stockfish-18-lite-single.js',
  },
  {
    id: 'sf18-lite',
    label: 'SF 18 — Lite Multi',
    description: 'Stockfish 18 lite, multi-threaded — balanced',
    file: '/stockfish-18-lite.js',
  },
  {
    id: 'sf18-single',
    label: 'SF 18 — Full',
    description: 'Stockfish 18 full NNUE, single-threaded — strong',
    file: '/stockfish-18-single.js',
  },
  {
    id: 'sf18-full',
    label: 'SF 18 — Full Multi',
    description: 'Stockfish 18 full NNUE, multi-threaded — strongest',
    file: '/stockfish-18.js',
    isDefault: true,
  },
  {
    id: 'sf18-asm',
    label: 'SF 18 — ASM.js',
    description: 'No WASM required — maximum compatibility',
    file: '/stockfish-18-asm.js',
  },
];

/**
 * Parse a UCI move string (e.g. "e2e4") into { from, to, promotion }
 */
function parseUciMove(uci) {
  if (!uci || uci.length < 4) return null;
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length === 5 ? uci[4] : undefined,
  };
}

/**
 * Parse stockfish info line
 */
function parseInfoLine(line) {
  const tokens = line.split(' ');
  let cp = null;
  let isMate = false;
  let depth = 0;
  let multipv = 1;
  const moves = [];
  let inPv = false;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === 'depth') { depth = parseInt(tokens[++i], 10); }
    else if (tok === 'multipv') { multipv = parseInt(tokens[++i], 10); }
    else if (tok === 'score') {
      const scoreType = tokens[++i];
      const scoreVal = parseInt(tokens[++i], 10);
      if (scoreType === 'cp') { cp = scoreVal; isMate = false; }
      else if (scoreType === 'mate') { cp = scoreVal; isMate = true; }
    }
    else if (tok === 'pv') { inPv = true; }
    else if (inPv) {
      if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(tok)) {
        moves.push(tok);
      } else {
        inPv = false;
      }
    }
  }

  return { cp, isMate, depth, multipv, moves };
}

/**
 * Convert a sequence of UCI moves to SAN notation
 */
function uciMovesToSan(uciMoves, Chess, startFen) {
  if (!Chess || !startFen) return uciMoves;
  try {
    const game = new Chess(startFen);
    const sanMoves = [];
    for (const uci of uciMoves) {
      const move = game.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length === 5 ? uci[4] : undefined,
      });
      if (!move) break;
      sanMoves.push(move.san);
    }
    return sanMoves;
  } catch {
    return uciMoves;
  }
}

const NUM_LINES = 3;

export default function useStockfish(fen, depth = 20, isActive = true, modelId = 'sf18-full') {
  const [evaluation, setEvaluation] = useState(null);
  const [bestMove, setBestMove] = useState(null);
  const [lines, setLines] = useState([]);
  const [isEngineReady, setIsEngineReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const workerRef = useRef(null);
  const ChessRef = useRef(null);
  const pendingLinesRef = useRef({});
  const currentFenRef = useRef(fen);
  const isActiveRef = useRef(isActive);
  const isReadyRef = useRef(false);
  const analysisTimeoutRef = useRef(null);
  const depthRef = useRef(depth);
  const ignoreMessagesRef = useRef(false);

  useEffect(() => { isActiveRef.current = isActive; }, [isActive]);
  useEffect(() => { currentFenRef.current = fen; }, [fen]);
  useEffect(() => { depthRef.current = depth; }, [depth]);

  const sendCommand = useCallback((cmd) => {
    try {
      workerRef.current?.postMessage(cmd);
    } catch (e) { /* worker may not be ready */ }
  }, []);

  const startAnalysis = useCallback((fenStr, analysisDepth) => {
    if (!isReadyRef.current || !workerRef.current) return;
    
    pendingLinesRef.current = {};
    setLines([]);
    setEvaluation(null);
    setBestMove(null);
    
    ignoreMessagesRef.current = true;
    sendCommand('stop');
    sendCommand(`setoption name MultiPV value ${NUM_LINES}`);
    sendCommand(`position fen ${fenStr}`);
    sendCommand('isready');
  }, [sendCommand]);

  // Initialize / reinitialize engine when model changes
  useEffect(() => {
    let destroyed = false;
    setIsEngineReady(false);
    setIsLoading(true);
    setLines([]);
    setEvaluation(null);
    setBestMove(null);
    pendingLinesRef.current = {};
    isReadyRef.current = false;

    // Terminate previous worker
    if (workerRef.current) {
      try { workerRef.current.postMessage('quit'); } catch {}
      try { workerRef.current.terminate(); } catch {}
      workerRef.current = null;
    }

    const initEngine = async () => {
      // Load chess.js if not already loaded
      if (!ChessRef.current) {
        try {
          const { Chess } = await import('chess.js');
          ChessRef.current = Chess;
        } catch (e) {
          console.warn('chess.js not available:', e);
        }
      }

      const model = STOCKFISH_MODELS.find(m => m.id === modelId) || STOCKFISH_MODELS[0];

      try {
        const worker = new Worker(model.file);
        if (destroyed) { worker.terminate(); return; }
        workerRef.current = worker;

        worker.onmessage = (e) => {
          if (destroyed) return;
          const line = typeof e.data === 'string' ? e.data : '';
          if (!line) return;

          if (line === 'uciok') {
            sendCommand('isready');
          } else if (line === 'readyok') {
            isReadyRef.current = true;
            setIsEngineReady(true);
            setIsLoading(false);
            
            if (ignoreMessagesRef.current) {
              ignoreMessagesRef.current = false;
              if (isActiveRef.current) {
                sendCommand(`go depth ${depthRef.current}`);
              }
            } else {
              if (isActiveRef.current) {
                startAnalysis(currentFenRef.current, depthRef.current);
              }
            }
          } else if (line.startsWith('info') && line.includes('score') && line.includes(' pv ')) {
            if (ignoreMessagesRef.current) return;
            const parsed = parseInfoLine(line);
            if (!parsed.moves.length) return;

            const sanMoves = uciMovesToSan(parsed.moves, ChessRef.current, currentFenRef.current);

            pendingLinesRef.current = {
              ...pendingLinesRef.current,
              [parsed.multipv]: {
                cp: parsed.cp,
                isMate: parsed.isMate,
                depth: parsed.depth,
                moves: sanMoves,
              },
            };

            const linesArr = Object.entries(pendingLinesRef.current)
              .sort(([a], [b]) => parseInt(a) - parseInt(b))
              .map(([, v]) => v);

            // Always update lines as they are calculated
            setLines([...linesArr]);

            // Only update the highlight (bestMove and evaluation) when we reach 90% of the selected depth
            if (parsed.depth >= depthRef.current * 0.9) {
              if (parsed.multipv === 1) {
                setEvaluation({ cp: parsed.cp, isMate: parsed.isMate });
                if (parsed.moves && parsed.moves.length > 0) {
                  setBestMove(parseUciMove(parsed.moves[0]));
                }
              }
            }
          } else if (line.startsWith('bestmove')) {
            if (ignoreMessagesRef.current) return;
            const uciMove = line.split(' ')[1];
            if (uciMove && uciMove !== '(none)') {
              setBestMove(parseUciMove(uciMove));
            }
          }
        };

        worker.onerror = (err) => {
          console.error(`Stockfish (${model.id}) worker error:`, err.message);
          setIsLoading(false);
        };

        sendCommand('uci');
      } catch (err) {
        console.error('Failed to init stockfish worker:', err);
        setIsLoading(false);
      }
    };

    initEngine();

    return () => {
      destroyed = true;
      if (analysisTimeoutRef.current) clearTimeout(analysisTimeoutRef.current);
      try { workerRef.current?.postMessage('quit'); } catch {}
      try { workerRef.current?.terminate(); } catch {}
      workerRef.current = null;
      isReadyRef.current = false;
    };
  }, [modelId]); // reinit on model change

  // React to FEN, active, depth changes
  useEffect(() => {
    if (!isReadyRef.current) return;
    if (isActive) {
      startAnalysis(fen, depth);
    } else {
      if (analysisTimeoutRef.current) clearTimeout(analysisTimeoutRef.current);
      sendCommand('stop');
    }
  }, [fen, isActive, depth, startAnalysis, sendCommand]);

  return { evaluation, bestMove, lines, isEngineReady, isLoading };
}
