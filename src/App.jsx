import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { PWAPrompt } from './components/PWAPrompt';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { LobbyPage } from './pages/LobbyPage';
import { GameTablePage } from './pages/GameTablePage';
import { WalletPage } from './pages/WalletPage';
import { ShopPage } from './pages/ShopPage';
import { ProfilePage } from './pages/ProfilePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { AdminPage } from './pages/AdminPage';
import { LegalPage } from './pages/LegalPage';
import { SupportCreatorPage } from './pages/SupportCreatorPage';
import { JetpackDashPage } from './pages/JetpackDashPage';
import { GamesHubPage } from './pages/GamesHubPage';
import { BattleZonePage } from './pages/BattleZonePage';
import { ShahiLudoPage } from './pages/ShahiLudoPage';
import { Kuber2048Page } from './pages/Kuber2048Page';
import { SkyJumpPage } from './pages/SkyJumpPage';
import { BrickBreakerPage } from './pages/BrickBreakerPage';
import { MindQuestPage } from './pages/MindQuestPage';
import { MayaVillagePage } from './pages/MayaVillagePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/lobby" element={<LobbyPage />} />
          <Route path="/play" element={<GameTablePage />} />
          <Route path="/jetpack" element={<JetpackDashPage />} />
          <Route path="/games" element={<GamesHubPage />} />
          <Route path="/battle-zone" element={<BattleZonePage />} />
          <Route path="/ludo" element={<ShahiLudoPage />} />
          <Route path="/2048" element={<Kuber2048Page />} />
          <Route path="/sky-jump" element={<SkyJumpPage />} />
          <Route path="/brick-breaker" element={<BrickBreakerPage />} />
          <Route path="/mind-quest" element={<MindQuestPage />} />
          <Route path="/maya-village" element={<MayaVillagePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/legal/:section" element={<LegalPage />} />
          <Route path="/legal" element={<Navigate to="/legal/privacy" replace />} />
          <Route path="/support-creator" element={<SupportCreatorPage />} />

          {/* Authenticated Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wallet"
            element={
              <ProtectedRoute>
                <WalletPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Administrator Route */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <ToastContainer />
      <PWAPrompt />
    </div>
  );
}
