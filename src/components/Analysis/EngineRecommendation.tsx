'use client';

import { EngineLine } from '@/types/chess';
import { formatEval, pvMoveSanAt } from '@/lib/chess-utils';
import { useState } from 'react';

interface EngineRecommendationProps {
  line: EngineLine | null;
  isAnalyzing: boolean;
  fen: string;
  onPvMoveClick?: (fen: string, pvMoves: string[], moveIndex: number) => void;
  error?: string | null;
}

export default function EngineRecommendation({
  line,
  isAnalyzing,
  fen,
  onPvMoveClick,
  error,
}: EngineRecommendationProps) {
  const [showMoves, setShowMoves] = useState(true);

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
  const bestMoveSan = bestMove ? pvMoveSanAt(fen, line.moves, 0) : '-';

  const evalLabel = formatEval(line.score, line.mate);
  const isMate = line.mate !== null;
  const isGoodForWhite = line.score > 0;

  const firePreview = (moveIndex: number) => {
    onPvMoveClick?.(fen, line.moves, moveIndex);
  };

  return (
    <div className="bg-gradient-to-r from-green-900/20 to-blue-900/20 rounded-lg p-4 border border-green-700/30">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center animate-pulse">
            <span className="text-white text-sm">⚡</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Rekomendasi Engine</p>
            <p className="text-xs text-gray-400">
              {isAnalyzing ? 'Menganalisis...' : `Depth ${line.depth}`}
            </p>
          </div>
        </div>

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

      <div className="mb-3">
        <p className="text-xs text-gray-400 mb-1.5">Langkah Terbaik</p>
        <div
          className="flex items-center gap-2 bg-gray-800/60 rounded-lg p-3 border border-green-600/30 hover:border-green-500/50 transition-colors cursor-pointer"
          onClick={() => bestMove && firePreview(0)}
        >
          <span className="text-2xl font-mono font-bold text-green-400">{bestMoveSan}</span>
          <span className="text-xs text-gray-500">(UCI: {bestMove || '-'})</span>
          <span className="ml-auto text-xs text-gray-500 text-right max-w-[140px]">
            Klik → sorot papan + balasan lawan
          </span>
        </div>
      </div>

      <p className="text-[11px] text-gray-500 mb-2 leading-relaxed">
        Hijau = langkah variasi; oranye = langkah lawan berikutnya menurut garis utama engine (bukan satu-satunya jawaban).
      </p>

      <div>
        <button
          onClick={() => setShowMoves(!showMoves)}
          className="flex items-center justify-between w-full text-left"
        >
          <p className="text-xs text-gray-400">Garis Utama ({line.moves.length} langkah)</p>
          <span className="text-xs text-gray-500">{showMoves ? '▼' : '▶'}</span>
        </button>

        {showMoves && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {line.moves.map((move, i) => {
              const isBestMove = i === 0;
              const san = pvMoveSanAt(fen, line.moves, i);

              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => firePreview(i)}
                  className={`px-2 py-1 rounded text-xs font-mono transition-all ${
                    isBestMove
                      ? 'bg-green-600 text-white font-bold shadow-lg shadow-green-600/20'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                  }`}
                  title={`${san} (${move})`}
                >
                  {san}
                </button>
              );
            })}
          </div>
        )}
      </div>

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
