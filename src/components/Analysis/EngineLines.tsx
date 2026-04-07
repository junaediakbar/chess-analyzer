'use client';

import { EngineLine } from '@/types/chess';
import { formatEval, uciToSan } from '@/lib/chess-utils';

interface EngineLinesProps {
  lines: EngineLine[];
  depth: number;
  isAnalyzing: boolean;
  fen: string;
  onHighlightMove?: (from: string, to: string) => void;
}

export default function EngineLines({
  lines,
  depth,
  isAnalyzing,
  fen,
  onHighlightMove,
}: EngineLinesProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 uppercase tracking-wider">
          Semua Variasi
        </span>
        <span className="text-xs text-gray-600 font-mono">
          {isAnalyzing ? (
            <span className="text-green-500 animate-pulse">depth {depth}</span>
          ) : (
            <span>depth {depth}</span>
          )}
        </span>
      </div>

      {lines.length === 0 ? (
        <div className="text-xs text-gray-600 italic">
          {isAnalyzing
            ? 'Menghitung...'
            : 'Mulai analisis untuk melihat variasi'}
        </div>
      ) : (
        lines.map((line, i) => (
          <div
            key={i}
            className="bg-gray-800/60 rounded-lg p-2.5 border border-gray-700/50 hover:border-gray-600 transition-colors"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`text-sm font-bold font-mono min-w-[48px] ${
                  line.score >= 0 ? 'text-white' : 'text-gray-300'
                }`}
              >
                {formatEval(line.score, line.mate)}
              </span>
              <span className="text-xs text-gray-500">
                Line {i + 1}
              </span>
            </div>
            <div className="flex gap-1 flex-wrap">
              {line.moves.slice(0, 8).map((move, j) => {
                const from = move.slice(0, 2);
                const to = move.slice(2, 4);
                const san = uciToSan(fen, move);
                const isBestMove = j === 0;

                return (
                  <button
                    key={j}
                    onClick={() => onHighlightMove?.(from, to)}
                    className={`px-2 py-1 rounded text-xs font-mono transition-all ${
                      isBestMove
                        ? 'bg-green-600/20 text-green-400 border border-green-600/50 hover:bg-green-600/30'
                        : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                    }`}
                    title={`${san} (${move})`}
                  >
                    {san}
                  </button>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
