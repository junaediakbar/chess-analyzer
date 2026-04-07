'use client';

import { useEffect, useRef } from 'react';
import { MoveRecord } from '@/types/chess';
import { CLASSIFICATION_STYLES } from '@/lib/move-classifier';

interface MoveHistoryProps {
  moves: MoveRecord[];
  currentIndex: number;
  onGoTo: (index: number) => void;
}

export default function MoveHistory({
  moves,
  currentIndex,
  onGoTo,
}: MoveHistoryProps) {
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentIndex]);

  if (moves.length === 0) {
    return (
      <div className="text-xs text-gray-600 italic text-center py-4">
        Mainkan gerakan atau muat PGN
      </div>
    );
  }

  const pairs: [MoveRecord, MoveRecord | null][] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1] ?? null]);
  }

  return (
    <div className="overflow-y-auto max-h-52 pr-1 space-y-0.5">
      {pairs.map(([white, black], pairIdx) => (
        <div key={pairIdx} className="flex items-center gap-1 text-sm">
          <span className="text-gray-600 text-xs w-6 text-right flex-shrink-0">
            {pairIdx + 1}.
          </span>

          {/* Gerakan putih */}
          <MoveButton
            move={white}
            index={pairIdx * 2}
            isActive={currentIndex === pairIdx * 2}
            ref={currentIndex === pairIdx * 2 ? activeRef : null}
            onClick={() => onGoTo(pairIdx * 2)}
          />

          {/* Gerakan hitam */}
          {black && (
            <MoveButton
              move={black}
              index={pairIdx * 2 + 1}
              isActive={currentIndex === pairIdx * 2 + 1}
              ref={currentIndex === pairIdx * 2 + 1 ? activeRef : null}
              onClick={() => onGoTo(pairIdx * 2 + 1)}
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface MoveButtonProps {
  move: MoveRecord;
  index: number;
  isActive: boolean;
  onClick: () => void;
  ref?: React.Ref<HTMLButtonElement>;
}

const MoveButton = ({
  move,
  isActive,
  onClick,
  ref,
}: MoveButtonProps & { ref?: any }) => {
  const cls = move.evaluation?.classification;
  const style = cls ? CLASSIFICATION_STYLES[cls] : null;

  return (
    <button
      ref={ref}
      onClick={onClick}
      className={`flex items-center gap-1 px-2 py-0.5 rounded text-sm font-mono transition-colors flex-1 text-left ${
        isActive
          ? 'bg-gray-200 text-gray-900'
          : 'text-gray-300 hover:bg-gray-800'
      }`}
    >
      <span>{move.san}</span>
      {style?.symbol && (
        <span className="text-xs font-bold" style={{ color: style.color }}>
          {style.symbol}
        </span>
      )}
    </button>
  );
};
