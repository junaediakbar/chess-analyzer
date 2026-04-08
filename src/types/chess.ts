export type Color = 'w' | 'b';
export type PieceSymbol = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface EngineLine {
  multipv?: number; // multi-PV line number
  depth: number;
  score: number; // centipawn (positif = putih unggul)
  mate: number | null; // null jika bukan mate
  moves: string[]; // daftar gerakan UCI terbaik
  san: string[]; // notasi aljabar gerakan
}

/** Pratinjau klik langkah PV di papan: langkah terpilih + balasan musuh berikutnya (jika ada). */
export interface EnginePvPreview {
  primary: { from: string; to: string };
  opponent: { from: string; to: string } | null;
  sanPrimary: string;
  sanOpponent: string | null;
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
