import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import useAuthStore from '@/store/authStore';
import useUnreadNotifications from '@/hooks/useUnreadNotifications';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import PointsChip from '@/components/ui/PointsChip';

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';

const getPageTitle = (pathname, user) => {
  if (pathname === '/home' || pathname === '/') {
    const firstName = (user?.name || '').trim().split(/\s+/)[0];
    return firstName ? `Namaste, ${firstName}` : 'Namaste';
  }
  if (pathname.startsWith('/skills')) return 'Explore';
  if (pathname.startsWith('/dashboard')) {
    return user?.role === 'Guru' ? 'Studio' : 'Sessions';
  }
  if (pathname.startsWith('/chat')) return 'Messages';
  if (pathname.startsWith('/profile')) return 'Profile';
  if (pathname.startsWith('/wallet')) return 'Wallet';
  if (pathname.startsWith('/pricing')) return 'Plans';
  if (pathname.startsWith('/notifications')) return 'Notifications';
  if (
    pathname.startsWith('/my-workshops') ||
    pathname.startsWith('/Add-workshops') ||
    pathname.startsWith('/edit-workshop')
  ) {
    return 'Workshops';
  }
  if (pathname.startsWith('/admin')) return 'Admin';
  if (pathname.startsWith('/booking')) return 'Book a session';
  if (pathname.startsWith('/gurus')) return 'Guru';
  if (pathname.startsWith('/unauthorized')) return 'Access';
  return 'Skillsathi';
};

const MobileAppBar = ({ onOpenMenu }) => {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const navigate = useNavigate();
  const title = getPageTitle(location.pathname, user);
  const points = Number(user?.wallet?.balancePoints ?? 0);
  const unreadCount = useUnreadNotifications(user?._id);

  return (
    <header className="safe-top sticky top-0 z-40 w-full border-b border-border/70 bg-background/90 backdrop-blur-md md:hidden">
      <div className="flex h-14 items-center gap-2 px-3">
        <Link
          to={user ? '/home' : '/'}
          aria-label="Skillsathi home"
          className="flex min-w-0 flex-1 items-center gap-2.5"
        >
          <img
            src="/icons/icon-192.png"
            alt=""
            className="h-8 w-8 shrink-0 rounded-xl border border-border object-cover shadow-sm"
          />
          <span className="truncate font-display text-base font-semibold tracking-tight text-foreground">
            {title}
          </span>
        </Link>

        {user && (
          <div className="flex shrink-0 items-center gap-0.5">
            <Link
              to="/notifications"
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground"
            >
              <Bell className="h-[21px] w-[21px]" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground ring-2 ring-background">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : null}
            </Link>

            <PointsChip
              points={points}
              onClick={() => navigate('/wallet')}
              className="gap-1 px-4 text-xs"
            />

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open account menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Avatar className="h-9 w-9 border border-border/70">
                {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default MobileAppBar;
