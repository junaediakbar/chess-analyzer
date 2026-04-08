'use client';

import { useState } from 'react';
import EngineLines from './EngineLines';
import OpeningInfo from './OpeningInfo';
import EngineRecommendation from './EngineRecommendation';
import { EngineLine, OpeningData } from '@/types/chess';

interface AnalysisPanelProps {
  lines: EngineLine[];
  currentDepth: number;
  isAnalyzing: boolean;
  opening: OpeningData | null;
  openingLoading: boolean;
  turn: 'w' | 'b';
  isGameOver: boolean;
  isCheck: boolean;
  fen: string;
  onPvMoveClick?: (fen: string, pvMoves: string[], moveIndex: number) => void;
  engineError?: string | null;
}

export default function AnalysisPanel({
  lines,
  currentDepth,
  isAnalyzing,
  opening,
  openingLoading,
  turn,
  isGameOver,
  isCheck,
  fen,
  onPvMoveClick,
  engineError,
}: AnalysisPanelProps) {
  const topLine = lines[0];
  const [showAllLines, setShowAllLines] = useState(true);

  return (
    <div className="space-y-4">
      {/* Opening */}
      <OpeningInfo opening={opening} isLoading={openingLoading} />

      {/* Engine Recommendation */}
      <EngineRecommendation
        line={topLine || null}
        isAnalyzing={isAnalyzing}
        fen={fen}
        onPvMoveClick={onPvMoveClick}
        error={engineError}
      />

      {/* Status */}
      <div className="flex items-center gap-2">
        {isGameOver ? (
          <span className="text-sm font-semibold text-yellow-400">
            Game Over
          </span>
        ) : isCheck ? (
          <span className="text-sm font-semibold text-red-400">Skak!</span>
        ) : (
          <span className="text-sm text-gray-400">
            Giliran:{' '}
            <span className="text-white font-medium">
              {turn === 'w' ? 'Putih ♔' : 'Hitam ♚'}
            </span>
          </span>
        )}
      </div>

      {/* Toggle All Lines */}
      {lines.length > 0 && (
        <button
          onClick={() => setShowAllLines(!showAllLines)}
          className="w-full flex items-center justify-between px-3 py-2 bg-gray-800/40 hover:bg-gray-800/60 rounded-lg border border-gray-700/50 transition-colors"
        >
          <span className="text-xs text-gray-400">
            Tampilkan Semua Variasi ({lines.length})
          </span>
          <span className="text-xs text-gray-500">{showAllLines ? '▼' : '▶'}</span>
        </button>
      )}

      {/* Engine Lines */}
      {showAllLines && (
        <EngineLines
          lines={lines}
          depth={currentDepth}
          isAnalyzing={isAnalyzing}
          fen={fen}
          onPvMoveClick={onPvMoveClick}
        />
      )}
    </div>
  );
}
