'use client';

import { OpeningData } from '@/types/chess';

interface OpeningInfoProps {
  opening: OpeningData | null;
  isLoading: boolean;
}

export default function OpeningInfo({ opening, isLoading }: OpeningInfoProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-5 w-8 bg-gray-800 rounded animate-pulse" />
        <div className="h-5 w-32 bg-gray-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!opening || (!opening.eco && !opening.name)) {
    return (
      <div className="text-xs text-gray-600 italic">
        Posisi awal / Opening tidak dikenal
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {opening.eco && (
        <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded font-mono border border-gray-700">
          {opening.eco}
        </span>
      )}
      <span className="text-sm text-gray-200 font-medium">{opening.name}</span>
    </div>
  );
}
