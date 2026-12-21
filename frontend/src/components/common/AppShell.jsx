import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Home,
  LayoutDashboard,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { useTheme } from '@/context/themeContext.jsx';
import BottomSheet from '@/components/ui/BottomSheet';
import Navbar from './Navbar';
import MobileAppBar from './MobileAppBar';
import BottomTabBar from './BottomTabBar';
import CallOverlay from '@/components/Calls/CallOverlay';
import NotificationOverlay from './NotificationOverlay';
import AttendanceBadge from './AttendanceBadge';

const AppShell = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const theme = useTheme();
  const darkMode = theme?.darkMode ?? false;
  const toggleDarkMode = theme?.toggleDarkMode;
  const [menuOpen, setMenuOpen] = useState(false);

  const points = Number(user?.wallet?.balancePoints ?? 0);
  const role = user?.role;

  const menuItems = [
    { to: '/wallet', label: 'Wallet', detail: `${points.toLocaleString('en-IN')} pts`, icon: Wallet },
    { to: '/pricing', label: 'Plans & pricing', icon: Sparkles },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ];

  if (role === 'Guru') {
    menuItems.push({ to: '/my-workshops', label: 'My Workshops', icon: Users });
  }
  if (role === 'Admin') {
    menuItems.push({ to: '/admin', label: 'Admin Console', icon: LayoutDashboard });
  }
  menuItems.push({ to: '/', label: 'Skillsathi home', icon: Home });

  const goTo = (to) => {
    setMenuOpen(false);
    navigate(to);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const footer = user ? (
    <button
      type="button"
      onClick={handleLogout}
      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive transition hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      Log out
    </button>
  ) : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
      <Navbar variant="app" />
      <MobileAppBar onOpenMenu={() => setMenuOpen(true)} />

      <main className="pb-safe-nav mx-auto w-full max-w-6xl flex-1 px-4 pt-4 sm:px-6 md:pb-12 md:pt-6 lg:px-8">
        <Outlet />
      </main>

      <BottomTabBar />
      <CallOverlay />

      <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2 md:bottom-6 md:right-6">
        <NotificationOverlay />
        <AttendanceBadge />
      </div>

      <BottomSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title={user?.name || 'Menu'}
        description={user ? `${user.role} · ${user.email}` : 'Learn locally. Teach proudly.'}
        footer={footer}
      >
        <div className="space-y-1 pb-1">
          {menuItems.map(({ to, label, detail, icon }) => {
            const ItemIcon = icon;
            return (
              <button
                key={to}
                type="button"
                onClick={() => goTo(to)}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium text-foreground transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ItemIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex-1">{label}</span>
                {detail ? (
                  <span className="text-xs font-semibold text-muted-foreground">{detail}</span>
                ) : null}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => toggleDarkMode?.()}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium text-foreground transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              {darkMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            {darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};

export default AppShell;
