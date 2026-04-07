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
