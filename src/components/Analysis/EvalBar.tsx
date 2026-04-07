'use client';

import {
  engineEvalToWhiteView,
  evalToWhitePercent,
  formatEval,
} from '@/lib/chess-utils';

interface EvalBarProps {
  score: number;
  mate: number | null;
  /** Giliran dari FEN — diperlukan agar skor engine (sisi yang jalan) dipetakan ke sudut Putih. */
  sideToMove: 'w' | 'b';
  flipped?: boolean;
}

export default function EvalBar({
  score,
  mate,
  sideToMove,
  flipped = false,
}: EvalBarProps) {
  const { cp: whiteViewCp, mate: whiteViewMate } = engineEvalToWhiteView(
    score,
    mate,
    sideToMove,
  );
  const whitePct = evalToWhitePercent(whiteViewCp, whiteViewMate);
  const blackPct = 100 - whitePct;
  const label = formatEval(score, mate);

  // Atas = Hitam, bawah = Putih (sisi hitam/putih papan). flipped menyelaraskan dengan flip papan.
  const topGrow = flipped ? whitePct : blackPct;
  const botGrow = flipped ? blackPct : whitePct;
  const topColor = flipped ? '#FFFFFF' : '#000000';
  const botColor = flipped ? '#000000' : '#FFFFFF';

  return (
    <div className="flex flex-col items-center w-8 select-none">
      <span className="text-[10px] font-mono text-gray-400 mb-1 h-4">
        {score < 0 ? label : ''}
      </span>

      {/* Tinggi eksplisit + flex-grow ratio — height % di dalam flex sering kolaps sehingga bar tampil satu warna */}
      <div
        className="w-4 shrink-0 rounded overflow-hidden flex flex-col ring-1 ring-neutral-600 ring-inset"
        style={{
          height: 'min(560px, max(280px, calc(100dvh - 9rem)))',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
        }}
      >
        <div
          style={{
            flexGrow: topGrow,
            flexBasis: 0,
            flexShrink: 0,
            minHeight: 2,
            background: topColor,
          }}
        />
        <div
          style={{
            flexGrow: botGrow,
            flexBasis: 0,
            flexShrink: 0,
            minHeight: 2,
            background: botColor,
          }}
        />
      </div>

      <span className="text-[10px] font-mono text-gray-400 mt-1 h-4">
        {score >= 0 ? label : ''}
      </span>
    </div>
  );
}
