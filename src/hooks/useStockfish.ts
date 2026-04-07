'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { EngineLine, StockfishState } from '@/types/chess';

const STOCKFISH_PATH = '/stockfish/stockfish-nnue-16.js';

export function useStockfish() {
  const engineRef = useRef<Worker | null>(null);
  const [state, setState] = useState<StockfishState>({
    isReady: false,
    isAnalyzing: false,
    lines: [],
    currentDepth: 0,
    targetDepth: 18,
  });
  const [error, setError] = useState<string | null>(null);

  const currentFenRef = useRef<string>('');
  const linesRef = useRef<Map<number, EngineLine>>(new Map());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check if SharedArrayBuffer is available
    if (typeof SharedArrayBuffer === 'undefined') {
      setError('Browser tidak mendukung SharedArrayBuffer. Diperlukan untuk Stockfish WASM.');
      console.error(
        'SharedArrayBuffer is not available. ' +
        'This usually happens when COOP/COEP headers are not properly configured. ' +
        'Please check your Next.js config.'
      );
      return;
    }

    let worker: Worker | null = null;

    try {
      worker = new Worker(STOCKFISH_PATH);
      engineRef.current = worker;

      worker.onerror = (err) => {
        console.error('Stockfish worker error:', err);
        setError('Gagal memuat Stockfish engine. Pastikan file sudah di-download.');
      };

      worker.onmessage = (e: MessageEvent) => {
        const msg: string = typeof e.data === 'string' ? e.data : '';
        handleMessage(msg);
      };

      // Initialize Stockfish
      worker.postMessage('uci');
      worker.postMessage('setoption name MultiPV value 3');
      worker.postMessage('setoption name Threads value 2');
      worker.postMessage('setoption name Hash value 64');
      worker.postMessage('isready');

      setError(null);
    } catch (err) {
      console.error('Failed to create Stockfish worker:', err);
      setError('Gagal membuat worker untuk Stockfish engine.');
    }

    return () => {
      worker?.terminate();
    };
  }, []);

  const handleMessage = useCallback((msg: string) => {
    if (msg === 'readyok') {
      setState((s) => ({ ...s, isReady: true }));
      setError(null);
      return;
    }

    if (msg.startsWith('info') && msg.includes('score') && msg.includes('pv')) {
      const line = parseInfoLine(msg);
      if (!line) return;

      linesRef.current.set(line.multipv, line);
      const sorted = Array.from(linesRef.current.values())
        .sort((a, b) => (a.multipv || 0) - (b.multipv || 0))
        .map((l) => ({
          ...l,
          san: l.moves,
        }));

      setState((s) => ({
        ...s,
        isAnalyzing: true,
        currentDepth: line.depth,
        lines: sorted.map((l) => ({
          depth: l.depth,
          score: l.score,
          mate: l.mate,
          moves: l.moves,
          san: l.moves,
        })),
      }));
    }

    if (msg.startsWith('bestmove')) {
      setState((s) => ({ ...s, isAnalyzing: false }));
    }
  }, []);

  function parseInfoLine(msg: string): any | null {
    try {
      const depthMatch = msg.match(/depth (\d+)/);
      const multipvMatch = msg.match(/multipv (\d+)/);
      const cpMatch = msg.match(/score cp (-?\d+)/);
      const mateMatch = msg.match(/score mate (-?\d+)/);
      const pvMatch = msg.match(/ pv (.+)$/);

      if (!depthMatch || !pvMatch) return null;

      const depth = parseInt(depthMatch[1]);
      const multipv = multipvMatch ? parseInt(multipvMatch[1]) : 1;
      const score = cpMatch ? parseInt(cpMatch[1]) : 0;
      const mate = mateMatch ? parseInt(mateMatch[1]) : null;
      const moves = pvMatch[1].trim().split(' ').slice(0, 8);

      return { depth, multipv, score, mate, moves };
    } catch {
      return null;
    }
  }

  const analyze = useCallback(
    (fen: string, depth: number = 18) => {
      if (!engineRef.current || !state.isReady) {
        if (!state.isReady && !error) {
          setError('Stockfish engine belum siap. Tunggu beberapa saat...');
        }
        return;
      }

      currentFenRef.current = fen;
      linesRef.current.clear();

      engineRef.current.postMessage('stop');
      engineRef.current.postMessage(`position fen ${fen}`);
      engineRef.current.postMessage(`go depth ${depth}`);

      setState((s) => ({
        ...s,
        isAnalyzing: true,
        lines: [],
        currentDepth: 0,
        targetDepth: depth,
      }));
      setError(null);
    },
    [state.isReady, error],
  );

  const stop = useCallback(() => {
    engineRef.current?.postMessage('stop');
    setState((s) => ({ ...s, isAnalyzing: false }));
  }, []);

  const setDepth = useCallback((depth: number) => {
    setState((s) => ({ ...s, targetDepth: depth }));
  }, []);

  return { ...state, analyze, stop, setDepth, error };
}
