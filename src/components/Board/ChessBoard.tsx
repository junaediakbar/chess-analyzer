'use client';

import { useCallback, useRef, useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import type { SquareHandlerArgs } from 'react-chessboard';
import { Chess, Square } from 'chess.js';
import type { EnginePvPreview } from '@/types/chess';
import ArrowOverlay from './ArrowOverlay';

interface ChessBoardProps {
  fen: string;
  flipped?: boolean;
  onMove: (from: string, to: string, promotion?: string) => boolean;
  isCheck?: boolean;
  /** Pratinjau klik langkah PV: sorot kotak + panah (termasuk balasan lawan jika ada). */
  enginePreview?: EnginePvPreview | null;
  arrows?: Array<{ from: string; to: string; color?: string }>;
  showArrows?: boolean;
}

export default function ChessBoard({
  fen,
  flipped = false,
  onMove,
  isCheck = false,
  enginePreview = null,
  arrows = [],
  showArrows = true,
}: ChessBoardProps) {
  const [boardSize, setBoardSize] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Square[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);

  /** pieceType dari react-chessboard: "wP" | "bK" | … */
  const handleSquareClick = useCallback(
    ({ piece, square }: SquareHandlerArgs) => {
      const game = new Chess(fen);
      const squareTyped = square as Square;
      const turn = game.turn();
      const occupantColor =
        piece != null ? (piece.pieceType[0] as 'w' | 'b') : null;

      if (selectedSquare && validMoves.includes(squareTyped)) {
        const success = onMove(selectedSquare, squareTyped);
        if (success) {
          setSelectedSquare(null);
          setValidMoves([]);
        }
        return;
      }

      if (selectedSquare === squareTyped) {
        setSelectedSquare(null);
        setValidMoves([]);
        return;
      }

      if (occupantColor === turn) {
        setSelectedSquare(squareTyped);
        const moves = game.moves({ square: squareTyped, verbose: true });
        setValidMoves(moves.map((m) => m.to as Square));
        return;
      }

      setSelectedSquare(null);
      setValidMoves([]);
    },
    [fen, selectedSquare, validMoves, onMove],
  );

  const handleDrop = useCallback(
    ({ sourceSquare, targetSquare }: { sourceSquare: string; targetSquare: string | null }): boolean => {
      if (!targetSquare) return false;
      setSelectedSquare(null);
      setValidMoves([]);
      return onMove(sourceSquare, targetSquare, 'q');
    },
    [onMove],
  );

  // Measure board size
  useEffect(() => {
    const measureBoard = () => {
      if (boardRef.current) {
        const width = boardRef.current.offsetWidth;
        setBoardSize(width);
      }
    };

    measureBoard();
    window.addEventListener('resize', measureBoard);
    return () => window.removeEventListener('resize', measureBoard);
  }, []);

  // Clear selection when FEN changes
  useEffect(() => {
    setSelectedSquare(null);
    setValidMoves([]);
  }, [fen]);

  const positionGame = new Chess(fen);
  const kingSquare = isCheck
    ? findKingSquare(positionGame, positionGame.turn())
    : null;

  const customSquareStyles: Record<string, React.CSSProperties> = {};

  // Highlight check
  if (kingSquare) {
    customSquareStyles[kingSquare] = {
      backgroundColor: 'rgba(202, 52, 49, 0.5)',
    };
  }

  // Highlight selected square
  if (selectedSquare) {
    customSquareStyles[selectedSquare] = {
      backgroundColor: 'rgba(59, 130, 246, 0.6)',
      boxShadow: 'inset 0 0 0 3px rgba(59, 130, 246, 1)',
      position: 'relative',
    };
  }

  // Highlight valid moves with CSS!
  validMoves.forEach((square) => {
    customSquareStyles[square] = {
      backgroundColor: 'rgba(34, 197, 94, 0.4)',
      boxShadow: 'inset 0 0 0 2px rgba(34, 197, 94, 0.6)',
      position: 'relative',
      cursor: 'pointer',
    } as React.CSSProperties;

    // Add CSS for dot marker using ::after
    const styleId = `valid-move-${square}`;
    if (typeof document !== 'undefined') {
      // Remove existing style if any
      const existing = document.getElementById(styleId);
      if (existing) existing.remove();

      // Create new style
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        [data-square="${square}"]::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 30%;
          height: 30%;
          border-radius: 50%;
          background: rgba(34, 197, 94, 0.9);
          z-index: 100;
          pointer-events: none;
        }
      `;
      document.head.appendChild(style);
    }
  });

  // Clean up styles when selection changes
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.querySelectorAll('[id^="valid-move-"]').forEach(el => el.remove());
      }
    };
  }, [selectedSquare, validMoves]);

  // Pratinjau langkah engine (PV): selalu tampil, tidak bergantung pada showArrows
  if (enginePreview && !selectedSquare) {
    const { primary, opponent } = enginePreview;
    customSquareStyles[primary.from] = {
      backgroundColor: 'rgba(74, 222, 128, 0.45)',
      boxShadow: 'inset 0 0 0 2px rgba(34, 197, 94, 0.95)',
    };
    customSquareStyles[primary.to] = {
      backgroundColor: 'rgba(74, 222, 128, 0.45)',
      boxShadow: 'inset 0 0 0 2px rgba(34, 197, 94, 0.95)',
    };
    if (opponent) {
      customSquareStyles[opponent.from] = {
        backgroundColor: 'rgba(251, 146, 60, 0.4)',
        boxShadow: 'inset 0 0 0 2px rgba(249, 115, 22, 0.9)',
      };
      customSquareStyles[opponent.to] = {
        backgroundColor: 'rgba(251, 146, 60, 0.4)',
        boxShadow: 'inset 0 0 0 2px rgba(249, 115, 22, 0.9)',
      };
    }
  }

  const previewArrows =
    enginePreview && boardSize > 0
      ? [
          {
            from: enginePreview.primary.from,
            to: enginePreview.primary.to,
            color: '#4ade80',
          },
          ...(enginePreview.opponent
            ? [
                {
                  from: enginePreview.opponent.from,
                  to: enginePreview.opponent.to,
                  color: '#fb923c',
                },
              ]
            : []),
        ]
      : [];

  return (
    <div className="w-full aspect-square max-w-[560px] relative" ref={boardRef}>
      <Chessboard
        options={{
          position: fen,
          onSquareClick: handleSquareClick,
          onPieceDrop: handleDrop,
          boardOrientation: flipped ? 'black' : 'white',
          squareStyles: customSquareStyles,
          boardStyle: {
            borderRadius: '4px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
          },
          darkSquareStyle: { backgroundColor: '#769656' },
          lightSquareStyle: { backgroundColor: '#EEEED2' },
          animationDurationInMs: 150,
          id: 'chessboard',
        }}
      />

      {/* Panah MultiPV */}
      {showArrows && arrows.length > 0 && boardSize > 0 && (
        <ArrowOverlay arrows={arrows} boardSize={boardSize} flipped={flipped} />
      )}
      {/* Panah + sorot pratinjau klik langkah PV (di atas) */}
      {previewArrows.length > 0 && (
        <ArrowOverlay
          arrows={previewArrows}
          boardSize={boardSize}
          flipped={flipped}
          opacity={0.88}
        />
      )}
    </div>
  );
}

function findKingSquare(game: Chess, color: 'w' | 'b'): string | null {
  const board = game.board();
  for (const row of board) {
    for (const sq of row) {
      if (sq && sq.type === 'k' && sq.color === color) return sq.square;
    }
  }
  return null;
}
