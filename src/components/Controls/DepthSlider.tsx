'use client';

interface DepthSliderProps {
  depth: number;
  onChange: (depth: number) => void;
  isAnalyzing: boolean;
}

export default function DepthSlider({
  depth,
  onChange,
  isAnalyzing,
}: DepthSliderProps) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-500 w-20 flex-shrink-0">
        Kedalaman
      </span>
      <input
        type="range"
        min={8}
        max={28}
        step={2}
        value={depth}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="flex-1 accent-green-500"
      />
      <span className="text-xs font-mono text-gray-300 w-6 text-right">
        {depth}
      </span>
      <div
        className={`w-2 h-2 rounded-full flex-shrink-0 ${
          isAnalyzing ? 'bg-green-500 animate-pulse' : 'bg-gray-600'
        }`}
      />
    </div>
  );
}
