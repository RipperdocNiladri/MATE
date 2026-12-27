import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ReaderProvider } from './context/ReaderContext';
import { ToastContainer } from './components/ToastContainer';

import { WelcomePage } from './pages/WelcomePage';
import { AuthPage } from './pages/AuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { LearningWorkspacePage } from './pages/LearningWorkspacePage';
import { LibraryPage } from './pages/LibraryPage';
import { PlaylistDetailsPage } from './pages/PlaylistDetailsPage';
import { PlannerPage } from './pages/PlannerPage';
import { FocusRoomPage } from './pages/FocusRoomPage';
import { NotesPage } from './pages/NotesPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ReaderPage } from './pages/ReaderPage';
import {
  HelpSupportPage,
  ImportErrorPage,
  LegalPage,
  NotFoundPage,
  OfflinePage,
} from './pages/UtilityPages';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <ReaderProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/learn/:playlistId/:videoId" element={<LearningWorkspacePage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/reader/:documentId" element={<ReaderPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/playlist/:id" element={<PlaylistDetailsPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/focus" element={<FocusRoomPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpSupportPage />} />
            <Route path="/privacy" element={<LegalPage kind="privacy" />} />
            <Route path="/terms" element={<LegalPage kind="terms" />} />
            <Route path="/offline" element={<OfflinePage />} />
            <Route path="/import-error" element={<ImportErrorPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </ReaderProvider>
    </AppProvider>
  );
};

export default App;
