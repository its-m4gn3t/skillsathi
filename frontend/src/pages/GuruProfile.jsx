import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, MapPin, Star } from 'lucide-react';
import { getGuruProfile } from '@/services/skills';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import RatingStars from '@/components/ui/RatingStars';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import PriceTag from '@/components/ui/PriceTag';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'G';

const GuruProfile = () => {
  const { guruId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getGuruProfile(guruId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'Could not load this profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [guruId]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-36 w-full rounded-3xl" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-48 rounded-full" />
            <Skeleton className="h-4 w-32 rounded-full" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-24 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (error || !data?.user) {
    return (
      <EmptyState
        icon={MapPin}
        title="Profile not found"
        description={error || 'This Guru profile does not exist.'}
        action={<Link to="/skills"><Button>Back to explore</Button></Link>}
      />
    );
  }

  const { user, skills = [], reviews = [] } = data;
  const avgRating = reviews.length
    ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1))
    : 0;
  const online = Boolean(user.online);

  return (
    <div className="space-y-6 pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/25 via-accent to-secondary p-5 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <Avatar className="h-20 w-20 border-4 border-card shadow-paper sm:h-24 sm:w-24">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback className="text-2xl">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{user.name}</h1>
              <Badge variant="secondary">{user.role}</Badge>
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${online ? 'text-success' : 'text-muted-foreground'}`}>
                <span className={`h-2 w-2 rounded-full ${online ? 'bg-success' : 'bg-muted-foreground/50'}`} />
                {online ? 'Online' : 'Offline'}
              </span>
            </div>
            {user.location?.address && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                {user.location.address}
              </p>
            )}
            {user.bio && <p className="max-w-2xl text-sm leading-relaxed text-foreground/80">{user.bio}</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Average rating" value={avgRating > 0 ? avgRating.toFixed(1) : 'New'} hint={`${reviews.length} reviews`} icon={Star} tone="accent" />
        <StatCard label="Skills offered" value={skills.length} hint="Active sessions" icon={CalendarDays} />
        <StatCard label="On Skillsathi since" value={new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} hint={user.role} />
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">Skills</h2>
        {skills.length === 0 ? (
          <EmptyState icon={CalendarDays} title="No skills yet" description="This Guru has not listed any skills yet." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {skills.map((skill) => (
              <Card key={skill._id} className="flex flex-col gap-3 rounded-3xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold leading-tight">{skill.title}</h3>
                    <p className="text-xs text-muted-foreground">{skill.mode}{skill.language ? ` · ${skill.language}` : ''}</p>
                  </div>
                  <PriceTag amount={skill.hourlyRate} suffix="/hr" size="sm" />
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{skill.description}</p>
                <div className="mt-auto flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-sm font-semibold">
                    <Star className="h-4 w-4 fill-primary text-primary" />
                    {Number(skill.averageRating) > 0 ? Number(skill.averageRating).toFixed(1) : 'New'}
                  </span>
                  <Link to={`/booking/${skill._id}`}>
                    <Button size="sm">Book</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">Reviews</h2>
        {reviews.length === 0 ? (
          <EmptyState icon={Star} title="No reviews yet" description="Reviews appear after completed sessions." />
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <Card key={review._id} className="rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={review.shishya?.avatar} alt={review.shishya?.name} />
                    <AvatarFallback>{initials(review.shishya?.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{review.shishya?.name || 'Shishya'}</p>
                    <RatingStars value={review.rating} readOnly size={14} />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
              </Card>
            ))}
          </div>
        )}
      </section>

      {skills.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-4 md:hidden">
          <div className="mx-auto max-w-md rounded-full border border-border bg-card/95 p-1.5 shadow-lift backdrop-blur">
            <a
              href="#top-skills"
              onClick={(event) => {
                event.preventDefault();
                document.querySelector('section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
            >
              Book a session
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuruProfile;
