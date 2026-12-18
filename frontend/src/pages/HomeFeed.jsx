import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, CalendarDays, MessageSquare, Wallet, Sparkles,
  ShieldCheck, Users, PlusCircle, ArrowRight, Star,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { searchSkills, getNearbySkills } from '@/services/skills';
import { getMyBookings } from '@/services/bookings';
import PageHeader from '@/components/ui/PageHeader';
import PointsChip from '@/components/ui/PointsChip';
import PriceTag from '@/components/ui/PriceTag';
import RatingStars from '@/components/ui/RatingStars';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

const formatWhen = (value) => new Date(value).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

const SkillTile = ({ skill }) => (
  <Link
    to={`/booking/${skill._id}`}
    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-paper transition hover:-translate-y-0.5 hover:border-primary/40"
  >
    <div className="relative flex h-28 items-center justify-center bg-gradient-to-br from-primary/20 via-accent to-secondary">
      <span className="font-display text-3xl font-semibold text-primary/70">
        {(skill.title || 'S').slice(0, 1).toUpperCase()}
      </span>
      {skill.featured ? (
        <Badge className="absolute left-3 top-3 bg-primary text-primary-foreground">Featured</Badge>
      ) : null}
    </div>
    <div className="flex flex-1 flex-col gap-1.5 p-3.5">
      <p className="line-clamp-1 text-sm font-semibold text-foreground">{skill.title}</p>
      <p className="line-clamp-1 text-xs text-muted-foreground">
        {skill.guru?.name || 'Guru'}
        {typeof skill.distanceKm === 'number' ? ` · ${skill.distanceKm.toFixed(1)} km` : ''}
      </p>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <RatingStars value={skill.averageRating || 0} readOnly size={13} />
        <span>{(skill.averageRating || 0).toFixed(1)}</span>
      </div>
      <div className="mt-auto flex items-center justify-between pt-1.5">
        <PriceTag amount={skill.hourlyRate || 0} suffix="hr" />
        <Badge variant={skill.mode === 'Online' ? 'default' : 'secondary'}>{skill.mode || 'Online'}</Badge>
      </div>
    </div>
  </Link>
);

const getPosition = () => new Promise((resolve) => {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    resolve(null);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => resolve(position.coords),
    () => resolve(null),
    { timeout: 4000, maximumAge: 300000 },
  );
});

const HomeFeed = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [query, setQuery] = useState('');
  const [nearby, setNearby] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const coords = await getPosition();
      const nearbyRequest = coords
        ? getNearbySkills({ lat: coords.latitude, lng: coords.longitude, radiusKm: 50, limit: 8 })
        : searchSkills({ sort: 'newest', limit: 8 });
      const [nearbyRes, featuredRes, bookingRes] = await Promise.all([
        nearbyRequest.catch(() => ({ items: [] })),
        searchSkills({ sort: 'rating', limit: 6 }).catch(() => ({ items: [] })),
        getMyBookings().catch(() => ({ bookings: [] })),
      ]);
      setNearby(Array.isArray(nearbyRes?.items) ? nearbyRes.items : []);
      setFeatured(Array.isArray(featuredRes?.items) ? featuredRes.items : []);
      setBookings(Array.isArray(bookingRes?.bookings) ? bookingRes.bookings : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load your home feed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    load();
  }, [load, refreshUser]);

  const upcoming = useMemo(() => {
    const active = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Pending');
    active.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    return active[0] || null;
  }, [bookings]);

  const isGuru = user?.role === 'Guru';
  const isAdmin = user?.role === 'Admin';

  const quickActions = useMemo(() => {
    const actions = [
      { to: '/skills', label: 'Find a Guru', icon: Search },
      { to: '/skills?sort=distance', label: 'Nearby', icon: MapPin },
      { to: '/dashboard', label: isGuru ? 'My Studio' : 'My Sessions', icon: CalendarDays },
      { to: '/chat', label: 'Messages', icon: MessageSquare },
    ];
    if (isAdmin) {
      actions.unshift({ to: '/admin', label: 'Admin Console', icon: ShieldCheck });
    } else if (isGuru) {
      actions.push({ to: '/my-workshops', label: 'Workshops', icon: Users });
      actions.push({ to: '/wallet', label: 'Wallet', icon: Wallet });
      actions.push({ to: '/skills?mine=1', label: 'My Skills', icon: PlusCircle });
    } else {
      actions.push({ to: '/wallet', label: 'Wallet', icon: Wallet });
    }
    return actions.slice(0, 6);
  }, [isAdmin, isGuru]);

  const submitSearch = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/skills?q=${encodeURIComponent(trimmed)}` : '/skills');
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Home"
        title={`Namaste, ${user?.name?.split(' ')[0] || 'there'}`}
        subtitle="Find a local Guru, book a session or check what is next on your calendar."
        actions={(
          <Link to="/wallet" aria-label="Open wallet">
            <PointsChip points={Number(user?.wallet?.balancePoints ?? 0)} />
          </Link>
        )}
      />

      <form onSubmit={submitSearch} className="flex items-center gap-2 rounded-full border border-border bg-card p-1.5 shadow-paper">
        <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search skills, tags or Gurus"
          aria-label="Search skills"
          className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <Button type="submit" size="sm" className="shrink-0">Search</Button>
      </form>

      {upcoming ? (
        <Card className="overflow-hidden border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Next session</p>
              <p className="truncate font-display text-xl font-semibold">{upcoming.skill?.title || 'Session'}</p>
              <p className="text-sm text-muted-foreground">
                {formatWhen(upcoming.startTime)} · {upcoming.status}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button size="sm" onClick={() => navigate('/dashboard')}>
                View details
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate('/chat')}>
                <MessageSquare className="mr-1.5 h-4 w-4" /> Chat
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      <section aria-label="Quick actions" className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-center shadow-paper transition hover:-translate-y-0.5 hover:border-primary/40"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold leading-tight text-foreground">{action.label}</span>
            </Link>
          );
        })}
      </section>

      {error ? (
        <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </Card>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Nearby skills</h2>
            <p className="text-sm text-muted-foreground">Gurus close to you right now.</p>
          </div>
          <Link to="/skills" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2].map((item) => <Skeleton key={item} className="h-56 w-44 shrink-0 rounded-2xl" />)}
          </div>
        ) : nearby.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              icon={MapPin}
              title="No nearby skills yet"
              description="Explore all skills to find a Guru who can help you learn."
              action={<Link to="/skills"><Button size="sm">Explore skills</Button></Link>}
            />
          </Card>
        ) : (
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
            {nearby.map((skill) => (
              <div key={skill._id} className="w-44 shrink-0 snap-start">
                <SkillTile skill={skill} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
              <Star className="h-5 w-5 text-primary" aria-hidden="true" /> Top rated skills
            </h2>
            <p className="text-sm text-muted-foreground">Learners love these sessions.</p>
          </div>
          <Link to="/skills?sort=rating" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-56 rounded-2xl" />)}
          </div>
        ) : featured.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              icon={Sparkles}
              title="No skills to show yet"
              description="New sessions will appear here as Gurus publish their skills."
              action={<Link to="/skills"><Button size="sm" variant="outline">Browse skills</Button></Link>}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {featured.map((skill) => <SkillTile key={skill._id} skill={skill} />)}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-gradient-to-br from-accent to-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-11 w-11">
            <AvatarImage src={user?.avatar} alt={user?.name || 'You'} />
            <AvatarFallback>{initials(user?.name || '')}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold">{user?.plan ? `${user.plan.name} plan` : 'Starter plan'}</p>
            <p className="text-xs text-muted-foreground">
              {user?.plan ? 'Your plan is active.' : 'Unlock bonus points and lower fees.'}
            </p>
          </div>
        </div>
        <Link to="/pricing" className="shrink-0">
          <Button size="sm" variant="outline">{user?.plan ? 'View plans' : 'See plans'}</Button>
        </Link>
      </section>
    </div>
  );
};

export default HomeFeed;
