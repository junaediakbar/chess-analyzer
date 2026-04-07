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

/** Stockfish/UCI: skor dari sudut pemain yang jalan; ubah ke sudut pandang Putih untuk bar eval. */
export function engineEvalToWhiteView(
  cp: number,
  mate: number | null,
  sideToMove: 'w' | 'b',
): { cp: number; mate: number | null } {
  if (sideToMove === 'w') return { cp, mate };
  const m = mate === null || mate === 0 ? mate : -mate;
  return { cp: -cp, mate: m };
}

/**
 * Persentase 0–100: seberapa besar keunggulan Putih (50 = seimbang).
 * Memakai mate jika ada (cp sering 0 saat ada skor mat).
 */
export function evalToWhitePercent(cp: number, mate: number | null): number {
  if (mate !== null && mate !== 0) {
    if (mate > 0) {
      return Math.min(99, 88 + Math.max(0, 12 - mate));
    }
    const k = Math.abs(mate);
    return Math.max(1, 100 - Math.min(99, 88 + Math.max(0, 12 - k)));
  }
  return evalToPercent(cp);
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
