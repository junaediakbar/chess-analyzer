'use client';

import { useState } from 'react';

interface PGNImportProps {
  onLoad: (pgn: string) => boolean;
  currentPGN: string;
}

export default function PGNImport({ onLoad, currentPGN }: PGNImportProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const handleLoad = () => {
    const ok = onLoad(text.trim());
    if (ok) {
      setOpen(false);
      setText('');
      setError('');
    } else setError('PGN tidak valid. Periksa format dan coba lagi.');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(currentPGN);
  };

  return (
    <div>
      <div className="flex gap-2">
        <button
          onClick={() => setOpen((o) => !o)}
          className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700
                     border border-gray-700 rounded-lg text-gray-300 transition-colors"
        >
          Import PGN
        </button>
        {currentPGN && (
          <button
            onClick={handleCopy}
            className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700
                       border border-gray-700 rounded-lg text-gray-300 transition-colors"
          >
            Copy PGN
          </button>
        )}
      </div>

      {open && (
        <div className="mt-2 space-y-2">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
            }}
            placeholder="Paste PGN di sini..."
            rows={4}
            className="w-full bg-gray-800 text-gray-200 font-mono text-xs p-2
                       rounded-lg border border-gray-700 resize-none focus:outline-none
                       focus:border-gray-500"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={handleLoad}
              className="text-xs px-4 py-1.5 bg-green-700 hover:bg-green-600
                         text-white rounded-lg transition-colors"
            >
              Muat
            </button>
            <button
              onClick={() => {
                setOpen(false);
                setError('');
              }}
              className="text-xs px-4 py-1.5 bg-gray-700 hover:bg-gray-600
                         text-gray-300 rounded-lg transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
