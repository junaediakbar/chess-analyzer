# Chess Analyzer — Agent Build Instructions

# Engine: Stockfish.js (client-side WebAssembly) | Deploy: Vercel | Stack: Next.js 14

Kamu adalah senior full-stack developer. Bangun website analisis catur mirip chess.com dari nol, lengkap dan siap deploy ke Vercel. Baca semua instruksi ini sebelum menulis kode apapun.

---

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Chess Engine**: Stockfish 16 via Web Worker (client-side WASM)
- **Chess Logic**: chess.js (validasi gerakan, FEN, PGN)
- **Board UI**: react-chessboard
- **Opening DB**: Fetch dari Lichess opening explorer API (gratis, no key)
- **No backend AI** — semua analisis terjadi di browser pengunjung

---

## Struktur Folder

Buat SEMUA file berikut, tidak boleh ada yang dilewati:

```
chess-analyzer/
├── public/
│   └── stockfish/
│       ├── stockfish-nnue-16.js       ← download otomatis via postinstall
│       └── stockfish-nnue-16.wasm     ← download otomatis via postinstall
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   └── favicon.ico
│   ├── components/
│   │   ├── Board/
│   │   │   ├── ChessBoard.tsx         ← papan interaktif drag & drop
│   │   │   ├── ArrowLayer.tsx         ← overlay SVG untuk arrow gerakan
│   │   │   └── CoordinateLabels.tsx   ← label a-h 1-8
│   │   ├── Analysis/
│   │   │   ├── AnalysisPanel.tsx      ← panel kanan utama
│   │   │   ├── EvalBar.tsx            ← bar evaluasi vertikal
│   │   │   ├── EngineLines.tsx        ← top 3 variasi Stockfish
│   │   │   ├── OpeningInfo.tsx        ← nama opening dari Lichess
│   │   │   └── MoveClassifier.tsx     ← klasifikasi !! ! ?! ? ??
│   │   ├── Controls/
│   │   │   ├── MoveHistory.tsx        ← list gerakan + navigasi
│   │   │   ├── GameControls.tsx       ← tombol kontrol permainan
│   │   │   ├── DepthSlider.tsx        ← slider kedalaman analisis
│   │   │   └── PGNImport.tsx          ← import/export PGN
│   │   ├── Sidebar/
│   │   │   ├── OpeningExplorer.tsx    ← explorer opening (Lichess API)
│   │   │   └── PresetGames.tsx        ← game terkenal sebagai preset
│   │   └── UI/
│   │       ├── Tooltip.tsx
│   │       └── Badge.tsx
│   ├── hooks/
│   │   ├── useStockfish.ts            ← hook utama engine Stockfish
│   │   ├── useChessGame.ts            ← state manajemen game
│   │   └── useOpeningExplorer.ts      ← fetch Lichess opening API
│   ├── lib/
│   │   ├── chess-utils.ts
│   │   ├── pgn-parser.ts
│   │   ├── move-classifier.ts         ← logika !! ? ?? classifier
│   │   └── presets.ts
│   └── types/
│       └── chess.ts
├── scripts/
│   └── download-stockfish.js          ← download engine ke public/
├── .env.local
├── .env.example
├── next.config.js
├── tailwind.config.ts
└── README.md
```

---

## Langkah 1 — Inisialisasi & Dependencies

```bash
npx create-next-app@latest chess-analyzer \
  --typescript --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --no-git

cd chess-analyzer

npm install chess.js react-chessboard
npm install -D cross-fetch
```

---

## Langkah 2 — Download Stockfish Engine

Buat `scripts/download-stockfish.js`:

```javascript
const https = require('https');
const fs = require('fs');
const path = require('path');

const FILES = [
  {
    url: 'https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish-nnue-16.js',
    dest: 'public/stockfish/stockfish-nnue-16.js',
  },
  {
    url: 'https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish-nnue-16.wasm',
    dest: 'public/stockfish/stockfish-nnue-16.wasm',
  },
];

async function download(url, dest) {
  const dir = path.dirname(dest);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(dest)) {
    console.log(`✓ Already exists: ${dest}`);
    return;
  }
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode === 302 || res.statusCode === 301) {
          https.get(res.headers.location, (r) => r.pipe(file));
        } else {
          res.pipe(file);
        }
        file.on('finish', () => {
          file.close();
          console.log(`✓ Downloaded: ${dest}`);
          resolve();
        });
      })
      .on('error', (e) => {
        fs.unlink(dest, () => {});
        reject(e);
      });
  });
}

(async () => {
  console.log('Downloading Stockfish engine...');
  for (const f of FILES) await download(f.url, f.dest);
  console.log('Done!');
})();
```

Tambahkan ke `package.json` scripts:

```json
{
  "scripts": {
    "dev": "node scripts/download-stockfish.js && next dev",
    "build": "node scripts/download-stockfish.js && next build",
    "postinstall": "node scripts/download-stockfish.js"
  }
}
```

---

## Langkah 3 — next.config.js

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  headers: async () => [
    {
      source: '/stockfish/:path*',
      headers: [
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
      ],
    },
  ],
};

module.exports = nextConfig;
```

> PENTING: Header COOP/COEP wajib agar SharedArrayBuffer (dibutuhkan Stockfish WASM) bisa berjalan.

---

## Langkah 4 — TypeScript Types (`src/types/chess.ts`)

```typescript
export type Color = 'w' | 'b';
export type PieceSymbol = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface EngineLine {
  depth: number;
  score: number; // centipawn (positif = putih unggul)
  mate: number | null; // null jika bukan mate
  moves: string[]; // daftar gerakan UCI terbaik
  san: string[]; // notasi aljabar gerakan
}

export interface MoveEval {
  before: number; // eval sebelum gerakan
  after: number; // eval setelah gerakan
  classification: MoveClassification;
  bestMove: string; // gerakan terbaik menurut engine
}

export type MoveClassification =
  | 'brilliant' // !! — gerakan tak terduga & terbaik
  | 'great' // ! — gerakan sangat bagus
  | 'best' // gerakan terbaik biasa
  | 'excellent' // gerakan bagus
  | 'good' // gerakan cukup baik
  | 'inaccuracy' // ?! — kurang akurat
  | 'mistake' // ? — kesalahan
  | 'blunder'; // ?? — blunder besar

export interface ClassificationStyle {
  label: string;
  symbol: string;
  color: string;
  bgColor: string;
}

export interface OpeningData {
  eco: string;
  name: string;
  moves: string;
}

export interface ChessPreset {
  id: string;
  name: string;
  description: string;
  pgn: string;
}

export interface GameState {
  fen: string;
  history: MoveRecord[];
  currentIndex: number;
}

export interface MoveRecord {
  san: string;
  uci: string;
  fen: string;
  evaluation?: MoveEval;
}

export interface StockfishState {
  isReady: boolean;
  isAnalyzing: boolean;
  lines: EngineLine[];
  currentDepth: number;
  targetDepth: number;
}
```

---

## Langkah 5 — Move Classifier (`src/lib/move-classifier.ts`)

```typescript
import { MoveClassification, ClassificationStyle } from '@/types/chess';

export const CLASSIFICATION_STYLES: Record<
  MoveClassification,
  ClassificationStyle
> = {
  brilliant: {
    label: 'Brilliant',
    symbol: '!!',
    color: '#1BACA6',
    bgColor: '#1BACA620',
  },
  great: {
    label: 'Great',
    symbol: '!',
    color: '#5C8BB0',
    bgColor: '#5C8BB020',
  },
  best: { label: 'Best', symbol: '✓', color: '#6AC55B', bgColor: '#6AC55B20' },
  excellent: {
    label: 'Excellent',
    symbol: '✓',
    color: '#96BC4B',
    bgColor: '#96BC4B20',
  },
  good: { label: 'Good', symbol: '', color: '#A8A8A8', bgColor: '#A8A8A820' },
  inaccuracy: {
    label: 'Inaccuracy',
    symbol: '?!',
    color: '#F0C15F',
    bgColor: '#F0C15F20',
  },
  mistake: {
    label: 'Mistake',
    symbol: '?',
    color: '#E58F2A',
    bgColor: '#E58F2A20',
  },
  blunder: {
    label: 'Blunder',
    symbol: '??',
    color: '#CA3431',
    bgColor: '#CA343120',
  },
};

export function classifyMove(
  evalBefore: number,
  evalAfter: number,
  isWhiteMove: boolean,
  isBestMove: boolean,
): MoveClassification {
  // Normalisasi: positif = keuntungan bagi pihak yang bergerak
  const before = isWhiteMove ? evalBefore : -evalBefore;
  const after = isWhiteMove ? evalAfter : -evalAfter;
  const delta = after - before; // positif = gerakan baik

  if (isBestMove && delta >= 50) return 'brilliant';
  if (isBestMove) return 'best';
  if (delta >= -10) return 'excellent';
  if (delta >= -30) return 'good';
  if (delta >= -100) return 'inaccuracy';
  if (delta >= -300) return 'mistake';
  return 'blunder';
}

export function evalToCentipawn(score: number): number {
  return Math.round(score);
}

export function centipawnToWinChance(cp: number): number {
  // Konversi centipawn ke persentase menang (0-100)
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
```

---

## Langkah 6 — Chess Utils (`src/lib/chess-utils.ts`)

```typescript
import { Chess } from 'chess.js';

export function isValidFEN(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

export function fenToTurn(fen: string): 'w' | 'b' {
  try {
    return new Chess(fen).turn();
  } catch {
    return 'w';
  }
}

export function uciToSan(fen: string, uci: string): string {
  try {
    const game = new Chess(fen);
    const from = uci.slice(0, 2) as any;
    const to = uci.slice(2, 4) as any;
    const promo = uci[4];
    const move = game.move({ from, to, promotion: promo || 'q' });
    return move?.san ?? uci;
  } catch {
    return uci;
  }
}

export function evalToPercent(centipawn: number): number {
  const clamp = Math.max(-1000, Math.min(1000, centipawn));
  return Math.round(50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamp)) - 1));
}

export function formatEval(cp: number, mate: number | null): string {
  if (mate !== null) return mate > 0 ? `M${mate}` : `-M${Math.abs(mate)}`;
  const pawns = cp / 100;
  return pawns >= 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
}

export function getTurnLabel(turn: 'w' | 'b'): string {
  return turn === 'w' ? 'Putih' : 'Hitam';
}

export function pgnToFENHistory(pgn: string): string[] {
  try {
    const game = new Chess();
    game.loadPgn(pgn);
    const history = game.history({ verbose: true });
    const game2 = new Chess();
    const fens: string[] = [game2.fen()];
    for (const move of history) {
      game2.move(move.san);
      fens.push(game2.fen());
    }
    return fens;
  } catch {
    return [];
  }
}
```

---

## Langkah 7 — PGN Parser (`src/lib/pgn-parser.ts`)

```typescript
import { Chess } from 'chess.js';
import { MoveRecord } from '@/types/chess';

export function parsePGN(pgn: string): MoveRecord[] | null {
  try {
    const game = new Chess();
    game.loadPgn(pgn.trim());
    const history = game.history({ verbose: true });
    const game2 = new Chess();
    return history.map((move) => {
      game2.move(move.san);
      return {
        san: move.san,
        uci: move.from + move.to + (move.promotion || ''),
        fen: game2.fen(),
      };
    });
  } catch {
    return null;
  }
}

export function movesToPGN(moves: MoveRecord[]): string {
  const game = new Chess();
  for (const m of moves) {
    try {
      game.move(m.san);
    } catch {
      break;
    }
  }
  return game.pgn();
}
```

---

## Langkah 8 — Presets (`src/lib/presets.ts`)

```typescript
import { ChessPreset } from '@/types/chess';

export const PRESETS: ChessPreset[] = [
  {
    id: 'immortal',
    name: 'The Immortal Game',
    description: 'Anderssen vs Kieseritzky, 1851',
    pgn: `1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6
7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6
13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2
18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6
23. Be7#`,
  },
  {
    id: 'opera',
    name: 'Opera Game',
    description: 'Morphy vs Duke of Brunswick, 1858',
    pgn: `1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5
6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5
11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6
15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#`,
  },
  {
    id: 'evergreen',
    name: 'The Evergreen Game',
    description: 'Anderssen vs Dufresne, 1852',
    pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5
6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7
11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5
16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3
20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7#`,
  },
  {
    id: 'sicilian-najdorf',
    name: 'Sicilian Najdorf',
    description: 'Opening favorit Fischer & Kasparov',
    pgn: `1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6`,
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    description: 'Opening klasik paling populer',
    pgn: `1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6 7. Bh4`,
  },
  {
    id: 'kings-indian',
    name: "King's Indian Defense",
    description: 'Senjata Kasparov dan Fischer',
    pgn: `1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O`,
  },
];

export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
```

---

## Langkah 9 — Hook: useStockfish (`src/hooks/useStockfish.ts`)

```typescript
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { EngineLine, StockfishState } from '@/types/chess';
import { uciToSan } from '@/lib/chess-utils';

const STOCKFISH_PATH = '/stockfish/stockfish-nnue-16.js';

export function useStockfish() {
  const engineRef = useRef<Worker | null>(null);
  const [state, setState] = useState<StockfishState>({
    isReady: false,
    isAnalyzing: false,
    lines: [],
    currentDepth: 0,
    targetDepth: 18,
  });

  const currentFenRef = useRef<string>('');
  const linesRef = useRef<Map<number, EngineLine>>(new Map());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const worker = new Worker(STOCKFISH_PATH);
    engineRef.current = worker;

    worker.onmessage = (e: MessageEvent) => {
      const msg: string = typeof e.data === 'string' ? e.data : '';
      handleMessage(msg);
    };

    worker.postMessage('uci');
    worker.postMessage('setoption name MultiPV value 3');
    worker.postMessage('setoption name Threads value 2');
    worker.postMessage('setoption name Hash value 64');
    worker.postMessage('isready');

    return () => {
      worker.terminate();
    };
  }, []);

  const handleMessage = useCallback((msg: string) => {
    if (msg === 'readyok') {
      setState((s) => ({ ...s, isReady: true }));
      return;
    }

    if (msg.startsWith('info') && msg.includes('score') && msg.includes('pv')) {
      const line = parseInfoLine(msg);
      if (!line) return;

      linesRef.current.set(line.multipv, line);
      const sorted = Array.from(linesRef.current.values())
        .sort((a, b) => a.multipv - b.multipv)
        .map((l) => ({
          ...l,
          san: l.moves.map((uci, i) => {
            // Buat FEN sementara untuk konversi UCI → SAN
            return uci;
          }),
        }));

      setState((s) => ({
        ...s,
        isAnalyzing: true,
        currentDepth: line.depth,
        lines: sorted.map((l) => ({
          depth: l.depth,
          score: l.score,
          mate: l.mate,
          moves: l.moves,
          san: l.moves,
        })),
      }));
    }

    if (msg.startsWith('bestmove')) {
      setState((s) => ({ ...s, isAnalyzing: false }));
    }
  }, []);

  function parseInfoLine(msg: string): any | null {
    try {
      const depthMatch = msg.match(/depth (\d+)/);
      const multipvMatch = msg.match(/multipv (\d+)/);
      const cpMatch = msg.match(/score cp (-?\d+)/);
      const mateMatch = msg.match(/score mate (-?\d+)/);
      const pvMatch = msg.match(/ pv (.+)$/);

      if (!depthMatch || !pvMatch) return null;

      const depth = parseInt(depthMatch[1]);
      const multipv = multipvMatch ? parseInt(multipvMatch[1]) : 1;
      const score = cpMatch ? parseInt(cpMatch[1]) : 0;
      const mate = mateMatch ? parseInt(mateMatch[1]) : null;
      const moves = pvMatch[1].trim().split(' ').slice(0, 8);

      return { depth, multipv, score, mate, moves };
    } catch {
      return null;
    }
  }

  const analyze = useCallback(
    (fen: string, depth: number = 18) => {
      if (!engineRef.current || !state.isReady) return;

      currentFenRef.current = fen;
      linesRef.current.clear();

      engineRef.current.postMessage('stop');
      engineRef.current.postMessage(`position fen ${fen}`);
      engineRef.current.postMessage(`go depth ${depth}`);

      setState((s) => ({
        ...s,
        isAnalyzing: true,
        lines: [],
        currentDepth: 0,
        targetDepth: depth,
      }));
    },
    [state.isReady],
  );

  const stop = useCallback(() => {
    engineRef.current?.postMessage('stop');
    setState((s) => ({ ...s, isAnalyzing: false }));
  }, []);

  const setDepth = useCallback((depth: number) => {
    setState((s) => ({ ...s, targetDepth: depth }));
  }, []);

  return { ...state, analyze, stop, setDepth };
}
```

---

## Langkah 10 — Hook: useChessGame (`src/hooks/useChessGame.ts`)

```typescript
'use client';

import { useState, useCallback } from 'react';
import { Chess } from 'chess.js';
import { MoveRecord, GameState } from '@/types/chess';
import { START_FEN } from '@/lib/presets';
import { parsePGN } from '@/lib/pgn-parser';

export function useChessGame() {
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [startFen, setStartFen] = useState(START_FEN);

  const currentFen = currentIndex >= 0 ? history[currentIndex].fen : startFen;

  const makeMove = useCallback(
    (from: string, to: string, promotion = 'q'): boolean => {
      try {
        const game = new Chess(currentFen);
        const move = game.move({ from, to, promotion } as any);
        if (!move) return false;

        const newRecord: MoveRecord = {
          san: move.san,
          uci: from + to + (move.promotion || ''),
          fen: game.fen(),
        };

        setHistory((prev) => {
          const truncated =
            currentIndex >= 0 ? prev.slice(0, currentIndex + 1) : [];
          return [...truncated, newRecord];
        });
        setCurrentIndex((prev) => prev + 1);
        return true;
      } catch {
        return false;
      }
    },
    [currentFen, currentIndex],
  );

  const goToMove = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const goBack = useCallback(() => {
    setCurrentIndex((i) => Math.max(-1, i - 1));
  }, []);

  const goForward = useCallback(() => {
    setCurrentIndex((i) => Math.min(history.length - 1, i + 1));
  }, [history.length]);

  const goToStart = useCallback(() => setCurrentIndex(-1), []);
  const goToEnd = useCallback(
    () => setCurrentIndex(history.length - 1),
    [history.length],
  );

  const loadPGN = useCallback((pgn: string): boolean => {
    const moves = parsePGN(pgn);
    if (!moves) return false;
    setHistory(moves);
    setCurrentIndex(moves.length - 1);
    setStartFen(START_FEN);
    return true;
  }, []);

  const loadFEN = useCallback((fen: string) => {
    setStartFen(fen);
    setHistory([]);
    setCurrentIndex(-1);
  }, []);

  const reset = useCallback(() => {
    setStartFen(START_FEN);
    setHistory([]);
    setCurrentIndex(-1);
  }, []);

  const game = new Chess(currentFen);

  return {
    currentFen,
    history,
    currentIndex,
    isGameOver: game.isGameOver(),
    isCheck: game.isCheck(),
    turn: game.turn(),
    makeMove,
    goToMove,
    goBack,
    goForward,
    goToStart,
    goToEnd,
    loadPGN,
    loadFEN,
    reset,
  };
}
```

---

## Langkah 11 — Hook: useOpeningExplorer (`src/hooks/useOpeningExplorer.ts`)

```typescript
'use client';

import { useState, useEffect } from 'react';
import { OpeningData } from '@/types/chess';

const LICHESS_OPENING_URL = 'https://explorer.lichess.ovh/masters';

export function useOpeningExplorer(fen: string) {
  const [opening, setOpening] = useState<OpeningData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!fen) return;
    const controller = new AbortController();
    setIsLoading(true);

    fetch(`${LICHESS_OPENING_URL}?fen=${encodeURIComponent(fen)}&moves=0`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.opening) {
          setOpening({
            eco: data.opening.eco || '',
            name: data.opening.name || '',
            moves: '',
          });
        } else {
          setOpening(null);
        }
      })
      .catch(() => setOpening(null))
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [fen]);

  return { opening, isLoading };
}
```

---

## Langkah 12 — EvalBar Component (`src/components/Analysis/EvalBar.tsx`)

```tsx
'use client';

import { evalToPercent, formatEval } from '@/lib/chess-utils';

interface EvalBarProps {
  score: number;
  mate: number | null;
  flipped?: boolean;
}

export default function EvalBar({
  score,
  mate,
  flipped = false,
}: EvalBarProps) {
  const whitePct = evalToPercent(score);
  const blackPct = 100 - whitePct;
  const label = formatEval(score, mate);

  const topPct = flipped ? whitePct : blackPct;
  const botPct = flipped ? blackPct : whitePct;
  const topColor = flipped ? '#FFFFFF' : '#1a1a1a';
  const botColor = flipped ? '#1a1a1a' : '#FFFFFF';

  return (
    <div className="flex flex-col items-center w-8 select-none">
      {/* Score label atas */}
      <span className="text-[10px] font-mono text-gray-400 mb-1 h-4">
        {score < 0 ? label : ''}
      </span>

      {/* Bar vertikal */}
      <div className="w-4 flex-1 rounded overflow-hidden border border-gray-700 flex flex-col min-h-[300px]">
        <div
          style={{
            height: `${topPct}%`,
            background: topColor,
            transition: 'height 0.4s ease',
          }}
        />
        <div
          style={{
            height: `${botPct}%`,
            background: botColor,
            transition: 'height 0.4s ease',
          }}
        />
      </div>

      {/* Score label bawah */}
      <span className="text-[10px] font-mono text-gray-400 mt-1 h-4">
        {score >= 0 ? label : ''}
      </span>
    </div>
  );
}
```

---

## Langkah 13 — EngineLines Component (`src/components/Analysis/EngineLines.tsx`)

```tsx
'use client';

import { EngineLine } from '@/types/chess';
import { formatEval } from '@/lib/chess-utils';

interface EngineLinesProps {
  lines: EngineLine[];
  depth: number;
  isAnalyzing: boolean;
}

export default function EngineLines({
  lines,
  depth,
  isAnalyzing,
}: EngineLinesProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 uppercase tracking-wider">
          Engine Lines
        </span>
        <span className="text-xs text-gray-600 font-mono">
          {isAnalyzing ? (
            <span className="text-green-500 animate-pulse">depth {depth}</span>
          ) : (
            <span>depth {depth}</span>
          )}
        </span>
      </div>

      {lines.length === 0 ? (
        <div className="text-xs text-gray-600 italic">
          {isAnalyzing
            ? 'Menghitung...'
            : 'Mulai analisis untuk melihat variasi'}
        </div>
      ) : (
        lines.map((line, i) => (
          <div
            key={i}
            className="bg-gray-800/60 rounded-lg p-2.5 border border-gray-700/50 hover:border-gray-600 transition-colors"
          >
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`text-sm font-bold font-mono min-w-[48px] ${
                  line.score >= 0 ? 'text-white' : 'text-gray-300'
                }`}
              >
                {formatEval(line.score, line.mate)}
              </span>
              <div className="flex gap-1 flex-wrap overflow-hidden max-h-6">
                {line.moves.slice(0, 6).map((move, j) => (
                  <span
                    key={j}
                    className={`text-xs font-mono ${
                      j === 0 ? 'text-green-400 font-semibold' : 'text-gray-400'
                    }`}
                  >
                    {move}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
```

---

## Langkah 14 — MoveHistory Component (`src/components/Controls/MoveHistory.tsx`)

```tsx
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
```

---

## Langkah 15 — GameControls Component (`src/components/Controls/GameControls.tsx`)

```tsx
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
```

---

## Langkah 16 — DepthSlider Component (`src/components/Controls/DepthSlider.tsx`)

```tsx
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
```

---

## Langkah 17 — PGNImport Component (`src/components/Controls/PGNImport.tsx`)

```tsx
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
```

---

## Langkah 18 — OpeningInfo Component (`src/components/Analysis/OpeningInfo.tsx`)

```tsx
'use client';

import { OpeningData } from '@/types/chess';

interface OpeningInfoProps {
  opening: OpeningData | null;
  isLoading: boolean;
}

export default function OpeningInfo({ opening, isLoading }: OpeningInfoProps) {
  if (isLoading)
    return <div className="h-5 w-40 bg-gray-800 rounded animate-pulse" />;
  if (!opening) return null;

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
```

---

## Langkah 19 — PresetGames Component (`src/components/Sidebar/PresetGames.tsx`)

```tsx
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
```

---

## Langkah 20 — ChessBoard Component (`src/components/Board/ChessBoard.tsx`)

```tsx
'use client';

import { useCallback } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess, Square } from 'chess.js';

interface ChessBoardProps {
  fen: string;
  flipped?: boolean;
  onMove: (from: string, to: string, promotion?: string) => boolean;
  isCheck?: boolean;
}

export default function ChessBoard({
  fen,
  flipped = false,
  onMove,
  isCheck = false,
}: ChessBoardProps) {
  const handleDrop = useCallback(
    (source: Square, target: Square): boolean => {
      return onMove(source, target, 'q');
    },
    [onMove],
  );

  const game = new Chess(fen);
  const kingSquare = isCheck ? findKingSquare(game, game.turn()) : null;

  const customSquareStyles: Record<string, React.CSSProperties> = {};
  if (kingSquare) {
    customSquareStyles[kingSquare] = {
      backgroundColor: 'rgba(202, 52, 49, 0.5)',
    };
  }

  return (
    <div className="w-full aspect-square max-w-[560px]">
      <Chessboard
        position={fen}
        onPieceDrop={handleDrop}
        boardOrientation={flipped ? 'black' : 'white'}
        customSquareStyles={customSquareStyles}
        customBoardStyle={{
          borderRadius: '4px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}
        customDarkSquareStyle={{ backgroundColor: '#769656' }}
        customLightSquareStyle={{ backgroundColor: '#EEEED2' }}
        animationDuration={150}
      />
    </div>
  );
}

function findKingSquare(game: Chess, color: 'w' | 'b'): string | null {
  const board = game.board();
  for (const row of board) {
    for (const sq of row) {
      if (sq && sq.type === 'k' && sq.color === color) return sq.square;
    }
  }
  return null;
}
```

---

## Langkah 21 — AnalysisPanel Component (`src/components/Analysis/AnalysisPanel.tsx`)

```tsx
'use client';

import { useState } from 'react';
import EngineLines from './EngineLines';
import OpeningInfo from './OpeningInfo';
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
}: AnalysisPanelProps) {
  const topLine = lines[0];

  return (
    <div className="space-y-4">
      {/* Opening */}
      <OpeningInfo opening={opening} isLoading={openingLoading} />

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
        {topLine && (
          <span className="ml-auto text-sm font-mono font-bold">
            {topLine.mate !== null
              ? topLine.mate > 0
                ? `M${topLine.mate}`
                : `-M${Math.abs(topLine.mate)}`
              : topLine.score >= 0
                ? `+${(topLine.score / 100).toFixed(2)}`
                : (topLine.score / 100).toFixed(2)}
          </span>
        )}
      </div>

      {/* Engine Lines */}
      <EngineLines
        lines={lines}
        depth={currentDepth}
        isAnalyzing={isAnalyzing}
      />
    </div>
  );
}
```

---

## Langkah 22 — Main Page (`src/app/page.tsx`)

```tsx
'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useChessGame } from '@/hooks/useChessGame';
import { useStockfish } from '@/hooks/useStockfish';
import { useOpeningExplorer } from '@/hooks/useOpeningExplorer';
import { movesToPGN } from '@/lib/pgn-parser';
import EvalBar from '@/components/Analysis/EvalBar';
import AnalysisPanel from '@/components/Analysis/AnalysisPanel';
import MoveHistory from '@/components/Controls/MoveHistory';
import GameControls from '@/components/Controls/GameControls';
import DepthSlider from '@/components/Controls/DepthSlider';
import PGNImport from '@/components/Controls/PGNImport';
import PresetGames from '@/components/Sidebar/PresetGames';

const ChessBoard = dynamic(() => import('@/components/Board/ChessBoard'), {
  ssr: false,
  loading: () => (
    <div className="aspect-square max-w-[560px] w-full bg-gray-800 rounded-sm animate-pulse" />
  ),
});

export default function HomePage() {
  const [flipped, setFlipped] = useState(false);
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  const game = useChessGame();
  const engine = useStockfish();
  const { opening, isLoading: openingLoading } = useOpeningExplorer(
    game.currentFen,
  );

  // Auto-analyze setiap FEN berubah
  useEffect(() => {
    if (autoAnalyze && engine.isReady) {
      engine.analyze(game.currentFen, engine.targetDepth);
    }
  }, [game.currentFen, engine.isReady, autoAnalyze]);

  const topLine = engine.lines[0];
  const evalScore = topLine?.score ?? 0;
  const evalMate = topLine?.mate ?? null;

  const currentPGN = movesToPGN(game.history);

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-3 flex items-center gap-3">
        <span className="text-2xl">♟</span>
        <h1 className="text-lg font-bold tracking-tight">Chess Analyzer</h1>
        <span className="text-xs text-gray-600 ml-1">
          powered by Stockfish 16
        </span>

        <div className="ml-auto flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
            <input
              type="checkbox"
              checked={autoAnalyze}
              onChange={(e) => setAutoAnalyze(e.target.checked)}
              className="accent-green-500"
            />
            Auto-analisis
          </label>
          {!autoAnalyze && (
            <button
              onClick={() =>
                engine.analyze(game.currentFen, engine.targetDepth)
              }
              disabled={!engine.isReady}
              className="text-xs px-4 py-1.5 bg-green-700 hover:bg-green-600 
                         text-white rounded-lg disabled:opacity-50 transition-colors"
            >
              Analisis
            </button>
          )}
        </div>
      </header>

      <div className="flex h-[calc(100vh-53px)]">
        {/* Sidebar kiri: Preset */}
        <aside className="w-56 border-r border-gray-800 p-4 overflow-y-auto hidden lg:block">
          <PresetGames onLoad={game.loadPGN} />
        </aside>

        {/* Tengah: Papan */}
        <main className="flex-1 flex items-center justify-center p-4 gap-4">
          {/* Eval bar vertikal */}
          <EvalBar score={evalScore} mate={evalMate} flipped={flipped} />

          {/* Papan catur */}
          <div className="flex flex-col gap-3 items-center">
            <ChessBoard
              fen={game.currentFen}
              flipped={flipped}
              onMove={game.makeMove}
              isCheck={game.isCheck}
            />
            <div className="w-full max-w-[560px] space-y-2">
              <GameControls
                onStart={game.goToStart}
                onBack={game.goBack}
                onForward={game.goForward}
                onEnd={game.goToEnd}
                onFlip={() => setFlipped((f) => !f)}
                onReset={game.reset}
                canGoBack={game.currentIndex >= 0}
                canGoForward={game.currentIndex < game.history.length - 1}
              />
            </div>
          </div>
        </main>

        {/* Sidebar kanan: Analisis */}
        <aside className="w-80 border-l border-gray-800 flex flex-col overflow-hidden">
          {/* Analysis panel */}
          <div className="p-4 border-b border-gray-800 flex-shrink-0">
            <AnalysisPanel
              lines={engine.lines}
              currentDepth={engine.currentDepth}
              isAnalyzing={engine.isAnalyzing}
              opening={opening}
              openingLoading={openingLoading}
              turn={game.turn}
              isGameOver={game.isGameOver}
              isCheck={game.isCheck}
            />
          </div>

          {/* Depth slider */}
          <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <DepthSlider
              depth={engine.targetDepth}
              onChange={engine.setDepth}
              isAnalyzing={engine.isAnalyzing}
            />
          </div>

          {/* Move history */}
          <div className="p-4 border-b border-gray-800 flex-1 overflow-hidden">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
              Gerakan
            </p>
            <MoveHistory
              moves={game.history}
              currentIndex={game.currentIndex}
              onGoTo={game.goToMove}
            />
          </div>

          {/* PGN import/export */}
          <div className="p-4 flex-shrink-0">
            <PGNImport onLoad={game.loadPGN} currentPGN={currentPGN} />
          </div>
        </aside>
      </div>
    </div>
  );
}
```

---

## Langkah 23 — Layout & Globals

`src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Chess Analyzer',
  description: 'Analisis catur bertenaga Stockfish 16 — gratis, cepat, akurat',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark">
      <body className={`${inter.className} bg-[#1a1a1a]`}>{children}</body>
    </html>
  );
}
```

`src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  box-sizing: border-box;
}

::-webkit-scrollbar {
  width: 4px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: #374151;
  border-radius: 2px;
}
::-webkit-scrollbar-thumb:hover {
  background: #4b5563;
}

input[type='range'] {
  -webkit-appearance: none;
  height: 4px;
  border-radius: 2px;
  background: #374151;
  outline: none;
}
input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #22c55e;
  cursor: pointer;
}
```

---

## Langkah 24 — Deploy ke Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel

# Ikuti prompt:
# - Set up and deploy: Y
# - Which scope: pilih akun Anda
# - Link to existing project: N
# - Project name: chess-analyzer
# - Directory: ./
# - Override settings: N
```

Tidak perlu environment variable apapun — semua gratis!

---

## Langkah 25 — Checklist Verifikasi

Sebelum selesai, pastikan semua ini berfungsi:

- [ ] `npm run dev` berjalan tanpa error TypeScript
- [ ] Stockfish berhasil di-download ke `public/stockfish/`
- [ ] Papan catur muncul & bisa drag-drop bidak
- [ ] Engine mulai menganalisis otomatis saat gerakan dibuat
- [ ] 3 engine lines muncul dengan skor evaluasi
- [ ] EvalBar bergerak sesuai evaluasi posisi
- [ ] Riwayat gerakan muncul & bisa diklik untuk navigasi
- [ ] Tombol ⏮ ◀ ▶ ⏭ berfungsi untuk navigasi
- [ ] Import PGN berhasil memuat permainan
- [ ] Copy PGN menyalin ke clipboard
- [ ] Preset game terkenal berhasil dimuat
- [ ] Opening name muncul dari Lichess API
- [ ] Depth slider mengubah kedalaman analisis
- [ ] Skak (check) menyorot kotak raja dengan merah
- [ ] Flip board membalik orientasi papan
- [ ] `npm run build` berhasil tanpa error
- [ ] Deploy ke Vercel sukses dan bisa diakses publik

---

## Catatan Penting untuk Agent

1. **Jalankan `node scripts/download-stockfish.js` dulu** sebelum `npm run dev`
2. **Header COOP/COEP di `next.config.js` WAJIB** — tanpa ini Stockfish WASM tidak bisa jalan
3. **`react-chessboard` harus dynamic import** dengan `ssr: false`
4. **Web Worker path** harus mengarah ke `/stockfish/stockfish-nnue-16.js` (public folder)
5. **Lichess API** bisa lambat, tambahkan loading state yang baik
6. **Tidak ada API key** yang dibutuhkan — 100% gratis
