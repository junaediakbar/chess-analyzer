import { Chess } from 'chess.js';
import type { EnginePvPreview } from '@/types/chess';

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

/** SAN untuk langkah PV ke-`moveIndex` (FEN akar + urutan langkah sebelumnya). */
export function pvMoveSanAt(rootFen: string, pvMoves: string[], moveIndex: number): string {
  const uci = pvMoves[moveIndex];
  if (!uci) return '';
  const fenBefore = getFenAfterUciMoves(rootFen, pvMoves.slice(0, moveIndex));
  if (!fenBefore) return uci;
  return uciToSan(fenBefore, uci);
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

/** Terapkan rangkaian UCI dari FEN; null jika ada langkah ilegal. */
export function getFenAfterUciMoves(fen: string, uciMoves: string[]): string | null {
  try {
    const game = new Chess(fen);
    for (const uci of uciMoves) {
      const from = uci.slice(0, 2) as any;
      const to = uci.slice(2, 4) as any;
      const promo = uci[4];
      const ok = game.move({ from, to, promotion: promo || 'q' });
      if (!ok) return null;
    }
    return game.fen();
  } catch {
    return null;
  }
}

/**
 * Hitung kotak & SAN untuk langkah PV ke-`moveIndex` dari posisi `rootFen`,
 * plus langkah lawan berikutnya di garis utama (jika ada).
 */
export function computePvMovePreview(
  rootFen: string,
  pvMoves: string[],
  moveIndex: number,
): EnginePvPreview | null {
  if (moveIndex < 0 || moveIndex >= pvMoves.length) return null;

  const fenBefore = getFenAfterUciMoves(rootFen, pvMoves.slice(0, moveIndex));
  if (!fenBefore) return null;

  const uci = pvMoves[moveIndex];
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promo = uci[4];

  try {
    const g = new Chess(fenBefore);
    const m = g.move({
      from: from as any,
      to: to as any,
      promotion: promo || 'q',
    });
    if (!m) return null;

    let opponent: { from: string; to: string } | null = null;
    let sanOpponent: string | null = null;

    if (moveIndex + 1 < pvMoves.length) {
      const u2 = pvMoves[moveIndex + 1];
      const f2 = u2.slice(0, 2);
      const t2 = u2.slice(2, 4);
      const p2 = u2[4];
      const m2 = g.move({
        from: f2 as any,
        to: t2 as any,
        promotion: p2 || 'q',
      });
      if (m2) {
        opponent = { from: f2, to: t2 };
        sanOpponent = m2.san;
      }
    }

    return {
      primary: { from, to },
      opponent,
      sanPrimary: m.san,
      sanOpponent,
    };
  } catch {
    return null;
  }
}
