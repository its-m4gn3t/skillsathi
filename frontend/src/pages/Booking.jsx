import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarClock, Clock, MapPin, Star, Users, Video, CheckCircle2,
} from 'lucide-react';
import { getSkill } from '@/services/skills';
import { getQuote, createBooking, payForBooking, verifyPayment } from '@/services/bookings';
import { getReviews } from '@/services/reviews';
import { openRazorpayCheckout } from '@/components/Payments/PaymentForm';
import useAuthStore from '@/store/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import SegmentedControl from '@/components/ui/SegmentedControl';
import RatingStars from '@/components/ui/RatingStars';
import ReviewDialog from '@/components/Reviews/ReviewDialog';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'G';

const defaultStart = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const Booking = () => {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);

  const [skill, setSkill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewsData, setReviewsData] = useState({ reviews: [], averageRating: 0, count: 0 });
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [sessionType, setSessionType] = useState('online');
  const [startTime, setStartTime] = useState(defaultStart);
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const isOwner = Boolean(user?._id && skill?.guru?._id && String(user._id) === String(skill.guru._id));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getSkill(skillId)
      .then((data) => {
        if (!active) return;
        setSkill(data?.skill || null);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'Could not load this skill.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    getReviews({ skillId })
      .then((data) => { if (active) setReviewsData(data || { reviews: [], averageRating: 0, count: 0 }); })
      .catch(() => {});
    return () => { active = false; };
  }, [skillId]);

  useEffect(() => {
    if (!skill || isOwner) return undefined;
    let active = true;
    setQuoteLoading(true);
    getQuote({ skillId, durationMinutes })
      .then((data) => { if (active) setQuote(data?.quote || null); })
      .catch(() => { if (active) setQuote(null); })
      .finally(() => { if (active) setQuoteLoading(false); });
    return () => { active = false; };
  }, [skill, skillId, durationMinutes, isOwner]);

  const reviewSummary = useMemo(() => {
    const reviews = reviewsData.reviews || [];
    const average = reviewsData.averageRating
      || (reviews.length ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length : 0);
    return { reviews, average: Number(average) || 0, count: reviewsData.count ?? reviews.length };
  }, [reviewsData]);

  const handleBook = async () => {
    if (!user) return;
    if (submitting) return;
    if (!startTime || Number.isNaN(new Date(startTime).getTime())) {
      toast.error('Pick a valid date and time');
      return;
    }
    setSubmitting(true);
    try {
      const data = await createBooking({
        skillId,
        startTime: new Date(startTime).toISOString(),
        durationMinutes,
        sessionType,
        notes,
      });
      const booking = data?.booking;
      if (!booking) throw new Error('Booking was not created');

      if (booking.status === 'Confirmed') {
        toast.success('Your free session is confirmed!');
        await refreshUser();
        navigate('/dashboard?booking=success');
        return;
      }

      const orderData = await payForBooking(booking._id);
      const order = orderData?.order;
      if (!order) throw new Error('Could not create payment order');

      await openRazorpayCheckout(order, {
        name: user.name,
        email: user.email,
        onSuccess: async ({ orderId, paymentId, signature }) => {
          try {
            await verifyPayment({ orderId, paymentId, signature, purpose: 'booking' });
            toast.success('Payment successful. Session confirmed!');
            await refreshUser();
            navigate('/dashboard?booking=success');
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Payment verification failed');
          }
        },
        onDismiss: () => {
          toast('Payment cancelled. You can pay later from Sessions.');
          navigate('/dashboard');
        },
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-56 w-full rounded-3xl" />
        <Skeleton className="h-7 w-2/3 rounded-full" />
        <Skeleton className="h-4 w-1/3 rounded-full" />
        <Skeleton className="h-40 w-full rounded-3xl" />
      </div>
    );
  }

  if (error || !skill) {
    return (
      <EmptyState
        icon={CalendarClock}
        title="Skill not found"
        description={error || 'This skill may have been removed.'}
        action={<Link to="/skills"><Button>Back to explore</Button></Link>}
      />
    );
  }

  const rating = Number(skill.averageRating) || 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <div className="relative h-52 overflow-hidden rounded-3xl bg-gradient-to-br from-primary/25 via-accent to-secondary sm:h-64">
          {skill.media?.[0] ? (
            <img src={skill.media[0]} alt={skill.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <CalendarClock className="h-16 w-16 text-primary/70" />
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{skill.mode}</Badge>
            {skill.language && <Badge variant="outline">{skill.language}</Badge>}
            {(skill.tags || []).map((tag) => <Badge key={tag} variant="outline">#{tag}</Badge>)}
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{skill.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Star className="h-4 w-4 fill-primary text-primary" />
              {rating > 0 ? rating.toFixed(1) : 'New'} {reviewSummary.count > 0 ? `(${reviewSummary.count})` : ''}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" /> NRS {skill.hourlyRate}/hr
            </span>
            {skill.location?.address && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {skill.location.address}
              </span>
            )}
          </div>
        </div>

        <Link
          to={skill.guru?._id ? `/gurus/${skill.guru._id}` : '/skills'}
          className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-paper transition hover:border-primary/40"
        >
          <Avatar className="h-12 w-12">
            <AvatarImage src={skill.guru?.avatar} alt={skill.guru?.name} />
            <AvatarFallback>{initials(skill.guru?.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{skill.guru?.name || 'Guru'}</p>
            <p className="line-clamp-1 text-xs text-muted-foreground">{skill.guru?.bio || 'View profile and more skills'}</p>
          </div>
          <span className="text-xs font-semibold text-primary">View profile</span>
        </Link>

        <Card className="rounded-3xl p-5">
          <h2 className="font-display text-lg font-semibold">About this skill</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{skill.description}</p>
        </Card>

        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Reviews</h2>
          {user?.role === 'Shishya' && (
            <Button variant="outline" size="sm" onClick={() => setReviewOpen(true)}>
              Write a review
            </Button>
          )}
        </div>
        {reviewSummary.reviews.length === 0 ? (
          <EmptyState icon={Star} title="No reviews yet" description="Be the first to learn and share your experience." />
        ) : (
          <div className="space-y-3">
            {reviewSummary.reviews.map((review) => {
              const reviewer = review.reviewer || review.shishya || {};
              return (
                <Card key={review._id} className="rounded-2xl p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={reviewer.avatar} alt={reviewer.name} />
                      <AvatarFallback>{initials(reviewer.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{reviewer.name || 'Shishya'}</p>
                      <RatingStars value={review.rating} readOnly size={14} />
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{review.comment}</p>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <Card className="space-y-4 rounded-3xl p-5 shadow-lift">
          {isOwner ? (
            <EmptyState
              icon={Users}
              title="This is your skill"
              description="Shishyas will book this skill from your public listing."
              action={<Link to="/skills?mine=1"><Button>Manage my skills</Button></Link>}
            />
          ) : (
            <>
              <h2 className="font-display text-xl font-semibold">Book a session</h2>

              <div className="space-y-2">
                <Label>Duration</Label>
                <SegmentedControl
                  value={durationMinutes}
                  onChange={(value) => setDurationMinutes(Number(value))}
                  options={[30, 60, 90, 120].map((minutes) => ({ value: minutes, label: `${minutes}m` }))}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label>Session type</Label>
                <SegmentedControl
                  value={sessionType}
                  onChange={setSessionType}
                  options={[
                    { value: 'online', label: 'Online', icon: Video },
                    { value: 'in_person', label: 'In person', icon: MapPin },
                  ]}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="startTime">Date & time</Label>
                <Input
                  id="startTime"
                  type="datetime-local"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes for your Guru (optional)</Label>
                <Textarea
                  id="notes"
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="What would you like to focus on?"
                />
              </div>

              <div className="rounded-2xl bg-secondary/60 p-4 text-sm">
                {quoteLoading || !quote ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full rounded-full" />
                    <Skeleton className="h-4 w-2/3 rounded-full" />
                    <Skeleton className="h-5 w-1/2 rounded-full" />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Session subtotal</span>
                      <span>NRS {Number(quote.subtotal).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Platform fee ({Math.round(quote.commissionRate * 100)}%)</span>
                      <span>NRS {Number(quote.commissionAmount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-2 font-display text-lg font-semibold">
                      <span>Total</span>
                      <span>NRS {Number(quote.totalAmount).toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>

              {!user ? (
                <Link to="/login" state={{ from: { pathname: `/booking/${skillId}` } }}>
                  <Button className="w-full">Log in to book</Button>
                </Link>
              ) : (
                <Button className="w-full" size="lg" onClick={handleBook} disabled={submitting || quoteLoading || !quote}>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {submitting ? 'Please wait...' : quote?.totalAmount === 0 ? 'Confirm free session' : 'Confirm & pay'}
                </Button>
              )}
              <p className="text-center text-[11px] text-muted-foreground">
                Secure payments via Razorpay. Free skills confirm instantly.
              </p>
            </>
          )}
        </Card>
      </div>

      <ReviewDialog open={reviewOpen} onOpenChange={setReviewOpen} onCreated={() => getReviews({ skillId }).then(setReviewsData).catch(() => {})} />
    </div>
  );
};

export default Booking;
