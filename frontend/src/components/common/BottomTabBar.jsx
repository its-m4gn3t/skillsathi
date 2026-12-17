import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  Compass,
  Home,
  LayoutDashboard,
  MessageCircle,
  User,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { PERMISSIONS, hasPermission } from '@/lib/permissions';
import { cn } from '@/lib/utils';

const SHISHYA_TABS = [
  { to: '/home', label: 'Home', icon: Home, end: true },
  { to: '/skills', label: 'Explore', icon: Compass },
  { to: '/dashboard', label: 'Sessions', icon: CalendarDays },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: User },
];

const GURU_TABS = [
  { to: '/home', label: 'Home', icon: Home, end: true },
  { to: '/skills', label: 'Explore', icon: Compass },
  { to: '/dashboard', label: 'Studio', icon: LayoutDashboard },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: User },
];

const ADMIN_TABS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/skills', label: 'Explore', icon: Compass },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: User },
];

const isAdminUser = (user) =>
  user?.role === 'Admin' || hasPermission(user, PERMISSIONS.ADMIN_STATS_READ);

const BottomTabBar = () => {
  const user = useAuthStore((state) => state.user);

  let tabs = SHISHYA_TABS;
  if (isAdminUser(user)) {
    tabs = ADMIN_TABS;
  } else if (user?.role === 'Guru') {
    tabs = GURU_TABS;
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 shadow-[0_-12px_30px_-24px_rgba(28,20,12,0.45)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around px-1">
        {tabs.map(({ to, label, icon, end }) => {
          const TabIcon = icon;
          return (
            <NavLink
              key={`${to}-${label}`}
              to={to}
              end={Boolean(end)}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-0 h-0.5 w-8 rounded-full bg-primary transition-opacity',
                      isActive ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                      isActive && 'bg-primary/10'
                    )}
                  >
                    <TabIcon
                      aria-hidden="true"
                      className={cn('h-[21px] w-[21px]', isActive && 'stroke-[2.25]')}
                    />
                  </span>
                  <span className="leading-none">{label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomTabBar;
