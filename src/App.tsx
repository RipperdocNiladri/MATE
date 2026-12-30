import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { ReaderProvider } from './context/ReaderContext';
import { ToastContainer } from './components/ToastContainer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { MigrationPromptModal } from './components/MigrationPromptModal';

import { WelcomePage } from './pages/WelcomePage';
import { AuthPage } from './pages/AuthPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { OnboardingPage } from './pages/OnboardingPage';
import {
  HelpSupportPage,
  ImportErrorPage,
  LegalPage,
  NotFoundPage,
  OfflinePage,
} from './pages/UtilityPages';

// Route-level code splitting for faster initial load
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const LearningWorkspacePage = lazy(() =>
  import('./pages/LearningWorkspacePage').then((m) => ({ default: m.LearningWorkspacePage }))
);
const DocumentsPage = lazy(() =>
  import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage }))
);
const ReaderPage = lazy(() =>
  import('./pages/ReaderPage').then((m) => ({ default: m.ReaderPage }))
);
const LibraryPage = lazy(() =>
  import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage }))
);
const PlaylistDetailsPage = lazy(() =>
  import('./pages/PlaylistDetailsPage').then((m) => ({ default: m.PlaylistDetailsPage }))
);
const PlannerPage = lazy(() =>
  import('./pages/PlannerPage').then((m) => ({ default: m.PlannerPage }))
);
const FocusRoomPage = lazy(() =>
  import('./pages/FocusRoomPage').then((m) => ({ default: m.FocusRoomPage }))
);
const NotesPage = lazy(() =>
  import('./pages/NotesPage').then((m) => ({ default: m.NotesPage }))
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-canvas text-ink-muted gap-2.5">
    <Loader2 className="h-5 w-5 animate-spin text-primary" />
    <span className="text-xs">Loading…</span>
  </div>
);

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppProvider>
            <ReaderProvider>
              <BrowserRouter>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<WelcomePage />} />
                    <Route path="/login" element={<AuthPage mode="login" />} />
                    <Route path="/signup" element={<AuthPage mode="signup" />} />
                    <Route path="/auth/callback" element={<AuthCallbackPage />} />
                    <Route path="/help" element={<HelpSupportPage />} />
                    <Route path="/privacy" element={<LegalPage kind="privacy" />} />
                    <Route path="/terms" element={<LegalPage kind="terms" />} />
                    <Route path="/offline" element={<OfflinePage />} />
                    <Route path="/import-error" element={<ImportErrorPage />} />

                    {/* Protected workspace routes */}
                    <Route
                      path="/onboarding"
                      element={
                        <ProtectedRoute>
                          <OnboardingPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/learn/:playlistId/:videoId"
                      element={
                        <ProtectedRoute>
                          <LearningWorkspacePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/documents"
                      element={
                        <ProtectedRoute>
                          <DocumentsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/reader/:documentId"
                      element={
                        <ProtectedRoute>
                          <ReaderPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/library"
                      element={
                        <ProtectedRoute>
                          <LibraryPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/playlist/:id"
                      element={
                        <ProtectedRoute>
                          <PlaylistDetailsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/planner"
                      element={
                        <ProtectedRoute>
                          <PlannerPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/focus"
                      element={
                        <ProtectedRoute>
                          <FocusRoomPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/notes"
                      element={
                        <ProtectedRoute>
                          <NotesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/progress"
                      element={
                        <ProtectedRoute>
                          <ProgressPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute>
                          <SettingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
                <MigrationPromptModal />
                <OfflineBanner />
                <ToastContainer />
              </BrowserRouter>
            </ReaderProvider>
          </AppProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
