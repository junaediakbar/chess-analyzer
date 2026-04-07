'use client';

import { useState, useEffect, useRef } from 'react';
import { OpeningData } from '@/types/chess';

// Local opening database for common positions to reduce API calls
const LOCAL_OPENINGS: Record<string, { eco: string; name: string }> = {
  // Starting position
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1': {
    eco: '',
    name: '',
  },

  // Common first moves
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1': {
    eco: '',
    name: "King's Pawn Opening",
  },
  'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1': {
    eco: '',
    name: "Open Game",
  },
  'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1': {
    eco: '',
    name: "French Defense",
  },
  'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1': {
    eco: '',
    name: "Sicilian Defense",
  },
  'rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1': {
    eco: '',
    name: "Queen's Pawn Opening",
  },
  'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1': {
    eco: '',
    name: "Caro-Kann Defense",
  },
};

const LICHESS_OPENING_URL = 'https://explorer.lichess.ovh/masters';

// Cache to reduce API calls
const openingCache = new Map<string, OpeningData | null>();

export function useOpeningExplorer(fen: string) {
  const [opening, setOpening] = useState<OpeningData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const MAX_RETRIES = 2;
  const RETRY_DELAY = 2000; // 2 seconds

  useEffect(() => {
    if (!fen) return;

    // Check cache first
    if (openingCache.has(fen)) {
      setOpening(openingCache.get(fen) || null);
      return;
    }

    // Check local database
    const localOpening = LOCAL_OPENINGS[fen];
    if (localOpening) {
      const openingData: OpeningData = {
        eco: localOpening.eco,
        name: localOpening.name,
        moves: '',
      };
      setOpening(openingData);
      openingCache.set(fen, openingData);
      return;
    }

    // Skip opening detection for early positions (first 3 moves) to avoid rate limiting
    const moveCount = getApproxMoveCount(fen);
    if (moveCount < 6) {
      setOpening(null);
      return;
    }

    // Fetch from Lichess API
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    const fetchWithTimeout = setTimeout(() => {
      fetch(`${LICHESS_OPENING_URL}?fen=${encodeURIComponent(fen)}&moves=0`, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
        },
      })
        .then(async (r) => {
          if (!r.ok) {
            if (r.status === 401 || r.status === 429) {
              throw new Error('RATE_LIMIT');
            }
            throw new Error(`HTTP ${r.status}`);
          }
          return r.json();
        })
        .then((data) => {
          const openingData = data.opening
            ? {
                eco: data.opening.eco || '',
                name: data.opening.name || '',
                moves: '',
              }
            : null;

          setOpening(openingData);
          openingCache.set(fen, openingData);
          retryCountRef.current = 0; // Reset retry count on success
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;

          if (err.message === 'RATE_LIMIT' && retryCountRef.current < MAX_RETRIES) {
            // Retry with exponential backoff
            retryCountRef.current++;
            const delay = RETRY_DELAY * Math.pow(2, retryCountRef.current - 1);
            setTimeout(() => {
              // Force re-run effect
              setIsLoading(false);
            }, delay);
          } else {
            // Silently fail, don't show error to user
            setOpening(null);
          }
        })
        .finally(() => {
          if (retryCountRef.current === 0 || retryCountRef.current > MAX_RETRIES) {
            setIsLoading(false);
          }
        });
    }, 300); // Debounce API calls

    return () => {
      clearTimeout(fetchWithTimeout);
      controller.abort();
    };
  }, [fen]);

  return { opening, isLoading, error };
}

// Helper function to approximate move count from FEN
function getApproxMoveCount(fen: string): number {
  // Simple heuristic: count half-moves from the move counter in FEN
  const parts = fen.split(' ');
  if (parts.length < 6) return 0;

  const moveNumber = parseInt(parts[5]) || 1;
  const turn = parts[1] || 'w';

  // Approximate: if it's black's turn, we've completed (moveNumber - 1) full rounds
  // If it's white's turn, we're at the start of moveNumber
  if (turn === 'b') {
    return (moveNumber - 1) * 2 + 1;
  } else {
    return (moveNumber - 1) * 2;
  }
}
