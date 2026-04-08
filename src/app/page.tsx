'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useChessGame } from '@/hooks/useChessGame';
import { useStockfish } from '@/hooks/useStockfish';
import { useOpeningExplorer } from '@/hooks/useOpeningExplorer';
import { movesToPGN } from '@/lib/pgn-parser';
import { computePvMovePreview } from '@/lib/chess-utils';
import type { EnginePvPreview } from '@/types/chess';
import EvalBar from '@/components/Analysis/EvalBar';
import AnalysisPanel from '@/components/Analysis/AnalysisPanel';
import MoveHistory from '@/components/Controls/MoveHistory';
import GameControls from '@/components/Controls/GameControls';
import DepthSlider from '@/components/Controls/DepthSlider';
import PGNImport from '@/components/Controls/PGNImport';
import PresetGames from '@/components/Sidebar/PresetGames';
import ToggleSwitch from '@/components/UI/ToggleSwitch';

const ChessBoard = dynamic(() => import('@/components/Board/ChessBoard'), {
  ssr: false,
  loading: () => (
    <div className="aspect-square max-w-[560px] w-full bg-gray-800 rounded-sm animate-pulse" />
  ),
});

export default function HomePage() {
  const [flipped, setFlipped] = useState(false);
  const [autoAnalyze, setAutoAnalyze] = useState(true);
  const [enginePvPreview, setEnginePvPreview] = useState<EnginePvPreview | null>(null);
  const [showArrows, setShowArrows] = useState(true);

  const game = useChessGame();
  const engine = useStockfish();
  const { opening, isLoading: openingLoading } = useOpeningExplorer(
    game.currentFen,
  );

  // Load arrow preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('showArrows');
    if (saved !== null) {
      setShowArrows(JSON.parse(saved));
    }
  }, []);

  // Save arrow preference to localStorage
  useEffect(() => {
    localStorage.setItem('showArrows', JSON.stringify(showArrows));
  }, [showArrows]);

  // Auto-analyze setiap FEN berubah
  useEffect(() => {
    if (autoAnalyze && engine.isReady) {
      engine.analyze(game.currentFen, engine.targetDepth);
    }
  }, [game.currentFen, engine.isReady, autoAnalyze]);

  useEffect(() => {
    setEnginePvPreview(null);
  }, [game.currentFen]);

  // Generate arrows from engine lines
  const arrows = useMemo(() => {
    if (!showArrows || engine.lines.length === 0) return [];

    const arrowColors = ['#22c55e', '#3b82f6', '#a855f7']; // Green, Blue, Purple
    return engine.lines.slice(0, 3).map((line, index) => {
      const bestMove = line.moves[0];
      if (!bestMove) return null;

      const from = bestMove.slice(0, 2);
      const to = bestMove.slice(2, 4);

      return {
        from,
        to,
        color: arrowColors[index],
      };
    }).filter(Boolean) as Array<{ from: string; to: string; color: string }>;
  }, [showArrows, engine.lines]);

  const topLine = engine.lines[0];
  const evalScore = topLine?.score ?? 0;
  const evalMate = topLine?.mate ?? null;

  const currentPGN = movesToPGN(game.history);

  const handlePvMoveClick = useCallback(
    (fen: string, pvMoves: string[], moveIndex: number) => {
      const p = computePvMovePreview(fen, pvMoves, moveIndex);
      if (p) setEnginePvPreview(p);
    },
    [],
  );

  // Jika ada engine error, tampilkan di console tapi tidak crash app
  useEffect(() => {
    if (engine.error) {
      console.warn('Stockfish Engine Error:', engine.error);
    }
  }, [engine.error]);

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-3 flex items-center gap-3">
        <span className="text-2xl">♟</span>
        <h1 className="text-lg font-bold tracking-tight">Chess Analyzer</h1>
        <span className="text-xs text-gray-600 ml-1">
          powered by Stockfish 16
        </span>

        <div className="ml-auto flex items-center gap-4">
          <ToggleSwitch
            checked={showArrows}
            onChange={setShowArrows}
            label="Panah Rekomendasi"
            icon={<span className="text-green-400">➚</span>}
            description="Tampilkan panah best move"
          />

          <div className="h-6 w-px bg-gray-700" />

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
          <EvalBar
            score={evalScore}
            mate={evalMate}
            sideToMove={game.turn}
            flipped={flipped}
          />

          {/* Papan catur */}
          <div className="flex flex-col gap-3 items-center">
            <ChessBoard
              fen={game.currentFen}
              flipped={flipped}
              onMove={game.makeMove}
              isCheck={game.isCheck}
              enginePreview={enginePvPreview}
              arrows={arrows}
              showArrows={showArrows}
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
        <aside className="w-80 border-l border-gray-800 flex flex-col overflow-scroll">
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
              fen={game.currentFen}
              onPvMoveClick={handlePvMoveClick}
              engineError={engine.error}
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
