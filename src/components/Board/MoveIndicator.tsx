'use client';

import React from 'react';

interface MoveIndicatorProps {
  square: string;
  isCapture: boolean;
  boardSize: number;
}

export default function MoveIndicator({ square, isCapture, boardSize }: MoveIndicatorProps) {
  const squareSize = boardSize / 8;

  const convertSquareToCoords = (square: string) => {
    const file = square.charCodeAt(0) - 97; // a=0, b=1, etc.
    const rank = 8 - parseInt(square[1]); // 8=0, 7=1, etc.
    return {
      x: file * squareSize,
      y: rank * squareSize,
    };
  };

  const coords = convertSquareToCoords(square);
  const centerX = coords.x + squareSize / 2;
  const centerY = coords.y + squareSize / 2;

  if (isCapture) {
    // Ring untuk capture moves
    const radius = squareSize * 0.4;
    return (
      <div
        className="absolute pointer-events-none z-50"
        style={{
          left: coords.x,
          top: coords.y,
          width: squareSize,
          height: squareSize,
        }}
      >
        <svg
          width={squareSize}
          height={squareSize}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 50,
          }}
        >
          <circle
            cx={centerX - coords.x}
            cy={centerY - coords.y}
            r={radius}
            fill="none"
            stroke="rgba(239, 68, 68, 0.9)"
            strokeWidth="3"
          />
        </svg>
      </div>
    );
  } else {
    // Dot untuk regular moves
    const radius = squareSize * 0.12;
    return (
      <div
        className="absolute pointer-events-none z-50"
        style={{
          left: coords.x,
          top: coords.y,
          width: squareSize,
          height: squareSize,
        }}
      >
        <svg
          width={squareSize}
          height={squareSize}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 50,
          }}
        >
          <circle
            cx={centerX - coords.x}
            cy={centerY - coords.y}
            r={radius}
            fill="rgba(34, 197, 94, 0.9)"
          />
        </svg>
      </div>
    );
  }
}
