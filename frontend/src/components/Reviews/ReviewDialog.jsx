import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import BottomSheet from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import RatingStars from '@/components/ui/RatingStars';
import { getMyBookings } from '@/services/bookings';
import { createReview } from '@/services/reviews';

const ReviewDialog = ({ open, onOpenChange, bookingId, onCreated }) => {
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(bookingId || '');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedBooking(bookingId || '');
    setRating(0);
    setComment('');
    if (bookingId) return;
    setLoadingBookings(true);
    getMyBookings()
      .then((data) => {
        const list = (data?.bookings || []).filter((booking) => booking.status === 'Completed');
        setBookings(list);
      })
      .catch(() => setBookings([]))
      .finally(() => setLoadingBookings(false));
  }, [open, bookingId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!selectedBooking) {
      toast.error('Choose a completed session to review');
      return;
    }
    if (!rating) {
      toast.error('Please pick a star rating');
      return;
    }
    if (!comment.trim()) {
      toast.error('Please write a short comment');
      return;
    }
    setLoading(true);
    try {
      const data = await createReview({ bookingId: selectedBooking, rating, comment: comment.trim() });
      toast.success('Thank you for your review!');
      onCreated?.(data?.review);
      onOpenChange(false);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Write a review" description="Share your experience with other Shishyas.">
      <form onSubmit={submit} className="space-y-4 py-2">
        {!bookingId && (
          <div className="space-y-2">
            <Label htmlFor="review-booking">Completed session</Label>
            {loadingBookings ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : bookings.length === 0 ? (
              <p className="text-sm text-muted-foreground">You have no completed sessions to review yet.</p>
            ) : (
              <select
                id="review-booking"
                value={selectedBooking}
                onChange={(event) => setSelectedBooking(event.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">Select a session</option>
                {bookings.map((booking) => (
                  <option key={booking._id} value={booking._id}>
                    {booking.skill?.title} with {booking.guru?.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        <div className="space-y-2">
          <Label>Your rating</Label>
          <RatingStars value={rating} onChange={setRating} size={28} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-comment">Your review</Label>
          <Textarea
            id="review-comment"
            rows={4}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="What went well? What could be better?"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Submit review
        </Button>
      </form>
    </BottomSheet>
  );
};

export default ReviewDialog;
