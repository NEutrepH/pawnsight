import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import 'cm-chessboard/assets/chessboard.css'
import 'cm-chessboard/assets/extensions/markers/markers.css'
import 'cm-chessboard/assets/extensions/arrows/arrows.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/review.css'
import './styles/pages.css'
import './styles/learn.css'
import { Shell } from './components/Shell'
import { HomePage, ImportPage, AnalysisBoardPage } from './pages/HomePage'
import { GamesPage } from './pages/GamesPage'
import { GameReviewPage } from './pages/GameReviewPage'
import { PlayersPage } from './pages/PlayersPage'
import { LessonPage, LessonsPage } from './pages/LessonsPage'
import { OpeningPage, OpeningsPage } from './pages/OpeningsPage'
import { PuzzlesPage } from './pages/PuzzlesPage'
import { TreePage } from './pages/TreePage'
import { useReview } from './lib/review'

if (import.meta.env.DEV) (window as unknown as { __review: typeof useReview }).__review = useReview

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/+$/, '') || undefined}>
      <Routes>
        <Route path="/players" element={<PlayersPage />} />
        <Route element={<Shell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/games/:id" element={<GameReviewPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/analysis" element={<AnalysisBoardPage />} />
          <Route path="/lessons" element={<LessonsPage />} />
          <Route path="/lessons/:id" element={<LessonPage />} />
          <Route path="/openings" element={<OpeningsPage />} />
          <Route path="/openings/:id" element={<OpeningPage />} />
          <Route path="/openings/parcours/:id" element={<TreePage />} />
          <Route path="/puzzles" element={<PuzzlesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
