'use client';

import { useState, useCallback } from 'react';
import { Chess } from 'chess.js';
import { MoveRecord } from '@/types/chess';
import { START_FEN } from '@/lib/presets';
import { parsePGN } from '@/lib/pgn-parser';

export function useChessGame() {
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [startFen, setStartFen] = useState(START_FEN);

  const currentFen = currentIndex >= 0 ? history[currentIndex].fen : startFen;

  const makeMove = useCallback(
    (from: string, to: string, promotion = 'q'): boolean => {
      try {
        const game = new Chess(currentFen);
        const move = game.move({ from, to, promotion } as any);
        if (!move) return false;

        const newRecord: MoveRecord = {
          san: move.san,
          uci: from + to + (move.promotion || ''),
          fen: game.fen(),
        };

        setHistory((prev) => {
          const truncated =
            currentIndex >= 0 ? prev.slice(0, currentIndex + 1) : [];
          return [...truncated, newRecord];
        });
        setCurrentIndex((prev) => prev + 1);
        return true;
      } catch {
        return false;
      }
    },
    [currentFen, currentIndex],
  );

  const goToMove = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const goBack = useCallback(() => {
    setCurrentIndex((i) => Math.max(-1, i - 1));
  }, []);

  const goForward = useCallback(() => {
    setCurrentIndex((i) => Math.min(history.length - 1, i + 1));
  }, [history.length]);

  const goToStart = useCallback(() => setCurrentIndex(-1), []);
  const goToEnd = useCallback(
    () => setCurrentIndex(history.length - 1),
    [history.length],
  );

  const loadPGN = useCallback((pgn: string): boolean => {
    const moves = parsePGN(pgn);
    if (!moves) return false;
    setHistory(moves);
    setCurrentIndex(moves.length - 1);
    setStartFen(START_FEN);
    return true;
  }, []);

  const loadFEN = useCallback((fen: string) => {
    setStartFen(fen);
    setHistory([]);
    setCurrentIndex(-1);
  }, []);

  const reset = useCallback(() => {
    setStartFen(START_FEN);
    setHistory([]);
    setCurrentIndex(-1);
  }, []);

  const game = new Chess(currentFen);

  return {
    currentFen,
    history,
    currentIndex,
    isGameOver: game.isGameOver(),
    isCheck: game.isCheck(),
    turn: game.turn(),
    makeMove,
    goToMove,
    goBack,
    goForward,
    goToStart,
    goToEnd,
    loadPGN,
    loadFEN,
    reset,
  };
}
