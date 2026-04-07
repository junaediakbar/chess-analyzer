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
