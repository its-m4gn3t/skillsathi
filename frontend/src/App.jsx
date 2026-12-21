import React, { Suspense, lazy, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from '@/store/authStore';
import { useSocket } from '@/hooks/useSocket';
import { PERMISSIONS } from '@/lib/permissions';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import AppShell from '@/components/common/AppShell';
import Skeleton from '@/components/ui/Skeleton';
import { ThemeProvider } from './context/themeContext.jsx';

const Home = lazy(() => import('@/pages/Home'));
const Login = lazy(() => import('@/components/Auth/Login'));
const Signup = lazy(() => import('@/components/Auth/Signup'));
const Pricing = lazy(() => import('@/pages/Pricing'));
const SkillSearch = lazy(() => import('@/pages/SkillSearch'));
const DesignSystem = lazy(() => import('@/pages/DesignSystem'));
const HomeFeed = lazy(() => import('@/pages/HomeFeed'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Profile = lazy(() => import('@/pages/Profile'));
const Wallet = lazy(() => import('@/pages/Wallet'));
const Notifications = lazy(() => import('@/pages/Notifications'));
const ChatPage = lazy(() => import('@/pages/ChatPage'));
const Booking = lazy(() => import('@/pages/Booking'));
const GuruProfile = lazy(() => import('@/pages/GuruProfile'));
const MyWorkshops = lazy(() => import('@/pages/MyWorkshops'));
const AdminDashboard = lazy(() => import('@/pages/AdminDashboard'));
const Unauthorized = lazy(() => import('@/pages/Unauthorized'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const ExploreFree = lazy(() => import('@/pages/ExploreFree'));
const Roadmap = lazy(() => import('@/pages/Roadmap'));
const Premium = lazy(() => import('@/pages/Premium'));
const QaPage = lazy(() => import('@/pages/QaPage'));
const Challenges = lazy(() => import('@/pages/Challenges'));
const Showcase = lazy(() => import('@/pages/Showcase'));
const Community = lazy(() => import('@/pages/Community'));
const AITutor = lazy(() => import('@/pages/AITutor'));
const KYC = lazy(() => import('@/pages/KYC'));
const Jobs = lazy(() => import('@/pages/Jobs'));
const JobDetail = lazy(() => import('@/pages/JobDetail'));
const VerifyCertificate = lazy(() => import('@/pages/VerifyCertificate'));

const PublicContainer = ({ children }) => (
  <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
);

const RouteFallback = () => (
  <div role="status" aria-live="polite" className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
    <div className="space-y-2">
      <Skeleton className="h-3 w-24 rounded-full bg-primary/20" />
      <Skeleton className="h-8 w-2/3 max-w-xs rounded-2xl" />
      <Skeleton className="h-4 w-1/2 max-w-sm rounded-full" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="rounded-3xl border border-border bg-card p-4 shadow-paper">
          <Skeleton className="mb-4 h-32 w-full rounded-2xl" />
          <Skeleton className="mb-2 h-4 w-3/4 rounded-full" />
          <Skeleton className="h-3 w-1/2 rounded-full" />
        </div>
      ))}
    </div>
  </div>
);

const PublicLayout = () => (
  <div className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
  </div>
);

const App = () => {
  const loadUser = useAuthStore((state) => state.loadUser);
  const location = useLocation();

  useSocket();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-background font-sans text-foreground antialiased">
        <Toaster
          position="top-center"
          reverseOrder={false}
          toastOptions={{ style: { borderRadius: '1rem' } }}
        />
        <AnimatePresence mode="wait" initial={false}>
          <Suspense fallback={<RouteFallback />}>
            <Routes location={location} key={location.pathname}>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/skills" element={<SkillSearch />} />
                <Route path="/explore/free" element={<PublicContainer><ExploreFree /></PublicContainer>} />
                <Route path="/roadmaps/:slug" element={<PublicContainer><Roadmap /></PublicContainer>} />
                <Route path="/premium" element={<PublicContainer><Premium /></PublicContainer>} />
                <Route path="/jobs" element={<PublicContainer><Jobs /></PublicContainer>} />
                <Route path="/jobs/:id" element={<PublicContainer><JobDetail /></PublicContainer>} />
                <Route path="/verify/:hash" element={<PublicContainer><VerifyCertificate /></PublicContainer>} />
                <Route path="/qa" element={<PublicContainer><QaPage /></PublicContainer>} />
                <Route path="/challenges" element={<PublicContainer><Challenges /></PublicContainer>} />
                <Route path="/showcase" element={<PublicContainer><Showcase /></PublicContainer>} />
                <Route path="/design-system" element={<DesignSystem />} />
                <Route path="*" element={<NotFound />} />
              </Route>

              <Route element={<AppShell />}>
                <Route
                  path="/home"
                  element={
                    <ProtectedRoute>
                      <HomeFeed />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/wallet"
                  element={
                    <ProtectedRoute>
                      <Wallet />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notifications />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chat"
                  element={
                    <ProtectedRoute>
                      <ChatPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chat/:userId"
                  element={
                    <ProtectedRoute>
                      <ChatPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/booking/:skillId"
                  element={
                    <ProtectedRoute>
                      <Booking />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/gurus/:guruId"
                  element={
                    <ProtectedRoute>
                      <GuruProfile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-workshops"
                  element={
                    <ProtectedRoute>
                      <MyWorkshops />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute permission={PERMISSIONS.ADMIN_STATS_READ}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/community"
                  element={
                    <ProtectedRoute>
                      <Community />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ai-tutor"
                  element={
                    <ProtectedRoute>
                      <AITutor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/kyc"
                  element={
                    <ProtectedRoute>
                      <KYC />
                    </ProtectedRoute>
                  }
                />
                <Route path="/unauthorized" element={<Unauthorized />} />
              </Route>

              <Route path="/Add-workshops" element={<Navigate to="/my-workshops" replace />} />
              <Route path="/add-workshops" element={<Navigate to="/my-workshops" replace />} />
              <Route path="/edit-workshop" element={<Navigate to="/my-workshops" replace />} />
            </Routes>
          </Suspense>
        </AnimatePresence>
      </div>
    </ThemeProvider>
  );
};

export default App;
