'use client';

interface GameControlsProps {
  onStart: () => void;
  onBack: () => void;
  onForward: () => void;
  onEnd: () => void;
  onFlip: () => void;
  onReset: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
}

export default function GameControls({
  onStart,
  onBack,
  onForward,
  onEnd,
  onFlip,
  onReset,
  canGoBack,
  canGoForward,
}: GameControlsProps) {
  const btn = (label: string, onClick: () => void, disabled = false) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700
                 border border-gray-700 rounded-lg transition-colors
                 disabled:opacity-30 disabled:cursor-not-allowed text-gray-200"
    >
      {label}
    </button>
  );

  return (
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <div className="flex gap-1">
        {btn('⏮', onStart, !canGoBack)}
        {btn('◀', onBack, !canGoBack)}
        {btn('▶', onForward, !canGoForward)}
        {btn('⏭', onEnd, !canGoForward)}
      </div>
      <div className="flex gap-1">
        {btn('⇅ Balik', onFlip)}
        {btn('↺ Reset', onReset)}
      </div>
    </div>
  );
}
