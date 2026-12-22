import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import useUnreadNotifications from '@/hooks/useUnreadNotifications';
import { useTheme } from '@/context/themeContext.jsx';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import PointsChip from '@/components/ui/PointsChip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { cn } from '@/lib/utils';

const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/skills', label: 'Explore' },
  { to: '/explore/free', label: 'Free classes' },
  { to: '/qa', label: 'Q&A' },
  { to: '/showcase', label: 'Showcase' },
  { to: '/jobs', label: 'Jobs' },
  { to: '/pricing', label: 'Pricing' },
];

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U';

const Navbar = ({ variant = 'public' }) => {
  const isApp = variant === 'app';
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const darkMode = theme?.darkMode ?? false;
  const toggleDarkMode = theme?.toggleDarkMode;
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (navRef.current) {
      gsap.fromTo(navRef.current, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' });
    }
  }, []);

  const points = Number(user?.wallet?.balancePoints ?? 0);
  const role = user?.role;
  const unreadCount = useUnreadNotifications(user?._id);

  let appLinks = [
    { to: '/home', label: 'Home', end: true },
    { to: '/skills', label: 'Explore' },
    { to: '/ai-tutor', label: 'AI Tutor' },
    { to: '/community', label: 'Community' },
    { to: '/jobs', label: 'Jobs' },
    { to: '/dashboard', label: 'Sessions' },
    { to: '/chat', label: 'Chat' },
  ];

  if (role === 'Admin') {
    appLinks = [
      { to: '/admin', label: 'Overview' },
      { to: '/home', label: 'Home', end: true },
      { to: '/skills', label: 'Explore' },
      { to: '/community', label: 'Community' },
      { to: '/jobs', label: 'Jobs' },
      { to: '/chat', label: 'Chat' },
    ];
  } else if (role === 'Guru') {
    appLinks = [
      { to: '/home', label: 'Home', end: true },
      { to: '/skills', label: 'Explore' },
      { to: '/community', label: 'Community' },
      { to: '/jobs', label: 'Jobs' },
      { to: '/dashboard', label: 'Studio' },
      { to: '/chat', label: 'Chat' },
      { to: '/my-workshops', label: 'Workshops' },
    ];
  }

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  const handleThemeToggle = () => {
    toggleDarkMode?.();
  };

  const brand = (
    <Link
      to={isApp ? '/home' : '/'}
      className="flex shrink-0 items-center gap-2.5"
      aria-label="Skillsathi home"
    >
      <img
        src="/icons/icon-192.png"
        alt=""
        className={cn(
          'h-9 w-9 rounded-xl border object-cover shadow-sm',
          isApp ? 'border-border' : 'border-landing-line'
        )}
      />
      <span
        className={cn(
          'font-display text-xl font-semibold tracking-tight',
          isApp ? 'text-foreground' : 'text-landing-ink'
        )}
      >
        Skillsathi
      </span>
    </Link>
  );

  const themeButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleThemeToggle}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'h-11 w-11 rounded-full',
        isApp
          ? 'text-muted-foreground hover:bg-accent hover:text-foreground'
          : 'text-landing-muted hover:bg-landing-accent-soft hover:text-landing-ink'
      )}
    >
      {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );

  const accountMenu = user ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Avatar className="h-9 w-9 border border-border/70">
            {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
            <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5 px-1 py-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate('/profile')}>
          <User className="mr-2 h-4 w-4" /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/dashboard')}>
          <LayoutDashboard className="mr-2 h-4 w-4" />
          {role === 'Guru' ? 'Studio' : 'Dashboard'}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/wallet')}>
          <Wallet className="mr-2 h-4 w-4" /> Wallet
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/notifications')}>
          <Bell className="mr-2 h-4 w-4" /> Notifications
        </DropdownMenuItem>
        {role === 'Guru' && (
          <DropdownMenuItem onClick={() => navigate('/my-workshops')}>
            <Users className="mr-2 h-4 w-4" /> My Workshops
          </DropdownMenuItem>
        )}
        {role === 'Admin' && (
          <DropdownMenuItem onClick={() => navigate('/admin')}>
            <LayoutDashboard className="mr-2 h-4 w-4" /> Admin Console
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleLogout}
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  if (isApp) {
    return (
      <header ref={navRef} className="sticky top-0 z-40 hidden w-full border-b border-border/70 bg-background/90 backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {brand}
          <nav className="hidden items-center gap-1 md:flex" aria-label="App navigation">
            {appLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={Boolean(link.end)}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            {themeButton}
            {user && (
              <Link
                to="/notifications"
                aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground ring-2 ring-background">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : null}
              </Link>
            )}
            {user && (
              <PointsChip
                points={points}
                onClick={() => navigate('/wallet')}
                className="px-4 text-xs"
              />
            )}
            {accountMenu}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header ref={navRef} className="sticky top-0 z-50 w-full border-b border-landing-line/70 bg-landing-bg/85 backdrop-blur-md supports-[backdrop-filter]:bg-landing-bg/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {brand}

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {PUBLIC_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={Boolean(link.end)}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-landing-accent-soft text-landing-ink'
                    : 'text-landing-muted hover:bg-landing-surface hover:text-landing-ink'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {themeButton}

          {user ? (
            <>
              <Link
                to="/dashboard"
                className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-landing-muted transition-colors hover:bg-landing-accent-soft hover:text-landing-ink md:inline-flex"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Dashboard
              </Link>
              <div className="hidden md:block">{accountMenu}</div>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/login"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-landing-muted transition-colors hover:bg-landing-accent-soft hover:text-landing-ink"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-10 items-center justify-center rounded-full bg-landing-accent px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-landing-accent/90 active:scale-[0.98]"
              >
                Join Skillsathi
              </Link>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="h-11 w-11 rounded-full text-landing-ink hover:bg-landing-accent-soft md:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content className="safe-top safe-bottom fixed right-0 top-0 z-50 flex h-full w-[86vw] max-w-sm flex-col overflow-y-auto border-l border-landing-line bg-landing-bg p-6 text-landing-ink shadow-2xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right">
            <DialogPrimitive.Title className="sr-only">Navigation menu</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Browse Skillsathi and manage your account.
            </DialogPrimitive.Description>

            <div className="flex items-center justify-between">
              {brand}
              <DialogPrimitive.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close menu"
                  className="h-10 w-10 rounded-full text-landing-muted hover:bg-landing-accent-soft hover:text-landing-ink"
                >
                  <X className="h-5 w-5" />
                </Button>
              </DialogPrimitive.Close>
            </div>

            <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile navigation">
              {PUBLIC_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={Boolean(link.end)}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-2xl px-4 py-3 text-base font-medium transition-colors',
                      isActive
                        ? 'bg-landing-accent-soft text-landing-ink'
                        : 'text-landing-muted hover:bg-landing-surface hover:text-landing-ink'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto space-y-3 border-t border-landing-line pt-6">
              {user ? (
                <>
                  <div className="px-1">
                    <p className="truncate text-sm font-semibold text-landing-ink">{user.name}</p>
                    <p className="truncate text-xs text-landing-muted">
                      {user.role} · {user.email}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink transition hover:border-landing-accent/50"
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink transition hover:border-landing-accent/50"
                    >
                      Profile
                    </Link>
                    <Link
                      to="/wallet"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink transition hover:border-landing-accent/50"
                    >
                      Wallet
                    </Link>
                    <Link
                      to="/notifications"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink transition hover:border-landing-accent/50"
                    >
                      Notifications
                      {unreadCount > 0 ? (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      ) : null}
                    </Link>
                    {role === 'Guru' && (
                      <Link
                        to="/my-workshops"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink transition hover:border-landing-accent/50"
                      >
                        My Workshops
                      </Link>
                    )}
                    {role === 'Admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink transition hover:border-landing-accent/50"
                      >
                        Admin Console
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-semibold text-destructive transition hover:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Log out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-12 items-center justify-center rounded-full border border-landing-line bg-landing-surface text-sm font-semibold text-landing-ink transition hover:border-landing-accent/50"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-12 items-center justify-center rounded-full bg-landing-accent text-sm font-semibold text-white transition hover:bg-landing-accent/90"
                  >
                    Join Skillsathi
                  </Link>
                </div>
              )}

              <button
                type="button"
                onClick={handleThemeToggle}
                className="flex w-full items-center justify-between rounded-2xl border border-landing-line bg-landing-surface px-4 py-3 text-sm font-medium text-landing-ink"
              >
                <span className="flex items-center gap-2">
                  {darkMode ? (
                    <Sun className="h-4 w-4 text-landing-accent" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-landing-accent" aria-hidden="true" />
                  )}
                  {darkMode ? 'Light mode' : 'Dark mode'}
                </span>
                <span className="text-xs text-landing-muted">Switch</span>
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </header>
  );
};

export default Navbar;
