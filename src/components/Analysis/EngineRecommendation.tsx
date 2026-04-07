'use client';

import { EngineLine } from '@/types/chess';
import { formatEval } from '@/lib/chess-utils';
import { uciToSan } from '@/lib/chess-utils';
import { useState } from 'react';

interface EngineRecommendationProps {
  line: EngineLine | null;
  isAnalyzing: boolean;
  fen: string;
  onHighlightMove?: (from: string, to: string) => void;
  error?: string | null;
}

export default function EngineRecommendation({
  line,
  isAnalyzing,
  fen,
  onHighlightMove,
  error,
}: EngineRecommendationProps) {
  const [showMoves, setShowMoves] = useState(true);

  // Show error state
  if (error) {
    return (
      <div className="bg-gradient-to-r from-red-900/20 to-orange-900/20 rounded-lg p-4 border border-red-700/30">
        <div className="flex items-start gap-2">
          <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm">⚠️</span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-white mb-1">Engine Error</p>
            <p className="text-xs text-gray-300">{error}</p>
            <p className="text-xs text-gray-400 mt-2">
              Pastikan browser mendukung SharedArrayBuffer dan headers COOP/COEP sudah dikonfigurasi.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!line) {
    return (
      <div className="bg-gradient-to-r from-gray-800/40 to-gray-700/40 rounded-lg p-4 border border-gray-700/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
            <span className="text-gray-400 text-sm">🤖</span>
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-400">
              {isAnalyzing ? 'Menganalisis...' : 'Menunggu analisis engine...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const bestMove = line.moves[0];
  const bestMoveSan = bestMove ? uciToSan(fen, bestMove) : '-';

  const evalLabel = formatEval(line.score, line.mate);
  const isMate = line.mate !== null;
  const isGoodForWhite = line.score > 0;

  return (
    <div className="bg-gradient-to-r from-green-900/20 to-blue-900/20 rounded-lg p-4 border border-green-700/30">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center animate-pulse">
            <span className="text-white text-sm">⚡</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">
              Rekomendasi Engine
            </p>
            <p className="text-xs text-gray-400">
              {isAnalyzing ? 'Menganalisis...' : `Depth ${line.depth}`}
            </p>
          </div>
        </div>

        {/* Evaluation Badge */}
        <div
          className={`px-3 py-1.5 rounded-lg font-mono font-bold text-sm ${
            isMate
              ? 'bg-red-600 text-white'
              : isGoodForWhite
                ? 'bg-green-600/20 text-green-400 border border-green-600/50'
                : 'bg-gray-600/20 text-gray-300 border border-gray-600/50'
          }`}
        >
          {evalLabel}
        </div>
      </div>

      {/* Best Move */}
      <div className="mb-3">
        <p className="text-xs text-gray-400 mb-1.5">Langkah Terbaik</p>
        <div
          className="flex items-center gap-2 bg-gray-800/60 rounded-lg p-3 border border-green-600/30 hover:border-green-500/50 transition-colors cursor-pointer"
          onClick={() => {
            if (bestMove && onHighlightMove) {
              const from = bestMove.slice(0, 2);
              const to = bestMove.slice(2, 4);
              onHighlightMove(from, to);
            }
          }}
        >
          <span className="text-2xl font-mono font-bold text-green-400">
            {bestMoveSan}
          </span>
          <span className="text-xs text-gray-500">(UCI: {bestMove || '-'})</span>
          <span className="ml-auto text-xs text-gray-600">Klik untuk highlight</span>
        </div>
      </div>

      {/* PV Line Toggle */}
      <div>
        <button
          onClick={() => setShowMoves(!showMoves)}
          className="flex items-center justify-between w-full text-left"
        >
          <p className="text-xs text-gray-400">
            Garis Utama ({line.moves.length} langkah)
          </p>
          <span className="text-xs text-gray-500">
            {showMoves ? '▼' : '▶'}
          </span>
        </button>

        {showMoves && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {line.moves.map((move, i) => {
              const isBestMove = i === 0;
              const from = move.slice(0, 2);
              const to = move.slice(2, 4);
              const san = uciToSan(fen, move);

              return (
                <button
                  key={i}
                  onClick={() => onHighlightMove?.(from, to)}
                  className={`px-2 py-1 rounded text-xs font-mono transition-all ${
                    isBestMove
                      ? 'bg-green-600 text-white font-bold shadow-lg shadow-green-600/20'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                  }`}
                  title={san}
                >
                  {san}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mate warning */}
      {isMate && (
        <div className="mt-3 bg-red-900/20 rounded-lg p-2 border border-red-700/30">
          <p className="text-xs text-red-400 font-semibold text-center">
            {line.mate! > 0
              ? `Skakmat dalam ${line.mate} langkah!`
              : `Tertinggal ${Math.abs(line.mate!)} langkah dari skakmat`}
          </p>
        </div>
      )}
    </div>
  );
}
