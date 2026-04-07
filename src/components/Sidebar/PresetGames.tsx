'use client';

import { PRESETS } from '@/lib/presets';

interface PresetGamesProps {
  onLoad: (pgn: string) => boolean;
}

export default function PresetGames({ onLoad }: PresetGamesProps) {
  return (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
        Game Terkenal
      </p>
      <div className="space-y-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => onLoad(p.pgn)}
            className="w-full text-left px-3 py-2 rounded-lg bg-gray-800/50
                       hover:bg-gray-800 border border-gray-700/50 hover:border-gray-600
                       transition-colors group"
          >
            <p className="text-sm text-gray-200 group-hover:text-white transition-colors">
              {p.name}
            </p>
            <p className="text-xs text-gray-500">{p.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
