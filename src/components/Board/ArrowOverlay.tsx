'use client';

import React, { useId } from 'react';

const DEFAULT_OPACITY = 0.5;

interface ArrowOverlayProps {
  arrows: Array<{ from: string; to: string; color?: string }>;
  boardSize: number;
  /** Papan dibalik (hitam di bawah) — koordinat SVG mengikuti tampilan. */
  flipped?: boolean;
  opacity?: number;
}

export default function ArrowOverlay({
  arrows,
  boardSize,
  flipped = false,
  opacity = DEFAULT_OPACITY,
}: ArrowOverlayProps) {
  const filterId = useId().replace(/:/g, '');
  const squareSize = boardSize / 8;

  const convertSquareToCoords = (square: string) => {
    const file = square.charCodeAt(0) - 97;
    const rank = 8 - parseInt(square[1], 10);
    return {
      x: file * squareSize + squareSize / 2,
      y: rank * squareSize + squareSize / 2,
    };
  };

  /** Satu poligon: batang + kepala menyatu, tanpa celah */
  const generateArrowPath = (from: string, to: string) => {
    const fromC = convertSquareToCoords(from);
    const toC = convertSquareToCoords(to);

    const dx = toC.x - fromC.x;
    const dy = toC.y - fromC.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return '';

    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy;
    const py = ux;

    const insetStart = squareSize * 0.18;
    const insetTip = squareSize * 0.32;
    const headLen = Math.min(squareSize * 0.42, dist * 0.28);
    const halfW = Math.min(squareSize * 0.11, 10);

    const sx = fromC.x + ux * insetStart;
    const sy = fromC.y + uy * insetStart;
    const tipX = toC.x - ux * insetTip;
    const tipY = toC.y - uy * insetTip;

    const bx = tipX - ux * headLen;
    const by = tipY - uy * headLen;

    const slx = sx + px * halfW;
    const sly = sy + py * halfW;
    const srx = sx - px * halfW;
    const sry = sy - py * halfW;
    const blx = bx + px * halfW;
    const bly = by + py * halfW;
    const brx = bx - px * halfW;
    const bry = by - py * halfW;

    return `M ${slx} ${sly} L ${blx} ${bly} L ${tipX} ${tipY} L ${brx} ${bry} L ${srx} ${sry} Z`;
  };

  const defaultColor = '#22c55e';
  const secondaryColor = '#3b82f6';
  const tertiaryColor = '#a855f7';

  return (
    <svg
      className="absolute top-0 left-0 pointer-events-none"
      width={boardSize}
      height={boardSize}
      style={{
        opacity,
        transform: flipped ? 'rotate(180deg)' : undefined,
        transformOrigin: 'center',
      }}
    >
      <defs>
        <filter id={`arrowGlow-${filterId}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {arrows.map((arrow, index) => {
        const color =
          arrow.color ||
          (index === 0 ? defaultColor : index === 1 ? secondaryColor : tertiaryColor);
        const d = generateArrowPath(arrow.from, arrow.to);
        if (!d) return null;

        const { x: cx, y: cy } = convertSquareToCoords(arrow.from);
        const r = squareSize * 0.1;

        return (
          <g key={`${index}-${arrow.from}-${arrow.to}`} filter={`url(#arrowGlow-${filterId})`}>
            <path d={d} fill={color} stroke="none" />
            <circle cx={cx} cy={cy} r={r} fill={color} />
          </g>
        );
      })}
    </svg>
  );
}
